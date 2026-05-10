from pydantic import BaseModel
from typing import Optional, Literal
from datetime import date, datetime
from decimal import Decimal


class RecurringBase(BaseModel):
    name: str
    amount: Decimal
    type: Literal["income", "expense"]
    category_id: int
    account_id: int
    frequency: Literal["daily", "weekly", "monthly", "yearly"]
    start_date: date
    end_date: Optional[date] = None
    next_run_date: date
    note: Optional[str] = None
    is_active: bool = True


class RecurringCreate(RecurringBase):
    pass


class RecurringUpdate(BaseModel):
    name: Optional[str] = None
    amount: Optional[Decimal] = None
    type: Optional[Literal["income", "expense"]] = None
    category_id: Optional[int] = None
    account_id: Optional[int] = None
    frequency: Optional[Literal["daily", "weekly", "monthly", "yearly"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    next_run_date: Optional[date] = None
    note: Optional[str] = None
    is_active: Optional[bool] = None


class RecurringResponse(RecurringBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True
