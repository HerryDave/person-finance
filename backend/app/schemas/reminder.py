from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date, datetime
from decimal import Decimal
from ..models.reminder import ReminderType


class ReminderBase(BaseModel):
    title: str = Field(..., max_length=100, description="提醒标题")
    type: ReminderType = Field(..., description="提醒类型")
    amount: Optional[Decimal] = Field(None, description="关联金额")
    due_date: date = Field(..., description="到期日期")
    is_recurring: bool = Field(default=False, description="是否周期性")
    frequency: Optional[str] = Field(None, description="重复频率")
    account_id: Optional[int] = Field(None, description="关联账户")
    category_id: Optional[int] = Field(None, description="关联分类")
    note: Optional[str] = Field(None, max_length=500, description="备注")
    next_remind_date: Optional[date] = Field(None, description="下次提醒日期")


class ReminderCreate(ReminderBase):
    pass


class ReminderUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=100)
    type: Optional[ReminderType] = None
    amount: Optional[Decimal] = None
    due_date: Optional[date] = None
    is_recurring: Optional[bool] = None
    frequency: Optional[str] = None
    account_id: Optional[int] = None
    category_id: Optional[int] = None
    note: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None
    next_remind_date: Optional[date] = None


class ReminderResponse(ReminderBase):
    id: int
    is_active: bool
    last_reminded: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    
    # 扩展字段
    account_name: Optional[str] = None
    category_name: Optional[str] = None
    category_icon: Optional[str] = None
    days_until_due: Optional[int] = None
    
    class Config:
        from_attributes = True


class ReminderListResponse(BaseModel):
    items: List[ReminderResponse]
    total: int


class UpcomingReminderResponse(BaseModel):
    items: List[ReminderResponse]
    total_overdue: int
    total_upcoming: int
