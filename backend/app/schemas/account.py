from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from decimal import Decimal
from ..models.account import AccountType, AccountSubtype


# --- Account Schemas ---

class AccountBase(BaseModel):
    name: str = Field(..., max_length=100, description="账户名称")
    type: AccountType
    subtype: str = Field(..., max_length=50, description="子类型")
    initial_balance: Decimal = Field(default=Decimal("0"), description="初始余额")
    note: Optional[str] = Field(None, max_length=500, description="备注")


class AccountCreate(AccountBase):
    pass


class AccountUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    type: Optional[AccountType] = None
    subtype: Optional[str] = Field(None, max_length=50)
    initial_balance: Optional[Decimal] = None
    note: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class AccountResponse(AccountBase):
    id: int
    balance: Decimal
    is_active: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class BalanceSummary(BaseModel):
    total_assets: Decimal = Field(description="总资产")
    total_debts: Decimal = Field(description="总负债")
    net_assets: Decimal = Field(description="净资产（总资产-总负债）")


class AccountListResponse(BaseModel):
    items: List[AccountResponse]
    total: int
