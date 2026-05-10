from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import date, datetime, timedelta
from ..database import get_db
from ..schemas.reminder import (
    ReminderCreate, ReminderUpdate, ReminderResponse,
    ReminderListResponse, UpcomingReminderResponse
)
from ..models.reminder import Reminder, ReminderType

router = APIRouter(prefix="/reminders", tags=["提醒管理"])


def calculate_days_until_due(due_date: date) -> int:
    """计算距离到期还有多少天"""
    today = date.today()
    return (due_date - today).days


@router.get("", response_model=ReminderListResponse)
def get_reminders(
    reminder_type: Optional[ReminderType] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    """获取提醒列表"""
    query = db.query(Reminder)
    
    if reminder_type:
        query = query.filter(Reminder.type == reminder_type)
    if is_active is not None:
        query = query.filter(Reminder.is_active == is_active)
    
    reminders = query.order_by(Reminder.due_date.asc()).all()
    
    items = []
    for r in reminders:
        resp = ReminderResponse.model_validate(r)
        if r.account:
            resp.account_name = r.account.name
        if r.category:
            resp.category_name = r.category.name
            resp.category_icon = r.category.icon
        resp.days_until_due = calculate_days_until_due(r.due_date)
        items.append(resp)
    
    return ReminderListResponse(items=items, total=len(items))


@router.get("/upcoming", response_model=UpcomingReminderResponse)
def get_upcoming_reminders(
    days: int = Query(default=7, ge=1, le=30, description="查看未来N天内的提醒"),
    db: Session = Depends(get_db)
):
    """获取即将到期的提醒"""
    today = date.today()
    end_date = today + timedelta(days=days)
    
    overdue = db.query(Reminder).filter(
        Reminder.is_active == True,
        Reminder.due_date < today
    ).order_by(Reminder.due_date.asc()).all()
    
    upcoming = db.query(Reminder).filter(
        Reminder.is_active == True,
        Reminder.due_date >= today,
        Reminder.due_date <= end_date
    ).order_by(Reminder.due_date.asc()).all()
    
    items = []
    for r in overdue + upcoming:
        resp = ReminderResponse.model_validate(r)
        if r.account:
            resp.account_name = r.account.name
        if r.category:
            resp.category_name = r.category.name
            resp.category_icon = r.category.icon
        resp.days_until_due = calculate_days_until_due(r.due_date)
        items.append(resp)
    
    return UpcomingReminderResponse(
        items=items,
        total_overdue=len(overdue),
        total_upcoming=len(upcoming)
    )


@router.get("/{reminder_id}", response_model=ReminderResponse)
def get_reminder(reminder_id: int, db: Session = Depends(get_db)):
    """获取提醒详情"""
    reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    if not reminder:
        raise HTTPException(status_code=404, detail="提醒不存在")
    
    resp = ReminderResponse.model_validate(reminder)
    if reminder.account:
        resp.account_name = reminder.account.name
    if reminder.category:
        resp.category_name = reminder.category.name
        resp.category_icon = reminder.category.icon
    resp.days_until_due = calculate_days_until_due(reminder.due_date)
    
    return resp


@router.post("", response_model=ReminderResponse, status_code=201)
def create_reminder(reminder_data: ReminderCreate, db: Session = Depends(get_db)):
    """创建提醒"""
    reminder = Reminder(**reminder_data.model_dump())
    db.add(reminder)
    db.commit()
    db.refresh(reminder)
    
    resp = ReminderResponse.model_validate(reminder)
    if reminder.account:
        resp.account_name = reminder.account.name
    if reminder.category:
        resp.category_name = reminder.category.name
        resp.category_icon = reminder.category.icon
    resp.days_until_due = calculate_days_until_due(reminder.due_date)
    
    return resp


@router.put("/{reminder_id}", response_model=ReminderResponse)
def update_reminder(reminder_id: int, reminder_data: ReminderUpdate, db: Session = Depends(get_db)):
    """更新提醒"""
    reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    if not reminder:
        raise HTTPException(status_code=404, detail="提醒不存在")
    
    for key, value in reminder_data.model_dump(exclude_unset=True).items():
        setattr(reminder, key, value)
    
    db.commit()
    db.refresh(reminder)
    
    resp = ReminderResponse.model_validate(reminder)
    if reminder.account:
        resp.account_name = reminder.account.name
    if reminder.category:
        resp.category_name = reminder.category.name
        resp.category_icon = reminder.category.icon
    resp.days_until_due = calculate_days_until_due(reminder.due_date)
    
    return resp


@router.delete("/{reminder_id}")
def delete_reminder(reminder_id: int, db: Session = Depends(get_db)):
    """删除提醒"""
    reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    if not reminder:
        raise HTTPException(status_code=404, detail="提醒不存在")
    
    db.delete(reminder)
    db.commit()
    return {"message": "删除成功"}


@router.post("/{reminder_id}/dismiss")
def dismiss_reminder(reminder_id: int, db: Session = Depends(get_db)):
    """关闭提醒（对于周期性提醒，更新下次提醒日期）"""
    reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    if not reminder:
        raise HTTPException(status_code=404, detail="提醒不存在")
    
    if reminder.is_recurring and reminder.frequency:
        # 计算下次提醒日期
        from dateutil.relativedelta import relativedelta
        if reminder.frequency == "daily":
            reminder.next_remind_date = reminder.due_date + timedelta(days=1)
        elif reminder.frequency == "weekly":
            reminder.next_remind_date = reminder.due_date + timedelta(weeks=1)
        elif reminder.frequency == "monthly":
            reminder.next_remind_date = reminder.due_date + relativedelta(months=1)
        elif reminder.frequency == "yearly":
            reminder.next_remind_date = reminder.due_date + relativedelta(years=1)
        reminder.last_reminded = datetime.utcnow()
    else:
        # 非周期性提醒，直接关闭
        reminder.is_active = False
    
    db.commit()
    return {"message": "提醒已关闭"}
