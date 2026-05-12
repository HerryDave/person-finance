from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime
from decimal import Decimal


class InvestmentBase(BaseModel):
    name: str
    type: str
    symbol: Optional[str] = None
    quantity: Decimal
    purchase_price: Decimal
    current_price: Optional[Decimal] = None
    transaction_type: str = "buy"  # buy 或 sell
    transaction_date: date
    fee_rate: Optional[Decimal] = Decimal("0")  # 手续费率(%)
    note: Optional[str] = None
    is_active: bool = True
    account_id: Optional[int] = None
    transaction_id: Optional[int] = None  # 关联的记账记录ID


class InvestmentCreate(InvestmentBase):
    pass


class InvestmentUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    symbol: Optional[str] = None
    quantity: Optional[Decimal] = None
    purchase_price: Optional[Decimal] = None
    current_price: Optional[Decimal] = None
    transaction_type: Optional[str] = None
    transaction_date: Optional[date] = None
    note: Optional[str] = None
    is_active: Optional[bool] = None
    account_id: Optional[int] = None


class InvestmentResponse(InvestmentBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# 聚合后的持仓项
class HoldingItem(BaseModel):
    name: str
    type: str
    symbol: Optional[str] = None
    quantity: Decimal  # 持仓份额 = 累计买入 - 累计卖出
    avg_cost: Decimal   # 平均成本价
    current_price: Optional[Decimal] = None
    current_value: Optional[Decimal] = None
    profit_loss: Optional[Decimal] = None
    profit_loss_ratio: Optional[float] = None
    transactions: List[InvestmentResponse] = []  # 该产品的所有交易记录


class HoldingsResponse(BaseModel):
    holdings: List[HoldingItem]
    total_cost: Decimal
    total_value: Decimal
    total_profit_loss: Decimal
    profit_loss_ratio: float


# ============ 已清仓记录 ============

class ClosedInvestmentResponse(BaseModel):
    id: int
    name: str
    type: str
    symbol: Optional[str] = None
    total_buy_quantity: Decimal
    total_buy_amount: Decimal
    total_sell_quantity: Decimal
    total_sell_amount: Decimal
    realized_profit: Decimal
    profit_ratio: Optional[Decimal] = None
    first_buy_date: date
    closed_date: date
    holding_days: Optional[int] = None
    buy_count: int
    sell_count: int
    note: Optional[str] = None
    account_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ClosedInvestmentsResponse(BaseModel):
    closed_investments: List[ClosedInvestmentResponse]
    total_realized_profit: Decimal
    total_profit_ratio: float
