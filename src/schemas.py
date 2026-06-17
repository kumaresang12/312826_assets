from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Policyholder Schemas
class PolicyholderBase(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    address: str = Field(..., max_length=500)
    date_of_birth: date
    status: Literal["active", "inactive", "pending_verification"] = "pending_verification"


class PolicyholderCreate(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    address: str = Field(..., max_length=500)
    date_of_birth: date
    status: Literal["active", "inactive", "pending_verification"] = "pending_verification"


class PolicyholderUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    date_of_birth: Optional[date] = None
    status: Optional[Literal["active", "inactive", "pending_verification"]] = None


class PolicyholderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    phone: str
    address: str
    date_of_birth: date
    policy_number: str
    status: Literal["active", "inactive", "pending_verification"]
    created_at: datetime
    updated_at: datetime


class PolicyholderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PolicyholderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Claim Schemas
class ClaimBase(BaseModel):
    policyholder_id: str
    claim_type: Literal["medical", "auto", "property", "liability"]
    description: str = Field(..., max_length=2000)
    incident_date: date
    amount: float = Field(..., ge=0)


class ClaimCreate(BaseModel):
    policyholder_id: str
    claim_type: Literal["medical", "auto", "property", "liability"]
    description: str = Field(..., max_length=2000)
    incident_date: date
    amount: float = Field(..., ge=0)


class ClaimUpdate(BaseModel):
    claim_type: Optional[Literal["medical", "auto", "property", "liability"]] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    incident_date: Optional[date] = None
    amount: Optional[float] = Field(default=None, ge=0)
    approved_amount: Optional[float] = Field(default=None, ge=0)
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


class ClaimStatusUpdate(BaseModel):
    status: Literal["submitted", "under_review", "approved", "rejected", "paid"]
    approved_amount: Optional[float] = Field(default=None, ge=0)
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    claim_type: Literal["medical", "auto", "property", "liability"]
    description: str
    incident_date: date
    amount: float
    approved_amount: Optional[float] = None
    status: Literal["submitted", "under_review", "approved", "rejected", "paid"]
    reviewer_notes: Optional[str] = None
    submitted_at: datetime
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentBase(BaseModel):
    claim_id: str
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size: Optional[int] = Field(default=None, ge=0)
    document_type: Literal["receipt", "invoice", "police_report", "medical_record", "photo", "other"]


class DocumentCreate(BaseModel):
    claim_id: str
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size: Optional[int] = Field(default=None, ge=0)
    document_type: Literal["receipt", "invoice", "police_report", "medical_record", "photo", "other"]


class DocumentUpdate(BaseModel):
    file_name: Optional[str] = Field(default=None, max_length=255)
    document_type: Optional[Literal["receipt", "invoice", "police_report", "medical_record", "photo", "other"]] = None


class DocumentVerification(BaseModel):
    verification_status: Literal["pending", "verified", "rejected"]
    verification_notes: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    file_name: str
    file_url: str
    file_size: Optional[int] = None
    document_type: Literal["receipt", "invoice", "police_report", "medical_record", "photo", "other"]
    verification_status: Literal["pending", "verified", "rejected"]
    verification_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Payment Schemas
class PaymentBase(BaseModel):
    claim_id: str
    amount: float = Field(..., ge=0)
    payment_method: Literal["bank_transfer", "check", "direct_deposit"]


class PaymentCreate(BaseModel):
    claim_id: str
    amount: float = Field(..., ge=0)
    payment_method: Literal["bank_transfer", "check", "direct_deposit"]


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_reference: str
    claim_id: str
    claim_number: Optional[str] = None
    amount: float
    payment_method: Literal["bank_transfer", "check", "direct_deposit"]
    status: Literal["pending", "processing", "completed", "failed"]
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_policyholders: int
    total_claims: int
    claims_submitted: int
    claims_under_review: int
    claims_approved: int
    claims_rejected: int
    claims_paid: int
    total_claimed_amount: float
    total_approved_amount: float
    total_paid_amount: float
    pending_payments: int