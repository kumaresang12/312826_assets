from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Application Schemas
class ApplicationBase(BaseModel):
    customer_id: str
    product_type: Literal["personal", "home", "auto", "sme"]
    loan_amount: Decimal = Field(ge=1000, le=10000000)
    loan_purpose: Optional[str] = Field(None, max_length=200)
    employment_income: Optional[Decimal] = Field(None, ge=0)
    credit_score: Optional[int] = Field(None, ge=300, le=850)

class ApplicationCreate(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    customer_id: Optional[str] = None
    product_type: Optional[Literal["personal", "home", "auto", "sme"]] = None
    loan_amount: Optional[Decimal] = Field(None, ge=1000, le=10000000)
    loan_purpose: Optional[str] = Field(None, max_length=200)
    employment_income: Optional[Decimal] = Field(None, ge=0)
    credit_score: Optional[int] = Field(None, ge=300, le=850)

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_name: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected"]
    risk_score: Optional[int] = Field(None, ge=1, le=100)
    created_at: datetime
    updated_at: datetime

# Customer Schemas
class CustomerBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    date_of_birth: date
    ssn: Optional[str] = Field(None, max_length=11)
    address_line1: Optional[str] = Field(None, max_length=100)
    address_line2: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    ssn: Optional[str] = Field(None, max_length=11)
    address_line1: Optional[str] = Field(None, max_length=100)
    address_line2: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    ssn_masked: Optional[str] = None
    kyc_status: Literal["pending", "verified", "rejected"]
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentBase(BaseModel):
    application_id: str
    document_type: Literal["identity", "income", "bank_statement", "collateral", "other"]
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=500)
    file_size: Optional[int] = Field(None, gt=0)

class DocumentCreate(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    application_id: Optional[str] = None
    document_type: Optional[Literal["identity", "income", "bank_statement", "collateral", "other"]] = None
    file_name: Optional[str] = Field(None, max_length=255)
    file_url: Optional[str] = Field(None, max_length=500)
    file_size: Optional[int] = Field(None, gt=0)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["uploaded", "processing", "verified", "rejected"]
    verification_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Audit Log Schema
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["application", "customer", "document"]
    entity_id: str
    action: Literal["create", "update", "delete", "approve", "reject", "verify"]
    user_id: str
    user_name: str
    changes: Optional[dict[str, Any]] = None
    ip_address: str
    user_agent: str
    created_at: datetime

# Action Request Schemas
class ApprovalRequest(BaseModel):
    notes: str = Field(max_length=500)

class RejectionRequest(BaseModel):
    reason: str = Field(max_length=500)

class VerificationRequest(BaseModel):
    verified: bool
    notes: Optional[str] = Field(None, max_length=500)