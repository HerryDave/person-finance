from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from decimal import Decimal
from app.database import get_db
from app.models.investment import Investment, InvestmentType, TransactionType
from app.schemas.investment import (
    InvestmentCreate, InvestmentUpdate, InvestmentResponse,
    HoldingItem, HoldingsResponse, ClosedInvestmentResponse
)

router = APIRouter(prefix="/investments", tags=["investments"])


# ============ 持仓相关（放在 /{id} 前面）============

@router.get("/holdings", response_model=HoldingsResponse)
def get_holdings(db: Session = Depends(get_db)):
    """获取持仓列表，按产品聚合，显示所有交易记录"""
    investments = db.query(Investment).order_by(Investment.transaction_date.desc()).all()

    # 按产品（name + type）聚合
    holdings_map = {}
    for inv in investments:
        key = (inv.name, inv.type.value if hasattr(inv.type, 'value') else inv.type)
        if key not in holdings_map:
            holdings_map[key] = {
                "name": inv.name,
                "type": inv.type.value if hasattr(inv.type, 'value') else inv.type,
                "symbol": inv.symbol,
                "current_price": inv.current_price,
                "transactions": [],
                "total_buy_cost": Decimal("0"),
                "total_buy_qty": Decimal("0"),
                "total_sell_cost": Decimal("0"),
                "total_sell_qty": Decimal("0"),
            }
        holdings_map[key]["transactions"].append(inv)
        holdings_map[key]["current_price"] = inv.current_price  # 取最新

        qty = Decimal(str(inv.quantity))
        inv_fee = inv.fee if inv.fee else Decimal("0")
        if qty >= 0:
            # 买入成本 = 买入金额 + 手续费
            holdings_map[key]["total_buy_cost"] += qty * inv.purchase_price + inv_fee
            holdings_map[key]["total_buy_qty"] += qty
        else:
            # 卖出时也要减手续费
            holdings_map[key]["total_sell_cost"] += abs(qty) * inv.purchase_price + inv_fee
            holdings_map[key]["total_sell_qty"] += abs(qty)

    # 计算每个持仓项
    holdings = []
    total_cost = Decimal("0")
    total_value = Decimal("0")

    for key, data in holdings_map.items():
        # 净持仓 = 累计买入 - 累计卖出
        net_qty = data["total_buy_qty"] - data["total_sell_qty"]
        if net_qty <= 0:
            continue  # 已清仓的不显示

        # 平均成本 = 总买入成本 / 总买入数量
        avg_cost = data["total_buy_cost"] / data["total_buy_qty"] if data["total_buy_qty"] > 0 else Decimal("0")

        # 当前价值
        current_value = net_qty * (data["current_price"] or avg_cost)
        cost = net_qty * avg_cost
        profit_loss = current_value - cost
        profit_loss_ratio = float(profit_loss / cost * 100) if cost > 0 else 0

        holdings.append(HoldingItem(
            name=data["name"],
            type=data["type"],
            symbol=data["symbol"],
            quantity=net_qty,
            avg_cost=avg_cost,
            current_price=data["current_price"],
            current_value=current_value,
            profit_loss=profit_loss,
            profit_loss_ratio=profit_loss_ratio,
            transactions=sorted(data["transactions"], key=lambda x: x.transaction_date, reverse=True)
        ))

        total_cost += cost
        total_value += current_value

    total_profit_loss = total_value - total_cost
    profit_loss_ratio = float(total_profit_loss / total_cost * 100) if total_cost > 0 else 0

    return HoldingsResponse(
        holdings=holdings,
        total_cost=total_cost,
        total_value=total_value,
        total_profit_loss=total_profit_loss,
        profit_loss_ratio=profit_loss_ratio
    )


@router.get("/summary/overview")
def get_investment_summary(db: Session = Depends(get_db)):
    """获取投资总览统计（基于持仓）"""
    investments = db.query(Investment).all()

    # 按产品聚合
    holdings_map = {}
    for inv in investments:
        key = (inv.name, inv.type.value if hasattr(inv.type, 'value') else inv.type)
        if key not in holdings_map:
            holdings_map[key] = {
                "quantity": Decimal("0"),
                "current_price": inv.current_price,
            }
        holdings_map[key]["quantity"] += Decimal(str(inv.quantity))
        holdings_map[key]["current_price"] = inv.current_price

    total_cost = Decimal("0")
    total_value = Decimal("0")
    type_summary = {}

    for key, data in holdings_map.items():
        qty = data["quantity"]
        if qty <= 0:
            continue
        current_price = data["current_price"] or Decimal("0")
        value = qty * current_price
        total_value += value

        # 按类型汇总
        type_key = key[1]
        if type_key not in type_summary:
            type_summary[type_key] = {
                "count": 0,
                "total_cost": Decimal("0"),
                "total_value": Decimal("0")
            }
        type_summary[type_key]["count"] += 1
        type_summary[type_key]["total_value"] += value

    total_cost = total_value  # 简化估算
    profit_loss = total_value - total_cost
    profit_loss_ratio = float(profit_loss / total_cost * 100) if total_cost > 0 else 0

    return {
        "total_investments": len([k for k, v in holdings_map.items() if v["quantity"] > 0]),
        "total_cost": total_cost,
        "total_value": total_value,
        "profit_loss": profit_loss,
        "profit_loss_ratio": profit_loss_ratio,
        "by_type": type_summary
    }


@router.get("/closed", response_model=List[ClosedInvestmentResponse])
def get_closed_investments(db: Session = Depends(get_db)):
    """获取所有已清仓的投资记录"""
    from app.models.closed_investment import ClosedInvestment
    closed = db.query(ClosedInvestment).order_by(ClosedInvestment.closed_date.desc()).all()
    return closed


@router.get("/closed/summary")
def get_closed_summary(db: Session = Depends(get_db)):
    """获取已清仓投资汇总统计"""
    from app.models.closed_investment import ClosedInvestment
    closed = db.query(ClosedInvestment).all()

    total_profit = sum((c.realized_profit or Decimal("0")) for c in closed)
    total_cost = sum((c.total_buy_amount or Decimal("0")) for c in closed)
    profit_ratio = float(total_profit / total_cost * 100) if total_cost > 0 else 0

    return {
        "total_closed": len(closed),
        "total_realized_profit": total_profit,
        "total_profit_ratio": profit_ratio,
        "closed_investments": closed
    }


@router.delete("/closed/{closed_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_closed_investment(closed_id: int, db: Session = Depends(get_db)):
    """删除清仓记录"""
    from app.models.closed_investment import ClosedInvestment
    record = db.query(ClosedInvestment).filter(ClosedInvestment.id == closed_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="清仓记录不存在")
    db.delete(record)
    db.commit()
    return None


@router.get("/transactions/{product_key}", response_model=List[InvestmentResponse])
def get_product_transactions(product_key: str, db: Session = Depends(get_db)):
    """获取指定产品的所有交易记录，product_key = name|type"""
    try:
        name, type_ = product_key.rsplit("|", 1)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid product_key format")

    investments = db.query(Investment).filter(
        Investment.name == name,
        Investment.type == type_
    ).order_by(Investment.transaction_date.desc()).all()
    return investments


# ============ 基础 CRUD（放在后面）============

@router.get("", response_model=List[InvestmentResponse])
def get_investments(db: Session = Depends(get_db)):
    investments = db.query(Investment).order_by(Investment.transaction_date.desc()).all()
    return investments


@router.post("", response_model=InvestmentResponse, status_code=status.HTTP_201_CREATED)
def create_investment(investment: InvestmentCreate, db: Session = Depends(get_db)):
    data = investment.model_dump()
    # 转换 type 和 transaction_type 从字符串到枚举（统一转大写匹配数据库）
    data["type"] = InvestmentType(data["type"].upper())
    data["transaction_type"] = TransactionType(data["transaction_type"].upper())
    # purchase_date 未提供时默认等于 transaction_date
    if data.get("purchase_date") is None:
        data["purchase_date"] = data["transaction_date"]

    # 计算交易金额
    quantity = abs(Decimal(str(data["quantity"])))
    price = Decimal(str(data["purchase_price"]))
    fee_rate = Decimal(str(data.get("fee_rate") or "0"))
    fee = quantity * price * fee_rate / Decimal("100")
    total_amount = quantity * price + fee

    # 如果指定了账户，创建对应的收支记录来联动账户余额
    if data.get("account_id"):
        from app.models.account import Account, AccountType
        from app.models.transaction import Transaction, TransactionType as TxType
        from app.models.category import Category

        account = db.query(Account).filter(
            Account.id == data["account_id"],
            Account.is_active == True
        ).first()
        if not account:
            raise HTTPException(status_code=400, detail=f"账户 {data['account_id']} 不存在或已停用")

        # 查找"股票基金"分类，没有则用"其他支出"
        category = db.query(Category).filter(
            Category.name == "股票基金",
            Category.type == "expense"
        ).first()
        if not category:
            category = db.query(Category).filter(
                Category.name == "其他支出"
            ).first()

        # 创建收支记录
        tx_type = TxType.EXPENSE if data["transaction_type"] == TransactionType.BUY else TxType.INCOME
        note = f"投资买卖：{data['name']} {quantity}股 @{price}"
        tx = Transaction(
            date=data["transaction_date"],
            amount=total_amount,
            type=tx_type,
            category_id=category.id if category else None,
            account_id=data["account_id"],
            note=note,
        )
        db.add(tx)
        db.flush()  # 获取 transaction ID
        data["transaction_id"] = tx.id

        # 更新账户余额
        if account.type == AccountType.ASSET:
            # 资产账户：买入支出减少，卖出收入增加
            delta = -total_amount if tx_type == TxType.EXPENSE else total_amount
            account.balance = (account.balance or Decimal("0")) + delta
        else:
            # 负债账户：买入支出增加负债，卖出收入减少负债
            delta = total_amount if tx_type == TxType.EXPENSE else -total_amount
            account.balance = (account.balance or Decimal("0")) + delta

    # quantity 存储时负数表示卖出
    if data["transaction_type"] == TransactionType.SELL:
        data["quantity"] = -abs(data["quantity"])
    else:
        data["quantity"] = abs(data["quantity"])

    db_investment = Investment(**data)
    db.add(db_investment)
    db.commit()
    db.refresh(db_investment)

    # ========== 检查是否需要清仓 ==========
    if data["transaction_type"] == TransactionType.SELL:
        _check_and_create_closed_record(db, data["name"], InvestmentType(data["type"]))

    return db_investment


def _check_and_create_closed_record(db: Session, name: str, inv_type: InvestmentType):
    """检查产品是否已清仓，是则创建清仓记录"""
    from app.models.closed_investment import ClosedInvestment

    # 查找该产品的所有记录
    investments = db.query(Investment).filter(
        Investment.name == name,
        Investment.type == inv_type
    ).all()

    # 计算净持仓
    total_buy_qty = Decimal("0")
    total_buy_amount = Decimal("0")
    total_sell_qty = Decimal("0")
    total_sell_amount = Decimal("0")
    first_buy_date = None
    buy_count = 0
    sell_count = 0
    account_id = None

    for inv in investments:
        qty = Decimal(str(inv.quantity))
        amount = abs(qty) * inv.purchase_price
        if qty >= 0:
            total_buy_qty += qty
            total_buy_amount += amount
            buy_count += 1
            if first_buy_date is None or inv.purchase_date < first_buy_date:
                first_buy_date = inv.purchase_date
        else:
            total_sell_qty += abs(qty)
            total_sell_amount += amount
            sell_count += 1
        if inv.account_id:
            account_id = inv.account_id

    # 检查是否清仓（净持仓<=0）
    net_qty = total_buy_qty - total_sell_qty
    if net_qty > Decimal("0"):
        return  # 还有持仓，不清仓

    # 检查是否已存在清仓记录（避免重复创建）
    existing = db.query(ClosedInvestment).filter(
        ClosedInvestment.name == name,
        ClosedInvestment.type == inv_type
    ).first()
    if existing:
        return  # 已有记录

    # 计算收益
    realized_profit = total_sell_amount - total_buy_amount
    profit_ratio = (realized_profit / total_buy_amount * 100) if total_buy_amount > 0 else Decimal("0")

    # 计算持仓天数
    holding_days = None
    if first_buy_date:
        from datetime import date
        closed_date = date.today()
        holding_days = (closed_date - first_buy_date).days

    # 创建清仓记录
    closed_record = ClosedInvestment(
        name=name,
        type=inv_type,
        symbol=investments[0].symbol if investments else None,
        total_buy_quantity=total_buy_qty,
        total_buy_amount=total_buy_amount,
        total_sell_quantity=total_sell_qty,
        total_sell_amount=total_sell_amount,
        realized_profit=realized_profit,
        profit_ratio=profit_ratio,
        first_buy_date=first_buy_date,
        closed_date=date.today() if holding_days else first_buy_date,
        holding_days=holding_days,
        buy_count=buy_count,
        sell_count=sell_count,
        account_id=account_id,
        note=f"累计买入{buy_count}次{total_buy_qty}股，卖出{sell_count}次{total_sell_qty}股"
    )
    db.add(closed_record)
    db.commit()


@router.get("/{investment_id}", response_model=InvestmentResponse)
def get_investment(investment_id: int, db: Session = Depends(get_db)):
    db_investment = db.query(Investment).filter(Investment.id == investment_id).first()
    if not db_investment:
        raise HTTPException(status_code=404, detail="Investment not found")
    return db_investment


@router.put("/{investment_id}", response_model=InvestmentResponse)
def update_investment(investment_id: int, investment: InvestmentUpdate, db: Session = Depends(get_db)):
    db_investment = db.query(Investment).filter(Investment.id == investment_id).first()
    if not db_investment:
        raise HTTPException(status_code=404, detail="Investment not found")

    data = investment.model_dump(exclude_unset=True)
    if "transaction_type" in data and data["transaction_type"] == "sell":
        if "quantity" in data:
            data["quantity"] = -abs(data["quantity"])
    for key, value in data.items():
        setattr(db_investment, key, value)

    db.commit()
    db.refresh(db_investment)
    return db_investment


@router.delete("/{investment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_investment(investment_id: int, db: Session = Depends(get_db)):
    from app.services.transaction_service import TransactionService

    db_investment = db.query(Investment).filter(Investment.id == investment_id).first()
    if not db_investment:
        raise HTTPException(status_code=404, detail="Investment not found")

    # 如果有关联的记账记录，先删除（自动回滚余额）
    if db_investment.transaction_id:
        TransactionService.delete_transaction(db, db_investment.transaction_id)

    db.delete(db_investment)
    db.commit()
    return None


@router.post("/{investment_id}/update-price")
def update_current_price(investment_id: int, current_price: Decimal, db: Session = Depends(get_db)):
    """更新投资当前价格"""
    db_investment = db.query(Investment).filter(Investment.id == investment_id).first()
    if not db_investment:
        raise HTTPException(status_code=404, detail="Investment not found")

    db_investment.current_price = current_price
    db.commit()
    db.refresh(db_investment)
    return db_investment
