from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from decimal import Decimal
from datetime import date, datetime, timedelta
from ..database import get_db
from ..models.transaction import Transaction, TransactionType
from ..models.account import Account, AccountType
from ..services.account_service import AccountService

router = APIRouter(prefix="/dashboard", tags=["仪表盘"])


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    """获取首页汇总数据"""
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = date(today.year, today.month, 1)
    
    # 今日支出
    today_expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date == today,
        Transaction.type == TransactionType.EXPENSE
    ).scalar()
    
    # 本周支出
    week_expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date >= week_start,
        Transaction.date <= today,
        Transaction.type == TransactionType.EXPENSE
    ).scalar()
    
    # 本月支出
    month_expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date >= month_start,
        Transaction.date <= today,
        Transaction.type == TransactionType.EXPENSE
    ).scalar()
    
    # 本月收入
    month_income = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date >= month_start,
        Transaction.date <= today,
        Transaction.type == TransactionType.INCOME
    ).scalar()
    
    # 资产负债表
    balance_summary = AccountService.get_balance_summary(db)
    
    # 各账户余额摘要
    accounts = db.query(Account).filter(Account.is_active == True).all()
    account_summaries = []
    for account in accounts:
        balance = AccountService._calculate_balance(db, account.id, account.initial_balance)
        account_summaries.append({
            "id": account.id,
            "name": account.name,
            "type": account.type.value if hasattr(account.type, 'value') else account.type,
            "subtype": account.subtype,
            "balance": float(balance)
        })
    
    # 近7天消费趋势
    trend_data = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        day_expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
            Transaction.date == day,
            Transaction.type == TransactionType.EXPENSE
        ).scalar()
        trend_data.append({
            "date": day.isoformat(),
            "amount": float(day_expense) if day_expense else 0
        })
    
    return {
        "today_expense": float(today_expense) if today_expense else 0,
        "week_expense": float(week_expense) if week_expense else 0,
        "month_expense": float(month_expense) if month_expense else 0,
        "month_income": float(month_income) if month_income else 0,
        "month_balance": float(month_income) - float(month_expense) if month_income and month_expense else 0,
        "net_assets": float(balance_summary.net_assets),
        "total_assets": float(balance_summary.total_assets),
        "total_debts": float(balance_summary.total_debts),
        "accounts": account_summaries,
        "trend": trend_data
    }
