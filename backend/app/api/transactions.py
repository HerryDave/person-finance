from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import date
import csv
import io
from ..database import get_db
from ..schemas.transaction import (
    TransactionCreate, TransactionUpdate, TransactionResponse,
    TransactionListResponse, TransactionFilter
)
from ..services.transaction_service import TransactionService
from ..models.transaction import TransactionType

router = APIRouter(prefix="/transactions", tags=["收支记录"])


@router.get("", response_model=TransactionListResponse)
def get_transactions(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    type: Optional[str] = None,
    category_id: Optional[int] = None,
    account_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """获取收支列表（支持筛选和分页）"""
    filters = TransactionFilter(
        start_date=start_date,
        end_date=end_date,
        type=TransactionType(type) if type else None,
        category_id=category_id,
        account_id=account_id
    )

    skip = (page - 1) * page_size
    transactions, total = TransactionService.get_transactions(db, filters=filters, skip=skip, limit=page_size)

    items = []
    for t in transactions:
        item = TransactionResponse.model_validate(t)
        if t.category:
            item.category_name = t.category.name
            item.category_icon = t.category.icon
        if t.account:
            item.account_name = t.account.name
        items.append(item)

    return TransactionListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size
    )


# ============ 导入导出（放在 {transaction_id} 路由之前，避免被吞）============

@router.post("/export")
def export_transactions(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """导出交易记录为 CSV 文件，支持按日期范围和类型筛选。"""
    filters = TransactionFilter(
        start_date=start_date,
        end_date=end_date,
        type=TransactionType(type) if type else None,
    )
    transactions, _ = TransactionService.get_transactions(db, filters=filters, skip=0, limit=100000)

    output = io.StringIO()
    writer = csv.writer(output)
    # UTF-8 BOM 让 Excel 正确识别中文
    output.write("\ufeff")  # BOM
    writer.writerow(["日期", "类型", "分类", "账户", "金额", "备注"])

    for t in transactions:
        writer.writerow([
            t.date.isoformat() if hasattr(t.date, 'isoformat') else t.date,
            "收入" if (hasattr(t.type, 'value') and t.type.value == "income") or t.type == "income" else "支出",
            t.category.name if t.category else "",
            t.account.name if t.account else "",
            str(t.amount),
            t.note or "",
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=transactions.csv"}
    )


@router.post("/import")
async def import_transactions(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    批量导入交易记录（CSV 格式）。
    CSV 列：日期, 类型, 分类, 账户, 金额, 备注
    type 支持：income/expense 或 收入/支出
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="仅支持 CSV 文件")

    content = await file.read()
    try:
        decoded = content.decode('utf-8-sig')
    except Exception:
        decoded = content.decode('gbk')

    reader = csv.DictReader(io.StringIO(decoded))
    records = list(reader)

    # 清理 CSV 数据的 BOM 字符
    for row in records:
        for key in list(row.keys()):
            new_key = key.replace('\ufeff', '').replace('\ufeff', '')
            if new_key != key:
                row[new_key] = row.pop(key)

    if not records:
        raise HTTPException(status_code=400, detail="CSV 文件为空")

    result = TransactionService.import_transactions(db, records)
    return {
        "message": f"导入完成，成功 {len(result['success'])} 条，失败 {len(result['failed'])} 条",
        "success_count": len(result["success"]),
        "failed_count": len(result["failed"]),
        "failed": result["failed"][:20],
    }


# ============ 单条操作路由（必须放在 /export 和 /import 之后）============

@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction(transaction_id: int, db: Session = Depends(get_db)):
    """获取收支详情"""
    transaction = TransactionService.get_transaction(db, transaction_id)
    if not transaction:
        raise HTTPException(status_code=404, detail="记录不存在")

    item = TransactionResponse.model_validate(transaction)
    if transaction.category:
        item.category_name = transaction.category.name
        item.category_icon = transaction.category.icon
    if transaction.account:
        item.account_name = transaction.account.name
    return item


@router.post("", response_model=TransactionResponse)
def create_transaction(transaction_data: TransactionCreate, db: Session = Depends(get_db)):
    """创建收支记录"""
    try:
        transaction = TransactionService.create_transaction(db, transaction_data)
        item = TransactionResponse.model_validate(transaction)
        if transaction.category:
            item.category_name = transaction.category.name
            item.category_icon = transaction.category.icon
        if transaction.account:
            item.account_name = transaction.account.name
        return item
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{transaction_id}", response_model=TransactionResponse)
def update_transaction(
    transaction_id: int,
    transaction_data: TransactionUpdate,
    db: Session = Depends(get_db)
):
    """更新收支记录"""
    transaction = TransactionService.update_transaction(db, transaction_id, transaction_data)
    if not transaction:
        raise HTTPException(status_code=404, detail="记录不存在")

    item = TransactionResponse.model_validate(transaction)
    if transaction.category:
        item.category_name = transaction.category.name
        item.category_icon = transaction.category.icon
    if transaction.account:
        item.account_name = transaction.account.name
    return item


@router.delete("/{transaction_id}")
def delete_transaction(transaction_id: int, db: Session = Depends(get_db)):
    """删除收支记录"""
    success = TransactionService.delete_transaction(db, transaction_id)
    if not success:
        raise HTTPException(status_code=404, detail="记录不存在")
    return {"message": "删除成功"}
