from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone_number: str = Field(..., max_length=15)
    date_of_birth: date
    pan_number: Optional[str] = Field(default=None, max_length=10)
    aadhar_number: Optional[str] = Field(default=None, max_length=12)
    address_line1: Optional[str] = Field(default=None, max_length=500)
    address_line2: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal['SALARIED', 'SELF_EMPLOYED', 'BUSINESS', 'RETIRED', 'STUDENT']] = None
    annual_income: Optional[float] = Field(default=None, ge=0)


class CustomerUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone_number: Optional[str] = Field(default=None, max_length=15)
    address_line1: Optional[str] = Field(default=None, max_length=500)
    address_line2: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal['SALARIED', 'SELF_EMPLOYED', 'BUSINESS', 'RETIRED', 'STUDENT']] = None
    annual_income: Optional[float] = Field(default=None, ge=0)
    risk_category: Optional[Literal['LOW', 'MEDIUM', 'HIGH']] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    full_name: str
    email: str
    phone_number: str
    date_of_birth: date
    pan_number: Optional[str] = None
    aadhar_number: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    employment_type: Optional[Literal['SALARIED', 'SELF_EMPLOYED', 'BUSINESS', 'RETIRED', 'STUDENT']] = None
    annual_income: Optional[float] = None
    kyc_status: Literal['PENDING', 'IN_PROGRESS', 'VERIFIED', 'REJECTED']
    risk_category: Optional[Literal['LOW', 'MEDIUM', 'HIGH']] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# KYC Schemas
class KYCInitiateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pan_number: str = Field(..., max_length=10)
    aadhar_number: str = Field(..., max_length=12)


class KYCUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    kyc_status: Literal['PENDING', 'IN_PROGRESS', 'VERIFIED', 'REJECTED']
    verification_notes: Optional[str] = Field(default=None, max_length=1000)


# Loan Application Schemas
class LoanApplicationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    loan_type: Literal['PERSONAL', 'HOME', 'AUTO', 'SME']
    requested_amount: float = Field(..., ge=1000)
    tenure_months: int = Field(..., ge=6, le=360)
    purpose: str = Field(..., max_length=500)
    collateral_description: Optional[str] = Field(default=None, max_length=1000)
    collateral_value: Optional[float] = Field(default=None, ge=0)


class LoanApplicationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    requested_amount: Optional[float] = Field(default=None, ge=1000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_description: Optional[str] = Field(default=None, max_length=1000)
    collateral_value: Optional[float] = Field(default=None, ge=0)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_type: Literal['PERSONAL', 'HOME', 'AUTO', 'SME']
    requested_amount: float
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    tenure_months: int
    purpose: str
    status: Literal['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RISK_ASSESSMENT', 'APPROVED', 'REJECTED', 'DISBURSED', 'ACTIVE', 'CLOSED', 'DEFAULT']
    collateral_description: Optional[str] = None
    collateral_value: Optional[float] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LoanApprovalRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    approved_amount: float = Field(..., ge=1000)
    interest_rate: float = Field(..., ge=0, le=50)
    approval_notes: Optional[str] = Field(default=None, max_length=1000)


class LoanRejectionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rejection_reason: str = Field(..., max_length=1000)


# Document Schemas
class DocumentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    loan_application_id: Optional[str] = None
    document_type: Literal['SALARY_SLIP', 'BANK_STATEMENT', 'ITR', 'PROPERTY_DEED', 'INSURANCE', 'IDENTITY', 'ADDRESS', 'EMPLOYMENT_LETTER']
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size_bytes: Optional[int] = Field(default=None, ge=0)
    mime_type: Optional[str] = Field(default=None, max_length=100)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_application_id: Optional[str] = None
    document_type: Literal['SALARY_SLIP', 'BANK_STATEMENT', 'ITR', 'PROPERTY_DEED', 'INSURANCE', 'IDENTITY', 'ADDRESS', 'EMPLOYMENT_LETTER']
    file_name: str
    file_url: str
    file_size_bytes: Optional[int] = None
    mime_type: Optional[str] = None
    file_hash: str
    verification_status: Literal['PENDING', 'VERIFIED', 'REJECTED']
    verification_notes: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DocumentVerificationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    verification_status: Literal['VERIFIED', 'REJECTED']
    verification_notes: Optional[str] = Field(default=None, max_length=1000)


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    customers_pending_kyc: int
    customers_verified: int
    total_loan_applications: int
    applications_pending_review: int
    applications_approved: int
    applications_rejected: int
    total_documents: int
    documents_pending_verification: int
    total_disbursed_amount: float