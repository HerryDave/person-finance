from sqlalchemy import Column, Integer, String, Numeric, Date, Boolean, DateTime, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class InvestmentType(str, enum.Enum):
    STOCK = "stock"           # 股票
    FUND = "fund"             # 基金
    BOND = "bond"             # 债券
    FUTURES = "futures"       # 期货
    OPTIONS = "options"       # 期权
    GOLD = "gold"             # 黄金
    REAL_ESTATE = "real_estate"  # 房产
    DIGITAL_ASSET = "digital_asset"  # 数字货币
    OTHER = "other"           # 其他


class Investment(Base):
    __tablename__ = "investments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, comment="投资名称")
    type = Column(SQLEnum(InvestmentType), nullable=False, comment="投资类型")
    symbol = Column(String(20), nullable=True, comment="代码/代号")
    quantity = Column(Numeric(15, 4), nullable=False, comment="数量")
    purchase_price = Column(Numeric(15, 4), nullable=False, comment="买入价格")
    current_price = Column(Numeric(15, 4), nullable=True, comment="当前价格")
    purchase_date = Column(Date, nullable=False, comment="买入日期")
    note = Column(String(500), nullable=True, comment="备注")
    is_active = Column(Boolean, default=True, comment="是否持仓中")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    account_id = Column(Integer, nullable=True)  # 关联账户(可选)
