from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Restaurant Schemas
class RestaurantBase(BaseModel):
    name: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    address: str
    city: Literal["indore", "pune", "jaipur", "lucknow", "chandigarh"]
    cuisine_type: Literal["indian", "chinese", "italian", "fast_food", "south_indian", "north_indian"]
    tier: Literal["anchor", "core", "tail"]
    commission_rate: float = Field(ge=8, le=12)

class RestaurantCreate(RestaurantBase):
    hygiene_rating: Optional[int] = Field(default=None, ge=1, le=5)

class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = None
    commission_rate: Optional[float] = Field(default=None, ge=8, le=12)
    is_verified: Optional[bool] = None
    hygiene_rating: Optional[int] = Field(default=None, ge=1, le=5)

class Restaurant(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_verified: bool
    hygiene_rating: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# MenuItem Schemas
class MenuItemBase(BaseModel):
    name: str = Field(max_length=255)
    description: str
    price: float = Field(ge=0)
    category: Literal["appetizers", "mains", "desserts", "beverages", "combos"]

class MenuItemCreate(MenuItemBase):
    restaurant_id: str
    is_available: Optional[bool] = True

class MenuItemUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    price: Optional[float] = Field(default=None, ge=0)
    category: Optional[Literal["appetizers", "mains", "desserts", "beverages", "combos"]] = None
    is_available: Optional[bool] = None

class MenuItem(MenuItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    restaurant_id: str
    is_available: bool
    created_at: datetime
    updated_at: datetime

# User Schemas
class UserBase(BaseModel):
    name: str = Field(max_length=255)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    customer_segment: Literal["student", "young_professional", "family"]
    city: Literal["indore", "pune", "jaipur", "lucknow", "chandigarh"]

class UserCreate(UserBase):
    default_address: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    customer_segment: Optional[Literal["student", "young_professional", "family"]] = None
    city: Optional[Literal["indore", "pune", "jaipur", "lucknow", "chandigarh"]] = None
    default_address: Optional[str] = None
    is_active: Optional[bool] = None

class User(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    default_address: Optional[str] = None
    total_orders: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

# Order Schemas
class OrderBase(BaseModel):
    user_id: str
    restaurant_id: str
    total_amount: float = Field(ge=0)
    delivery_fee: float = Field(ge=0)
    customer_segment: Literal["student", "young_professional", "family"]
    order_type: Literal["immediate", "scheduled"]
    delivery_address: str
    phone: str = Field(max_length=20)

class OrderCreate(OrderBase):
    scheduled_time: Optional[datetime] = None
    notes: Optional[str] = None

class OrderUpdate(BaseModel):
    status: Optional[Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]] = None
    eta_minutes: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = None

class Order(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    status: Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]
    scheduled_time: Optional[datetime] = None
    eta_minutes: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Pagination Response Schemas
class RestaurantListResponse(BaseModel):
    items: list[Restaurant]
    total: int
    page: int
    page_size: int

class MenuItemListResponse(BaseModel):
    items: list[MenuItem]
    total: int
    page: int
    page_size: int

class OrderListResponse(BaseModel):
    items: list[Order]
    total: int
    page: int
    page_size: int

class UserListResponse(BaseModel):
    items: list[User]
    total: int
    page: int
    page_size: int