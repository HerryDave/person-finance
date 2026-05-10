from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from ..models.category import CategoryType


# --- Category Schemas ---

class CategoryBase(BaseModel):
    name: str = Field(..., max_length=50, description="分类名称")
    type: CategoryType
    icon: str = Field(..., max_length=50, description="图标")


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=50)
    type: Optional[CategoryType] = None
    icon: Optional[str] = Field(None, max_length=50)


class CategoryResponse(CategoryBase):
    id: int
    is_system: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


class CategoryListResponse(BaseModel):
    items: List[CategoryResponse]
    total: int
