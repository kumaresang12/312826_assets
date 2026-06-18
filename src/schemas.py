from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerBase(BaseModel):
    full_name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=15)
    date_of_birth: date
    pan_number: str = Field(max_length=10)
    address: str = Field(max_length=500)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)
    pincode: str = Field(max_length=6)
    employment_type: Literal["salaried", "self_employed", "business", "retired"]
    monthly_income: float = Field(ge=0)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=15)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=6)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired"]] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    phone: str
    date_of_birth: date
    pan_number: str
    address: str
    city: str
    state: str
    pincode: str
    employment_type: Literal["salaried", "self_employed", "business", "retired"]
    monthly_income: float
    status: Literal["active", "inactive", "suspended"]
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Loan Application Schemas
class LoanApplicationBase(BaseModel):
    customer_id: str
    loan_amount: float = Field(ge=10000)
    loan_tenure_months: int = Field(ge=6, le=84)
    purpose: Literal["personal", "medical", "education", "home_improvement", "debt_consolidation", "other"]
    employer_name: str = Field(max_length=200)
    employment_tenure_months: int = Field(ge=0)
    bank_account_number: str = Field(max_length=20)
    bank_ifsc: str = Field(max_length=11)


class LoanApplicationCreate(LoanApplicationBase):
    pass


class LoanApplicationUpdate(BaseModel):
    loan_amount: Optional[float] = Field(default=None, ge=10000)
    loan_tenure_months: Optional[int] = Field(default=None, ge=6, le=84)
    purpose: Optional[Literal["personal", "medical", "education", "home_improvement", "debt_consolidation", "other"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    employment_tenure_months: Optional[int] = Field(default=None, ge=0)
    bank_account_number: Optional[str] = Field(default=None, max_length=20)
    bank_ifsc: Optional[str] = Field(default=None, max_length=11)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_amount: float
    loan_tenure_months: int
    interest_rate: Optional[float] = None
    purpose: Literal["personal", "medical", "education", "home_improvement", "debt_consolidation", "other"]
    employer_name: str
    employment_tenure_months: int
    bank_account_number: str
    bank_ifsc: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed"]
    credit_score: Optional[int] = None
    approved_amount: Optional[float] = None
    rejection_reason: Optional[str] = None
    reviewer_notes: Optional[str] = None
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApprovalDecision(BaseModel):
    approved_amount: float = Field(ge=10000)
    interest_rate: float = Field(ge=0, le=36)
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


class RejectionDecision(BaseModel):
    rejection_reason: str = Field(max_length=500)
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


# Document Schemas
class DocumentBase(BaseModel):
    application_id: str
    document_type: Literal["identity_proof", "address_proof", "income_proof", "bank_statement", "other"]
    file_name: str = Field(max_length=255)
    file_size_bytes: int = Field(ge=0)
    mime_type: str = Field(max_length=100)
    storage_path: str = Field(max_length=500)


class DocumentCreate(DocumentBase):
    pass


class DocumentVerification(BaseModel):
    status: Literal["verified", "rejected"]
    verification_notes: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["identity_proof", "address_proof", "income_proof", "bank_statement", "other"]
    file_name: str
    file_size_bytes: int
    mime_type: str
    storage_path: str
    status: Literal["pending", "verified", "rejected"]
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


# EMI Schedule Schemas
class EMIScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    installment_number: int
    due_date: date
    principal_amount: float
    interest_amount: float
    total_amount: float
    outstanding_balance: float
    status: Literal["pending", "paid", "overdue"]
    paid_at: Optional[datetime] = None
    payment_reference: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EMIScheduleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EMIScheduleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EMIPayment(BaseModel):
    payment_reference: str = Field(max_length=100)


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    pending_review: int
    approved_this_month: int
    rejected_this_month: int
    total_disbursed_amount: float
    total_customers: int
    overdue_emis: int