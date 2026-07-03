from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Vehicle schemas
class VehicleBase(BaseModel):
    make: str
    model: str
    year: int = Field(ge=1900, le=2030)
    engine_type: Optional[str] = None

class VehicleResponse(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Part schemas
class PartBase(BaseModel):
    oem_number: str
    part_name: str
    category: Literal['engine', 'transmission', 'brakes', 'suspension', 'electrical', 'body', 'interior']
    description: Optional[str] = None
    compatible_vehicles: List[str] = []

class PartResponse(PartBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Request schemas
class RequestBase(BaseModel):
    mechanic_id: str
    vehicle_id: str
    part_id: str
    quantity: int = Field(ge=1)
    urgency: Literal['normal', 'urgent', 'critical']
    description: Optional[str] = Field(None, max_length=1000)
    image_urls: List[str] = Field(default=[], max_length=5)

class CreateRequestRequest(RequestBase):
    pass

class UpdateRequestRequest(BaseModel):
    quantity: Optional[int] = Field(None, ge=1)
    urgency: Optional[Literal['normal', 'urgent', 'critical']] = None
    status: Optional[Literal['pending', 'quoted', 'approved', 'fulfilled', 'cancelled']] = None
    description: Optional[str] = Field(None, max_length=1000)
    image_urls: Optional[List[str]] = Field(None, max_length=5)

class RequestResponse(RequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    status: Literal['pending', 'quoted', 'approved', 'fulfilled', 'cancelled']
    created_at: datetime
    updated_at: datetime

# Quote schemas
class QuoteBase(BaseModel):
    request_id: str
    company_id: str
    unit_price: Decimal = Field(ge=0)
    availability: str = Field(max_length=200)
    delivery_time: str = Field(max_length=200)
    notes: Optional[str] = Field(None, max_length=1000)
    expires_at: Optional[datetime] = None

class CreateQuoteRequest(QuoteBase):
    pass

class UpdateQuoteRequest(BaseModel):
    unit_price: Optional[Decimal] = Field(None, ge=0)
    availability: Optional[str] = Field(None, max_length=200)
    delivery_time: Optional[str] = Field(None, max_length=200)
    status: Optional[Literal['draft', 'sent', 'accepted', 'rejected', 'expired']] = None
    notes: Optional[str] = Field(None, max_length=1000)
    expires_at: Optional[datetime] = None

class QuoteResponse(QuoteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    quote_number: str
    total_price: Decimal
    status: Literal['draft', 'sent', 'accepted', 'rejected', 'expired']
    created_at: datetime
    updated_at: datetime

# Dashboard Analytics schemas
class DashboardAnalyticsResponse(BaseModel):
    total_requests: int
    pending_requests: int
    urgent_requests: int
    total_quotes: int
    conversion_rate: Decimal
    avg_response_time_hours: Decimal
    request_trends: List[dict[str, Any]]

# Image Upload schemas
class ImageUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    url: str
    filename: str
    size: int
    created_at: datetime

# Pagination responses
class VehicleListResponse(BaseModel):
    items: List[VehicleResponse]
    total: int
    page: int
    page_size: int

class PartListResponse(BaseModel):
    items: List[PartResponse]
    total: int
    page: int
    page_size: int

class RequestListResponse(BaseModel):
    items: List[RequestResponse]
    total: int
    page: int
    page_size: int

class QuoteListResponse(BaseModel):
    items: List[QuoteResponse]
    total: int
    page: int
    page_size: int