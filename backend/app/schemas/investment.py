from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from decimal import Decimal


class InvestmentBase(BaseModel):
    name: str
    type: str
    symbol: Optional[str] = None
    quantity: Decimal
    purchase_price: Decimal
    current_price: Optional[Decimal] = None
    purchase_date: date
    note: Optional[str] = None
    is_active: bool = True
    account_id: Optional[int] = None


class InvestmentCreate(InvestmentBase):
    pass


class InvestmentUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    symbol: Optional[str] = None
    quantity: Optional[Decimal] = None
    purchase_price: Optional[Decimal] = None
    current_price: Optional[Decimal] = None
    purchase_date: Optional[date] = None
    note: Optional[str] = None
    is_active: Optional[bool] = None
    account_id: Optional[int] = None


class InvestmentResponse(InvestmentBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    # 计算字段
    total_cost: Optional[Decimal] = None  # 总成本 = purchase_price * quantity
    current_value: Optional[Decimal] = None  # 当前价值 = current_price * quantity
    profit_loss: Optional[Decimal] = None  # 盈亏 = current_value - total_cost
    profit_loss_ratio: Optional[float] = None  # 收益率 = profit_loss / total_cost * 100

    class Config:
        from_attributes = True
