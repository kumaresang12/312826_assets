from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Policy Schemas
class PolicyBase(BaseModel):
    policy_type: Literal["health", "property", "auto", "life"]
    holder_name: str = Field(max_length=200)
    holder_email: str = Field(max_length=255)
    holder_phone: Optional[str] = Field(default=None, max_length=20)
    holder_address: Optional[str] = Field(default=None, max_length=500)
    premium_amount: float = Field(gt=0)
    coverage_amount: float = Field(gt=0)
    deductible_amount: float = Field(default=0, ge=0)
    effective_date: date
    expiration_date: date


class PolicyCreateRequest(PolicyBase):
    pass


class PolicyUpdateRequest(BaseModel):
    holder_name: Optional[str] = Field(default=None, max_length=200)
    holder_email: Optional[str] = Field(default=None, max_length=255)
    holder_phone: Optional[str] = Field(default=None, max_length=20)
    holder_address: Optional[str] = Field(default=None, max_length=500)
    premium_amount: Optional[float] = Field(default=None, gt=0)
    coverage_amount: Optional[float] = Field(default=None, gt=0)
    deductible_amount: Optional[float] = Field(default=None, ge=0)
    expiration_date: Optional[date] = None
    status: Optional[Literal["active", "expired", "cancelled"]] = None


class PolicyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    policy_number: str
    policy_type: Literal["health", "property", "auto", "life"]
    status: Literal["active", "expired", "cancelled"]
    holder_name: str
    holder_email: str
    holder_phone: Optional[str] = None
    holder_address: Optional[str] = None
    premium_amount: float
    coverage_amount: float
    deductible_amount: float
    effective_date: date
    expiration_date: date
    claims_count: int
    created_at: datetime
    updated_at: datetime


class PolicyListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PolicyResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Claim Schemas
class ClaimCreateRequest(BaseModel):
    policy_id: str
    claim_type: Literal["health", "property", "auto", "life"]
    description: str = Field(max_length=2000)
    claim_amount: float = Field(gt=0)
    incident_date: date
    incident_location: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimUpdateRequest(BaseModel):
    description: Optional[str] = Field(default=None, max_length=2000)
    claim_amount: Optional[float] = Field(default=None, gt=0)
    incident_location: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None


class AdjudicationRequest(BaseModel):
    decision: Literal["approved", "denied"]
    approved_amount: Optional[float] = Field(default=None, ge=0)
    adjuster_notes: str = Field(max_length=2000)
    denial_reason: Optional[str] = Field(default=None, max_length=500)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policy_id: str
    policy_number: str
    policyholder_name: str
    claim_type: Literal["health", "property", "auto", "life"]
    status: Literal["submitted", "under_review", "approved", "denied", "paid"]
    priority: Literal["low", "medium", "high", "urgent"]
    description: str
    claim_amount: float
    approved_amount: Optional[float] = None
    incident_date: date
    incident_location: Optional[str] = None
    due_date: date
    adjuster_notes: Optional[str] = None
    denial_reason: Optional[str] = None
    notes: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Payment Schemas
class PaymentCreateRequest(BaseModel):
    claim_id: str
    amount: float = Field(gt=0)
    payment_method: Literal["ach", "wire", "check", "debit_card"]
    payee_name: str = Field(max_length=200)
    payee_account_last_four: Optional[str] = Field(default=None, max_length=4)
    notes: Optional[str] = Field(default=None, max_length=500)


class PaymentUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "processing", "completed", "failed"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    failure_reason: Optional[str] = Field(default=None, max_length=500)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_reference: str
    claim_id: str
    claim_number: str
    amount: float
    payment_method: Literal["ach", "wire", "check", "debit_card"]
    status: Literal["pending", "processing", "completed", "failed"]
    payee_name: str
    payee_account_last_four: Optional[str] = None
    notes: Optional[str] = None
    failure_reason: Optional[str] = None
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


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_claims: int
    claims_submitted: int
    claims_under_review: int
    claims_approved: int
    claims_denied: int
    claims_paid: int
    overdue_claims: int
    total_policies: int
    active_policies: int
    total_payments_pending: float
    total_payments_completed: float