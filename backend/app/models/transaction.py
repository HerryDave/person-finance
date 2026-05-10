from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, ForeignKey, Enum, Index
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from ..database import Base


class TransactionType(str, enum.Enum):
    INCOME = "income"    # 收入
    EXPENSE = "expense"  # 支出


class Transaction(Base):
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    date = Column(Date, nullable=False, index=True, comment="交易日期")
    amount = Column(Numeric(15, 2), nullable=False, comment="金额（收入为正，支出为负）")
    type = Column(Enum(TransactionType), nullable=False, comment="收入/支出")
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    note = Column(String(500), nullable=True, comment="备注")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    category = relationship("Category", back_populates="transactions")
    account = relationship("Account", back_populates="transactions")
    
    # 索引
    __table_args__ = (
        Index("ix_transactions_type", "type"),
    )
