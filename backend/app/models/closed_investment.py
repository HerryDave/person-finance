from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, Enum as SQLEnum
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


class ClosedInvestment(Base):
    """已清仓投资记录"""
    __tablename__ = "closed_investments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, comment="投资名称")
    type = Column(SQLEnum(InvestmentType), nullable=False, comment="投资类型")
    symbol = Column(String(20), nullable=True, comment="代码/代号")

    # 持仓统计
    total_buy_quantity = Column(Numeric(15, 4), nullable=False, comment="累计买入数量")
    total_buy_amount = Column(Numeric(15, 2), nullable=False, comment="累计买入金额")
    total_sell_quantity = Column(Numeric(15, 4), nullable=False, comment="累计卖出数量")
    total_sell_amount = Column(Numeric(15, 2), nullable=False, comment="累计卖出金额")

    # 收益统计
    realized_profit = Column(Numeric(15, 2), nullable=False, default=0, comment="已实现收益（卖出金额-买入金额）")
    profit_ratio = Column(Numeric(10, 4), nullable=True, comment="收益率（%）")

    # 时间统计
    first_buy_date = Column(Date, nullable=False, comment="首次买入日期")
    closed_date = Column(Date, nullable=False, comment="清仓日期")
    holding_days = Column(Integer, nullable=True, comment="持仓天数")

    # 交易次数统计
    buy_count = Column(Integer, nullable=False, default=0, comment="买入次数")
    sell_count = Column(Integer, nullable=False, default=0, comment="卖出次数")

    note = Column(String(500), nullable=True, comment="备注")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    account_id = Column(Integer, nullable=True, comment="关联账户(可选)")