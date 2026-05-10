from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import date
from decimal import Decimal
from ..database import get_db
from ..schemas.budget import (
    BudgetCreate, BudgetUpdate, BudgetResponse,
    BudgetListResponse, BudgetSummary
)
from ..models.budget import Budget, BudgetPeriod
from ..models.transaction import Transaction, TransactionType

router = APIRouter(prefix="/budgets", tags=["预算管理"])


def get_date_range(period: BudgetPeriod, start_date: date, end_date: Optional[date] = None) -> tuple:
    """根据周期计算日期范围"""
    from datetime import timedelta
    from dateutil.relativedelta import relativedelta
    
    if end_date:
        return start_date, end_date
    
    if period == BudgetPeriod.DAILY:
        return start_date, start_date
    elif period == BudgetPeriod.WEEKLY:
        return start_date, start_date + timedelta(days=6)
    elif period == BudgetPeriod.MONTHLY:
        return start_date, start_date + relativedelta(months=1, days=-1)
    elif period == BudgetPeriod.YEARLY:
        return start_date, start_date + relativedelta(years=1, days=-1)
    return start_date, start_date


def calculate_spent_amount(db: Session, budget: Budget) -> Decimal:
    """计算预算已使用金额"""
    period_start, period_end = get_date_range(budget.period, budget.start_date, budget.end_date)
    
    query = db.query(Transaction).filter(
        Transaction.type == TransactionType.EXPENSE,
        Transaction.date >= period_start,
        Transaction.date <= period_end
    )
    
    if budget.category_id:
        query = query.filter(Transaction.category_id == budget.category_id)
    
    result = query.all()
    # Transaction.amount 支出为负数，取绝对值
    return abs(sum(t.amount for t in result))


@router.get("", response_model=BudgetListResponse)
def get_budgets(
    category_id: Optional[int] = None,
    period: Optional[BudgetPeriod] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    """获取预算列表"""
    query = db.query(Budget)
    
    if category_id is not None:
        query = query.filter(Budget.category_id == category_id)
    if period:
        query = query.filter(Budget.period == period)
    if is_active is not None:
        query = query.filter(Budget.is_active == is_active)
    
    budgets = query.order_by(Budget.created_at.desc()).all()
    
    items = []
    for b in budgets:
        resp = BudgetResponse.model_validate(b)
        if b.category:
            resp.category_name = b.category.name
            resp.category_icon = b.category.icon
        
        spent = calculate_spent_amount(db, b)
        resp.spent_amount = spent
        resp.remaining_amount = b.amount - spent
        resp.usage_percentage = (spent / b.amount * 100) if b.amount > 0 else Decimal("0")
        resp.is_over_budget = spent > b.amount
        items.append(resp)
    
    return BudgetListResponse(items=items, total=len(items))


@router.get("/summary", response_model=BudgetSummary)
def get_budget_summary(db: Session = Depends(get_db)):
    """获取预算汇总"""
    budgets = db.query(Budget).filter(Budget.is_active == True).all()
    
    total_budget = Decimal("0")
    total_spent = Decimal("0")
    budgets_over_threshold = 0
    budgets_over_limit = 0
    
    for b in budgets:
        total_budget += b.amount
        spent = calculate_spent_amount(db, b)
        total_spent += spent
        
        usage = (spent / b.amount * 100) if b.amount > 0 else Decimal("0")
        if spent > b.amount:
            budgets_over_limit += 1
        elif usage >= b.alert_threshold:
            budgets_over_threshold += 1
    
    return BudgetSummary(
        total_budget=total_budget,
        total_spent=total_spent,
        total_remaining=total_budget - total_spent,
        usage_percentage=(total_spent / total_budget * 100) if total_budget > 0 else Decimal("0"),
        budgets_over_threshold=budgets_over_threshold,
        budgets_over_limit=budgets_over_limit
    )


@router.get("/{budget_id}", response_model=BudgetResponse)
def get_budget(budget_id: int, db: Session = Depends(get_db)):
    """获取预算详情"""
    budget = db.query(Budget).filter(Budget.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="预算不存在")
    
    resp = BudgetResponse.model_validate(budget)
    if budget.category:
        resp.category_name = budget.category.name
        resp.category_icon = budget.category.icon
    
    spent = calculate_spent_amount(db, budget)
    resp.spent_amount = spent
    resp.remaining_amount = budget.amount - spent
    resp.usage_percentage = (spent / budget.amount * 100) if budget.amount > 0 else Decimal("0")
    resp.is_over_budget = spent > budget.amount
    
    return resp


@router.post("", response_model=BudgetResponse, status_code=201)
def create_budget(budget_data: BudgetCreate, db: Session = Depends(get_db)):
    """创建预算"""
    budget = Budget(**budget_data.model_dump())
    db.add(budget)
    db.commit()
    db.refresh(budget)
    
    resp = BudgetResponse.model_validate(budget)
    if budget.category:
        resp.category_name = budget.category.name
        resp.category_icon = budget.category.icon
    
    resp.spent_amount = Decimal("0")
    resp.remaining_amount = budget.amount
    resp.usage_percentage = Decimal("0")
    resp.is_over_budget = False
    
    return resp


@router.put("/{budget_id}", response_model=BudgetResponse)
def update_budget(budget_id: int, budget_data: BudgetUpdate, db: Session = Depends(get_db)):
    """更新预算"""
    budget = db.query(Budget).filter(Budget.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="预算不存在")
    
    for key, value in budget_data.model_dump(exclude_unset=True).items():
        setattr(budget, key, value)
    
    db.commit()
    db.refresh(budget)
    
    resp = BudgetResponse.model_validate(budget)
    if budget.category:
        resp.category_name = budget.category.name
        resp.category_icon = budget.category.icon
    
    spent = calculate_spent_amount(db, budget)
    resp.spent_amount = spent
    resp.remaining_amount = budget.amount - spent
    resp.usage_percentage = (spent / budget.amount * 100) if budget.amount > 0 else Decimal("0")
    resp.is_over_budget = spent > budget.amount
    
    return resp


@router.delete("/{budget_id}")
def delete_budget(budget_id: int, db: Session = Depends(get_db)):
    """删除预算"""
    budget = db.query(Budget).filter(Budget.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="预算不存在")
    
    db.delete(budget)
    db.commit()
    return {"message": "删除成功"}
