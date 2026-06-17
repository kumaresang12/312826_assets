from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerBase(BaseModel):
    full_name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=15)
    pan_number: str = Field(min_length=10, max_length=10)
    date_of_birth: date
    aadhaar_number: Optional[str] = Field(default=None, min_length=12, max_length=12)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=6)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business_owner', 'retired', 'student']] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)
    employer_name: Optional[str] = Field(default=None, max_length=200)


class CustomerCreateRequest(CustomerBase):
    pass


class CustomerUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=15)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=6)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business_owner', 'retired', 'student']] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)
    employer_name: Optional[str] = Field(default=None, max_length=200)


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    customer_number: str
    full_name: str
    email: str
    phone: str
    pan_number: str
    aadhaar_number: Optional[str] = None
    date_of_birth: date
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    employment_type: Optional[Literal['salaried', 'self_employed', 'business_owner', 'retired', 'student']] = None
    monthly_income: Optional[float] = None
    employer_name: Optional[str] = None
    kyc_status: Literal['pending', 'verified', 'rejected']
    credit_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class KYCVerificationRequest(BaseModel):
    kyc_status: Literal['verified', 'rejected']
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


# Loan Application Schemas
class LoanApplicationCreateRequest(BaseModel):
    customer_id: str
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    loan_amount: float = Field(ge=10000)
    tenure_months: int = Field(ge=6, le=360)
    purpose: str = Field(max_length=500)
    collateral_type: Optional[Literal['none', 'property', 'vehicle', 'fixed_deposit', 'gold']] = None
    collateral_value: Optional[float] = Field(default=None, ge=0)
    collateral_description: Optional[str] = Field(default=None, max_length=500)


class LoanApplicationUpdateRequest(BaseModel):
    loan_amount: Optional[float] = Field(default=None, ge=10000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_type: Optional[Literal['none', 'property', 'vehicle', 'fixed_deposit', 'gold']] = None
    collateral_value: Optional[float] = Field(default=None, ge=0)
    collateral_description: Optional[str] = Field(default=None, max_length=500)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_number: str
    customer_id: str
    customer_name: str
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    loan_amount: float
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    tenure_months: int
    emi_amount: Optional[float] = None
    purpose: str
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed']
    collateral_type: Optional[Literal['none', 'property', 'vehicle', 'fixed_deposit', 'gold']] = None
    collateral_value: Optional[float] = None
    collateral_description: Optional[str] = None
    rejection_reason: Optional[str] = None
    remarks: Optional[str] = None
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LoanApprovalRequest(BaseModel):
    approved_amount: float = Field(ge=0)
    interest_rate: float = Field(ge=0, le=100)
    tenure_months: int = Field(ge=1, le=360)
    remarks: Optional[str] = Field(default=None, max_length=1000)


class LoanRejectionRequest(BaseModel):
    rejection_reason: str = Field(max_length=1000)


class EMIScheduleRequest(BaseModel):
    first_emi_date: date


class EMIScheduleResponse(BaseModel):
    loan_application_id: str
    total_emis: int
    emi_amount: float
    schedules_created: int


# EMI Payment Schemas
class EMIPaymentCreateRequest(BaseModel):
    loan_application_id: str
    emi_number: int = Field(ge=1)
    due_date: date
    principal_amount: float = Field(ge=0)
    interest_amount: float = Field(ge=0)
    total_amount: float = Field(ge=0)


class EMIPaymentUpdateRequest(BaseModel):
    due_date: Optional[date] = None
    principal_amount: Optional[float] = Field(default=None, ge=0)
    interest_amount: Optional[float] = Field(default=None, ge=0)
    total_amount: Optional[float] = Field(default=None, ge=0)


class EMIPaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    loan_application_id: str
    application_number: str
    customer_name: str
    emi_number: int
    due_date: date
    principal_amount: float
    interest_amount: float
    total_amount: float
    amount_paid: Optional[float] = None
    payment_date: Optional[date] = None
    payment_method: Optional[Literal['auto_debit', 'neft', 'rtgs', 'upi', 'cheque', 'cash']] = None
    transaction_reference: Optional[str] = None
    status: Literal['pending', 'paid', 'overdue', 'partially_paid']
    late_fee: Optional[float] = None
    outstanding_balance: float
    created_at: datetime
    updated_at: datetime


class EMIPaymentListResponse(BaseModel):
    items: List[EMIPaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RecordPaymentRequest(BaseModel):
    amount_paid: float = Field(ge=0)
    payment_date: date
    payment_method: Literal['auto_debit', 'neft', 'rtgs', 'upi', 'cheque', 'cash']
    transaction_reference: Optional[str] = Field(default=None, max_length=100)


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    draft: int = 0
    submitted: int = 0
    under_review: int = 0
    approved: int = 0
    rejected: int = 0
    disbursed: int = 0


class ApplicationsByType(BaseModel):
    personal: int = 0
    home: int = 0
    auto: int = 0
    sme: int = 0


class DashboardStatsResponse(BaseModel):
    total_customers: int
    verified_customers: int
    pending_kyc: int
    total_applications: int
    applications_by_status: ApplicationsByStatus
    applications_by_type: ApplicationsByType
    total_disbursed_amount: float
    total_pending_emis: int
    total_overdue_emis: int
    overdue_amount: float