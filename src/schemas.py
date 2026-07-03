from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Pagination Meta
class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_count: int
    total_pages: int

# Category schemas
class CategoryBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = None
    parent_id: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    parent_id: Optional[str] = None

class Category(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Product schemas
class ProductBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    sku: str = Field(..., max_length=100)
    price: Decimal = Field(..., ge=0)
    category_id: str
    status: Literal['active', 'inactive', 'draft']
    weight: Optional[Decimal] = Field(None, ge=0)
    dimensions: Optional[str] = Field(None, max_length=100)
    image_url: Optional[str] = None

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    price: Optional[Decimal] = Field(None, ge=0)
    category_id: Optional[str] = None
    status: Optional[Literal['active', 'inactive', 'draft']] = None
    weight: Optional[Decimal] = Field(None, ge=0)
    dimensions: Optional[str] = Field(None, max_length=100)
    image_url: Optional[str] = None

class Product(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    shopify_product_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Warehouse schemas
class WarehouseBase(BaseModel):
    name: str = Field(..., max_length=100)
    code: str = Field(..., max_length=10)
    address: Optional[str] = None
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    is_active: Optional[bool] = True

class WarehouseCreate(WarehouseBase):
    pass

class WarehouseUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = None
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    is_active: Optional[bool] = None

class Warehouse(WarehouseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Inventory schemas
class InventoryBase(BaseModel):
    product_id: str
    warehouse_id: str
    quantity: int = Field(..., ge=0)
    reserved_quantity: int = Field(0, ge=0)
    low_stock_threshold: int = Field(0, ge=0)

class InventoryUpdate(BaseModel):
    quantity: int = Field(..., ge=0)
    low_stock_threshold: Optional[int] = Field(None, ge=0)

class Inventory(InventoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    available_quantity: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime

# Sync Status
class SyncStatus(BaseModel):
    last_sync: Optional[datetime] = None
    sync_status: Literal['idle', 'running', 'error']
    next_scheduled_sync: datetime
    products_synced: int = Field(..., ge=0)
    errors_count: int = Field(..., ge=0)
    last_error: Optional[str] = None