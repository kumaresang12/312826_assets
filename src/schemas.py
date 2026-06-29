from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Order Item Schemas
class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    menu_item_id: str
    menu_item_name: str
    quantity: int
    unit_price: float
    total_price: float
    notes: Optional[str] = None


# Order Schemas
class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_name: str
    customer_phone: str
    delivery_address: str
    status: Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]
    total_amount: float
    item_count: int
    estimated_delivery_time: datetime
    actual_delivery_time: Optional[datetime] = None
    rider_id: Optional[str] = None
    rider_name: Optional[str] = None
    is_late: bool
    delay_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class OrderDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_name: str
    customer_phone: str
    delivery_address: str
    delivery_latitude: float
    delivery_longitude: float
    status: Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]
    total_amount: float
    subtotal: float
    delivery_fee: float
    tax_amount: float
    discount_amount: float
    payment_method: Literal["upi", "card", "wallet", "cod"]
    payment_status: Literal["pending", "paid", "failed", "refunded"]
    estimated_delivery_time: datetime
    actual_delivery_time: Optional[datetime] = None
    rider_id: Optional[str] = None
    rider_name: Optional[str] = None
    rider_phone: Optional[str] = None
    is_late: bool
    delay_minutes: Optional[int] = None
    compensation_amount: Optional[float] = None
    special_instructions: Optional[str] = None
    items: List[OrderItemResponse]
    created_at: datetime
    updated_at: datetime


class OrderStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]
    cancellation_reason: Optional[str] = None


class AssignRiderRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rider_id: str


# Order List Response
class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Menu Item Schemas
class MenuItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    price: float = Field(..., gt=0)
    category_id: str
    image_url: Optional[str] = Field(None, max_length=500)
    is_available: bool = True
    is_vegetarian: bool = False
    is_bestseller: bool = False
    prep_time_minutes: int = Field(..., ge=1, le=120)


class MenuItemCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    price: float = Field(..., gt=0)
    category_id: str
    image_url: Optional[str] = Field(None, max_length=500)
    is_available: bool = True
    is_vegetarian: bool = False
    is_bestseller: bool = False
    prep_time_minutes: int = Field(..., ge=1, le=120)


class MenuItemUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    price: Optional[float] = Field(None, gt=0)
    category_id: Optional[str] = None
    image_url: Optional[str] = Field(None, max_length=500)
    is_available: Optional[bool] = None
    is_vegetarian: Optional[bool] = None
    is_bestseller: Optional[bool] = None
    prep_time_minutes: Optional[int] = Field(None, ge=1, le=120)


class MenuItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    price: float
    category_id: str
    category_name: str
    image_url: Optional[str] = None
    is_available: bool
    is_vegetarian: bool
    is_bestseller: bool
    prep_time_minutes: int
    created_at: datetime
    updated_at: datetime


class AvailabilityUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_available: bool


class MenuItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MenuItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Category Schemas
class CategoryCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=50)
    display_order: int = Field(0, ge=0)


class CategoryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=50)
    display_order: Optional[int] = Field(None, ge=0)


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    display_order: int
    item_count: int
    created_at: datetime


class CategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CategoryResponse]


# Rider Schemas
class RiderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phone: str
    status: Literal["available", "busy", "offline"]
    current_latitude: Optional[float] = None
    current_longitude: Optional[float] = None
    rating: float
    total_deliveries: int


class RiderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RiderResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_orders: int
    pending_orders: int
    preparing_orders: int
    ready_orders: int
    completed_orders: int
    cancelled_orders: int
    total_revenue: float
    average_delivery_time_minutes: float
    on_time_delivery_rate: float
    orders_with_compensation: int
    total_compensation_amount: float