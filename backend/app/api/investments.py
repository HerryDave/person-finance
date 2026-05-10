from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from decimal import Decimal
from app.database import get_db
from app.models.investment import Investment, InvestmentType
from app.schemas.investment import InvestmentCreate, InvestmentUpdate, InvestmentResponse

router = APIRouter(prefix="/investments", tags=["investments"])


@router.get("", response_model=List[InvestmentResponse])
def get_investments(db: Session = Depends(get_db)):
    investments = db.query(Investment).order_by(Investment.purchase_date.desc()).all()
    return investments


@router.post("", response_model=InvestmentResponse, status_code=status.HTTP_201_CREATED)
def create_investment(investment: InvestmentCreate, db: Session = Depends(get_db)):
    db_investment = Investment(**investment.model_dump())
    db.add(db_investment)
    db.commit()
    db.refresh(db_investment)
    return db_investment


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
    
    for key, value in investment.model_dump(exclude_unset=True).items():
        setattr(db_investment, key, value)
    
    db.commit()
    db.refresh(db_investment)
    return db_investment


@router.delete("/{investment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_investment(investment_id: int, db: Session = Depends(get_db)):
    db_investment = db.query(Investment).filter(Investment.id == investment_id).first()
    if not db_investment:
        raise HTTPException(status_code=404, detail="Investment not found")
    
    db.delete(db_investment)
    db.commit()
    return None


@router.get("/summary/overview")
def get_investment_summary(db: Session = Depends(get_db)):
    """获取投资总览统计"""
    investments = db.query(Investment).filter(Investment.is_active == True).all()
    
    total_cost = Decimal("0")
    total_value = Decimal("0")
    type_summary = {}
    
    for inv in investments:
        cost = inv.purchase_price * inv.quantity
        total_cost += cost
        
        if inv.current_price:
            value = inv.current_price * inv.quantity
            total_value += value
        else:
            value = cost
            total_value += cost
        
        # 按类型汇总
        if inv.type.value not in type_summary:
            type_summary[inv.type.value] = {
                "count": 0,
                "total_cost": Decimal("0"),
                "total_value": Decimal("0")
            }
        type_summary[inv.type.value]["count"] += 1
        type_summary[inv.type.value]["total_cost"] += cost
        type_summary[inv.type.value]["total_value"] += value if inv.current_price else cost
    
    profit_loss = total_value - total_cost
    profit_loss_ratio = float(profit_loss / total_cost * 100) if total_cost > 0 else 0
    
    return {
        "total_investments": len(investments),
        "total_cost": total_cost,
        "total_value": total_value,
        "profit_loss": profit_loss,
        "profit_loss_ratio": profit_loss_ratio,
        "by_type": type_summary
    }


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
