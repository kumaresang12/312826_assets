from datetime import datetime, date
from typing import Optional, Any, List
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    ssn_last_four: str = Field(..., min_length=4, max_length=4, pattern=r"^[0-9]{4}$")


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    phone: str
    date_of_birth: date
    ssn_last_four: str
    email_verified: bool
    application_count: int
    created_at: datetime
    updated_at: datetime


# Application Schemas
LoanPurpose = Literal[
    "DEBT_CONSOLIDATION",
    "HOME_IMPROVEMENT",
    "MAJOR_PURCHASE",
    "MEDICAL",
    "EDUCATION",
    "OTHER",
]

EmploymentStatus = Literal["EMPLOYED", "SELF_EMPLOYED", "UNEMPLOYED", "RETIRED"]

ApplicationStatus = Literal[
    "DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "FUNDED"
]

LoanTermMonths = Literal[12, 24, 36, 48, 60]


class ApplicationCreate(BaseModel):
    customer_id: str
    loan_amount: float = Field(..., ge=1000, le=100000)
    loan_purpose: LoanPurpose
    loan_term_months: LoanTermMonths
    employer_name: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=100)
    employment_status: Optional[EmploymentStatus] = None
    years_employed: Optional[float] = Field(default=None, ge=0, le=50)
    annual_income: Optional[float] = Field(default=None, ge=20000, le=1000000)
    monthly_expenses: Optional[float] = Field(default=None, ge=0)
    existing_debt: Optional[float] = Field(default=None, ge=0)
    residential_address: Optional[str] = Field(default=None, max_length=500)
    residential_city: Optional[str] = Field(default=None, max_length=100)
    residential_state: Optional[str] = Field(default=None, max_length=2)
    residential_zip: Optional[str] = Field(default=None, max_length=10)


class ApplicationUpdate(BaseModel):
    loan_amount: Optional[float] = Field(default=None, ge=1000, le=100000)
    loan_purpose: Optional[LoanPurpose] = None
    loan_term_months: Optional[LoanTermMonths] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=100)
    employment_status: Optional[EmploymentStatus] = None
    years_employed: Optional[float] = Field(default=None, ge=0, le=50)
    annual_income: Optional[float] = Field(default=None, ge=20000, le=1000000)
    monthly_expenses: Optional[float] = Field(default=None, ge=0)
    existing_debt: Optional[float] = Field(default=None, ge=0)
    residential_address: Optional[str] = Field(default=None, max_length=500)
    residential_city: Optional[str] = Field(default=None, max_length=100)
    residential_state: Optional[str] = Field(default=None, max_length=2)
    residential_zip: Optional[str] = Field(default=None, max_length=10)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None
    status: ApplicationStatus
    loan_amount: float
    loan_purpose: LoanPurpose
    loan_term_months: int
    employer_name: Optional[str] = None
    job_title: Optional[str] = None
    employment_status: Optional[EmploymentStatus] = None
    years_employed: Optional[float] = None
    annual_income: Optional[float] = None
    monthly_expenses: Optional[float] = None
    existing_debt: Optional[float] = None
    dti_ratio: Optional[float] = None
    residential_address: Optional[str] = None
    residential_city: Optional[str] = None
    residential_state: Optional[str] = None
    residential_zip: Optional[str] = None
    rejection_reason: Optional[str] = None
    decision_notes: Optional[str] = None
    submitted_at: Optional[datetime] = None
    decided_at: Optional[datetime] = None
    documents_complete: bool
    created_at: datetime
    updated_at: datetime


class ApplicationDecision(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=1000)


class ApplicationRejection(BaseModel):
    rejection_reason: str = Field(..., max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=1000)


# Document Schemas
DocumentType = Literal[
    "PROOF_OF_INCOME",
    "TAX_RETURNS",
    "BANK_STATEMENTS",
    "GOVERNMENT_ID",
    "PROOF_OF_RESIDENCE",
    "EMPLOYMENT_VERIFICATION",
]

ScanStatus = Literal["PENDING", "CLEAN", "INFECTED"]


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: DocumentType
    file_name: str
    file_size: int
    mime_type: str
    scan_status: ScanStatus
    uploaded_at: datetime


# Dashboard Stats
class DashboardStats(BaseModel):
    total_applications: int
    pending_review: int
    approved_this_month: int
    rejected_this_month: int
    total_loan_amount_approved: float
    average_loan_amount: float
    average_processing_days: float


# Audit Log Schemas
AuditAction = Literal[
    "CREATE", "UPDATE", "SUBMIT", "APPROVE", "REJECT", "UPLOAD", "DELETE", "VIEW"
]


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: Optional[str] = None
    application_number: Optional[str] = None
    action: AuditAction
    entity_type: str
    entity_id: str
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    details: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime


# Pagination Response Schemas
class PaginatedApplicationResponse(BaseModel):
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedCustomerResponse(BaseModel):
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int


class PaginatedAuditLogResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int