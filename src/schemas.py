from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Policyholder schemas
class PolicyholderBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    policy_number: str = Field(..., max_length=50)
    address: Optional[str] = Field(None, max_length=500)


class PolicyholderCreate(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    policy_number: str = Field(..., max_length=50)
    address: Optional[str] = Field(None, max_length=500)


class PolicyholderUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)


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


class PolicyholderListResponse(BaseModel):
    items: List[PolicyholderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Claim schemas
ClaimType = Literal["auto", "property", "liability", "health"]
ClaimStatus = Literal["draft", "submitted", "assigned", "in_review", "pending_approval", "approved", "denied", "settled", "closed"]


class ClaimCreate(BaseModel):
    policyholder_id: str
    claim_type: ClaimType
    loss_date: date
    loss_description: str = Field(..., max_length=2000)
    loss_amount: float = Field(..., ge=0)
    loss_location: Optional[str] = Field(None, max_length=500)


class ClaimUpdate(BaseModel):
    loss_description: Optional[str] = Field(None, max_length=2000)
    loss_amount: Optional[float] = Field(None, ge=0)
    loss_location: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=2000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    claim_type: ClaimType
    status: ClaimStatus
    loss_date: date
    loss_description: str
    loss_amount: float
    loss_location: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ClaimAssignRequest(BaseModel):
    assigned_to_id: str


class ClaimStatusUpdateRequest(BaseModel):
    status: ClaimStatus
    notes: Optional[str] = Field(None, max_length=1000)


# Assessment schemas
AssessmentStatus = Literal["pending", "in_progress", "completed", "approved", "rejected"]


class AssessmentCreate(BaseModel):
    claim_id: str
    damage_description: str = Field(..., max_length=2000)
    estimated_repair_cost: float = Field(..., ge=0)
    reserve_amount: float = Field(..., ge=0)
    liability_percentage: Optional[int] = Field(None, ge=0, le=100)
    adjuster_notes: Optional[str] = Field(None, max_length=2000)


class AssessmentUpdate(BaseModel):
    damage_description: Optional[str] = Field(None, max_length=2000)
    estimated_repair_cost: Optional[float] = Field(None, ge=0)
    reserve_amount: Optional[float] = Field(None, ge=0)
    liability_percentage: Optional[int] = Field(None, ge=0, le=100)
    adjuster_notes: Optional[str] = Field(None, max_length=2000)


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    status: AssessmentStatus
    damage_description: str
    estimated_repair_cost: float
    reserve_amount: float
    liability_percentage: Optional[int] = None
    adjuster_notes: Optional[str] = None
    approval_notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AssessmentListResponse(BaseModel):
    items: List[AssessmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AssessmentApproveRequest(BaseModel):
    approval_notes: Optional[str] = Field(None, max_length=1000)


class AssessmentRejectRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=1000)


# Settlement schemas
SettlementStatus = Literal["pending", "approved", "paid", "cancelled"]
PaymentMethod = Literal["ach", "wire", "check"]


class SettlementCreate(BaseModel):
    claim_id: str
    settlement_amount: float = Field(..., ge=0)
    payee_name: str = Field(..., max_length=200)
    payment_method: Optional[PaymentMethod] = None
    notes: Optional[str] = Field(None, max_length=1000)


class SettlementUpdate(BaseModel):
    settlement_amount: Optional[float] = Field(None, ge=0)
    payee_name: Optional[str] = Field(None, max_length=200)
    payment_method: Optional[PaymentMethod] = None
    notes: Optional[str] = Field(None, max_length=1000)


class SettlementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    status: SettlementStatus
    settlement_amount: float
    payee_name: str
    payment_method: Optional[PaymentMethod] = None
    payment_reference: Optional[str] = None
    payment_date: Optional[datetime] = None
    approval_notes: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SettlementListResponse(BaseModel):
    items: List[SettlementResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class SettlementApproveRequest(BaseModel):
    approval_notes: Optional[str] = Field(None, max_length=1000)


class SettlementPaymentRequest(BaseModel):
    payment_method: PaymentMethod
    payment_reference: Optional[str] = Field(None, max_length=100)


# Document schemas
DocumentType = Literal["photo", "invoice", "police_report", "medical_record", "other"]


class DocumentCreate(BaseModel):
    claim_id: str
    file_name: str = Field(..., max_length=255)
    document_type: DocumentType
    file_url: str = Field(..., max_length=1000)
    file_size: Optional[int] = Field(None, ge=0)
    description: Optional[str] = Field(None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    file_name: str
    document_type: DocumentType
    file_url: str
    file_size: Optional[int] = None
    description: Optional[str] = None
    created_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# User schemas
UserRole = Literal["policyholder", "claims_processor", "underwriter", "settlement_specialist", "finance", "auditor"]


class UserCreate(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: UserRole


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: UserRole
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class ClaimsByType(BaseModel):
    claim_type: str
    count: int


class ClaimsByStatus(BaseModel):
    status: str
    count: int


class DashboardStats(BaseModel):
    total_claims: int
    pending_claims: int
    approved_claims: int
    total_settlements: int
    pending_settlements: int
    total_paid_amount: float
    claims_by_type: List[ClaimsByType]
    claims_by_status: List[ClaimsByStatus]


# Health check
class HealthResponse(BaseModel):
    status: str