from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import date, datetime
from decimal import Decimal
from ..models.transaction import TransactionType


# --- Transaction Schemas ---

class TransactionBase(BaseModel):
    date: date
    amount: Decimal = Field(..., description="金额（收入为正，支出为负）")
    type: TransactionType
    category_id: int
    account_id: int
    note: Optional[str] = Field(None, max_length=500, description="备注")
    
    @field_validator("amount")
    @classmethod
    def amount_not_zero(cls, v):
        if v == 0:
            raise ValueError("金额不能为0")
        return v


class TransactionCreate(TransactionBase):
    pass


class TransactionUpdate(BaseModel):
    date: Optional[date] = None
    amount: Optional[Decimal] = None
    type: Optional[TransactionType] = None
    category_id: Optional[int] = None
    account_id: Optional[int] = None
    note: Optional[str] = Field(None, max_length=500)


class TransactionResponse(BaseModel):
    id: int
    date: date
    amount: Decimal
    type: TransactionType
    category_id: int
    account_id: int
    note: Optional[str]
    created_at: datetime
    updated_at: datetime
    
    # 扩展字段（用于展示）
    category_name: Optional[str] = None
    category_icon: Optional[str] = None
    account_name: Optional[str] = None
    
    class Config:
        from_attributes = True


class TransactionListResponse(BaseModel):
    items: List[TransactionResponse]
    total: int
    page: int
    page_size: int


class TransactionFilter(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    type: Optional[TransactionType] = None
    category_id: Optional[int] = None
    account_id: Optional[int] = None
