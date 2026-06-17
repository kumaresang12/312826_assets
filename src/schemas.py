from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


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
    address: Optional[str] = Field(default=None, max_length=500)
    policy_number: str = Field(..., max_length=50)
    policy_type: Optional[Literal["auto", "property", "liability", "health"]] = None
    status: Literal["active", "inactive", "suspended"] = "active"


class PolicyholderCreate(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    policy_number: str = Field(..., max_length=50)
    policy_type: Optional[Literal["auto", "property", "liability", "health"]] = None
    status: Literal["active", "inactive", "suspended"] = "active"


class PolicyholderUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    policy_type: Optional[Literal["auto", "property", "liability", "health"]] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class PolicyholderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    phone: str
    address: Optional[str] = None
    policy_number: str
    policy_type: Optional[Literal["auto", "property", "liability", "health"]] = None
    status: Literal["active", "inactive", "suspended"]
    created_at: datetime
    updated_at: datetime


# Claim Schemas
class ClaimCreate(BaseModel):
    policyholder_id: str
    claim_type: Literal["auto", "property", "liability", "health"]
    loss_date: date
    loss_location: Optional[str] = Field(default=None, max_length=500)
    description: str = Field(..., max_length=2000)
    estimated_amount: Optional[float] = Field(default=None, ge=0)


class ClaimUpdate(BaseModel):
    loss_date: Optional[date] = None
    loss_location: Optional[str] = Field(default=None, max_length=500)
    description: Optional[str] = Field(default=None, max_length=2000)
    estimated_amount: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["draft", "submitted", "assigned", "in_review", "pending_approval", "approved", "denied", "settlement_in_progress", "paid", "closed"]] = None
    assigned_to_id: Optional[str] = None


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    claim_type: Literal["auto", "property", "liability", "health"]
    loss_date: date
    loss_location: Optional[str] = None
    description: str
    estimated_amount: Optional[float] = None
    status: Literal["draft", "submitted", "assigned", "in_review", "pending_approval", "approved", "denied", "settlement_in_progress", "paid", "closed"]
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Assessment Schemas
class AssessmentCreate(BaseModel):
    claim_id: str
    assessor_id: Optional[str] = None
    assessment_type: Literal["initial", "supplemental", "final"]
    damage_description: str = Field(..., max_length=2000)
    damage_severity: Optional[Literal["minor", "moderate", "severe", "total_loss"]] = None
    recommended_amount: Optional[float] = Field(default=None, ge=0)
    reserve_amount: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AssessmentUpdate(BaseModel):
    damage_description: Optional[str] = Field(default=None, max_length=2000)
    damage_severity: Optional[Literal["minor", "moderate", "severe", "total_loss"]] = None
    recommended_amount: Optional[float] = Field(default=None, ge=0)
    reserve_amount: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["pending", "in_progress", "completed", "approved", "rejected"]] = None


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    assessor_id: Optional[str] = None
    assessor_name: Optional[str] = None
    assessment_type: Literal["initial", "supplemental", "final"]
    damage_description: str
    damage_severity: Optional[Literal["minor", "moderate", "severe", "total_loss"]] = None
    recommended_amount: Optional[float] = None
    reserve_amount: Optional[float] = None
    approved_amount: Optional[float] = None
    status: Literal["pending", "in_progress", "completed", "approved", "rejected"]
    notes: Optional[str] = None
    assessment_date: datetime
    created_at: datetime
    updated_at: datetime


# Document Schemas
class DocumentCreate(BaseModel):
    claim_id: str
    file_name: str = Field(..., max_length=255)
    document_type: Literal["photo", "report", "invoice", "receipt", "police_report", "medical_record", "other"]
    file_url: str = Field(..., max_length=500)
    file_size: Optional[int] = Field(default=None, ge=0)
    mime_type: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    file_name: str
    document_type: Literal["photo", "report", "invoice", "receipt", "police_report", "medical_record", "other"]
    file_url: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    description: Optional[str] = None
    uploaded_by_id: Optional[str] = None
    uploaded_by_name: Optional[str] = None
    created_at: datetime


# Settlement Schemas
class SettlementCreate(BaseModel):
    claim_id: str
    settlement_amount: float = Field(..., ge=0)
    payment_method: Literal["ach", "wire", "check"]
    payee_name: Optional[str] = Field(default=None, max_length=200)
    payee_account: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class SettlementUpdate(BaseModel):
    settlement_amount: Optional[float] = Field(default=None, ge=0)
    payment_method: Optional[Literal["ach", "wire", "check"]] = None
    payee_name: Optional[str] = Field(default=None, max_length=200)
    payee_account: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class SettlementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    settlement_amount: float
    payment_method: Literal["ach", "wire", "check"]
    payee_name: Optional[str] = None
    payee_account: Optional[str] = None
    status: Literal["draft", "pending_approval", "approved", "rejected", "processing", "paid", "failed"]
    notes: Optional[str] = None
    approved_by_id: Optional[str] = None
    approved_by_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    payment_reference: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# User Schemas
class UserCreate(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["policyholder", "claims_processor", "underwriter", "settlement_specialist", "finance", "auditor", "admin"]
    department: Optional[str] = Field(default=None, max_length=100)
    is_active: bool = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["policyholder", "claims_processor", "underwriter", "settlement_specialist", "finance", "auditor", "admin"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    role: Literal["policyholder", "claims_processor", "underwriter", "settlement_specialist", "finance", "auditor", "admin"]
    department: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_claims: int
    pending_claims: int
    in_review_claims: int
    approved_claims: int
    total_settlements: int
    pending_settlements: int
    paid_settlements: int
    total_settlement_amount: float
    pending_assessments: int
    active_policyholders: int


# Pagination Response Schemas
class PolicyholderListResponse(BaseModel):
    items: List[PolicyholderResponse]
    total: int
    page: int
    page_size: int


class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int


class AssessmentListResponse(BaseModel):
    items: List[AssessmentResponse]
    total: int
    page: int
    page_size: int


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int


class SettlementListResponse(BaseModel):
    items: List[SettlementResponse]
    total: int
    page: int
    page_size: int


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int


# Request bodies for specific actions
class AssignClaimRequest(BaseModel):
    assigned_to_id: str


class UpdateClaimStatusRequest(BaseModel):
    status: Literal["draft", "submitted", "assigned", "in_review", "pending_approval", "approved", "denied", "settlement_in_progress", "paid", "closed"]
    notes: Optional[str] = Field(default=None, max_length=1000)


class ApproveAssessmentRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    approved_amount: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ApproveSettlementRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    notes: Optional[str] = Field(default=None, max_length=1000)