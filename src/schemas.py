from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import re


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Claim Schemas
class ClaimBase(BaseModel):
    policyholder_name: str = Field(..., max_length=200)
    policyholder_email: str = Field(..., max_length=255)
    policy_number: str = Field(..., max_length=50)
    claim_type: Literal["health", "property", "auto", "life"]
    claim_amount: float = Field(..., gt=0)
    incident_date: date
    description: str = Field(..., max_length=2000)


class ClaimCreateRequest(ClaimBase):
    @field_validator("policyholder_email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("incident_date")
    @classmethod
    def validate_incident_date(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("Incident date cannot be in the future")
        return v


class ClaimUpdateRequest(BaseModel):
    policyholder_name: Optional[str] = Field(None, max_length=200)
    policyholder_email: Optional[str] = Field(None, max_length=255)
    claim_amount: Optional[float] = Field(None, gt=0)
    description: Optional[str] = Field(None, max_length=2000)

    @field_validator("policyholder_email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v


class AdjudicationRequest(BaseModel):
    decision: Literal["approved", "denied"]
    approved_amount: Optional[float] = Field(None, ge=0)
    adjuster_notes: str = Field(..., max_length=2000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    claim_number: str
    policyholder_name: str
    policyholder_email: str
    policy_number: str
    claim_type: Literal["health", "property", "auto", "life"]
    status: Literal["submitted", "under_review", "approved", "denied", "paid"]
    claim_amount: float
    approved_amount: Optional[float] = None
    incident_date: date
    description: str
    adjuster_notes: Optional[str] = None
    due_date: date
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentCreateRequest(BaseModel):
    claim_id: str
    file_name: str = Field(..., max_length=255)
    document_type: Literal["medical_record", "invoice", "photo", "police_report", "id_document", "other"]
    file_url: str = Field(..., max_length=500)
    file_size_bytes: Optional[int] = Field(None, ge=0)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    claim_id: str
    file_name: str
    document_type: Literal["medical_record", "invoice", "photo", "police_report", "id_document", "other"]
    file_url: str
    file_size_bytes: Optional[int] = None
    created_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Payment Schemas
class PaymentCreateRequest(BaseModel):
    claim_id: str
    amount: float = Field(..., gt=0)
    payment_method: Literal["ach", "wire", "check", "debit_card"]
    payee_name: str = Field(..., max_length=200)
    payee_account_last_four: Optional[str] = Field(None, max_length=4)


class PaymentUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "processing", "completed", "failed"]] = None
    transaction_reference: Optional[str] = Field(None, max_length=100)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    claim_id: str
    amount: float
    payment_method: Literal["ach", "wire", "check", "debit_card"]
    status: Literal["pending", "processing", "completed", "failed"]
    payee_name: str
    payee_account_last_four: Optional[str] = None
    transaction_reference: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_claims: int
    claims_submitted: int
    claims_under_review: int
    claims_approved: int
    claims_denied: int
    claims_paid: int
    overdue_claims: int
    total_claim_amount: float
    total_approved_amount: float
    total_paid_amount: float
    pending_payments: int