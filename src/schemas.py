from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Policyholder schemas
class PolicyholderBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    policy_number: str = Field(max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)


class PolicyholderCreate(PolicyholderBase):
    pass


class PolicyholderUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)


class PolicyholderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    policy_number: str
    address: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Claim schemas
class ClaimBase(BaseModel):
    policyholder_id: str
    loss_date: date
    loss_type: Literal["auto", "property", "liability", "health", "other"]
    loss_description: str = Field(max_length=2000)
    loss_location: Optional[str] = Field(default=None, max_length=500)
    estimated_amount: Optional[float] = Field(default=None, ge=0)


class ClaimCreate(ClaimBase):
    pass


class ClaimUpdate(BaseModel):
    loss_description: Optional[str] = Field(default=None, max_length=2000)
    loss_location: Optional[str] = Field(default=None, max_length=500)
    estimated_amount: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["draft", "submitted", "assigned", "in_review", "approved", "denied", "settled", "closed"]] = None


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    policy_number: Optional[str] = None
    loss_date: date
    loss_type: Literal["auto", "property", "liability", "health", "other"]
    loss_description: str
    loss_location: Optional[str] = None
    estimated_amount: Optional[float] = None
    status: Literal["draft", "submitted", "assigned", "in_review", "approved", "denied", "settled", "closed"]
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimAssign(BaseModel):
    assigned_to_id: str


# Assessment schemas
class AssessmentBase(BaseModel):
    claim_id: str
    damage_description: str = Field(max_length=2000)
    reserve_amount: float = Field(ge=0)
    recommended_amount: Optional[float] = Field(default=None, ge=0)
    assessment_notes: Optional[str] = Field(default=None, max_length=2000)


class AssessmentCreate(AssessmentBase):
    pass


class AssessmentUpdate(BaseModel):
    damage_description: Optional[str] = Field(default=None, max_length=2000)
    reserve_amount: Optional[float] = Field(default=None, ge=0)
    recommended_amount: Optional[float] = Field(default=None, ge=0)
    assessment_notes: Optional[str] = Field(default=None, max_length=2000)


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    assessor_id: Optional[str] = None
    assessor_name: Optional[str] = None
    damage_description: str
    reserve_amount: float
    recommended_amount: Optional[float] = None
    assessment_notes: Optional[str] = None
    status: Literal["pending", "in_progress", "pending_approval", "approved", "denied"]
    approval_notes: Optional[str] = None
    denial_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AssessmentApprove(BaseModel):
    approval_notes: Optional[str] = Field(default=None, max_length=1000)


class AssessmentDeny(BaseModel):
    denial_reason: str = Field(max_length=1000)


# Settlement schemas
class SettlementBase(BaseModel):
    claim_id: str
    settlement_amount: float = Field(ge=0)
    payment_method: Literal["ach", "wire", "check"]
    payee_name: Optional[str] = Field(default=None, max_length=200)
    settlement_notes: Optional[str] = Field(default=None, max_length=2000)


class SettlementCreate(SettlementBase):
    pass


class SettlementUpdate(BaseModel):
    settlement_amount: Optional[float] = Field(default=None, ge=0)
    payment_method: Optional[Literal["ach", "wire", "check"]] = None
    payee_name: Optional[str] = Field(default=None, max_length=200)
    settlement_notes: Optional[str] = Field(default=None, max_length=2000)


class SettlementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    settlement_amount: float
    payment_method: Literal["ach", "wire", "check"]
    payee_name: Optional[str] = None
    settlement_notes: Optional[str] = None
    status: Literal["pending", "in_progress", "pending_approval", "approved", "paid", "closed"]
    payment_reference: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Document schemas
class DocumentBase(BaseModel):
    claim_id: str
    file_name: str = Field(max_length=255)
    document_type: Literal["photo", "police_report", "medical_record", "invoice", "estimate", "other"]
    file_url: str = Field(max_length=1000)
    file_size: Optional[int] = Field(default=None, ge=0)
    description: Optional[str] = Field(default=None, max_length=500)


class DocumentCreate(DocumentBase):
    pass


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    file_name: str
    document_type: Literal["photo", "police_report", "medical_record", "invoice", "estimate", "other"]
    file_url: str
    file_size: Optional[int] = None
    description: Optional[str] = None
    uploaded_by_id: Optional[str] = None
    uploaded_by_name: Optional[str] = None
    created_at: datetime


# User schemas
class UserBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["policyholder", "claims_processor", "underwriter", "settlement_specialist", "finance", "auditor"]
    phone: Optional[str] = Field(default=None, max_length=20)


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["policyholder", "claims_processor", "underwriter", "settlement_specialist", "finance", "auditor"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: Literal["policyholder", "claims_processor", "underwriter", "settlement_specialist", "finance", "auditor"]
    phone: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Dashboard stats
class DashboardStats(BaseModel):
    total_claims: int
    claims_by_status: dict[str, int]
    pending_assessments: int
    pending_settlements: int
    total_reserved_amount: float
    total_paid_amount: float


# Pagination response
class PaginatedPolicyholderResponse(BaseModel):
    items: list[PolicyholderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedClaimResponse(BaseModel):
    items: list[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAssessmentResponse(BaseModel):
    items: list[AssessmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedSettlementResponse(BaseModel):
    items: list[SettlementResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDocumentResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedUserResponse(BaseModel):
    items: list[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int