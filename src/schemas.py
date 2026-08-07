from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, Literal
from datetime import datetime, date
import re


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Vendor Schemas
class VendorBase(BaseModel):
    company_name: str = Field(..., max_length=200)
    tax_id: str = Field(..., max_length=20)
    address_line_1: Optional[str] = Field(default=None, max_length=200)
    address_line_2: Optional[str] = Field(default=None, max_length=200)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: str = Field(default="USA", max_length=100)
    contact_name: str = Field(..., max_length=150)
    contact_email: str = Field(..., max_length=255)
    contact_phone: str = Field(..., max_length=20)
    business_type: Literal["SOLE_PROPRIETOR", "LLC", "CORPORATION", "PARTNERSHIP", "NON_PROFIT"]
    industry: Optional[str] = Field(default=None, max_length=100)
    bank_name: Optional[str] = Field(default=None, max_length=200)
    bank_routing_number: Optional[str] = Field(default=None, max_length=9)
    bank_account_number: Optional[str] = Field(default=None, max_length=20)
    payment_terms: Literal["NET_30", "NET_45", "NET_60"] = "NET_30"


class VendorCreate(BaseModel):
    company_name: str = Field(..., max_length=200)
    tax_id: str = Field(..., max_length=20)
    address_line_1: Optional[str] = Field(default=None, max_length=200)
    address_line_2: Optional[str] = Field(default=None, max_length=200)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: str = Field(default="USA", max_length=100)
    contact_name: str = Field(..., max_length=150)
    contact_email: str = Field(..., max_length=255)
    contact_phone: str = Field(..., max_length=20)
    business_type: Literal["SOLE_PROPRIETOR", "LLC", "CORPORATION", "PARTNERSHIP", "NON_PROFIT"]
    industry: Optional[str] = Field(default=None, max_length=100)
    bank_name: Optional[str] = Field(default=None, max_length=200)
    bank_routing_number: Optional[str] = Field(default=None, max_length=9)
    bank_account_number: Optional[str] = Field(default=None, max_length=20)
    payment_terms: Literal["NET_30", "NET_45", "NET_60"] = "NET_30"

    @field_validator("tax_id")
    @classmethod
    def validate_tax_id(cls, v: str) -> str:
        if not re.match(r"^\d{2}-\d{7}$", v):
            raise ValueError("Tax ID must match pattern XX-XXXXXXX")
        return v

    @field_validator("contact_email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v:
            raise ValueError("Invalid email format")
        return v


class VendorUpdate(BaseModel):
    company_name: Optional[str] = Field(default=None, max_length=200)
    address_line_1: Optional[str] = Field(default=None, max_length=200)
    address_line_2: Optional[str] = Field(default=None, max_length=200)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    contact_name: Optional[str] = Field(default=None, max_length=150)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=20)
    industry: Optional[str] = Field(default=None, max_length=100)
    bank_name: Optional[str] = Field(default=None, max_length=200)
    bank_routing_number: Optional[str] = Field(default=None, max_length=9)
    bank_account_number: Optional[str] = Field(default=None, max_length=20)
    payment_terms: Optional[Literal["NET_30", "NET_45", "NET_60"]] = None


class VendorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    vendor_id: str
    company_name: str
    tax_id: str
    address_line_1: Optional[str] = None
    address_line_2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    country: str
    contact_name: str
    contact_email: str
    contact_phone: str
    business_type: Literal["SOLE_PROPRIETOR", "LLC", "CORPORATION", "PARTNERSHIP", "NON_PROFIT"]
    industry: Optional[str] = None
    bank_name: Optional[str] = None
    payment_terms: Literal["NET_30", "NET_45", "NET_60"]
    status: Literal["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"]
    risk_score: Optional[int] = None
    risk_tier: Optional[Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]] = None
    created_at: datetime
    updated_at: datetime


class VendorListResponse(BaseModel):
    items: list[VendorResponse]
    total: int
    page: int
    page_size: int


# Document Schemas
class DocumentCreate(BaseModel):
    vendor_id: str
    category: Literal["TAX", "BANK", "INSURANCE", "CERTIFICATION", "CONTRACT", "OTHER"]
    document_type: str = Field(..., max_length=100)
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=500)
    file_size_bytes: Optional[int] = Field(default=0, ge=0)
    expiry_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("file_size_bytes")
    @classmethod
    def validate_file_size(cls, v: Optional[int]) -> int:
        if v is not None and v > 10 * 1024 * 1024:
            raise ValueError("File size must not exceed 10MB")
        return v or 0


class DocumentUpdate(BaseModel):
    document_type: Optional[str] = Field(default=None, max_length=100)
    expiry_date: Optional[date] = None
    status: Optional[Literal["PENDING", "VALIDATED", "REJECTED", "EXPIRED"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    vendor_id: str
    category: Literal["TAX", "BANK", "INSURANCE", "CERTIFICATION", "CONTRACT", "OTHER"]
    document_type: str
    file_name: str
    file_url: str
    file_size_bytes: int
    expiry_date: Optional[date] = None
    status: Literal["PENDING", "VALIDATED", "REJECTED", "EXPIRED"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    page: int
    page_size: int


# Approval Schemas
class ApprovalDecision(BaseModel):
    decision: Literal["APPROVED", "REJECTED", "ESCALATED"]
    comments: str = Field(..., max_length=2000)


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    vendor_id: str
    vendor_name: str
    status: Literal["PENDING", "APPROVED", "REJECTED", "ESCALATED"]
    risk_score: int
    risk_tier: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    assigned_to: Optional[str] = None
    due_date: datetime
    decision_comments: Optional[str] = None
    decided_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApprovalListResponse(BaseModel):
    items: list[ApprovalResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_vendors: int
    vendors_pending_review: int
    vendors_approved: int
    vendors_rejected: int
    documents_pending: int
    documents_expiring_soon: int
    approvals_pending: int
    avg_approval_time_hours: float