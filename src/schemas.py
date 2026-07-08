from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Health Check Schema
class HealthResponse(BaseModel):
    status: str

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Restaurant Schemas
class RestaurantBase(BaseModel):
    name: str = Field(max_length=200)
    address: str = Field(max_length=500)
    city: str = Field(max_length=100)
    cuisine_type: Literal["north_indian", "south_indian", "chinese", "italian", "continental", "street_food", "desserts", "beverages"]
    phone: str = Field(max_length=15)
    owner_name: str = Field(max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    opening_hours: Optional[str] = Field(None, max_length=100)
    delivery_fee: Optional[Decimal] = Field(None, ge=0)
    min_order_amount: Optional[Decimal] = Field(None, ge=0)
    estimated_delivery_time: Optional[int] = Field(None, ge=15, le=120)

class RestaurantRequest(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)

class RestaurantResponse(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rating: Decimal = Field(ge=0, le=5)
    total_orders: int = Field(ge=0)
    is_active: bool
    created_at: datetime
    updated_at: datetime

# Order Schemas
class OrderBase(BaseModel):
    restaurant_id: str
    customer_name: str = Field(max_length=100)
    customer_phone: str = Field(max_length=15)
    delivery_address: str = Field(max_length=500)
    items: str = Field(max_length=2000)
    special_instructions: Optional[str] = Field(None, max_length=500)
    payment_method: Literal["cod", "upi", "card"] = "cod"

class OrderRequest(OrderBase):
    model_config = ConfigDict(from_attributes=True)

class OrderStatusRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]
    delivery_partner_id: Optional[str] = None

class OrderResponse(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str = Field(max_length=20)
    restaurant_name: str = Field(max_length=200)
    total_amount: Decimal = Field(ge=0)
    delivery_fee: Decimal = Field(ge=0)
    status: Literal["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"] = "pending"
    delivery_partner_id: Optional[str] = None
    delivery_partner_name: Optional[str] = Field(None, max_length=100)
    estimated_delivery_time: datetime
    created_at: datetime
    updated_at: datetime

# Delivery Partner Schemas
class DeliveryPartnerBase(BaseModel):
    name: str = Field(max_length=100)
    phone: str = Field(max_length=15)
    vehicle_type: Literal["bike", "scooter", "cycle"]
    vehicle_number: Optional[str] = Field(None, max_length=20)
    city: str = Field(max_length=100)
    current_latitude: Optional[Decimal] = None
    current_longitude: Optional[Decimal] = None

class DeliveryPartnerRequest(DeliveryPartnerBase):
    model_config = ConfigDict(from_attributes=True)

class DeliveryPartnerResponse(DeliveryPartnerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["available", "busy", "offline"]
    rating: Decimal = Field(ge=0, le=5)
    total_deliveries: int = Field(ge=0)
    is_active: bool
    created_at: datetime
    updated_at: datetime

# Analytics Schemas
class TopCuisineItem(BaseModel):
    cuisine: str
    order_count: int = Field(ge=0)

class AnalyticsResponse(BaseModel):
    total_orders: int = Field(ge=0)
    total_revenue: Decimal = Field(ge=0)
    active_restaurants: int = Field(ge=0)
    active_delivery_partners: int = Field(ge=0)
    average_delivery_time: Decimal = Field(ge=0)
    order_completion_rate: Decimal = Field(ge=0, le=100)
    top_cuisines: List[TopCuisineItem]

# Pagination Response Schemas
class RestaurantListResponse(BaseModel):
    items: List[RestaurantResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class OrderListResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class DeliveryPartnerListResponse(BaseModel):
    items: List[DeliveryPartnerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int