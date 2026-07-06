from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Product schemas
class ProductBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    price: float = Field(..., ge=0)
    category: str = Field(..., max_length=100)
    sku: Optional[str] = Field(None, max_length=50)
    status: Literal["active", "inactive", "draft"] = "draft"
    seller_id: str
    inventory_quantity: int = Field(default=0, ge=0)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    price: Optional[float] = Field(None, ge=0)
    category: Optional[str] = Field(None, max_length=100)
    sku: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["active", "inactive", "draft"]] = None
    seller_id: Optional[str] = None
    inventory_quantity: Optional[int] = Field(None, ge=0)


class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Seller schemas
class SellerBase(BaseModel):
    business_name: str = Field(..., max_length=255)
    contact_email: str = Field(..., max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=20)
    business_type: Literal["individual", "corporation", "llc", "partnership"]
    tax_id: Optional[str] = Field(None, max_length=50)
    address: Optional[str] = None
    commission_rate: float = Field(default=0.15, ge=0, le=1)
    status: Literal["active", "pending", "suspended"] = "pending"


class SellerCreate(SellerBase):
    pass


class SellerUpdate(BaseModel):
    business_name: Optional[str] = Field(None, max_length=255)
    contact_email: Optional[str] = Field(None, max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=20)
    business_type: Optional[Literal["individual", "corporation", "llc", "partnership"]] = None
    tax_id: Optional[str] = Field(None, max_length=50)
    address: Optional[str] = None
    commission_rate: Optional[float] = Field(None, ge=0, le=1)
    status: Optional[Literal["active", "pending", "suspended"]] = None


class SellerResponse(SellerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    verification_status: Literal["verified", "pending", "rejected"] = "pending"
    created_at: datetime
    updated_at: datetime


# Order item schema
class OrderItemCreate(BaseModel):
    product_id: str
    quantity: int = Field(..., ge=1)
    unit_price: float = Field(..., ge=0)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    product_id: str
    quantity: int
    unit_price: float


# Order schemas
class OrderBase(BaseModel):
    customer_email: str = Field(..., max_length=255)
    customer_name: Optional[str] = Field(None, max_length=255)
    customer_phone: Optional[str] = Field(None, max_length=20)
    shipping_address: Optional[str] = None
    fulfillment_type: Literal["bopis", "ship_from_store", "standard", "express"]
    store_id: Optional[str] = None
    items: List[OrderItemCreate]


class OrderCreate(OrderBase):
    pass


class OrderUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]] = None
    tracking_number: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = None


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_email: str
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    shipping_address: Optional[str] = None
    fulfillment_type: Literal["bopis", "ship_from_store", "standard", "express"]
    store_id: Optional[str] = None
    status: Literal["pending", "confirmed", "shipped", "delivered", "cancelled"] = "pending"
    total_amount: float
    tracking_number: Optional[str] = None
    notes: Optional[str] = None
    items: List[OrderItemResponse]
    created_at: datetime
    updated_at: datetime


# Store schemas
class StoreBase(BaseModel):
    name: str = Field(..., max_length=255)
    address: str
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    phone: Optional[str] = Field(None, max_length=20)
    manager_email: str = Field(..., max_length=255)
    bopis_enabled: bool = True
    ship_from_store_enabled: bool = True
    status: Literal["active", "inactive", "maintenance"] = "active"


class StoreCreate(StoreBase):
    pass


class StoreUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = None
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    phone: Optional[str] = Field(None, max_length=20)
    manager_email: Optional[str] = Field(None, max_length=255)
    bopis_enabled: Optional[bool] = None
    ship_from_store_enabled: Optional[bool] = None
    status: Optional[Literal["active", "inactive", "maintenance"]] = None


class StoreResponse(StoreBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    store_code: str
    created_at: datetime
    updated_at: datetime


# Pagination response schemas
class ProductListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProductResponse]
    total: int
    page: int
    page_size: int


class SellerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SellerResponse]
    total: int
    page: int
    page_size: int


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int


class StoreListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StoreResponse]
    total: int
    page: int
    page_size: int