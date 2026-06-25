from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Restaurant Schemas
class RestaurantBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    address: str = Field(max_length=500)
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    cuisine_type: str = Field(max_length=100)
    fssai_license_number: Optional[str] = Field(default=None, max_length=50)
    commission_rate: float = Field(ge=0, le=100)
    average_prep_time_minutes: int = Field(default=30, ge=5, le=120)
    is_featured: bool = False
    status: Literal["active", "inactive", "pending"] = "pending"


class RestaurantCreate(RestaurantBase):
    pass


class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    address: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    cuisine_type: Optional[str] = Field(default=None, max_length=100)
    fssai_license_number: Optional[str] = Field(default=None, max_length=50)
    commission_rate: Optional[float] = Field(default=None, ge=0, le=100)
    average_prep_time_minutes: Optional[int] = Field(default=None, ge=5, le=120)
    is_featured: Optional[bool] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None


class RestaurantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    address: str
    phone: str
    email: Optional[str] = None
    cuisine_type: str
    fssai_license_number: Optional[str] = None
    commission_rate: float
    rating: Optional[float] = None
    total_orders: int
    average_prep_time_minutes: int
    is_featured: bool
    status: Literal["active", "inactive", "pending"]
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
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: float = Field(gt=0)
    category: str = Field(max_length=100)
    is_vegetarian: bool = False
    is_available: bool = True
    prep_time_minutes: int = Field(default=15, ge=1, le=120)


class MenuItemCreate(MenuItemBase):
    restaurant_id: str


class MenuItemUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: Optional[float] = Field(default=None, gt=0)
    category: Optional[str] = Field(default=None, max_length=100)
    is_vegetarian: Optional[bool] = None
    is_available: Optional[bool] = None
    prep_time_minutes: Optional[int] = Field(default=None, ge=1, le=120)


class MenuItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    restaurant_id: str
    restaurant_name: str
    name: str
    description: Optional[str] = None
    price: float
    category: str
    is_vegetarian: bool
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


# Order Schemas
class OrderItemInput(BaseModel):
    menu_item_id: str
    quantity: int = Field(ge=1, le=50)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    menu_item_id: str
    menu_item_name: str
    quantity: int
    unit_price: float
    subtotal: float


class OrderCreate(BaseModel):
    restaurant_id: str
    customer_name: str = Field(max_length=200)
    customer_phone: str = Field(max_length=20)
    customer_email: Optional[str] = Field(default=None, max_length=255)
    delivery_address: str = Field(max_length=500)
    delivery_instructions: Optional[str] = Field(default=None, max_length=500)
    items: List[OrderItemInput] = Field(min_length=1)
    payment_method: Literal["card", "upi", "wallet", "cod"]


class OrderUpdate(BaseModel):
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    delivery_instructions: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]] = None
    payment_status: Optional[Literal["pending", "paid", "failed", "refunded"]] = None


class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]


class OrderPartnerAssign(BaseModel):
    delivery_partner_id: str


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    restaurant_id: str
    restaurant_name: str
    delivery_partner_id: Optional[str] = None
    delivery_partner_name: Optional[str] = None
    customer_name: str
    customer_phone: str
    customer_email: Optional[str] = None
    delivery_address: str
    delivery_instructions: Optional[str] = None
    items: List[OrderItemResponse]
    subtotal: float
    delivery_fee: float
    taxes: float
    total_amount: float
    payment_method: Literal["card", "upi", "wallet", "cod"]
    payment_status: Literal["pending", "paid", "failed", "refunded"]
    status: Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]
    estimated_delivery_time: Optional[datetime] = None
    actual_delivery_time: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# DeliveryPartner Schemas
class DeliveryPartnerBase(BaseModel):
    name: str = Field(max_length=200)
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    vehicle_type: Literal["bicycle", "motorcycle", "scooter"]
    vehicle_number: str = Field(max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Literal["available", "on_delivery", "offline"] = "offline"


class DeliveryPartnerCreate(DeliveryPartnerBase):
    pass


class DeliveryPartnerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    vehicle_type: Optional[Literal["bicycle", "motorcycle", "scooter"]] = None
    vehicle_number: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["available", "on_delivery", "offline"]] = None


class DeliveryPartnerStatusUpdate(BaseModel):
    status: Literal["available", "on_delivery", "offline"]


class DeliveryPartnerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phone: str
    email: Optional[str] = None
    vehicle_type: Literal["bicycle", "motorcycle", "scooter"]
    vehicle_number: str
    license_number: Optional[str] = None
    status: Literal["available", "on_delivery", "offline"]
    rating: Optional[float] = None
    total_deliveries: int
    created_at: datetime
    updated_at: datetime


class DeliveryPartnerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeliveryPartnerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_orders: int
    total_revenue: float
    active_restaurants: int
    active_delivery_partners: int
    pending_orders: int
    orders_in_progress: int
    delivered_today: int
    average_delivery_time_minutes: Optional[float] = None
    on_time_delivery_rate: Optional[float] = None