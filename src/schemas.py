from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Policyholder Schemas
class PolicyholderBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    policy_number: str = Field(..., max_length=50)
    address: Optional[str] = Field(None, max_length=500)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v


class PolicyholderCreate(PolicyholderBase):
    pass


class PolicyholderUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal['active', 'inactive', 'suspended']] = None

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v


class PolicyholderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    policy_number: str
    address: Optional[str] = None
    status: Literal['active', 'inactive', 'suspended']
    created_at: datetime
    updated_at: datetime


class PolicyholderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PolicyholderResponse]
    total: int
    page: int
    page_size: int


# Claim Schemas
class ClaimBase(BaseModel):
    policyholder_id: str
    claim_type: Literal['health', 'auto', 'property', 'life']
    incident_date: date
    description: str = Field(..., max_length=2000)
    amount: float = Field(..., gt=0)


class ClaimCreate(ClaimBase):
    pass


class ClaimUpdate(BaseModel):
    claim_type: Optional[Literal['health', 'auto', 'property', 'life']] = None
    incident_date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=2000)
    amount: Optional[float] = Field(None, gt=0)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    policyholder_id: str
    policyholder_name: Optional[str] = None
    claim_type: Literal['health', 'auto', 'property', 'life']
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'rejected', 'paid']
    incident_date: date
    description: str
    amount: float
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int


# Document Schemas
class DocumentBase(BaseModel):
    claim_id: str
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    document_type: Literal['receipt', 'medical_report', 'photo', 'invoice', 'other']
    description: Optional[str] = Field(None, max_length=500)


class DocumentCreate(DocumentBase):
    pass


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    file_name: str
    file_url: str
    document_type: Literal['receipt', 'medical_report', 'photo', 'invoice', 'other']
    description: Optional[str] = None
    file_size_bytes: int
    created_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int


# Approval Schemas
class ApprovalBase(BaseModel):
    claim_id: str
    approver_name: str = Field(..., max_length=200)
    approver_level: Literal['junior', 'senior', 'manager']


class ApprovalCreate(ApprovalBase):
    pass


class ApprovalUpdate(BaseModel):
    status: Literal['pending', 'approved', 'rejected']
    comments: Optional[str] = Field(None, max_length=1000)


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    claim_number: Optional[str] = None
    approver_name: str
    approver_level: Literal['junior', 'senior', 'manager']
    status: Literal['pending', 'approved', 'rejected']
    comments: Optional[str] = None
    decided_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApprovalListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_claims: int
    pending_claims: int
    approved_claims: int
    rejected_claims: int
    total_policyholders: int
    total_amount_claimed: float
    total_amount_approved: float
    pending_approvals: int