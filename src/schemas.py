from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    ssn_last_four: Optional[str] = Field(None, min_length=4, max_length=4)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    insurance_member_id: Optional[str] = Field(None, max_length=50)
    insurance_group_number: Optional[str] = Field(None, max_length=50)
    insurance_payer_id: Optional[str] = None


class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    ssn_last_four: Optional[str] = Field(None, min_length=4, max_length=4)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    insurance_member_id: Optional[str] = Field(None, max_length=50)
    insurance_group_number: Optional[str] = Field(None, max_length=50)
    insurance_payer_id: Optional[str] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    ssn_last_four: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    insurance_member_id: Optional[str] = None
    insurance_group_number: Optional[str] = None
    insurance_payer_id: Optional[str] = None
    insurance_payer_name: Optional[str] = None
    insurance_status: Literal["verified", "pending", "expired", "uninsured"]
    eligibility_verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


class EligibilityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    is_eligible: bool
    coverage_status: Literal["active", "inactive", "terminated"]
    coverage_start_date: date
    coverage_end_date: Optional[date] = None
    copay_amount: float
    deductible_remaining: float
    out_of_pocket_max_remaining: float
    verification_timestamp: datetime
    payer_response_code: str


# Insurance Payer Schemas
class InsurancePayerCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    payer_id_code: str = Field(..., max_length=50)
    payer_type: Literal["commercial", "medicare", "medicaid", "tricare", "workers_comp"]
    address: Optional[str] = Field(None, max_length=500)
    phone: Optional[str] = Field(None, max_length=20)
    claims_submission_address: Optional[str] = Field(None, max_length=500)
    electronic_payer_id: Optional[str] = Field(None, max_length=50)
    is_active: bool = True


class InsurancePayerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    payer_type: Optional[Literal["commercial", "medicare", "medicaid", "tricare", "workers_comp"]] = None
    address: Optional[str] = Field(None, max_length=500)
    phone: Optional[str] = Field(None, max_length=20)
    claims_submission_address: Optional[str] = Field(None, max_length=500)
    electronic_payer_id: Optional[str] = Field(None, max_length=50)
    is_active: Optional[bool] = None


class InsurancePayerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    payer_id_code: str
    payer_type: Literal["commercial", "medicare", "medicaid", "tricare", "workers_comp"]
    address: Optional[str] = None
    phone: Optional[str] = None
    claims_submission_address: Optional[str] = None
    electronic_payer_id: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class InsurancePayerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[InsurancePayerResponse]
    total: int
    page: int
    page_size: int


# Claim Schemas
class ClaimCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    payer_id: str
    service_date: date
    service_end_date: Optional[date] = None
    place_of_service: str = Field(default="11", max_length=2)
    diagnosis_codes: List[str] = Field(..., min_length=1, max_length=12)
    referring_provider_npi: Optional[str] = Field(None, max_length=10)
    rendering_provider_npi: Optional[str] = Field(None, max_length=10)
    notes: Optional[str] = Field(None, max_length=1000)


class ClaimUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_date: Optional[date] = None
    service_end_date: Optional[date] = None
    place_of_service: Optional[str] = Field(None, max_length=2)
    diagnosis_codes: Optional[List[str]] = Field(None, min_length=1, max_length=12)
    referring_provider_npi: Optional[str] = Field(None, max_length=10)
    rendering_provider_npi: Optional[str] = Field(None, max_length=10)
    notes: Optional[str] = Field(None, max_length=1000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    patient_id: str
    patient_name: Optional[str] = None
    payer_id: str
    payer_name: Optional[str] = None
    service_date: date
    service_end_date: Optional[date] = None
    place_of_service: str
    diagnosis_codes: List[str]
    billed_amount: float
    allowed_amount: Optional[float] = None
    paid_amount: float
    patient_responsibility: float
    status: Literal["draft", "submitted", "accepted", "rejected", "paid", "denied", "appealed"]
    submitted_at: Optional[datetime] = None
    referring_provider_npi: Optional[str] = None
    rendering_provider_npi: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int


class ClaimLineItemCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    cpt_code: str = Field(..., min_length=5, max_length=5)
    modifier_codes: Optional[List[str]] = Field(None, max_length=4)
    description: Optional[str] = Field(None, max_length=500)
    units: float = Field(..., gt=0)
    unit_charge: float = Field(..., ge=0)
    diagnosis_pointer: List[int] = Field(..., min_length=1, max_length=4)


class ClaimLineItemUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    cpt_code: Optional[str] = Field(None, min_length=5, max_length=5)
    modifier_codes: Optional[List[str]] = Field(None, max_length=4)
    description: Optional[str] = Field(None, max_length=500)
    units: Optional[float] = Field(None, gt=0)
    unit_charge: Optional[float] = Field(None, ge=0)
    diagnosis_pointer: Optional[List[int]] = Field(None, min_length=1, max_length=4)


class ClaimLineItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    line_number: int
    cpt_code: str
    modifier_codes: Optional[List[str]] = None
    description: Optional[str] = None
    units: float
    unit_charge: float
    total_charge: float
    allowed_amount: Optional[float] = None
    paid_amount: float
    denial_code: Optional[str] = None
    denial_reason: Optional[str] = None
    diagnosis_pointer: List[int]
    created_at: datetime
    updated_at: datetime


class ClaimLineItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimLineItemResponse]


class ClaimSubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    submission_type: Literal["original", "corrected", "void"]
    clearinghouse: str
    tracking_number: Optional[str] = None
    status: Literal["pending", "accepted", "rejected"]
    rejection_reason: Optional[str] = None
    submitted_at: datetime
    acknowledged_at: Optional[datetime] = None


class ClaimDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_dob: Optional[date] = None
    patient_insurance_member_id: Optional[str] = None
    payer_id: str
    payer_name: Optional[str] = None
    service_date: date
    service_end_date: Optional[date] = None
    place_of_service: str
    diagnosis_codes: List[str]
    billed_amount: float
    allowed_amount: Optional[float] = None
    paid_amount: float
    patient_responsibility: float
    status: Literal["draft", "submitted", "accepted", "rejected", "paid", "denied", "appealed"]
    submitted_at: Optional[datetime] = None
    referring_provider_npi: Optional[str] = None
    rendering_provider_npi: Optional[str] = None
    notes: Optional[str] = None
    line_items: List[ClaimLineItemResponse]
    submission_history: List[ClaimSubmissionResponse]
    payments: List["PaymentResponse"]
    created_at: datetime
    updated_at: datetime


# Payment Schemas
class PaymentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    claim_id: str
    amount: float = Field(..., ge=0)
    payment_date: date
    payment_type: Literal["insurance", "patient", "adjustment"]
    payment_method: Literal["eft", "check", "credit_card", "cash"] = "eft"
    check_number: Optional[str] = Field(None, max_length=50)
    reference_number: Optional[str] = Field(None, max_length=100)
    payer_id: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=500)


class PaymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    amount: Optional[float] = Field(None, ge=0)
    payment_date: Optional[date] = None
    payment_method: Optional[Literal["eft", "check", "credit_card", "cash"]] = None
    check_number: Optional[str] = Field(None, max_length=50)
    reference_number: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    patient_name: Optional[str] = None
    amount: float
    payment_date: date
    payment_type: Literal["insurance", "patient", "adjustment"]
    payment_method: Literal["eft", "check", "credit_card", "cash"]
    check_number: Optional[str] = None
    reference_number: Optional[str] = None
    payer_id: Optional[str] = None
    payer_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_claims: int
    pending_claims: int
    total_billed: float
    total_collected: float
    collection_rate: float
    denied_claims: int
    denial_rate: float
    average_days_to_payment: float


class StatusBreakdownItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    count: int
    total_amount: float


class StatusBreakdownResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StatusBreakdownItem]


class RecentClaimsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]


ClaimDetailResponse.model_rebuild()