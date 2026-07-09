from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Customer Schemas
class CustomerBase(BaseModel):
    name: str = Field(max_length=100)
    mobile_number: str = Field(max_length=15)
    email: str = Field(max_length=255)
    address: str = Field(max_length=500)
    date_of_birth: date

class CustomerCreateRequest(CustomerBase):
    pass

class CustomerUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)

class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    customer_id: str
    name: str
    mobile_number: str
    email: str
    address: str
    date_of_birth: date
    status: Literal['pending', 'verified', 'rejected']
    mobile_verified: bool
    email_verified: bool
    created_at: datetime
    updated_at: datetime

class CustomerListResponse(BaseModel):
    customers: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# OTP Schemas
class OTPVerifyRequest(BaseModel):
    otp: str = Field(max_length=6)
    channel: Literal['sms', 'email']

class OTPResendRequest(BaseModel):
    channel: Literal['sms', 'email']

# Document Schemas
class DocumentBase(BaseModel):
    customer_id: str
    document_type: Literal['national_id', 'passport', 'driving_license']

class DocumentCreateRequest(BaseModel):
    customer_id: str
    document_type: Literal['national_id', 'passport', 'driving_license']
    file: bytes

class DocumentUpdateRequest(BaseModel):
    status: Optional[Literal['pending', 'processing', 'verified', 'rejected']] = None
    rejection_reason: Optional[str] = Field(None, max_length=500)

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    customer_id: str
    document_type: Literal['national_id', 'passport', 'driving_license']
    file_url: str
    file_name: str
    file_size: int
    status: Literal['pending', 'processing', 'verified', 'rejected']
    extracted_data: Optional[dict[str, Any]] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Verification Log Schemas
class VerificationLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    customer_id: str
    event_type: Literal['otp_sent', 'otp_verified', 'document_uploaded', 'document_verified', 'profile_completed']
    event_data: dict[str, Any]
    ip_address: str
    user_agent: Optional[str] = None
    created_at: datetime

class VerificationLogListResponse(BaseModel):
    logs: List[VerificationLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int