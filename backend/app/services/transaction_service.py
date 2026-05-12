from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc
from decimal import Decimal
from datetime import date
from ..models.account import Account, AccountType
from ..models.category import Category, CategoryType
from ..models.transaction import Transaction, TransactionType
from ..schemas.transaction import TransactionCreate, TransactionUpdate, TransactionFilter


class TransactionService:
    """交易服务"""
    
    @staticmethod
    def get_transactions(
        db: Session,
        filters: Optional[TransactionFilter] = None,
        skip: int = 0,
        limit: int = 50
    ) -> tuple[List[Transaction], int]:
        """获取交易列表（支持筛选和分页）"""
        query = db.query(Transaction)
        
        if filters:
            if filters.start_date:
                query = query.filter(Transaction.date >= filters.start_date)
            if filters.end_date:
                query = query.filter(Transaction.date <= filters.end_date)
            if filters.type:
                query = query.filter(Transaction.type == filters.type)
            if filters.category_id:
                query = query.filter(Transaction.category_id == filters.category_id)
            if filters.account_id:
                query = query.filter(Transaction.account_id == filters.account_id)
        
        total = query.count()
        transactions = query.order_by(desc(Transaction.date), desc(Transaction.id)).offset(skip).limit(limit).all()
        
        return transactions, total
    
    @staticmethod
    def get_transaction(db: Session, transaction_id: int) -> Optional[Transaction]:
        """获取单个交易"""
        return db.query(Transaction).filter(Transaction.id == transaction_id).first()
    
    @staticmethod
    def create_transaction(db: Session, transaction_data: TransactionCreate) -> Transaction:
        """创建交易记录"""
        # 验证账户存在且启用
        account = db.query(Account).filter(
            Account.id == transaction_data.account_id,
            Account.is_active == True
        ).first()
        if not account:
            raise ValueError(f"账户 {transaction_data.account_id} 不存在或已停用")
        
        # 验证分类存在
        category = db.query(Category).filter(Category.id == transaction_data.category_id).first()
        if not category:
            raise ValueError(f"分类 {transaction_data.category_id} 不存在")
        
        # 创建交易
        transaction = Transaction(
            date=transaction_data.date,
            amount=transaction_data.amount,
            type=transaction_data.type,
            category_id=transaction_data.category_id,
            account_id=transaction_data.account_id,
            note=transaction_data.note,
        )
        db.add(transaction)
        db.commit()
        db.refresh(transaction)
        
        # 更新账户余额
        is_expense = transaction_data.type.value == 'expense'
        TransactionService._update_account_balance(db, account, transaction_data.amount, is_expense)
        
        return transaction
    
    @staticmethod
    def update_transaction(
        db: Session,
        transaction_id: int,
        transaction_data: TransactionUpdate
    ) -> Optional[Transaction]:
        """更新交易记录"""
        transaction = db.query(Transaction).filter(Transaction.id == transaction_id).first()
        if not transaction:
            return None
        
        # 如果金额或账户改变，需要还原旧账户的余额
        old_amount = transaction.amount
        old_type = transaction.type
        old_account_id = transaction.account_id
        
        update_data = transaction_data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if field == 'type' and value and hasattr(value, 'value'):
                setattr(transaction, field, value.value)
            else:
                setattr(transaction, field, value)
        
        db.commit()
        db.refresh(transaction)
        
        # 还原旧账户余额
        if transaction_data.amount is not None or transaction_data.account_id is not None:
            old_account = db.query(Account).filter(Account.id == old_account_id).first()
            if old_account:
                old_is_expense = old_type.value == 'expense'
                TransactionService._reverse_account_balance(db, old_account, old_amount, old_is_expense)
        
        # 更新新账户余额
        account = db.query(Account).filter(Account.id == transaction.account_id).first()
        if account and transaction_data.amount is not None:
            new_is_expense = transaction.type.value == 'expense'
            TransactionService._update_account_balance(db, account, transaction.amount, new_is_expense)
        
        return transaction
    
    @staticmethod
    def delete_transaction(db: Session, transaction_id: int) -> bool:
        """删除交易记录"""
        transaction = db.query(Transaction).filter(Transaction.id == transaction_id).first()
        if not transaction:
            return False
        
        # 还原账户余额
        account = db.query(Account).filter(Account.id == transaction.account_id).first()
        if account:
            is_expense = transaction.type.value == 'expense'
            TransactionService._reverse_account_balance(db, account, transaction.amount, is_expense)
        
        db.delete(transaction)
        db.commit()
        return True
    
    @staticmethod
    def _update_account_balance(db: Session, account: Account, amount: Decimal, is_expense: bool):
        """更新账户余额"""
        if account.type == AccountType.ASSET:
            # 资产账户：支出减少余额，收入增加余额
            delta = -amount if is_expense else amount
            account.balance = (account.balance or Decimal("0")) + delta
        else:
            # 负债类账户：支出增加负债，收入减少负债
            delta = amount if is_expense else -amount
            account.balance = (account.balance or Decimal("0")) + delta
        db.commit()
    
    @staticmethod
    def _reverse_account_balance(db: Session, account: Account, amount: Decimal, is_expense: bool):
        """还原账户余额（删除或更新时使用）"""
        if account.type == AccountType.ASSET:
            # 资产账户：撤销支出要加回余额，撤销收入要扣回余额
            delta = amount if is_expense else -amount
            account.balance = (account.balance or Decimal("0")) + delta
        else:
            # 负债类账户：撤销支出要减少负债，撤销收入要增加负债
            delta = -amount if is_expense else amount
            account.balance = (account.balance or Decimal("0")) + delta
        db.commit()

    @staticmethod
    def import_transactions(
        db: Session,
        records: List[dict]
    ) -> dict:
        """
        批量导入交易记录。
        返回 {'success': [id列表], 'failed': [{'row': n, 'error': str}]}
        """
        from datetime import datetime as dt

        success_ids = []
        failed = []

        for i, rec in enumerate(records):
            try:
                row_num = i + 2  # CSV表头是第1行，数据从第2行开始
                date_str = rec.get("日期", "").strip()
                amount_str = rec.get("金额", "").strip()
                type_str = rec.get("类型", "").strip().lower()
                category_name = rec.get("分类", "").strip()
                account_name = rec.get("账户", "").strip()
                note = rec.get("备注", "").strip() or None

                # 解析日期
                try:
                    date_obj = dt.strptime(date_str, "%Y-%m-%d").date()
                except ValueError:
                    try:
                        date_obj = dt.strptime(date_str, "%Y/%m/%d").date()
                    except ValueError:
                        failed.append({"row": row_num, "error": f"日期格式错误: {date_str}"})
                        continue

                # 解析金额
                try:
                    amount = Decimal(amount_str)
                    if amount == 0:
                        failed.append({"row": row_num, "error": "金额不能为0"})
                        continue
                except Exception:
                    failed.append({"row": row_num, "error": f"金额格式错误: {amount_str}"})
                    continue

                # 解析类型
                if type_str in ("income", "收入", "1"):
                    tx_type = TransactionType.INCOME
                elif type_str in ("expense", "支出", "2"):
                    tx_type = TransactionType.EXPENSE
                else:
                    failed.append({"row": row_num, "error": f"类型错误: {type_str}"})
                    continue

                # 查找分类
                category = db.query(Category).filter(
                    Category.name == category_name,
                    Category.type == (CategoryType.INCOME if tx_type == TransactionType.INCOME else CategoryType.EXPENSE)
                ).first()
                if not category:
                    failed.append({"row": row_num, "error": f"分类不存在: {category_name}"})
                    continue

                # 查找账户
                account = db.query(Account).filter(
                    Account.name == account_name,
                    Account.is_active == True
                ).first()
                if not account:
                    failed.append({"row": row_num, "error": f"账户不存在或已停用: {account_name}"})
                    continue

                transaction = Transaction(
                    date=date_obj,
                    amount=amount,
                    type=tx_type,
                    category_id=category.id,
                    account_id=account.id,
                    note=note,
                )
                db.add(transaction)
                db.flush()

                # 更新账户余额
                is_expense = tx_type == TransactionType.EXPENSE
                TransactionService._update_account_balance(db, account, amount, is_expense)
                success_ids.append(transaction.id)

            except Exception as e:
                failed.append({"row": i + 2, "error": str(e)})

        db.commit()
        return {"success": success_ids, "failed": failed}
