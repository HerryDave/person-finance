from sqlalchemy import Column, Integer, String, Numeric, Date, Boolean, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from ..database import Base


class ReminderType(str, enum.Enum):
    BILL = "bill"           # 账单
    PAYMENT = "payment"     # 待付款
    GOAL = "goal"           # 目标
    CUSTOM = "custom"       # 自定义


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(100), nullable=False, comment="提醒标题")
    type = Column(SQLEnum(ReminderType), nullable=False, comment="提醒类型")
    amount = Column(Numeric(15, 2), nullable=True, comment="关联金额")
    due_date = Column(Date, nullable=False, comment="到期日期")
    is_recurring = Column(Boolean, default=False, comment="是否周期性")
    frequency = Column(String(20), nullable=True, comment="重复频率：daily/weekly/monthly/yearly")
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=True, comment="关联账户")
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True, comment="关联分类")
    note = Column(String(500), nullable=True, comment="备注")
    is_active = Column(Boolean, default=True, comment="是否启用")
    last_reminded = Column(DateTime, nullable=True, comment="最后提醒时间")
    next_remind_date = Column(Date, nullable=True, comment="下次提醒日期")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # 关系
    account = relationship("Account", back_populates="reminders")
    category = relationship("Category", back_populates="reminders")
