from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Policyholder Schemas
class PolicyholderBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default="USA", max_length=100)
    plan_type: Literal["basic", "standard", "premium", "platinum"]
    coverage_start_date: Optional[date] = None
    coverage_end_date: Optional[date] = None
    group_number: Optional[str] = Field(default=None, max_length=50)


class PolicyholderCreate(PolicyholderBase):
    pass


class PolicyholderUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    plan_type: Optional[Literal["basic", "standard", "premium", "platinum"]] = None
    coverage_end_date: Optional[date] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class PolicyholderResponse(PolicyholderBase):
    id: str
    member_id: str
    status: Literal["active", "inactive", "suspended"]
    created_at: datetime
    updated_at: datetime


class PolicyholderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[PolicyholderResponse]
    total: int
    page: int
    page_size: int


# Claim Schemas
class ClaimBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    policyholder_id: str
    claim_type: Literal["inpatient", "outpatient", "pharmacy", "dental", "vision"]
    service_date: date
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
    model_config = ConfigDict(from_attributes=True)
    diagnosis_code: Optional[str] = Field(default=None, max_length=20)
    diagnosis_description: Optional[str] = Field(default=None, max_length=500)
    procedure_code: Optional[str] = Field(default=None, max_length=20)
    procedure_description: Optional[str] = Field(default=None, max_length=500)
    billed_amount: Optional[float] = Field(default=None, gt=0)
    provider_name: Optional[str] = Field(default=None, max_length=255)
    provider_npi: Optional[str] = Field(default=None, max_length=10)
    facility_name: Optional[str] = Field(default=None, max_length=255)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    member_id: Optional[str] = None
    claim_type: Literal["inpatient", "outpatient", "pharmacy", "dental", "vision"]
    service_date: date
    diagnosis_code: str
    diagnosis_description: Optional[str] = None
    procedure_code: str
    procedure_description: Optional[str] = None
    billed_amount: float
    approved_amount: Optional[float] = None
    provider_name: str
    provider_npi: str
    facility_name: Optional[str] = None
    status: Literal["submitted", "in_review", "pending_approval", "approved", "denied", "paid"]
    approval_level: Optional[Literal["L1", "L2", "medical_review"]] = None
    denial_reason: Optional[str] = None
    notes: Optional[str] = None
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ClaimResponse]
    total: int
    page: int
    page_size: int


class ClaimApproval(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    approved_amount: float = Field(ge=0)
    approval_notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimDenial(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    denial_reason: str = Field(max_length=2000)


# Payment Schemas
class PaymentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    claim_id: str
    amount: float = Field(gt=0)
    payment_method: Literal["ach", "eft", "wire", "check"]
    payee_name: str = Field(max_length=255)
    payee_account_last4: Optional[str] = Field(default=None, max_length=4)
    notes: Optional[str] = Field(default=None, max_length=1000)


class PaymentCreate(PaymentBase):
    pass


class PaymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "processing", "completed", "failed"]] = None
    transaction_reference: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    claim_id: str
    claim_number: Optional[str] = None
    amount: float
    payment_method: Literal["ach", "eft", "wire", "check"]
    payee_name: str
    payee_account_last4: Optional[str] = None
    status: Literal["pending", "processing", "completed", "failed"]
    transaction_reference: Optional[str] = None
    payment_date: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[PaymentResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_claims: int
    claims_submitted: int
    claims_in_review: int
    claims_pending_approval: int
    claims_approved: int
    claims_denied: int
    claims_paid: int
    total_billed_amount: float
    total_approved_amount: float
    total_paid_amount: float
    active_policyholders: int
    pending_payments: int