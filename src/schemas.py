from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Farmer Schemas
class FarmerBase(BaseModel):
    name: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=15, pattern=r"^\+?[0-9]{10,15}$")
    location: str = Field(..., max_length=200)
    preferred_language: Literal["en", "hi", "ta", "te", "kn"]
    bank_account_number: str = Field(..., max_length=20)
    bank_ifsc_code: Optional[str] = Field(None, max_length=11)
    bank_name: Optional[str] = Field(None, max_length=100)

class FarmerRequest(FarmerBase):
    pass

class FarmerUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=15, pattern=r"^\+?[0-9]{10,15}$")
    location: Optional[str] = Field(None, max_length=200)
    preferred_language: Optional[Literal["en", "hi", "ta", "te", "kn"]] = None
    bank_account_number: Optional[str] = Field(None, max_length=20)
    bank_ifsc_code: Optional[str] = Field(None, max_length=11)
    bank_name: Optional[str] = Field(None, max_length=100)

class FarmerResponse(FarmerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    verification_status: Literal["pending", "verified", "rejected"]
    created_at: datetime
    updated_at: datetime

# Crop Schemas
class CropBase(BaseModel):
    farmer_id: str
    crop_type: Literal["rice", "wheat", "sugarcane", "cotton", "maize", "pulses"]
    variety: str = Field(..., max_length=100)
    quantity_kg: float = Field(..., ge=0)
    price_per_kg: float = Field(..., ge=0)
    harvest_date: date
    quality_grade: Literal["A", "B", "C"]
    description: Optional[str] = Field(None, max_length=500)
    certification_documents: Optional[List[str]] = Field(default_factory=list)

class CropRequest(CropBase):
    pass

class CropUpdate(BaseModel):
    crop_type: Optional[Literal["rice", "wheat", "sugarcane", "cotton", "maize", "pulses"]] = None
    variety: Optional[str] = Field(None, max_length=100)
    quantity_kg: Optional[float] = Field(None, ge=0)
    price_per_kg: Optional[float] = Field(None, ge=0)
    harvest_date: Optional[date] = None
    quality_grade: Optional[Literal["A", "B", "C"]] = None
    description: Optional[str] = Field(None, max_length=500)
    certification_documents: Optional[List[str]] = Field(default_factory=list)

class CropResponse(CropBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    farmer_name: str
    certification_status: Literal["pending", "approved", "rejected", "none"]
    msp_price: float
    created_at: datetime
    updated_at: datetime

# Procurement Order Schemas
class ProcurementOrderBase(BaseModel):
    crop_id: str
    quantity_requested: float = Field(..., ge=0)
    offered_price_per_kg: float = Field(..., ge=0)
    delivery_location: Optional[str] = Field(None, max_length=200)
    delivery_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=500)

class ProcurementOrderRequest(ProcurementOrderBase):
    pass

class ProcurementOrderUpdate(BaseModel):
    quantity_requested: Optional[float] = Field(None, ge=0)
    offered_price_per_kg: Optional[float] = Field(None, ge=0)
    delivery_location: Optional[str] = Field(None, max_length=200)
    delivery_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=500)

class ProcurementOrderResponse(ProcurementOrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    crop_type: Literal["rice", "wheat", "sugarcane", "cotton", "maize", "pulses"]
    farmer_id: str
    farmer_name: str
    total_amount: float
    status: Literal["pending", "accepted", "rejected", "completed", "paid"]
    payment_status: Literal["pending", "verified", "processing", "completed"]
    rejection_reason: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

# OTP Verification Schema
class OTPVerification(BaseModel):
    otp_code: str = Field(..., min_length=6, max_length=6)

# Rejection Reason Schema
class RejectionReason(BaseModel):
    reason: str = Field(..., max_length=500)

# Paginated Response Schemas
class FarmerListResponse(BaseModel):
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None
    results: List[FarmerResponse]

class CropListResponse(BaseModel):
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None
    results: List[CropResponse]

class ProcurementOrderListResponse(BaseModel):
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None
    results: List[ProcurementOrderResponse]