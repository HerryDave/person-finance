from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..schemas.account import (
    AccountCreate, AccountUpdate, AccountResponse,
    BalanceSummary, AccountListResponse
)
from ..services.account_service import AccountService

router = APIRouter(prefix="/accounts", tags=["账户"])


@router.get("", response_model=AccountListResponse)
def get_accounts(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """获取账户列表"""
    accounts = AccountService.get_accounts(db, skip=skip, limit=limit)
    return AccountListResponse(items=accounts, total=len(accounts))


@router.get("/balance-summary", response_model=BalanceSummary)
def get_balance_summary(db: Session = Depends(get_db)):
    """获取资产负债表摘要"""
    return AccountService.get_balance_summary(db)


@router.get("/{account_id}", response_model=AccountResponse)
def get_account(account_id: int, db: Session = Depends(get_db)):
    """获取账户详情"""
    account = AccountService.get_account(db, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="账户不存在")
    return account


@router.post("", response_model=AccountResponse)
def create_account(account_data: AccountCreate, db: Session = Depends(get_db)):
    """创建账户"""
    account = AccountService.create_account(db, account_data)
    return account


@router.put("/{account_id}", response_model=AccountResponse)
def update_account(account_id: int, account_data: AccountUpdate, db: Session = Depends(get_db)):
    """更新账户"""
    account = AccountService.update_account(db, account_id, account_data)
    if not account:
        raise HTTPException(status_code=404, detail="账户不存在")
    return account


@router.delete("/{account_id}")
def delete_account(account_id: int, db: Session = Depends(get_db)):
    """删除账户"""
    success = AccountService.delete_account(db, account_id)
    if not success:
        raise HTTPException(status_code=404, detail="账户不存在")
    return {"message": "删除成功"}
