from sqlalchemy import Column, Integer, String, Numeric, Boolean, DateTime, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from ..database import Base


class AccountType(str, enum.Enum):
    ASSET = "asset"      # 资产
    DEBT = "debt"        # 负债


class AccountSubtype(str, enum.Enum):
    # 资产子类
    CASH = "cash"              # 现金
    BANK = "bank"              # 银行活期
    FIXED_DEPOSIT = "fixed_deposit"  # 定期存款
    STOCK = "stock"            # 股票账户
    FUND = "fund"              # 基金账户
    ALIPAY = "alipay"          # 支付宝
    WECHAT = "wechat"          # 微信钱包
    REAL_ESTATE = "real_estate"  # 房产
    VEHICLE = "vehicle"        # 车辆
    OTHER_ASSET = "other_asset"  # 其他资产
    
    # 负债子类
    CREDIT_CARD = "credit_card"  # 信用卡
    MORTGAGE = "mortgage"        # 房贷
    CAR_LOAN = "car_loan"        # 车贷
    CONSUMER_LOAN = "consumer_loan"  # 消费贷
    OTHER_DEBT = "other_debt"    # 其他负债


class Account(Base):
    __tablename__ = "accounts"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(100), nullable=False, comment="账户名称")
    type = Column(Enum(AccountType), nullable=False, comment="资产/负债")
    subtype = Column(String(50), nullable=False, comment="子类型")
    balance = Column(Numeric(15, 2), default=0, comment="当前余额")
    initial_balance = Column(Numeric(15, 2), nullable=False, comment="初始余额")
    note = Column(String(500), nullable=True, comment="备注")
    is_active = Column(Boolean, default=True, comment="是否启用")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    transactions = relationship("Transaction", back_populates="account")
    reminders = relationship("Reminder", back_populates="account")
