from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from decimal import Decimal
from datetime import date
from typing import Optional
from ..database import get_db
from ..models.transaction import Transaction, TransactionType
from ..models.category import Category

router = APIRouter(prefix="/reports", tags=["报表"])


@router.get("/monthly")
def get_monthly_report(
    year: int = Query(default=..., ge=2000, le=2100),
    month: int = Query(default=..., ge=1, le=12),
    db: Session = Depends(get_db)
):
    """获取月度报表"""
    start_date = date(year, month, 1)

    # 计算月末
    if month == 12:
        end_date = date(year + 1, 1, 1)
    else:
        end_date = date(year, month + 1, 1)

    # 总收入
    total_income = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date,
        Transaction.type == TransactionType.INCOME
    ).scalar()

    # 总支出
    total_expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date,
        Transaction.type == TransactionType.EXPENSE
    ).scalar()

    total_income = float(total_income) if total_income else 0
    total_expense = float(total_expense) if total_expense else 0

    # 按分类统计支出
    category_stats = db.query(
        Transaction.category_id,
        Category.name.label("category_name"),
        Category.icon.label("category_icon"),
        func.sum(Transaction.amount).label("amount")
    ).join(
        Category, Transaction.category_id == Category.id
    ).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date,
        Transaction.type == TransactionType.EXPENSE
    ).group_by(
        Transaction.category_id, Category.name, Category.icon
    ).order_by(func.sum(Transaction.amount).desc()).all()

    expense_abs_sum = abs(sum(float(s.amount) for s in category_stats))
    by_category = []
    for s in category_stats:
        amt = float(s.amount)
        by_category.append({
            "category_id": s.category_id,
            "category_name": s.category_name,
            "category_icon": s.category_icon or "",
            "amount": abs(amt),
            "percentage": round(abs(amt) / expense_abs_sum * 100, 1) if expense_abs_sum > 0 else 0
        })

    # 按分类统计收入
    income_stats = db.query(
        Transaction.category_id,
        Category.name.label("category_name"),
        Category.icon.label("category_icon"),
        func.sum(Transaction.amount).label("amount")
    ).join(
        Category, Transaction.category_id == Category.id
    ).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date,
        Transaction.type == TransactionType.INCOME
    ).group_by(
        Transaction.category_id, Category.name, Category.icon
    ).order_by(func.sum(Transaction.amount).desc()).all()

    # Top 交易
    top_tx = db.query(Transaction).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date
    ).order_by(Transaction.date.desc()).limit(5).all()

    top_transactions = []
    for t in top_tx:
        amt = float(t.amount)
        top_transactions.append({
            "id": t.id,
            "date": t.date.isoformat(),
            "amount": amt,
            "type": t.type.value,
            "category_name": t.category.name if t.category else "",
            "note": t.note or ""
        })

    return {
        "month": f"{year}年{month}月",
        "total_income": total_income,
        "total_expense": abs(total_expense),
        "balance": total_income - abs(total_expense),
        "by_category": by_category,
        "top_transactions": top_transactions
    }


@router.get("/yearly")
def get_yearly_report(
    year: int = Query(default=..., ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """获取年度报表"""
    start_date = date(year, 1, 1)
    end_date = date(year + 1, 1, 1)

    # 年度总收入/支出
    total_income = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date,
        Transaction.type == TransactionType.INCOME
    ).scalar()

    total_expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date,
        Transaction.type == TransactionType.EXPENSE
    ).scalar()

    total_income = float(total_income) if total_income else 0
    total_expense = float(total_expense) if total_expense else 0

    # 按月统计
    by_month = []
    for m in range(1, 13):
        m_start = date(year, m, 1)
        if m == 12:
            m_end = date(year + 1, 1, 1)
        else:
            m_end = date(year, m + 1, 1)

        m_income = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
            Transaction.date >= m_start,
            Transaction.date < m_end,
            Transaction.type == TransactionType.INCOME
        ).scalar()

        m_expense = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
            Transaction.date >= m_start,
            Transaction.date < m_end,
            Transaction.type == TransactionType.EXPENSE
        ).scalar()

        m_income = float(m_income) if m_income else 0
        m_expense = float(m_expense) if m_expense else 0

        by_month.append({
            "month": f"{year}年{m}月",
            "income": m_income,
            "expense": abs(m_expense),
            "balance": m_income - abs(m_expense)
        })

    # 按分类统计（全年）
    category_stats = db.query(
        Transaction.category_id,
        Category.name.label("category_name"),
        Category.icon.label("category_icon"),
        func.sum(Transaction.amount).label("amount")
    ).join(
        Category, Transaction.category_id == Category.id
    ).filter(
        Transaction.date >= start_date,
        Transaction.date < end_date,
        Transaction.type == TransactionType.EXPENSE
    ).group_by(
        Transaction.category_id, Category.name, Category.icon
    ).order_by(func.sum(Transaction.amount).desc()).all()

    expense_abs_sum = abs(sum(float(s.amount) for s in category_stats))
    by_category = []
    for s in category_stats:
        amt = float(s.amount)
        by_category.append({
            "category_name": s.category_name,
            "category_icon": s.category_icon or "",
            "amount": abs(amt),
            "percentage": round(abs(amt) / expense_abs_sum * 100, 1) if expense_abs_sum > 0 else 0
        })

    return {
        "year": f"{year}年",
        "total_income": total_income,
        "total_expense": abs(total_expense),
        "balance": total_income - abs(total_expense),
        "by_month": by_month,
        "by_category": by_category
    }
