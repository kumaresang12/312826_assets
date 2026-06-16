from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    ssn_last_four: Optional[str] = Field(default=None, min_length=4, max_length=4)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=2)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    insurance_payer_name: Optional[str] = Field(default=None, max_length=200)
    insurance_payer_id: Optional[str] = Field(default=None, max_length=50)
    insurance_member_id: Optional[str] = Field(default=None, max_length=50)
    insurance_group_number: Optional[str] = Field(default=None, max_length=50)
    insurance_plan_type: Optional[Literal["hmo", "ppo", "epo", "pos", "hdhp", "medicare", "medicaid", "other"]] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=2)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    insurance_payer_name: Optional[str] = Field(default=None, max_length=200)
    insurance_payer_id: Optional[str] = Field(default=None, max_length=50)
    insurance_member_id: Optional[str] = Field(default=None, max_length=50)
    insurance_group_number: Optional[str] = Field(default=None, max_length=50)
    insurance_plan_type: Optional[Literal["hmo", "ppo", "epo", "pos", "hdhp", "medicare", "medicaid", "other"]] = None
    insurance_status: Optional[Literal["verified", "pending", "expired", "uninsured"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    middle_name: Optional[str] = None
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    ssn_last_four: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    insurance_payer_name: Optional[str] = None
    insurance_payer_id: Optional[str] = None
    insurance_member_id: Optional[str] = None
    insurance_group_number: Optional[str] = None
    insurance_plan_type: Optional[Literal["hmo", "ppo", "epo", "pos", "hdhp", "medicare", "medicaid", "other"]] = None
    insurance_status: Optional[Literal["verified", "pending", "expired", "uninsured"]] = None
    last_eligibility_check: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EligibilityRequest(BaseModel):
    service_date: date
    service_type_code: Optional[str] = Field(default=None, max_length=10)


class EligibilityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    is_eligible: bool
    coverage_status: Literal["active", "inactive", "terminated"]
    effective_date: date
    termination_date: Optional[date] = None
    copay_amount: float
    deductible_remaining: float
    out_of_pocket_remaining: float
    coverage_details: Optional[str] = None
    verified_at: datetime


# Claim Schemas
class ClaimBase(BaseModel):
    patient_id: str
    service_date: date
    service_end_date: Optional[date] = None
    provider_npi: str = Field(max_length=10)
    provider_name: Optional[str] = Field(default=None, max_length=200)
    facility_npi: str = Field(max_length=10)
    facility_name: Optional[str] = Field(default=None, max_length=200)
    place_of_service_code: str = Field(max_length=2)
    primary_diagnosis_code: Optional[str] = Field(default=None, max_length=10)
    secondary_diagnosis_codes: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimCreate(ClaimBase):
    pass


class ClaimUpdate(BaseModel):
    service_date: Optional[date] = None
    service_end_date: Optional[date] = None
    provider_npi: Optional[str] = Field(default=None, max_length=10)
    provider_name: Optional[str] = Field(default=None, max_length=200)
    facility_npi: Optional[str] = Field(default=None, max_length=10)
    facility_name: Optional[str] = Field(default=None, max_length=200)
    place_of_service_code: Optional[str] = Field(default=None, max_length=2)
    primary_diagnosis_code: Optional[str] = Field(default=None, max_length=10)
    secondary_diagnosis_codes: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    patient_id: str
    patient_name: Optional[str] = None
    status: Literal["draft", "submitted", "accepted", "rejected", "paid", "denied", "appealed"]
    service_date: date
    service_end_date: Optional[date] = None
    provider_npi: str
    provider_name: Optional[str] = None
    facility_npi: str
    facility_name: Optional[str] = None
    place_of_service_code: str
    primary_diagnosis_code: Optional[str] = None
    secondary_diagnosis_codes: Optional[List[str]] = None
    total_charge_amount: float
    total_allowed_amount: float
    total_paid_amount: float
    patient_responsibility: float
    submitted_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Claim Line Item Schemas
class ClaimLineItemBase(BaseModel):
    cpt_code: str = Field(max_length=10)
    cpt_description: Optional[str] = Field(default=None, max_length=500)
    modifier_codes: Optional[List[str]] = None
    service_date: date
    units: int = Field(ge=1)
    charge_amount: float = Field(ge=0)
    diagnosis_pointers: Optional[List[int]] = None


class ClaimLineItemCreate(ClaimLineItemBase):
    pass


class ClaimLineItemUpdate(BaseModel):
    cpt_code: Optional[str] = Field(default=None, max_length=10)
    cpt_description: Optional[str] = Field(default=None, max_length=500)
    modifier_codes: Optional[List[str]] = None
    service_date: Optional[date] = None
    units: Optional[int] = Field(default=None, ge=1)
    charge_amount: Optional[float] = Field(default=None, ge=0)
    diagnosis_pointers: Optional[List[int]] = None


class ClaimLineItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    line_number: int
    cpt_code: str
    cpt_description: Optional[str] = None
    modifier_codes: Optional[List[str]] = None
    service_date: date
    units: int
    charge_amount: float
    allowed_amount: float
    paid_amount: float
    adjustment_amount: float
    diagnosis_pointers: Optional[List[int]] = None
    created_at: datetime
    updated_at: datetime


# Payment Schemas
class PaymentBase(BaseModel):
    claim_id: str
    payment_type: Literal["insurance", "patient", "adjustment"]
    amount: float
    payment_date: date
    payment_method: Optional[Literal["eft", "check", "credit_card", "cash", "adjustment"]] = None
    check_number: Optional[str] = Field(default=None, max_length=50)
    era_file_reference: Optional[str] = Field(default=None, max_length=200)
    payer_claim_control_number: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=1000)


class PaymentCreate(PaymentBase):
    pass


class PaymentUpdate(BaseModel):
    amount: Optional[float] = None
    payment_date: Optional[date] = None
    payment_method: Optional[Literal["eft", "check", "credit_card", "cash", "adjustment"]] = None
    check_number: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["pending", "posted", "reconciled", "disputed"]] = None


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_reference: str
    claim_id: str
    claim_number: Optional[str] = None
    payment_type: Literal["insurance", "patient", "adjustment"]
    amount: float
    payment_date: date
    payment_method: Optional[Literal["eft", "check", "credit_card", "cash", "adjustment"]] = None
    check_number: Optional[str] = None
    era_file_reference: Optional[str] = None
    payer_claim_control_number: Optional[str] = None
    status: Literal["pending", "posted", "reconciled", "disputed"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Denial Schemas
class DenialBase(BaseModel):
    claim_id: str
    denial_code: str = Field(max_length=10)
    denial_reason: str = Field(max_length=500)
    denial_category: Optional[Literal["eligibility", "authorization", "coding", "timely_filing", "medical_necessity", "duplicate", "other"]] = None
    denied_amount: float
    denial_date: date
    appeal_deadline: Optional[date] = None
    remark_codes: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class DenialCreate(DenialBase):
    pass


class DenialUpdate(BaseModel):
    denial_reason: Optional[str] = Field(default=None, max_length=500)
    denial_category: Optional[Literal["eligibility", "authorization", "coding", "timely_filing", "medical_necessity", "duplicate", "other"]] = None
    status: Optional[Literal["open", "under_review", "appealed", "resolved", "written_off"]] = None
    appeal_reason: Optional[str] = Field(default=None, max_length=2000)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppealRequest(BaseModel):
    appeal_reason: str = Field(max_length=2000)
    supporting_documentation: str = Field(max_length=500)


class DenialResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    patient_name: Optional[str] = None
    denial_code: str
    denial_reason: str
    denial_category: Optional[Literal["eligibility", "authorization", "coding", "timely_filing", "medical_necessity", "duplicate", "other"]] = None
    denied_amount: float
    denial_date: date
    appeal_deadline: Optional[date] = None
    days_until_appeal_deadline: Optional[int] = None
    remark_codes: Optional[List[str]] = None
    status: Literal["open", "under_review", "appealed", "resolved", "written_off"]
    appeal_reason: Optional[str] = None
    appeal_filed_at: Optional[datetime] = None
    supporting_documentation: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DenialListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DenialResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_claims: int
    claims_submitted: int
    claims_paid: int
    claims_denied: int
    total_billed_amount: float
    total_collected_amount: float
    total_outstanding_amount: float
    collection_rate_percentage: float
    denial_rate_percentage: float
    average_days_to_payment: float
    pending_appeals: int
    appeals_due_this_week: int
    patients_pending_verification: int


class ClaimsByStatusItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    count: int
    total_amount: float


class DenialTrendItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    denial_count: int
    denial_amount: float
    category: Optional[str] = None


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action: Literal["create", "read", "update", "delete", "submit", "verify"]
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    user_role: Optional[str] = None
    ip_address: Optional[str] = None
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    timestamp: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ClaimDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    patient_insurance_payer: Optional[str] = None
    patient_member_id: Optional[str] = None
    status: Literal["draft", "submitted", "accepted", "rejected", "paid", "denied", "appealed"]
    service_date: date
    service_end_date: Optional[date] = None
    provider_npi: str
    provider_name: Optional[str] = None
    facility_npi: str
    facility_name: Optional[str] = None
    place_of_service_code: str
    primary_diagnosis_code: Optional[str] = None
    secondary_diagnosis_codes: Optional[List[str]] = None
    total_charge_amount: float
    total_allowed_amount: float
    total_paid_amount: float
    patient_responsibility: float
    submitted_at: Optional[datetime] = None
    notes: Optional[str] = None
    line_items: List[ClaimLineItemResponse]
    payments: List[PaymentResponse]
    denials: List[DenialResponse]
    created_at: datetime
    updated_at: datetime