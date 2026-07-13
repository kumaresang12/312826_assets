from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class CategoryBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = Field(None, max_length=500)

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(CategoryBase):
    pass

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    product_count: int
    created_at: datetime
    updated_at: datetime

class ProductBase(BaseModel):
    name: str = Field(..., min_length=3, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    price: float = Field(..., ge=0, le=999999.99)
    category_id: str

class ProductCreate(ProductBase):
    status: Literal["active", "inactive", "discontinued"] = "active"

class ProductUpdate(ProductBase):
    status: Literal["active", "inactive", "discontinued"]

class ProductPatch(BaseModel):
    name: Optional[str] = Field(None, min_length=3, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    price: Optional[float] = Field(None, ge=0, le=999999.99)
    status: Optional[Literal["active", "inactive", "discontinued"]] = None
    category_id: Optional[str] = None

class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive", "discontinued"]
    category_name: str
    created_at: datetime
    updated_at: datetime

class ProductListResponse(BaseModel):
    data: List[ProductResponse]
    total: int
    page: int
    page_size: int

class InventoryUpdate(BaseModel):
    quantity_in_stock: int = Field(..., ge=0)
    low_stock_threshold: int = Field(..., ge=0)

class InventoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    product_id: str
    product_name: str
    quantity_in_stock: int
    low_stock_threshold: int
    is_low_stock: bool
    updated_at: datetime