from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date, datetime
from decimal import Decimal
from ..models.budget import BudgetPeriod


class BudgetBase(BaseModel):
    name: str = Field(..., max_length=100, description="预算名称")
    category_id: Optional[int] = Field(None, description="关联分类，为空则表示总预算")
    period: BudgetPeriod = Field(default=BudgetPeriod.MONTHLY, description="预算周期")
    amount: Decimal = Field(..., description="预算金额")
    start_date: date = Field(..., description="开始日期")
    end_date: Optional[date] = Field(None, description="结束日期")
    alert_threshold: Decimal = Field(default=Decimal("80.0"), description="预警阈值（百分比）")
    note: Optional[str] = Field(None, max_length=500, description="备注")


class BudgetCreate(BudgetBase):
    pass


class BudgetUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    category_id: Optional[int] = None
    period: Optional[BudgetPeriod] = None
    amount: Optional[Decimal] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    alert_threshold: Optional[Decimal] = None
    note: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class BudgetResponse(BudgetBase):
    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    
    # 扩展字段
    category_name: Optional[str] = None
    category_icon: Optional[str] = None
    spent_amount: Optional[Decimal] = None
    remaining_amount: Optional[Decimal] = None
    usage_percentage: Optional[Decimal] = None
    is_over_budget: Optional[bool] = None
    
    class Config:
        from_attributes = True


class BudgetListResponse(BaseModel):
    items: List[BudgetResponse]
    total: int


class BudgetSummary(BaseModel):
    total_budget: Decimal
    total_spent: Decimal
    total_remaining: Decimal
    usage_percentage: Decimal
    budgets_over_threshold: int
    budgets_over_limit: int
