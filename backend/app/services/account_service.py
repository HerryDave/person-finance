from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from decimal import Decimal
from ..models.account import Account, AccountType
from ..models.transaction import Transaction
from ..schemas.account import AccountCreate, AccountUpdate, BalanceSummary


class AccountService:
    """账户服务"""
    
    @staticmethod
    def get_accounts(db: Session, skip: int = 0, limit: int = 100) -> List[Account]:
        """获取账户列表"""
        accounts = db.query(Account).offset(skip).limit(limit).all()
        # 计算每个账户的实际余额
        for account in accounts:
            account.balance = AccountService._calculate_balance(db, account.id, account.initial_balance)
        return accounts
    
    @staticmethod
    def get_account(db: Session, account_id: int) -> Optional[Account]:
        """获取单个账户"""
        account = db.query(Account).filter(Account.id == account_id).first()
        if account:
            account.balance = AccountService._calculate_balance(db, account.id, account.initial_balance)
        return account
    
    @staticmethod
    def create_account(db: Session, account_data: AccountCreate) -> Account:
        """创建账户"""
        account = Account(
            name=account_data.name,
            type=account_data.type,
            subtype=account_data.subtype.value if hasattr(account_data.subtype, 'value') else account_data.subtype,
            initial_balance=account_data.initial_balance,
            balance=account_data.initial_balance,
            note=account_data.note,
        )
        db.add(account)
        db.commit()
        db.refresh(account)
        return account
    
    @staticmethod
    def update_account(db: Session, account_id: int, account_data: AccountUpdate) -> Optional[Account]:
        """更新账户"""
        account = db.query(Account).filter(Account.id == account_id).first()
        if not account:
            return None
        
        update_data = account_data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if field == 'type' and value and hasattr(value, 'value'):
                setattr(account, field, value.value)
            else:
                setattr(account, field, value)
        
        db.commit()
        db.refresh(account)
        account.balance = AccountService._calculate_balance(db, account.id, account.initial_balance)
        return account
    
    @staticmethod
    def delete_account(db: Session, account_id: int) -> bool:
        """删除账户（同时删除关联的交易记录）"""
        account = db.query(Account).filter(Account.id == account_id).first()
        if not account:
            return False
        # 先删除关联的交易记录
        db.query(Transaction).filter(Transaction.account_id == account_id).delete()
        db.delete(account)
        db.commit()
        return True
    
    @staticmethod
    def get_balance_summary(db: Session) -> BalanceSummary:
        """获取资产负债表摘要"""
        accounts = db.query(Account).all()
        
        total_assets = Decimal("0")
        total_debts = Decimal("0")
        
        for account in accounts:
            balance = AccountService._calculate_balance(db, account.id, account.initial_balance)
            if account.type == AccountType.ASSET:
                total_assets += balance
            else:
                total_debts += balance
        
        return BalanceSummary(
            total_assets=total_assets,
            total_debts=total_debts,
            net_assets=total_assets - total_debts
        )
    
    @staticmethod
    def _calculate_balance(db: Session, account_id: int, initial_balance: Decimal) -> Decimal:
        """计算账户余额 = 初始余额 + 收入合计 - 支出合计"""
        from app.models.transaction import TransactionType
        # 收入合计
        income = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
            Transaction.account_id == account_id,
            Transaction.type == TransactionType.INCOME
        ).scalar()
        # 支出合计
        expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
            Transaction.account_id == account_id,
            Transaction.type == TransactionType.EXPENSE
        ).scalar()
        return initial_balance + Decimal(str(income)) - Decimal(str(expense))
