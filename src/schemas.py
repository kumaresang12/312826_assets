from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Restaurant Schemas
class RestaurantBase(BaseModel):
    name: str = Field(max_length=200)
    cuisine_type: str = Field(max_length=100)
    address: str = Field(max_length=500)
    phone: str = Field(max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    is_lunch_express: bool = False
    avg_prep_time: Optional[int] = Field(default=None, ge=1, le=60)
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    commission_rate: Optional[float] = Field(default=None, ge=0, le=100)


class RestaurantCreate(RestaurantBase):
    pass


class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    cuisine_type: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    is_lunch_express: Optional[bool] = None
    avg_prep_time: Optional[int] = Field(default=None, ge=1, le=60)
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    commission_rate: Optional[float] = Field(default=None, ge=0, le=100)


class RestaurantResponse(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# MenuItem Schemas
class MenuItemBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    price: float = Field(ge=0)
    prep_time_minutes: int = Field(ge=1, le=60)
    category: Optional[Literal["executive_power", "budget", "group", "wellness"]] = None
    calories: Optional[int] = Field(default=None, ge=0)
    protein_grams: Optional[int] = Field(default=None, ge=0)
    allergens: Optional[str] = Field(default=None, max_length=300)
    is_available: bool = True


class MenuItemCreate(MenuItemBase):
    restaurant_id: str


class MenuItemUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    price: Optional[float] = Field(default=None, ge=0)
    prep_time_minutes: Optional[int] = Field(default=None, ge=1, le=60)
    category: Optional[Literal["executive_power", "budget", "group", "wellness"]] = None
    calories: Optional[int] = Field(default=None, ge=0)
    protein_grams: Optional[int] = Field(default=None, ge=0)
    allergens: Optional[str] = Field(default=None, max_length=300)
    is_available: Optional[bool] = None


class MenuItemResponse(MenuItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    restaurant_id: str
    restaurant_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Order Item Schemas
class OrderItemCreate(BaseModel):
    menu_item_id: str
    quantity: int = Field(ge=1)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    menu_item_id: str
    menu_item_name: Optional[str] = None
    quantity: int
    unit_price: float
    subtotal: float


# Order Schemas
class OrderBase(BaseModel):
    customer_name: str = Field(max_length=200)
    customer_phone: str = Field(max_length=20)
    customer_email: Optional[str] = Field(default=None, max_length=255)
    delivery_address: str = Field(max_length=500)
    requested_delivery_time: Optional[datetime] = None
    special_instructions: Optional[str] = Field(default=None, max_length=500)
    is_premium_delivery: bool = False


class OrderCreate(OrderBase):
    restaurant_id: str
    items: List[OrderItemCreate] = Field(min_length=1)


class OrderUpdate(BaseModel):
    customer_name: Optional[str] = Field(default=None, max_length=200)
    customer_phone: Optional[str] = Field(default=None, max_length=20)
    customer_email: Optional[str] = Field(default=None, max_length=255)
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    requested_delivery_time: Optional[datetime] = None
    special_instructions: Optional[str] = Field(default=None, max_length=500)
    is_premium_delivery: Optional[bool] = None
    status: Optional[Literal["pending", "confirmed", "preparing", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled"]] = None


class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "preparing", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled"]


class OrderResponse(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    restaurant_id: str
    restaurant_name: Optional[str] = None
    status: Literal["pending", "confirmed", "preparing", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled"]
    subtotal: float
    delivery_fee: float
    service_fee: float
    total_amount: float
    items: List[OrderItemResponse] = []
    created_at: datetime
    updated_at: datetime


# Rider Schemas
class RiderBase(BaseModel):
    name: str = Field(max_length=200)
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    zone: Literal["nyc_midtown", "sf_soma", "la_downtown", "chicago_loop"]
    is_lunch_fleet: bool = True
    hourly_rate: Optional[float] = Field(default=None, ge=0)


class RiderCreate(RiderBase):
    pass


class RiderUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    zone: Optional[Literal["nyc_midtown", "sf_soma", "la_downtown", "chicago_loop"]] = None
    is_lunch_fleet: Optional[bool] = None
    hourly_rate: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["available", "on_delivery", "offline", "on_break"]] = None


class RiderStatusUpdate(BaseModel):
    status: Literal["available", "on_delivery", "offline", "on_break"]


class RiderResponse(RiderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["available", "on_delivery", "offline", "on_break"]
    rating: float
    total_deliveries: int
    on_time_rate: float
    created_at: datetime
    updated_at: datetime


# Delivery Schemas
class DeliveryBase(BaseModel):
    estimated_delivery_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class DeliveryCreate(DeliveryBase):
    order_id: str
    rider_id: str


class DeliveryUpdate(BaseModel):
    rider_id: Optional[str] = None
    estimated_delivery_time: Optional[datetime] = None
    actual_delivery_time: Optional[datetime] = None
    current_temperature: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["assigned", "picked_up", "in_transit", "delivered", "failed"]] = None


class DeliveryStatusUpdate(BaseModel):
    status: Literal["assigned", "picked_up", "in_transit", "delivered", "failed"]
    current_temperature: Optional[float] = None


class DeliveryResponse(DeliveryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    delivery_number: str
    order_id: str
    order_number: Optional[str] = None
    rider_id: str
    rider_name: Optional[str] = None
    status: Literal["assigned", "picked_up", "in_transit", "delivered", "failed"]
    actual_delivery_time: Optional[datetime] = None
    current_temperature: Optional[float] = None
    is_on_time: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class PaginatedRestaurantResponse(BaseModel):
    items: List[RestaurantResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMenuItemResponse(BaseModel):
    items: List[MenuItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedOrderResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedRiderResponse(BaseModel):
    items: List[RiderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDeliveryResponse(BaseModel):
    items: List[DeliveryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int