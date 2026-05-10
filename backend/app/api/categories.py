from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..schemas.category import CategoryCreate, CategoryUpdate, CategoryResponse, CategoryListResponse
from ..models.category import Category

router = APIRouter(prefix="/categories", tags=["分类"])


@router.get("", response_model=CategoryListResponse)
def get_categories(db: Session = Depends(get_db)):
    """获取分类列表"""
    categories = db.query(Category).order_by(Category.type, Category.id).all()
    return CategoryListResponse(items=categories, total=len(categories))


@router.post("", response_model=CategoryResponse)
def create_category(category_data: CategoryCreate, db: Session = Depends(get_db)):
    """创建分类"""
    # 检查名称是否重复
    existing = db.query(Category).filter(Category.name == category_data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="分类名称已存在")
    
    category = Category(
        name=category_data.name,
        type=category_data.type,
        icon=category_data.icon,
        is_system=False,
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(category_id: int, category_data: CategoryUpdate, db: Session = Depends(get_db)):
    """更新分类"""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="分类不存在")
    
    if category.is_system:
        raise HTTPException(status_code=400, detail="系统内置分类不可编辑")
    
    update_data = category_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == 'type' and value and hasattr(value, 'value'):
            setattr(category, field, value.value)
        else:
            setattr(category, field, value)
    
    db.commit()
    db.refresh(category)
    return category


@router.delete("/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    """删除分类"""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="分类不存在")
    
    if category.is_system:
        raise HTTPException(status_code=400, detail="系统内置分类不可删除")
    
    db.delete(category)
    db.commit()
    return {"message": "删除成功"}
