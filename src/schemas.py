from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# TimeSlot Schemas
class TimeSlotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    slot_time: datetime
    date: date
    capacity: int
    booked_count: int
    availability_percentage: float
    is_surge_pricing: bool
    surge_multiplier: float
    cluster_id: Optional[str] = None
    status: Literal["available", "limited", "full"]
    created_at: datetime
    updated_at: datetime


# Restaurant Schemas
class RestaurantBase(BaseModel):
    name: str = Field(max_length=200)
    cuisine_type: Literal["indian", "chinese", "italian", "mexican", "american", "thai", "japanese", "other"]
    address: str = Field(max_length=500)
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    prep_time_minutes: int = Field(ge=5, le=60)
    commission_rate: Optional[float] = Field(default=15.0, ge=0, le=100)
    cluster_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "pending"]] = "pending"


class RestaurantCreate(RestaurantBase):
    pass


class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    cuisine_type: Optional[Literal["indian", "chinese", "italian", "mexican", "american", "thai", "japanese", "other"]] = None
    address: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    prep_time_minutes: Optional[int] = Field(default=None, ge=5, le=60)
    commission_rate: Optional[float] = Field(default=None, ge=0, le=100)
    cluster_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    rating: Optional[float] = Field(default=None, ge=0, le=5)


class RestaurantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    cuisine_type: Literal["indian", "chinese", "italian", "mexican", "american", "thai", "japanese", "other"]
    address: str
    phone: str
    email: Optional[str] = None
    prep_time_minutes: int
    commission_rate: float
    cluster_id: Optional[str] = None
    status: Literal["active", "inactive", "pending"]
    rating: float
    total_orders: int
    created_at: datetime
    updated_at: datetime


# MenuItem Schemas
class MenuItemBase(BaseModel):
    restaurant_id: str
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: float = Field(ge=0)
    category: Literal["starter", "main", "dessert", "beverage", "side"]
    is_vegetarian: Optional[bool] = False
    is_available: Optional[bool] = True
    prep_time_minutes: Optional[int] = Field(default=None, ge=1, le=60)


class MenuItemCreate(MenuItemBase):
    pass


class MenuItemUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    price: Optional[float] = Field(default=None, ge=0)
    category: Optional[Literal["starter", "main", "dessert", "beverage", "side"]] = None
    is_vegetarian: Optional[bool] = None
    is_available: Optional[bool] = None
    prep_time_minutes: Optional[int] = Field(default=None, ge=1, le=60)


class MenuItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    restaurant_id: str
    restaurant_name: str
    name: str
    description: Optional[str] = None
    price: float
    category: Literal["starter", "main", "dessert", "beverage", "side"]
    is_vegetarian: bool
    is_available: bool
    prep_time_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# Order Item Schemas
class OrderItemCreate(BaseModel):
    menu_item_id: str
    quantity: int = Field(ge=1, le=10)
    special_instructions: Optional[str] = Field(default=None, max_length=500)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    menu_item_id: str
    menu_item_name: str
    quantity: int
    unit_price: float
    total_price: float
    special_instructions: Optional[str] = None


# Order Schemas
class OrderCreate(BaseModel):
    customer_name: str = Field(max_length=200)
    customer_email: str = Field(max_length=255)
    customer_phone: Optional[str] = Field(default=None, max_length=20)
    delivery_address: str = Field(max_length=500)
    time_slot_id: str
    subscription_id: Optional[str] = None
    cluster_id: Optional[str] = None
    items: List[OrderItemCreate]
    payment_method: Optional[Literal["card", "upi", "wallet", "corporate_account"]] = "card"
    special_instructions: Optional[str] = Field(default=None, max_length=1000)


class OrderUpdate(BaseModel):
    status: Optional[Literal["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"]] = None
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    special_instructions: Optional[str] = Field(default=None, max_length=1000)


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_name: str
    customer_email: str
    customer_phone: Optional[str] = None
    delivery_address: str
    time_slot_id: str
    time_slot_time: datetime
    subscription_id: Optional[str] = None
    cluster_id: Optional[str] = None
    items: List[OrderItemResponse]
    subtotal: float
    delivery_fee: float
    discount: float
    total_amount: float
    payment_method: Literal["card", "upi", "wallet", "corporate_account"]
    payment_status: Literal["pending", "completed", "failed", "refunded"]
    status: Literal["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"]
    special_instructions: Optional[str] = None
    estimated_delivery_time: datetime
    actual_delivery_time: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Subscription Schemas
class SubscriptionBase(BaseModel):
    customer_name: str = Field(max_length=200)
    customer_email: str = Field(max_length=255)
    customer_phone: Optional[str] = Field(default=None, max_length=20)
    plan_type: Literal["office_pass", "premium_pass", "corporate_pass"]
    corporate_name: Optional[str] = Field(default=None, max_length=200)
    cluster_id: Optional[str] = None


class SubscriptionCreate(SubscriptionBase):
    pass


class SubscriptionUpdate(BaseModel):
    plan_type: Optional[Literal["office_pass", "premium_pass", "corporate_pass"]] = None
    status: Optional[Literal["active", "expired", "cancelled", "pending"]] = None
    auto_renew: Optional[bool] = None


class SubscriptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_name: str
    customer_email: str
    customer_phone: Optional[str] = None
    plan_type: Literal["office_pass", "premium_pass", "corporate_pass"]
    plan_price: float
    corporate_name: Optional[str] = None
    cluster_id: Optional[str] = None
    status: Literal["active", "expired", "cancelled", "pending"]
    start_date: date
    end_date: date
    auto_renew: bool
    total_orders: int
    total_savings: float
    created_at: datetime
    updated_at: datetime


# OfficeCluster Schemas
class OfficeClusterBase(BaseModel):
    name: str = Field(max_length=200)
    address: str = Field(max_length=500)
    delivery_zone: str = Field(max_length=100)
    total_employees: Optional[int] = Field(default=0, ge=0)
    contact_person: Optional[str] = Field(default=None, max_length=200)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=20)
    has_lobby_delivery: Optional[bool] = False
    has_digital_locker: Optional[bool] = False
    status: Optional[Literal["active", "inactive"]] = "active"


class OfficeClusterCreate(OfficeClusterBase):
    pass


class OfficeClusterUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    address: Optional[str] = Field(default=None, max_length=500)
    delivery_zone: Optional[str] = Field(default=None, max_length=100)
    total_employees: Optional[int] = Field(default=None, ge=0)
    contact_person: Optional[str] = Field(default=None, max_length=200)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=20)
    has_lobby_delivery: Optional[bool] = None
    has_digital_locker: Optional[bool] = None
    status: Optional[Literal["active", "inactive"]] = None


class OfficeClusterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    address: str
    delivery_zone: str
    total_employees: int
    contact_person: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    has_lobby_delivery: bool
    has_digital_locker: bool
    status: Literal["active", "inactive"]
    active_subscriptions: int
    total_orders_today: int
    created_at: datetime
    updated_at: datetime


# Dashboard Schemas
class OrdersByStatus(BaseModel):
    pending: int = 0
    confirmed: int = 0
    preparing: int = 0
    ready: int = 0
    out_for_delivery: int = 0
    delivered: int = 0
    cancelled: int = 0


class TopRestaurant(BaseModel):
    id: str
    name: str
    total_orders: int
    revenue: float


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_orders_today: int
    total_revenue_today: float
    active_subscriptions: int
    on_time_delivery_rate: float
    average_delivery_time_minutes: float
    active_restaurants: int
    active_clusters: int
    subscription_conversion_rate: float
    orders_by_status: OrdersByStatus
    top_restaurants: List[TopRestaurant]


# List Response Schemas
class TimeSlotListResponse(BaseModel):
    items: List[TimeSlotResponse]
    total: int


class RestaurantListResponse(BaseModel):
    items: List[RestaurantResponse]
    total: int
    page: int
    page_size: int


class MenuItemListResponse(BaseModel):
    items: List[MenuItemResponse]
    total: int
    page: int
    page_size: int


class OrderListResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int


class SubscriptionListResponse(BaseModel):
    items: List[SubscriptionResponse]
    total: int
    page: int
    page_size: int


class OfficeClusterListResponse(BaseModel):
    items: List[OfficeClusterResponse]
    total: int
    page: int
    page_size: int