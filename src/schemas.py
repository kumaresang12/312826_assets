from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Address schemas
class AddressBase(BaseModel):
    street: str = Field(max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)
    postal_code: str = Field(max_length=20)
    country: str = Field(max_length=100)


class AddressOptional(BaseModel):
    street: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)


# Product schemas
class ProductBase(BaseModel):
    sku: str = Field(max_length=50)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, max_length=100)
    price: float = Field(ge=0)
    status: Literal["ACTIVE", "INACTIVE", "OUT_OF_STOCK"] = "ACTIVE"


class ProductCreate(BaseModel):
    sku: str = Field(max_length=50)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, max_length=100)
    price: float = Field(ge=0)
    status: Literal["ACTIVE", "INACTIVE", "OUT_OF_STOCK"] = "ACTIVE"


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, max_length=100)
    price: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["ACTIVE", "INACTIVE", "OUT_OF_STOCK"]] = None


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sku: str
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    price: float
    status: Literal["ACTIVE", "INACTIVE", "OUT_OF_STOCK"]
    available_quantity: int
    created_at: datetime
    updated_at: datetime


class ProductListResponse(BaseModel):
    items: List[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Order Item schemas
class OrderItemCreate(BaseModel):
    product_id: str
    quantity: int = Field(ge=1)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_id: str
    product_id: str
    sku: str
    product_name: str
    quantity: int
    unit_price: float
    discount_amount: float
    tax_amount: float
    line_total: float
    fulfillment_location: Optional[str] = None
    created_at: datetime


class OrderItemsListResponse(BaseModel):
    items: List[OrderItemResponse]


# Order schemas
class OrderCreate(BaseModel):
    customer_email: str = Field(max_length=255)
    customer_name: Optional[str] = Field(default=None, max_length=200)
    shipping_address: AddressBase
    billing_address: Optional[AddressBase] = None
    items: Optional[List[OrderItemCreate]] = None


class OrderUpdate(BaseModel):
    status: Optional[Literal[
        "CART_ACTIVE", "CHECKOUT_INITIATED", "ORDER_CONFIRMED",
        "READY_FOR_FULFILLMENT", "SYNCED_TO_ERP", "FULFILLMENT_IN_PROGRESS",
        "SHIPPED", "CANCELLED"
    ]] = None
    shipping_address: Optional[AddressOptional] = None


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_email: str
    customer_name: Optional[str] = None
    status: Literal[
        "CART_ACTIVE", "CHECKOUT_INITIATED", "ORDER_CONFIRMED",
        "READY_FOR_FULFILLMENT", "SYNCED_TO_ERP", "FULFILLMENT_IN_PROGRESS",
        "SHIPPED", "CANCELLED"
    ]
    subtotal: float
    tax_total: float
    shipping_total: float
    discount_total: float
    grand_total: float
    shipping_address: dict[str, Any]
    billing_address: Optional[dict[str, Any]] = None
    items_count: int
    order_date: datetime
    cancellation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OrderListResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CancelOrderRequest(BaseModel):
    cancellation_reason: str = Field(max_length=500)


# Inventory schemas
class InventoryUpdate(BaseModel):
    total_quantity: Optional[int] = Field(default=None, ge=0)
    safety_stock: Optional[int] = Field(default=None, ge=0)
    reorder_point: Optional[int] = Field(default=None, ge=0)


class InventoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    product_id: str
    sku: str
    product_name: str
    location: str
    total_quantity: int
    reserved_quantity: int
    available_quantity: int
    safety_stock: int
    reorder_point: int
    is_low_stock: bool
    last_sync_at: Optional[datetime] = None
    updated_at: datetime


class InventoryListResponse(BaseModel):
    items: List[InventoryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ATP schemas
class ATPCheckItem(BaseModel):
    sku: str = Field(max_length=50)
    quantity: int = Field(ge=1)


class ATPCheckRequest(BaseModel):
    items: List[ATPCheckItem]


class ATPCheckResultItem(BaseModel):
    sku: str
    requested_quantity: int
    available_quantity: int
    is_available: bool


class ATPCheckResponse(BaseModel):
    available: bool
    items: List[ATPCheckResultItem]


# Reservation schemas
class ReservationCreate(BaseModel):
    order_id: str
    sku: str = Field(max_length=50)
    quantity: int = Field(ge=1)
    reservation_type: Literal["SOFT", "HARD"] = "SOFT"


class ReservationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_id: str
    sku: str
    quantity: int
    status: Literal["SOFT", "HARD", "RELEASED", "EXPIRED"]
    expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ReservationListResponse(BaseModel):
    items: List[ReservationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class DashboardStats(BaseModel):
    total_orders: int
    orders_today: int
    pending_fulfillment: int
    total_revenue: float
    revenue_today: float
    low_stock_items: int
    active_reservations: int
    orders_by_status: dict[str, int]
    recent_orders: List[OrderResponse]