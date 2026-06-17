from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Policyholder Schemas
class PolicyholderBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default="US", max_length=50)
    coverage_type: Literal["individual", "family", "group"]
    plan_name: Optional[str] = Field(default=None, max_length=100)
    effective_date: Optional[date] = None
    termination_date: Optional[date] = None
    deductible_amount: Optional[float] = Field(default=0, ge=0)
    out_of_pocket_max: Optional[float] = Field(default=0, ge=0)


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
    state: Optional[str] = Field(default=None, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["active", "inactive", "suspended"]] = None
    plan_name: Optional[str] = Field(default=None, max_length=100)
    termination_date: Optional[date] = None
    deductible_amount: Optional[float] = Field(default=None, ge=0)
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
    country: Optional[str] = None
    status: Literal["active", "inactive", "suspended"]
    coverage_type: Literal["individual", "family", "group"]
    plan_name: Optional[str] = None
    effective_date: Optional[date] = None
    termination_date: Optional[date] = None
    deductible_amount: Optional[float] = None
    out_of_pocket_max: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class PolicyholderListResponse(BaseModel):
    items: List[PolicyholderResponse]
    total: int
    page: int
    page_size: int


class EligibilityResponse(BaseModel):
    eligible: bool
    coverage_type: Optional[str] = None
    effective_date: Optional[date] = None
    termination_date: Optional[date] = None
    remaining_deductible: Optional[float] = None
    out_of_pocket_max: Optional[float] = None


# Claim Schemas
class ClaimBase(BaseModel):
    policyholder_id: str
    service_date: date
    claim_type: Literal["medical", "dental", "vision", "pharmacy", "mental_health"]
    diagnosis_code: str = Field(max_length=20)
    diagnosis_description: Optional[str] = Field(default=None, max_length=500)
    procedure_code: str = Field(max_length=20)
    procedure_description: Optional[str] = Field(default=None, max_length=500)
    billed_amount: float = Field(gt=0)
    provider_name: str = Field(max_length=255)
    provider_npi: str = Field(max_length=10)
    facility_name: Optional[str] = Field(default=None, max_length=255)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimCreate(ClaimBase):
    pass


class ClaimUpdate(BaseModel):
    diagnosis_code: Optional[str] = Field(default=None, max_length=20)
    diagnosis_description: Optional[str] = Field(default=None, max_length=500)
    procedure_code: Optional[str] = Field(default=None, max_length=20)
    procedure_description: Optional[str] = Field(default=None, max_length=500)
    billed_amount: Optional[float] = Field(default=None, gt=0)
    allowed_amount: Optional[float] = Field(default=None, ge=0)
    paid_amount: Optional[float] = Field(default=None, ge=0)
    patient_responsibility: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    member_id: Optional[str] = None
    service_date: date
    submitted_date: date
    claim_type: Literal["medical", "dental", "vision", "pharmacy", "mental_health"]
    diagnosis_code: str
    diagnosis_description: Optional[str] = None
    procedure_code: str
    procedure_description: Optional[str] = None
    billed_amount: float
    allowed_amount: Optional[float] = None
    paid_amount: Optional[float] = None
    patient_responsibility: Optional[float] = None
    provider_name: str
    provider_npi: str
    facility_name: Optional[str] = None
    status: Literal["submitted", "under_review", "pending_approval", "approved", "denied", "paid"]
    workflow_stage: Literal["intake", "validation", "triage", "approval", "payment", "closed"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int


class WorkflowAdvanceRequest(BaseModel):
    action: Literal["approve", "deny", "escalate", "request_info"]
    notes: Optional[str] = Field(default=None, max_length=2000)


# Approval Schemas
class ApprovalCreate(BaseModel):
    claim_id: str
    approval_level: Literal["L1", "L2", "medical_reviewer"]
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApprovalUpdate(BaseModel):
    decision: Literal["approved", "denied", "escalated"]
    decision_notes: Optional[str] = Field(default=None, max_length=2000)
    adjusted_amount: Optional[float] = Field(default=None, ge=0)


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    claim_amount: Optional[float] = None
    approval_level: Literal["L1", "L2", "medical_reviewer"]
    status: Literal["pending", "approved", "denied", "escalated"]
    reviewer_name: Optional[str] = None
    decision_notes: Optional[str] = None
    adjusted_amount: Optional[float] = None
    sla_due_date: datetime
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class ApprovalListResponse(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int


# Payment Schemas
class PaymentCreate(BaseModel):
    claim_id: str
    amount: float = Field(gt=0)
    payment_method: Literal["ACH", "EFT", "wire", "check"]
    payee_name: str = Field(max_length=255)
    payee_account_last_four: Optional[str] = Field(default=None, max_length=4)
    notes: Optional[str] = Field(default=None, max_length=1000)


class PaymentUpdate(BaseModel):
    status: Optional[Literal["pending", "processing", "completed", "failed"]] = None
    transaction_reference: Optional[str] = Field(default=None, max_length=100)
    failure_reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_reference: str
    claim_id: str
    claim_number: Optional[str] = None
    amount: float
    payment_method: Literal["ACH", "EFT", "wire", "check"]
    status: Literal["pending", "processing", "completed", "failed"]
    payee_name: str
    payee_account_last_four: Optional[str] = None
    transaction_reference: Optional[str] = None
    failure_reason: Optional[str] = None
    processed_date: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_claims: int
    pending_claims: int
    approved_claims: int
    denied_claims: int
    pending_approvals: int
    total_paid_amount: float
    average_processing_days: float
    active_policyholders: int