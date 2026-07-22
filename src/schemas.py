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

# Booking Schemas
class BookingBase(BaseModel):
    customer_id: str
    pickup_address: str = Field(max_length=500)
    delivery_address: str = Field(max_length=500)
    pickup_date: datetime
    delivery_date: Optional[datetime] = None
    shipment_type: Literal['PARCEL', 'LTL', 'FTL']
    weight_kg: Decimal = Field(ge=0.5, le=50000)
    length_cm: Optional[Decimal] = Field(default=None, ge=1)
    width_cm: Optional[Decimal] = Field(default=None, ge=1)
    height_cm: Optional[Decimal] = Field(default=None, ge=1)
    special_handling: Optional[List[Literal['FRAGILE', 'TEMPERATURE_CONTROLLED', 'HAZMAT', 'SIGNATURE_REQUIRED', 'INSURANCE']]] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    declared_value: Optional[Decimal] = Field(default=None, ge=0)

class CreateBookingRequest(BookingBase):
    pass

class UpdateBookingRequest(BaseModel):
    pickup_address: Optional[str] = Field(default=None, max_length=500)
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    pickup_date: Optional[datetime] = None
    delivery_date: Optional[datetime] = None
    weight_kg: Optional[Decimal] = Field(default=None, ge=0.5, le=50000)
    length_cm: Optional[Decimal] = Field(default=None, ge=1)
    width_cm: Optional[Decimal] = Field(default=None, ge=1)
    height_cm: Optional[Decimal] = Field(default=None, ge=1)
    special_handling: Optional[List[Literal['FRAGILE', 'TEMPERATURE_CONTROLLED', 'HAZMAT', 'SIGNATURE_REQUIRED', 'INSURANCE']]] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    declared_value: Optional[Decimal] = Field(default=None, ge=0)

class BookingResponse(BookingBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reference_number: str
    status: Literal['DRAFT', 'CONFIRMED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED']
    total_amount: Decimal
    customer_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class UpdateBookingStatusRequest(BaseModel):
    status: Literal['CONFIRMED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED']
    notes: Optional[str] = Field(default=None, max_length=500)

# Customer Schemas
class CustomerBase(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    company: Optional[str] = Field(default=None, max_length=200)
    address: Optional[str] = Field(default=None, max_length=500)
    credit_limit: Optional[Decimal] = Field(default=5000, ge=0)

class CreateCustomerRequest(CustomerBase):
    pass

class UpdateCustomerRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    company: Optional[str] = Field(default=None, max_length=200)
    address: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['ACTIVE', 'SUSPENDED', 'INACTIVE']] = None
    credit_limit: Optional[Decimal] = Field(default=None, ge=0)

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['ACTIVE', 'SUSPENDED', 'INACTIVE']
    total_bookings: Optional[int] = 0
    created_at: datetime
    updated_at: datetime

# Pricing Rule Schemas
class PricingRuleBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    rule_type: Literal['BASE_RATE', 'DISTANCE', 'WEIGHT', 'LOCATION', 'TAX', 'FUEL']
    service_type: Literal['PARCEL', 'LTL', 'FTL', 'ALL']
    rate: Decimal = Field(ge=0)
    unit: Optional[str] = Field(default=None, max_length=20)
    min_weight: Optional[Decimal] = Field(default=None, ge=0)
    max_weight: Optional[Decimal] = None
    min_distance: Optional[Decimal] = Field(default=None, ge=0)
    max_distance: Optional[Decimal] = None
    location_zone: Optional[str] = Field(default=None, max_length=50)
    effective_from: Optional[datetime] = None
    effective_until: Optional[datetime] = None

class CreatePricingRuleRequest(PricingRuleBase):
    pass

class UpdatePricingRuleRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    rate: Optional[Decimal] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, max_length=20)
    min_weight: Optional[Decimal] = Field(default=None, ge=0)
    max_weight: Optional[Decimal] = None
    min_distance: Optional[Decimal] = Field(default=None, ge=0)
    max_distance: Optional[Decimal] = None
    location_zone: Optional[str] = Field(default=None, max_length=50)
    effective_from: Optional[datetime] = None
    effective_until: Optional[datetime] = None
    is_active: Optional[bool] = None

class PricingRuleResponse(PricingRuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

# Pricing Estimate Schemas
class PricingEstimateRequest(BaseModel):
    pickup_address: str = Field(max_length=500)
    delivery_address: str = Field(max_length=500)
    shipment_type: Literal['PARCEL', 'LTL', 'FTL']
    weight_kg: Decimal = Field(ge=0.5, le=50000)
    length_cm: Optional[Decimal] = Field(default=None, ge=1)
    width_cm: Optional[Decimal] = Field(default=None, ge=1)
    height_cm: Optional[Decimal] = Field(default=None, ge=1)
    special_handling: Optional[List[Literal['FRAGILE', 'TEMPERATURE_CONTROLLED', 'HAZMAT', 'SIGNATURE_REQUIRED', 'INSURANCE']]] = None
    declared_value: Optional[Decimal] = Field(default=None, ge=0)

class PricingBreakdownItem(BaseModel):
    description: str
    amount: Decimal

class PricingEstimateResponse(BaseModel):
    base_rate: Decimal
    distance_charge: Decimal
    weight_charge: Decimal
    special_handling_charges: Optional[Decimal] = None
    location_surcharge: Optional[Decimal] = None
    fuel_surcharge: Optional[Decimal] = None
    tax_amount: Optional[Decimal] = None
    total_amount: Decimal
    estimated_distance_km: Decimal
    estimated_transit_days: Optional[int] = None
    breakdown: Optional[List[PricingBreakdownItem]] = None