from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    requested_amount: float = Field(ge=50000, le=2000000)
    tenure_months: int = Field(ge=12, le=60)
    loan_purpose: Literal['home_improvement', 'medical', 'education', 'wedding', 'travel', 'debt_consolidation', 'other']
    pan_number: Optional[str] = Field(default=None, max_length=10)
    aadhaar_last_four: Optional[str] = Field(default=None, max_length=4)
    full_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    mobile_number: Optional[str] = Field(default=None, max_length=10)
    email: Optional[str] = Field(default=None, max_length=100)
    address_line1: Optional[str] = Field(default=None, max_length=200)
    address_line2: Optional[str] = Field(default=None, max_length=200)
    city: Optional[str] = Field(default=None, max_length=50)
    state: Optional[str] = Field(default=None, max_length=50)
    pincode: Optional[str] = Field(default=None, max_length=6)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business']] = None
    employer_name: Optional[str] = Field(default=None, max_length=100)
    designation: Optional[str] = Field(default=None, max_length=50)
    employment_tenure_months: Optional[int] = Field(default=None, ge=0)
    gross_monthly_income: Optional[float] = Field(default=None, ge=0)
    net_monthly_income: Optional[float] = Field(default=None, ge=0)
    existing_emi_amount: Optional[float] = Field(default=None, ge=0)
    credit_card_obligations: Optional[float] = Field(default=None, ge=0)
    bank_name: Optional[str] = Field(default=None, max_length=100)
    account_number: Optional[str] = Field(default=None, max_length=20)
    ifsc_code: Optional[str] = Field(default=None, max_length=11)
    account_type: Optional[Literal['savings', 'current']] = None


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    requested_amount: Optional[float] = Field(default=None, ge=50000, le=2000000)
    tenure_months: Optional[int] = Field(default=None, ge=12, le=60)
    loan_purpose: Optional[Literal['home_improvement', 'medical', 'education', 'wedding', 'travel', 'debt_consolidation', 'other']] = None
    pan_number: Optional[str] = Field(default=None, max_length=10)
    aadhaar_last_four: Optional[str] = Field(default=None, max_length=4)
    full_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    mobile_number: Optional[str] = Field(default=None, max_length=10)
    email: Optional[str] = Field(default=None, max_length=100)
    address_line1: Optional[str] = Field(default=None, max_length=200)
    address_line2: Optional[str] = Field(default=None, max_length=200)
    city: Optional[str] = Field(default=None, max_length=50)
    state: Optional[str] = Field(default=None, max_length=50)
    pincode: Optional[str] = Field(default=None, max_length=6)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business']] = None
    employer_name: Optional[str] = Field(default=None, max_length=100)
    designation: Optional[str] = Field(default=None, max_length=50)
    employment_tenure_months: Optional[int] = Field(default=None, ge=0)
    gross_monthly_income: Optional[float] = Field(default=None, ge=0)
    net_monthly_income: Optional[float] = Field(default=None, ge=0)
    existing_emi_amount: Optional[float] = Field(default=None, ge=0)
    credit_card_obligations: Optional[float] = Field(default=None, ge=0)
    bank_name: Optional[str] = Field(default=None, max_length=100)
    account_number: Optional[str] = Field(default=None, max_length=20)
    ifsc_code: Optional[str] = Field(default=None, max_length=11)
    account_type: Optional[Literal['savings', 'current']] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reference_number: str
    status: Literal['draft', 'submitted', 'document_verification', 'credit_check', 'underwriting', 'approved', 'rejected', 'withdrawn']
    requested_amount: float
    approved_amount: Optional[float] = None
    tenure_months: int
    interest_rate: Optional[float] = None
    loan_purpose: str
    pan_number: Optional[str] = None
    full_name: Optional[str] = None
    email: Optional[str] = None
    mobile_number: Optional[str] = None
    employment_type: Optional[str] = None
    gross_monthly_income: Optional[float] = None
    net_monthly_income: Optional[float] = None
    existing_emi_amount: Optional[float] = None
    completion_percentage: int = 0
    decision: Optional[Literal['auto_approved', 'referred', 'auto_rejected']] = None
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


class CreditCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    credit_score: int = Field(ge=300, le=900)
    score_range: Literal['poor', 'fair', 'good', 'excellent']
    bureau_name: str
    dti_ratio: float
    foir_ratio: float
    decision: Literal['auto_approved', 'referred', 'auto_rejected']
    decision_reason: str
    report_url: Optional[str] = None
    checked_at: datetime


class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    document_type: Literal['pan_card', 'aadhaar', 'salary_slip', 'bank_statement', 'itr', 'address_proof', 'photo']
    file_name: str = Field(max_length=255)
    file_size: int = Field(ge=1, le=5242880)
    content_type: Literal['application/pdf', 'image/jpeg', 'image/png']
    file_data: str


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    file_name: str = Field(max_length=255)
    file_size: int = Field(ge=1, le=5242880)
    content_type: Literal['application/pdf', 'image/jpeg', 'image/png']
    file_data: str


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal['pan_card', 'aadhaar', 'salary_slip', 'bank_statement', 'itr', 'address_proof', 'photo']
    file_name: str
    file_size: int
    content_type: str
    status: Literal['pending', 'uploaded', 'verified', 'rejected']
    rejection_reason: Optional[str] = None
    download_url: Optional[str] = None
    uploaded_at: datetime
    verified_at: Optional[datetime] = None


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int


class EMIScheduleItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    emi_number: int
    due_date: date
    principal_component: float
    interest_component: float
    total_emi: float
    outstanding_balance: float
    status: Literal['paid', 'pending', 'overdue']


class EMIScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    loan_id: str
    total_emis: int
    emi_amount: float
    next_emi_date: Optional[date] = None
    next_emi_amount: Optional[float] = None
    schedule: List[EMIScheduleItem]


class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_account_number: str
    application_id: str
    principal_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    disbursement_date: date
    first_emi_date: date
    next_emi_date: Optional[date] = None
    outstanding_principal: float
    total_paid: float
    emis_paid: int
    emis_remaining: int
    status: Literal['active', 'closed', 'overdue']
    is_overdue: bool
    overdue_amount: Optional[float] = None
    overdue_days: Optional[int] = None
    created_at: datetime


class LoanListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanResponse]
    total: int
    page: int
    page_size: int


class ForeclosureQuote(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    loan_id: str
    outstanding_principal: float
    accrued_interest: float
    foreclosure_charges: float
    total_payable: float
    valid_until: date
    calculated_at: datetime


class PaymentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_paid: float
    principal_paid: float
    interest_paid: float
    outstanding_principal: float
    next_emi_date: Optional[date] = None
    next_emi_amount: Optional[float] = None


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    emi_number: int
    due_date: date
    payment_date: Optional[date] = None
    emi_amount: float
    principal_paid: Optional[float] = None
    interest_paid: Optional[float] = None
    late_fee: Optional[float] = None
    total_paid: Optional[float] = None
    status: Literal['paid', 'pending', 'overdue', 'bounced']
    payment_mode: Optional[Literal['nach', 'upi', 'netbanking', 'card']] = None
    transaction_ref: Optional[str] = None
    receipt_url: Optional[str] = None


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    summary: PaymentSummary


class ReceiptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    download_url: str


class StatementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    download_url: str