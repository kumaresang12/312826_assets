from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    ssn_last_four: Optional[str] = Field(default=None, max_length=4)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    insurance_payer_id: Optional[str] = Field(default=None, max_length=50)
    insurance_payer_name: Optional[str] = Field(default=None, max_length=200)
    insurance_member_id: Optional[str] = Field(default=None, max_length=50)
    insurance_group_number: Optional[str] = Field(default=None, max_length=50)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    insurance_payer_id: Optional[str] = Field(default=None, max_length=50)
    insurance_payer_name: Optional[str] = Field(default=None, max_length=200)
    insurance_member_id: Optional[str] = Field(default=None, max_length=50)
    insurance_group_number: Optional[str] = Field(default=None, max_length=50)


class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    insurance_status: Literal["verified", "pending", "expired", "uninsured"]
    eligibility_verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EligibilityResult(BaseModel):
    patient_id: str
    status: Literal["verified", "pending", "expired", "uninsured"]
    coverage_active: bool
    coverage_start_date: Optional[date] = None
    coverage_end_date: Optional[date] = None
    copay_amount: Optional[float] = None
    deductible_remaining: Optional[float] = None
    verified_at: datetime


# Claim Schemas
class ClaimBase(BaseModel):
    patient_id: str
    service_date: date
    diagnosis_codes: List[str] = Field(min_length=1, max_length=12)
    payer_id: str = Field(max_length=50)
    payer_name: str = Field(max_length=200)
    provider_npi: str = Field(max_length=10)
    provider_name: str = Field(max_length=200)
    facility_npi: Optional[str] = Field(default=None, max_length=10)
    facility_name: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimCreate(ClaimBase):
    pass


class ClaimUpdate(BaseModel):
    service_date: Optional[date] = None
    diagnosis_codes: Optional[List[str]] = Field(default=None, min_length=1, max_length=12)
    payer_id: Optional[str] = Field(default=None, max_length=50)
    payer_name: Optional[str] = Field(default=None, max_length=200)
    provider_npi: Optional[str] = Field(default=None, max_length=10)
    provider_name: Optional[str] = Field(default=None, max_length=200)
    facility_npi: Optional[str] = Field(default=None, max_length=10)
    facility_name: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    patient_id: str
    patient_name: Optional[str] = None
    service_date: date
    diagnosis_codes: List[str]
    total_amount: float
    allowed_amount: Optional[float] = None
    paid_amount: Optional[float] = None
    patient_responsibility: Optional[float] = None
    status: Literal["draft", "submitted", "accepted", "rejected", "paid", "denied", "appealed"]
    payer_id: str
    payer_name: str
    provider_npi: str
    provider_name: str
    facility_npi: Optional[str] = None
    facility_name: Optional[str] = None
    submission_date: Optional[datetime] = None
    adjudication_date: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ClaimSubmissionResult(BaseModel):
    claim_id: str
    claim_number: str
    submission_status: Literal["accepted", "rejected"]
    clearinghouse_tracking_id: str
    submitted_at: datetime
    errors: Optional[List[str]] = None


# Claim Line Item Schemas
class ClaimLineItemBase(BaseModel):
    cpt_code: str = Field(max_length=10)
    cpt_description: str = Field(max_length=500)
    modifier_1: Optional[str] = Field(default=None, max_length=2)
    modifier_2: Optional[str] = Field(default=None, max_length=2)
    units: int = Field(ge=1)
    charge_amount: float = Field(ge=0)


class ClaimLineItemCreate(ClaimLineItemBase):
    pass


class ClaimLineItemUpdate(BaseModel):
    cpt_code: Optional[str] = Field(default=None, max_length=10)
    cpt_description: Optional[str] = Field(default=None, max_length=500)
    modifier_1: Optional[str] = Field(default=None, max_length=2)
    modifier_2: Optional[str] = Field(default=None, max_length=2)
    units: Optional[int] = Field(default=None, ge=1)
    charge_amount: Optional[float] = Field(default=None, ge=0)


class ClaimLineItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    line_number: int
    cpt_code: str
    cpt_description: str
    modifier_1: Optional[str] = None
    modifier_2: Optional[str] = None
    units: int
    charge_amount: float
    allowed_amount: Optional[float] = None
    paid_amount: Optional[float] = None
    denial_code: Optional[str] = None
    denial_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimLineItemListResponse(BaseModel):
    items: List[ClaimLineItemResponse]


# Payment Schemas
class PaymentBase(BaseModel):
    claim_id: str
    payment_date: date
    amount: float = Field(ge=0)
    check_number: Optional[str] = Field(default=None, max_length=50)
    eft_trace_number: Optional[str] = Field(default=None, max_length=50)
    payer_id: str = Field(max_length=50)
    payer_name: str = Field(max_length=200)
    payment_method: Literal["check", "eft", "credit_card", "cash"]
    notes: Optional[str] = Field(default=None, max_length=2000)


class PaymentCreate(PaymentBase):
    pass


class PaymentUpdate(BaseModel):
    payment_date: Optional[date] = None
    amount: Optional[float] = Field(default=None, ge=0)
    check_number: Optional[str] = Field(default=None, max_length=50)
    eft_trace_number: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["pending", "reconciled", "variance", "written_off"]] = None
    variance_reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    patient_name: Optional[str] = None
    payment_date: date
    amount: float
    check_number: Optional[str] = None
    eft_trace_number: Optional[str] = None
    payer_id: str
    payer_name: str
    payment_method: Literal["check", "eft", "credit_card", "cash"]
    status: Literal["pending", "reconciled", "variance", "written_off"]
    variance_amount: Optional[float] = None
    variance_reason: Optional[str] = None
    reconciled_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Denial Schemas
class DenialResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    patient_name: Optional[str] = None
    denial_date: date
    denial_code: str
    denial_reason: Literal["missing_info", "not_covered", "pre_auth_required", "duplicate", "timely_filing", "coding_error", "other"]
    denial_description: str
    denied_amount: float
    status: Literal["new", "under_review", "appealed", "resolved", "written_off"]
    appeal_deadline: Optional[date] = None
    appeal_filed_date: Optional[date] = None
    appeal_notes: Optional[str] = None
    resolution_date: Optional[date] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DenialUpdate(BaseModel):
    status: Optional[Literal["new", "under_review", "appealed", "resolved", "written_off"]] = None
    appeal_notes: Optional[str] = Field(default=None, max_length=2000)
    resolution_date: Optional[date] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DenialListResponse(BaseModel):
    items: List[DenialResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AppealCreate(BaseModel):
    appeal_notes: str = Field(max_length=2000)


# Dashboard Schemas
class DashboardSummary(BaseModel):
    total_claims_mtd: int
    total_billed_mtd: float
    total_collected_mtd: float
    collection_rate: float
    pending_claims: int
    denied_claims: int
    denial_rate: float
    average_days_to_payment: float
    outstanding_ar: float
    ar_over_90_days: float


class ClaimsTrendDataPoint(BaseModel):
    date: date
    submitted: int
    paid: int
    denied: int
    amount_billed: float
    amount_collected: float


class ClaimsTrend(BaseModel):
    period: str
    data_points: List[ClaimsTrendDataPoint]


class DenialByReason(BaseModel):
    reason: str
    count: int
    amount: float
    percentage: float


class DenialByPayer(BaseModel):
    payer_name: str
    count: int
    amount: float


class DenialAnalysis(BaseModel):
    total_denials: int
    total_denied_amount: float
    by_reason: List[DenialByReason]
    by_payer: List[DenialByPayer]