from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Restaurant Schemas
class RestaurantBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    address: str = Field(..., max_length=500)
    phone: str = Field(..., max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    cuisine_type: Literal["american", "italian", "mexican", "chinese", "indian", "thai", "japanese", "mediterranean", "other"]
    commission_rate: float = Field(..., ge=0.15, le=0.18)
    is_open: bool = True
    opening_hours: Optional[str] = Field(None, max_length=200)
    delivery_radius_miles: float = Field(2.0, ge=0.5, le=2.0)


class RestaurantCreate(RestaurantBase):
    pass


class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    address: Optional[str] = Field(None, max_length=500)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    cuisine_type: Optional[Literal["american", "italian", "mexican", "chinese", "indian", "thai", "japanese", "mediterranean", "other"]] = None
    commission_rate: Optional[float] = Field(None, ge=0.15, le=0.18)
    status: Optional[Literal["active", "inactive", "pending"]] = None
    is_open: Optional[bool] = None
    opening_hours: Optional[str] = Field(None, max_length=200)
    delivery_radius_miles: Optional[float] = Field(None, ge=0.5, le=2.0)


class RestaurantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    address: str
    phone: str
    email: Optional[str] = None
    cuisine_type: Literal["american", "italian", "mexican", "chinese", "indian", "thai", "japanese", "mediterranean", "other"]
    commission_rate: float
    status: Literal["active", "inactive", "pending"]
    is_open: bool
    opening_hours: Optional[str] = None
    delivery_radius_miles: float
    rating: Optional[float] = None
    total_orders: int
    created_at: datetime
    updated_at: datetime


class RestaurantListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RestaurantResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# MenuItem Schemas
class MenuItemBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    price: float = Field(..., gt=0)
    category: Literal["appetizer", "main", "dessert", "beverage", "side"]
    is_available: bool = True
    prep_time_minutes: int = Field(15, ge=1, le=120)


class MenuItemCreate(MenuItemBase):
    restaurant_id: str


class MenuItemUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    price: Optional[float] = Field(None, gt=0)
    category: Optional[Literal["appetizer", "main", "dessert", "beverage", "side"]] = None
    is_available: Optional[bool] = None
    prep_time_minutes: Optional[int] = Field(None, ge=1, le=120)


class MenuItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    restaurant_id: str
    restaurant_name: str
    name: str
    description: Optional[str] = None
    price: float
    category: Literal["appetizer", "main", "dessert", "beverage", "side"]
    is_available: bool
    prep_time_minutes: int
    created_at: datetime
    updated_at: datetime


class MenuItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MenuItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Order Item Schemas
class OrderItemInput(BaseModel):
    menu_item_id: str
    quantity: int = Field(..., ge=1, le=20)
    special_instructions: Optional[str] = Field(None, max_length=500)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    menu_item_id: str
    menu_item_name: str
    quantity: int
    unit_price: float
    subtotal: float
    special_instructions: Optional[str] = None


# Order Schemas
class OrderBase(BaseModel):
    customer_name: str = Field(..., max_length=200)
    customer_phone: str = Field(..., max_length=20)
    customer_email: Optional[str] = Field(None, max_length=255)
    delivery_address: str = Field(..., max_length=500)
    delivery_notes: Optional[str] = Field(None, max_length=500)


class OrderCreate(OrderBase):
    restaurant_id: str
    items: List[OrderItemInput] = Field(..., min_length=1)


class OrderUpdate(BaseModel):
    customer_name: Optional[str] = Field(None, max_length=200)
    customer_phone: Optional[str] = Field(None, max_length=20)
    customer_email: Optional[str] = Field(None, max_length=255)
    delivery_address: Optional[str] = Field(None, max_length=500)
    delivery_notes: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]] = None


class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    restaurant_id: str
    restaurant_name: str
    customer_name: str
    customer_phone: str
    customer_email: Optional[str] = None
    delivery_address: str
    delivery_notes: Optional[str] = None
    status: Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]
    items: List[OrderItemResponse]
    subtotal: float
    delivery_fee: float
    platform_fee: float
    commission_amount: float
    total_amount: float
    restaurant_payout: float
    estimated_delivery_minutes: int
    created_at: datetime
    updated_at: datetime


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_orders: int
    pending_orders: int
    completed_orders: int
    cancelled_orders: int
    total_revenue: float
    total_commission: float
    average_order_value: float
    active_restaurants: int
    on_time_delivery_rate: float