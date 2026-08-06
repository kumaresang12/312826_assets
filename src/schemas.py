from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Pagination Schema
class PaginationResponse(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int

# Vendor Schemas
class VendorBase(BaseModel):
    company_name: str = Field(..., max_length=200)
    dba_name: Optional[str] = Field(None, max_length=200)
    registration_number: Optional[str] = Field(None, max_length=50)
    tax_id: str = Field(..., max_length=20)
    incorporation_date: Optional[date] = None
    business_type: Literal["corporation", "llc", "partnership", "sole_proprietorship"]
    primary_contact_name: str = Field(..., max_length=100)
    primary_contact_email: str = Field(..., max_length=100)
    primary_contact_phone: Optional[str] = Field(None, max_length=20)
    billing_contact_name: Optional[str] = Field(None, max_length=100)
    billing_contact_email: Optional[str] = Field(None, max_length=100)
    address: str = Field(..., max_length=500)
    bank_name: Optional[str] = Field(None, max_length=100)
    account_number: Optional[str] = Field(None, max_length=50)
    routing_number: Optional[str] = Field(None, max_length=20)
    swift_code: Optional[str] = Field(None, max_length=20)
    category: str = Field(..., max_length=100)
    commodity_code: Optional[str] = Field(None, max_length=50)
    payment_terms: Optional[str] = Field(None, max_length=50)
    business_references: Optional[str] = Field(None, max_length=1000)

    @field_validator("primary_contact_email", "billing_contact_email")
    @classmethod
    def validate_email(cls, v):
        if v is not None and "@" not in v:
            raise ValueError("Invalid email format")
        return v

class VendorCreateRequest(VendorBase):
    pass

class VendorUpdateRequest(BaseModel):
    company_name: Optional[str] = Field(None, max_length=200)
    dba_name: Optional[str] = Field(None, max_length=200)
    registration_number: Optional[str] = Field(None, max_length=50)
    tax_id: Optional[str] = Field(None, max_length=20)
    incorporation_date: Optional[date] = None
    business_type: Optional[Literal["corporation", "llc", "partnership", "sole_proprietorship"]] = None
    primary_contact_name: Optional[str] = Field(None, max_length=100)
    primary_contact_email: Optional[str] = Field(None, max_length=100)
    primary_contact_phone: Optional[str] = Field(None, max_length=20)
    billing_contact_name: Optional[str] = Field(None, max_length=100)
    billing_contact_email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    bank_name: Optional[str] = Field(None, max_length=100)
    account_number: Optional[str] = Field(None, max_length=50)
    routing_number: Optional[str] = Field(None, max_length=20)
    swift_code: Optional[str] = Field(None, max_length=20)
    category: Optional[str] = Field(None, max_length=100)
    commodity_code: Optional[str] = Field(None, max_length=50)
    payment_terms: Optional[str] = Field(None, max_length=50)
    business_references: Optional[str] = Field(None, max_length=1000)

    @field_validator("primary_contact_email", "billing_contact_email")
    @classmethod
    def validate_email(cls, v):
        if v is not None and "@" not in v:
            raise ValueError("Invalid email format")
        return v

class VendorResponse(VendorBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    vendor_number: str
    status: Literal["pending", "in_progress", "approved", "rejected"]
    compliance_score: int = Field(..., ge=0, le=100)
    documents_count: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime

# Status update schemas
class VendorStatusUpdateRequest(BaseModel):
    status: Literal["pending", "in_progress", "approved", "rejected"]
    notes: Optional[str] = Field(None, max_length=1000)

# Document Schemas
class DocumentBase(BaseModel):
    vendor_id: str
    category: Literal["tax", "insurance", "legal", "banking", "certification"]
    document_type: str = Field(..., max_length=100)
    expiration_date: Optional[date] = None
    issuing_authority: Optional[str] = Field(None, max_length=200)
    reference_number: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)

class DocumentUpdateRequest(BaseModel):
    document_type: Optional[str] = Field(None, max_length=100)
    expiration_date: Optional[date] = None
    issuing_authority: Optional[str] = Field(None, max_length=200)
    reference_number: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    filename: str = Field(..., max_length=255)
    file_size: int = Field(..., ge=0)
    mime_type: str = Field(..., max_length=100)
    file_hash: str = Field(..., max_length=64)
    status: Literal["pending", "valid", "expired", "rejected"]
    is_expired: bool
    days_until_expiry: Optional[int] = None
    created_at: datetime
    updated_at: datetime

class DocumentStatusUpdateRequest(BaseModel):
    status: Literal["pending", "valid", "expired", "rejected"]
    notes: Optional[str] = Field(None, max_length=500)

# Compliance Status Schema
class ComplianceStatusResponse(BaseModel):
    total_vendors: int = Field(..., ge=0)
    pending_vendors: int = Field(..., ge=0)
    approved_vendors: int = Field(..., ge=0)
    rejected_vendors: int = Field(..., ge=0)
    total_documents: int = Field(..., ge=0)
    pending_documents: int = Field(..., ge=0)
    valid_documents: int = Field(..., ge=0)
    expired_documents: int = Field(..., ge=0)
    expiring_soon: int = Field(..., ge=0)
    category_breakdown: dict[str, int]