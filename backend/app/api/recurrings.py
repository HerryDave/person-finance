from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import date
from app.database import get_db
from app.models.recurring import Recurring, RecurringType, FrequencyType
from app.schemas.recurring import RecurringCreate, RecurringUpdate, RecurringResponse

router = APIRouter(prefix="/recurrings", tags=["recurrings"])


@router.get("", response_model=List[RecurringResponse])
def get_recurrings(db: Session = Depends(get_db)):
    recurrings = db.query(Recurring).order_by(Recurring.next_run_date).all()
    return recurrings


@router.post("", response_model=RecurringResponse, status_code=status.HTTP_201_CREATED)
def create_recurring(recurring: RecurringCreate, db: Session = Depends(get_db)):
    db_recurring = Recurring(**recurring.model_dump())
    db.add(db_recurring)
    db.commit()
    db.refresh(db_recurring)
    return db_recurring


@router.put("/{recurring_id}", response_model=RecurringResponse)
def update_recurring(recurring_id: int, recurring: RecurringUpdate, db: Session = Depends(get_db)):
    db_recurring = db.query(Recurring).filter(Recurring.id == recurring_id).first()
    if not db_recurring:
        raise HTTPException(status_code=404, detail="Recurring not found")
    
    for key, value in recurring.model_dump(exclude_unset=True).items():
        setattr(db_recurring, key, value)
    
    db.commit()
    db.refresh(db_recurring)
    return db_recurring


@router.delete("/{recurring_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recurring(recurring_id: int, db: Session = Depends(get_db)):
    db_recurring = db.query(Recurring).filter(Recurring.id == recurring_id).first()
    if not db_recurring:
        raise HTTPException(status_code=404, detail="Recurring not found")
    
    db.delete(db_recurring)
    db.commit()
    return None


@router.post("/process", response_model=List[dict])
def process_recurrings(db: Session = Depends(get_db)):
    """执行到期的周期记账，生成 transaction 记录"""
    today = date.today()
    due_recurrings = db.query(Recurring).filter(
        Recurring.is_active == True,
        Recurring.next_run_date <= today
    ).all()
    
    created_transactions = []
    for recurring in due_recurrings:
        # 创建 transaction
        from app.models.transaction import Transaction
        amount = recurring.amount if recurring.type == RecurringType.EXPENSE else -recurring.amount
        transaction = Transaction(
            date=recurring.next_run_date,
            amount=-abs(recurring.amount) if recurring.type == RecurringType.EXPENSE else abs(recurring.amount),
            type=recurring.type.value,
            category_id=recurring.category_id,
            account_id=recurring.account_id,
            note=f"[周期]{recurring.name}",
            recurring_id=recurring.id
        )
        db.add(transaction)
        
        # 更新账户余额
        from app.models.account import Account
        account = db.query(Account).filter(Account.id == recurring.account_id).first()
        if account:
            if recurring.type == RecurringType.EXPENSE:
                account.balance -= recurring.amount
            else:
                account.balance += recurring.amount
        
        # 计算下一个执行日期
        next_date = calculate_next_run_date(recurring.next_run_date, recurring.frequency)
        
        # 检查是否超过结束日期
        if recurring.end_date and next_date > recurring.end_date:
            recurring.is_active = False
        else:
            recurring.next_run_date = next_date
        
        created_transactions.append({
            "recurring_id": recurring.id,
            "recurring_name": recurring.name,
            "transaction_id": transaction.id if transaction.id else None
        })
    
    db.commit()
    return created_transactions


def calculate_next_run_date(current_date: date, frequency: FrequencyType) -> date:
    """根据频率计算下一个执行日期"""
    from datetime import timedelta
    from dateutil.relativedelta import relativedelta
    
    if frequency == FrequencyType.DAILY:
        return current_date + timedelta(days=1)
    elif frequency == FrequencyType.WEEKLY:
        return current_date + timedelta(weeks=1)
    elif frequency == FrequencyType.MONTHLY:
        return current_date + relativedelta(months=1)
    elif frequency == FrequencyType.YEARLY:
        return current_date + relativedelta(years=1)
    return current_date
