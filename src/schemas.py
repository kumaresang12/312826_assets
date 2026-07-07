from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Shipment Schemas
class ShipmentBase(BaseModel):
    origin_address: str = Field(..., max_length=500)
    destination_address: str = Field(..., max_length=500)
    pickup_date: date
    delivery_date: date
    weight: Decimal = Field(..., gt=0)
    volume: Decimal = Field(..., gt=0)
    carrier_id: Optional[str] = None
    commodity: Optional[str] = Field(None, max_length=200)
    special_instructions: Optional[str] = Field(None, max_length=1000)

class ShipmentRequest(ShipmentBase):
    pass

class ShipmentUpdate(BaseModel):
    origin_address: Optional[str] = Field(None, max_length=500)
    destination_address: Optional[str] = Field(None, max_length=500)
    pickup_date: Optional[date] = None
    delivery_date: Optional[date] = None
    weight: Optional[Decimal] = Field(None, gt=0)
    volume: Optional[Decimal] = Field(None, gt=0)
    carrier_id: Optional[str] = None
    commodity: Optional[str] = Field(None, max_length=200)
    special_instructions: Optional[str] = Field(None, max_length=1000)

class ShipmentResponse(ShipmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    shipment_number: str
    carrier_name: Optional[str] = None
    status: Literal['PENDING', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED']
    tracking_number: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Carrier Schemas
class CarrierBase(BaseModel):
    name: str = Field(..., max_length=200)
    contact_email: str = Field(..., max_length=100)
    contact_phone: str = Field(..., max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    equipment_types: Optional[List[Literal['DRY_VAN', 'REFRIGERATED', 'FLATBED', 'TANKER']]] = None
    service_areas: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=1000)

class CarrierRequest(CarrierBase):
    pass

class CarrierUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    contact_email: Optional[str] = Field(None, max_length=100)
    contact_phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    equipment_types: Optional[List[Literal['DRY_VAN', 'REFRIGERATED', 'FLATBED', 'TANKER']]] = None
    service_areas: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=1000)

class CarrierResponse(CarrierBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['ACTIVE', 'INACTIVE']
    rating: Decimal
    total_shipments: int
    created_at: datetime
    updated_at: datetime

# Tracking Event Schemas
class TrackingEventBase(BaseModel):
    shipment_id: str
    event_type: Literal['PICKUP', 'IN_TRANSIT', 'DELIVERY', 'EXCEPTION']
    location: str = Field(..., max_length=200)
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    notes: Optional[str] = Field(None, max_length=500)

class TrackingEventRequest(TrackingEventBase):
    pass

class TrackingEventResponse(TrackingEventBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    timestamp: datetime

# Dashboard Stats Response
class DashboardStatsResponse(BaseModel):
    total_shipments: int
    active_shipments: int
    delivered_shipments: int
    total_carriers: int
    on_time_percentage: Decimal
    recent_shipments: List[ShipmentResponse]

# Pagination Response
class ShipmentsListResponse(BaseModel):
    shipments: List[ShipmentResponse]
    total: int
    page: int
    page_size: int