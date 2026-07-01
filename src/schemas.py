from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Restaurant Schemas
class RestaurantBase(BaseModel):
    name: str = Field(max_length=200)
    cuisine: Literal["american", "italian", "mexican", "asian", "indian", "mediterranean", "salads", "sandwiches"]
    address: str = Field(max_length=500)
    phone: str = Field(max_length=20)
    price_range: Literal["$", "$$", "$$$"]


class RestaurantCreate(RestaurantBase):
    avg_delivery_time_minutes: int = Field(default=18, ge=5, le=60)
    temperature_guaranteed: bool = True
    is_active: bool = True


class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    cuisine: Optional[Literal["american", "italian", "mexican", "asian", "indian", "mediterranean", "salads", "sandwiches"]] = None
    address: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=20)
    price_range: Optional[Literal["$", "$$", "$$$"]] = None
    avg_delivery_time_minutes: Optional[int] = Field(default=None, ge=5, le=60)
    temperature_guaranteed: Optional[bool] = None
    is_active: Optional[bool] = None
    rating: Optional[float] = Field(default=None, ge=0, le=5)


class RestaurantResponse(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rating: float
    avg_delivery_time_minutes: int
    temperature_guaranteed: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime


# MenuItem Schemas
class MenuItemBase(BaseModel):
    name: str = Field(max_length=200)
    price: float = Field(gt=0)
    category: str = Field(max_length=100)


class MenuItemCreate(MenuItemBase):
    description: Optional[str] = Field(default=None, max_length=1000)
    calories: Optional[int] = Field(default=None, ge=0)
    is_vegetarian: bool = False
    is_vegan: bool = False
    is_gluten_free: bool = False
    is_available: bool = True


class MenuItemUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: Optional[float] = Field(default=None, gt=0)
    category: Optional[str] = Field(default=None, max_length=100)
    calories: Optional[int] = Field(default=None, ge=0)
    is_vegetarian: Optional[bool] = None
    is_vegan: Optional[bool] = None
    is_gluten_free: Optional[bool] = None
    is_available: Optional[bool] = None


class MenuItemResponse(MenuItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    restaurant_id: str
    description: Optional[str] = None
    calories: Optional[int] = None
    is_vegetarian: bool
    is_vegan: bool
    is_gluten_free: bool
    is_available: bool
    created_at: datetime
    updated_at: datetime


# Order Item Schemas
class OrderItemCreate(BaseModel):
    menu_item_id: str
    quantity: int = Field(ge=1)
    notes: Optional[str] = Field(default=None, max_length=200)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    menu_item_id: str
    menu_item_name: str
    quantity: int
    unit_price: float
    notes: Optional[str] = None


# Order Schemas
class OrderCreate(BaseModel):
    restaurant_id: str
    customer_name: str = Field(max_length=200)
    customer_email: str = Field(max_length=200)
    customer_phone: str = Field(max_length=20)
    delivery_address: str = Field(max_length=500)
    special_instructions: Optional[str] = Field(default=None, max_length=500)
    items: List[OrderItemCreate] = Field(min_length=1)


class OrderUpdate(BaseModel):
    special_instructions: Optional[str] = Field(default=None, max_length=500)
    driver_id: Optional[str] = None


class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    restaurant_id: str
    restaurant_name: str
    driver_id: Optional[str] = None
    driver_name: Optional[str] = None
    customer_name: str
    customer_email: str
    customer_phone: str
    delivery_address: str
    special_instructions: Optional[str] = None
    status: Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]
    items: List[OrderItemResponse]
    subtotal: float
    delivery_fee: float
    total_amount: float
    estimated_delivery_time: datetime
    actual_delivery_time: Optional[datetime] = None
    delivery_time_minutes: Optional[int] = None
    is_late: bool
    created_at: datetime
    updated_at: datetime


# Driver Schemas
class DriverBase(BaseModel):
    name: str = Field(max_length=200)
    phone: str = Field(max_length=20)
    zone: Literal["nyc_midtown", "sf_soma", "la_downtown", "chicago_loop"]


class DriverCreate(DriverBase):
    email: Optional[str] = Field(default=None, max_length=200)
    vehicle_type: Literal["bicycle", "scooter", "car"] = "bicycle"


class DriverUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=200)
    zone: Optional[Literal["nyc_midtown", "sf_soma", "la_downtown", "chicago_loop"]] = None
    vehicle_type: Optional[Literal["bicycle", "scooter", "car"]] = None
    status: Optional[Literal["available", "on_delivery", "offline"]] = None


class DriverStatusUpdate(BaseModel):
    status: Literal["available", "on_delivery", "offline"]


class DriverResponse(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: Optional[str] = None
    vehicle_type: Literal["bicycle", "scooter", "car"]
    status: Literal["available", "on_delivery", "offline"]
    on_time_rate: float
    deliveries_today: int
    total_deliveries: int
    created_at: datetime
    updated_at: datetime


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_orders_today: int
    orders_pending: int
    orders_in_progress: int
    orders_delivered: int
    on_time_rate: float
    avg_delivery_time_minutes: float
    active_drivers: int
    total_revenue_today: float
    late_orders_today: int


# Paginated Response Schemas
class PaginatedRestaurantResponse(BaseModel):
    items: List[RestaurantResponse]
    total: int
    page: int
    page_size: int


class PaginatedMenuItemResponse(BaseModel):
    items: List[MenuItemResponse]
    total: int
    page: int
    page_size: int


class PaginatedOrderResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int


class PaginatedDriverResponse(BaseModel):
    items: List[DriverResponse]
    total: int
    page: int
    page_size: int