from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Restaurant schemas
class RestaurantBase(BaseModel):
    name: str = Field(..., max_length=200)
    phone: str = Field(..., max_length=15)
    email: Optional[str] = Field(None, max_length=100)
    address: str = Field(..., max_length=500)
    cuisine_type: str = Field(..., max_length=100)
    tier: Literal["Tier A", "Tier B", "Tier C"]
    commission_rate: Optional[float] = Field(None, ge=0, le=100)
    status: Literal["active", "inactive", "pending"] = "pending"

class RestaurantRequest(RestaurantBase):
    pass

class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    phone: Optional[str] = Field(None, max_length=15)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    cuisine_type: Optional[str] = Field(None, max_length=100)
    tier: Optional[Literal["Tier A", "Tier B", "Tier C"]] = None
    commission_rate: Optional[float] = Field(None, ge=0, le=100)
    status: Optional[Literal["active", "inactive", "pending"]] = None

class RestaurantResponse(RestaurantBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    commission_rate: float
    rating: float
    created_at: datetime
    updated_at: datetime

# Order Item schema
class OrderItem(BaseModel):
    name: str = Field(..., max_length=200)
    quantity: int = Field(..., ge=1)
    price: float = Field(..., ge=0)

# Order schemas
class OrderBase(BaseModel):
    restaurant_id: str
    customer_name: str = Field(..., max_length=100)
    customer_phone: str = Field(..., max_length=15)
    delivery_address: str = Field(..., max_length=500)
    items: List[OrderItem]
    special_instructions: Optional[str] = Field(None, max_length=500)

class OrderRequest(OrderBase):
    pass

class OrderUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]] = None
    delivery_partner_id: Optional[str] = None

class OrderResponse(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    subtotal: float
    delivery_fee: float
    total_amount: float
    status: Literal["pending", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"]
    delivery_partner_id: Optional[str] = None
    estimated_delivery_time: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Delivery Partner schemas
class DeliveryPartnerBase(BaseModel):
    name: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=15)
    email: Optional[str] = Field(None, max_length=100)
    partner_type: Literal["in_house", "gig_worker"]
    hub_id: str
    vehicle_number: Optional[str] = Field(None, max_length=20)
    status: Literal["active", "inactive", "busy"] = "active"

class DeliveryPartnerRequest(DeliveryPartnerBase):
    pass

class DeliveryPartnerUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=15)
    email: Optional[str] = Field(None, max_length=100)
    partner_type: Optional[Literal["in_house", "gig_worker"]] = None
    hub_id: Optional[str] = None
    vehicle_number: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal["active", "inactive", "busy"]] = None

class DeliveryPartnerResponse(DeliveryPartnerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rating: float
    orders_today: int
    created_at: datetime
    updated_at: datetime

# Hub schemas
class HubBase(BaseModel):
    name: str = Field(..., max_length=200)
    city: Literal["bangalore", "mumbai", "delhi_ncr"]
    address: str = Field(..., max_length=500)
    daily_capacity: int = Field(..., ge=100, le=1000)
    area_sqft: Optional[int] = Field(None, ge=1000)
    status: Literal["active", "inactive", "maintenance"] = "active"

class HubRequest(HubBase):
    pass

class HubUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    city: Optional[Literal["bangalore", "mumbai", "delhi_ncr"]] = None
    address: Optional[str] = Field(None, max_length=500)
    daily_capacity: Optional[int] = Field(None, ge=100, le=1000)
    area_sqft: Optional[int] = Field(None, ge=1000)
    status: Optional[Literal["active", "inactive", "maintenance"]] = None

class HubResponse(HubBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    orders_today: int
    utilization_percent: float
    created_at: datetime
    updated_at: datetime