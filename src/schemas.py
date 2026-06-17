"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Policyholder Schemas
class PolicyholderBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: str = Field(default="USA", max_length=100)
    coverage_type: Literal["individual", "family", "group"]
    coverage_start_date: date
    coverage_end_date: Optional[date] = None
    annual_deductible: float = Field(default=0, ge=0)
    out_of_pocket_max: float = Field(default=0, ge=0)


class PolicyholderCreate(PolicyholderBase):
    pass


class PolicyholderUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "suspended"]] = None
    coverage_type: Optional[Literal["individual", "family", "group"]] = None
    coverage_end_date: Optional[date] = None
    annual_deductible: Optional[float] = Field(default=None, ge=0)
    out_of_pocket_max: Optional[float] = Field(default=None, ge=0)


class PolicyholderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    member_id: str
    first_name: str
    last_name: str
    date_of_birth: date
    email: str
    phone: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: str
    status: Literal["active", "inactive", "suspended"]
    coverage_type: Literal["individual", "family", "group"]
    coverage_start_date: date
    coverage_end_date: Optional[date] = None
    annual_deductible: float
    deductible_met: float
    out_of_pocket_max: float
    out_of_pocket_spent: float
    created_at: datetime
    updated_at: datetime


class PolicyholderListResponse(BaseModel):
    items: List[PolicyholderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EligibilityResponse(BaseModel):
    eligible: bool
    coverage_active: bool
    coverage_start_date: date
    coverage_end_date: Optional[date] = None
    remaining_deductible: float
    out_of_pocket_max_remaining: float


# Claim Schemas
class ClaimBase(BaseModel):
    policyholder_id: str
    service_date: date
    claim_type: Literal["inpatient", "outpatient", "pharmacy", "dental", "vision", "mental_health"]
    diagnosis_code: str = Field(..., max_length=20)
    diagnosis_description: Optional[str] = Field(default=None, max_length=500)
    procedure_code: str = Field(..., max_length=20)
    procedure_description: Optional[str] = Field(default=None, max_length=500)
    claim_amount: float = Field(..., gt=0)
    provider_name: str = Field(..., max_length=255)
    provider_npi: Optional[str] = Field(default=None, max_length=20)
    facility_name: Optional[str] = Field(default=None, max_length=255)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimCreate(ClaimBase):
    pass


class ClaimUpdate(BaseModel):
    diagnosis_code: Optional[str] = Field(default=None, max_length=20)
    diagnosis_description: Optional[str] = Field(default=None, max_length=500)
    procedure_code: Optional[str] = Field(default=None, max_length=20)
    procedure_description: Optional[str] = Field(default=None, max_length=500)
    claim_amount: Optional[float] = Field(default=None, gt=0)
    approved_amount: Optional[float] = Field(default=None, ge=0)
    provider_name: Optional[str] = Field(default=None, max_length=255)
    provider_npi: Optional[str] = Field(default=None, max_length=20)
    facility_name: Optional[str] = Field(default=None, max_length=255)
    notes: Optional[str] = Field(default=None, max_length=2000)
    denial_reason: Optional[str] = Field(default=None, max_length=1000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    member_id: Optional[str] = None
    service_date: date
    claim_type: Literal["inpatient", "outpatient", "pharmacy", "dental", "vision", "mental_health"]
    diagnosis_code: str
    diagnosis_description: Optional[str] = None
    procedure_code: str
    procedure_description: Optional[str] = None
    claim_amount: float
    approved_amount: Optional[float] = None
    provider_name: str
    provider_npi: Optional[str] = None
    facility_name: Optional[str] = None
    status: Literal["submitted", "in_review", "pending_approval", "approved", "denied", "paid", "appealed"]
    workflow_stage: Literal["intake", "eligibility", "medical_review", "approval", "payment", "closed"]
    priority: Literal["standard", "complex", "high_risk"]
    approval_level: Optional[Literal["L1", "L2", "medical_reviewer"]] = None
    notes: Optional[str] = None
    denial_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class WorkflowAdvanceRequest(BaseModel):
    action: Literal["approve", "deny", "escalate", "request_info"]
    notes: Optional[str] = Field(default=None, max_length=2000)


# Payment Schemas
class PaymentBase(BaseModel):
    claim_id: str
    amount: float = Field(..., gt=0)
    payment_method: Literal["ach", "wire", "eft", "check"]
    payee_name: str = Field(..., max_length=255)
    payee_account_last_four: Optional[str] = Field(default=None, max_length=4)
    notes: Optional[str] = Field(default=None, max_length=1000)


class PaymentCreate(PaymentBase):
    pass


class PaymentUpdate(BaseModel):
    status: Optional[Literal["pending", "processing", "completed", "failed", "refunded"]] = None
    payment_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    payment_reference: str
    claim_id: str
    claim_number: Optional[str] = None
    amount: float
    payment_method: Literal["ach", "wire", "eft", "check"]
    payee_name: str
    payee_account_last_four: Optional[str] = None
    status: Literal["pending", "processing", "completed", "failed", "refunded"]
    payment_date: Optional[date] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_claims: int
    claims_in_review: int
    pending_approvals: int
    claims_paid_this_month: int
    total_paid_amount: float
    average_processing_days: float
    approval_rate: float
    active_policyholders: int


class HealthResponse(BaseModel):
    status: str