from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from ..database import Base


class CategoryType(str, enum.Enum):
    INCOME = "income"    # 收入
    EXPENSE = "expense"  # 支出


class Category(Base):
    __tablename__ = "categories"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(50), nullable=False, unique=True, comment="分类名称")
    type = Column(Enum(CategoryType), nullable=False, comment="收入/支出")
    icon = Column(String(50), nullable=False, comment="图标")
    is_system = Column(Boolean, default=False, comment="系统内置不可删除")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    
    # 关系
    transactions = relationship("Transaction", back_populates="category")
    budgets = relationship("Budget", back_populates="category")
    reminders = relationship("Reminder", back_populates="category")
