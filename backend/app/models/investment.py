from sqlalchemy import Column, Integer, String, Numeric, Date, Boolean, DateTime, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class InvestmentType(str, enum.Enum):
    STOCK = "STOCK"           # 股票
    FUND = "FUND"             # 基金
    BOND = "BOND"             # 债券
    FUTURES = "FUTURES"       # 期货
    OPTIONS = "OPTIONS"       # 期权
    GOLD = "GOLD"             # 黄金
    REAL_ESTATE = "REAL_ESTATE"  # 房产
    DIGITAL_ASSET = "DIGITAL_ASSET"  # 数字货币
    OTHER = "OTHER"           # 其他


class TransactionType(str, enum.Enum):
    BUY = "BUY"               # 买入
    SELL = "SELL"             # 卖出


class Investment(Base):
    __tablename__ = "investments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, comment="投资名称")
    type = Column(SQLEnum(InvestmentType), nullable=False, comment="投资类型")
    symbol = Column(String(20), nullable=True, comment="代码/代号")
    quantity = Column(Numeric(15, 4), nullable=False, comment="数量（买入为正，卖出为负）")
    purchase_price = Column(Numeric(15, 4), nullable=False, comment="成交价格")
    current_price = Column(Numeric(15, 4), nullable=True, comment="当前价格")
    transaction_type = Column(SQLEnum(TransactionType), default=TransactionType.BUY, nullable=False, comment="交易类型：买入/卖出")
    transaction_date = Column(Date, nullable=False, comment="交易日期")
    purchase_date = Column(Date, nullable=True, comment="买入日期（可选）")
    fee = Column(Numeric(15, 4), nullable=False, default=0, comment="手续费")
    fee_rate = Column(Numeric(6, 4), nullable=False, default=0, comment="手续费率(%)")
    note = Column(String(500), nullable=True, comment="备注")
    is_active = Column(Boolean, default=True, comment="是否持仓中")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    account_id = Column(Integer, nullable=True)  # 关联账户(可选)
    transaction_id = Column(Integer, nullable=True)  # 关联的记账记录ID(可选)
