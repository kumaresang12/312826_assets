from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Order schemas
class OrderBase(BaseModel):
    vendor_id: str
    customer_name: str = Field(max_length=100)
    customer_phone: str = Field(max_length=20)
    customer_email: Optional[str] = Field(None, max_length=100)
    delivery_address: str = Field(max_length=500)
    delivery_date: datetime
    event_type: Optional[Literal["corporate", "wedding", "birthday", "conference", "other"]] = None
    guest_count: Optional[int] = Field(None, ge=1)
    items: str
    special_instructions: Optional[str] = None
    total_amount: Decimal = Field(ge=0)
    commission_rate: Optional[Decimal] = Field(None, ge=0, le=100)

class OrderCreate(OrderBase):
    pass

class OrderUpdate(BaseModel):
    customer_name: Optional[str] = Field(None, max_length=100)
    customer_phone: Optional[str] = Field(None, max_length=20)
    customer_email: Optional[str] = Field(None, max_length=100)
    delivery_address: Optional[str] = Field(None, max_length=500)
    delivery_date: Optional[datetime] = None
    event_type: Optional[Literal["corporate", "wedding", "birthday", "conference", "other"]] = None
    guest_count: Optional[int] = Field(None, ge=1)
    items: Optional[str] = None
    special_instructions: Optional[str] = None
    total_amount: Optional[Decimal] = Field(None, ge=0)
    status: Optional[Literal["pending", "confirmed", "preparing", "ready", "in_transit", "delivered", "cancelled"]] = None

class OrderResponse(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    vendor_name: str
    status: Literal["pending", "confirmed", "preparing", "ready", "in_transit", "delivered", "cancelled"]
    commission_amount: Decimal
    created_at: datetime
    updated_at: datetime

# Vendor schemas
class VendorBase(BaseModel):
    name: str = Field(max_length=100)
    segment: Literal["premium_fine_dining", "event_caterers", "niche_specialists", "emerging_premium"]
    contact_person: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    email: str = Field(max_length=100)
    address: str = Field(max_length=500)
    city: str = Field(max_length=50)
    cuisine_types: Optional[str] = None
    capacity: Optional[int] = Field(None, ge=1)
    commission_rate: Decimal = Field(ge=0, le=100)
    specialties: Optional[str] = None
    certifications: Optional[str] = None

class VendorCreate(VendorBase):
    pass

class VendorUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    contact_person: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=50)
    cuisine_types: Optional[str] = None
    capacity: Optional[int] = Field(None, ge=1)
    commission_rate: Optional[Decimal] = Field(None, ge=0, le=100)
    specialties: Optional[str] = None
    certifications: Optional[str] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    rating: Optional[Decimal] = Field(None, ge=0, le=5)

class VendorResponse(VendorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive", "pending"]
    rating: Optional[Decimal] = None
    total_orders: int
    created_at: datetime
    updated_at: datetime

# Delivery schemas
class DeliveryBase(BaseModel):
    order_id: str
    driver_id: str
    vehicle_type: Literal["premium_van", "thermal_bike", "setup_truck", "refrigerated_unit"]
    scheduled_time: datetime
    pickup_location: Optional[str] = Field(None, max_length=500)
    delivery_location: Optional[str] = Field(None, max_length=500)
    special_handling: Optional[str] = None

class DeliveryCreate(DeliveryBase):
    pass

class DeliveryUpdate(BaseModel):
    driver_id: Optional[str] = None
    vehicle_type: Optional[Literal["premium_van", "thermal_bike", "setup_truck", "refrigerated_unit"]] = None
    scheduled_time: Optional[datetime] = None
    pickup_location: Optional[str] = Field(None, max_length=500)
    delivery_location: Optional[str] = Field(None, max_length=500)
    special_handling: Optional[str] = None
    status: Optional[Literal["assigned", "picked_up", "in_transit", "delivered", "failed"]] = None

class DeliveryResponse(DeliveryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    delivery_number: str
    order_number: str
    driver_name: str
    status: Literal["assigned", "picked_up", "in_transit", "delivered", "failed"]
    actual_pickup_time: Optional[datetime] = None
    estimated_arrival: Optional[datetime] = None
    actual_delivery_time: Optional[datetime] = None
    current_location: Optional[dict[str, float]] = None
    current_temperature: Optional[float] = None
    delivery_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Status update schemas
class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "preparing", "ready", "in_transit", "delivered", "cancelled"]

class DeliveryStatusUpdate(BaseModel):
    status: Literal["assigned", "picked_up", "in_transit", "delivered", "failed"]
    location: Optional[dict[str, float]] = None
    temperature: Optional[float] = None
    notes: Optional[str] = None

# Pagination schemas
class PaginatedOrdersResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedVendorsResponse(BaseModel):
    items: List[VendorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedDeliveriesResponse(BaseModel):
    items: List[DeliveryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int