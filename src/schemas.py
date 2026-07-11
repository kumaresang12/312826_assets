from datetime import datetime, date
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any

class ApplicationBase(BaseModel):
    borrower_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    annual_income: float = Field(..., ge=0)
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employment_years: Optional[int] = Field(None, ge=0, le=50)
    loan_amount: float = Field(..., ge=1000, le=1000000)
    loan_purpose: Literal["debt_consolidation", "home_improvement", "medical", "business", "education", "other"]
    loan_term_months: int = Field(default=36, description="Loan term in months")
    requested_rate: Optional[float] = Field(None, ge=5.0, le=35.0)

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    borrower_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    annual_income: Optional[float] = Field(None, ge=0)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired"]] = None
    employment_years: Optional[int] = Field(None, ge=0, le=50)
    loan_amount: Optional[float] = Field(None, ge=1000, le=1000000)
    loan_purpose: Optional[Literal["debt_consolidation", "home_improvement", "medical", "business", "education", "other"]] = None
    loan_term_months: Optional[int] = None
    requested_rate: Optional[float] = Field(None, ge=5.0, le=35.0)

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    status: Literal["draft", "submitted", "under_review", "approved", "declined", "funded"]
    risk_score: Optional[int] = Field(None, ge=0, le=100)
    risk_recommendation: Optional[Literal["auto_approve", "manual_review", "auto_decline"]] = None
    approved_amount: Optional[float] = None
    approved_rate: Optional[float] = None
    officer_id: Optional[str] = None
    officer_name: Optional[str] = None
    review_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ReviewRequest(BaseModel):
    decision: Literal["approve", "decline"]
    approved_amount: Optional[float] = Field(None, ge=0)
    approved_rate: Optional[float] = Field(None, ge=5.0, le=35.0)
    approved_term_months: Optional[int] = None
    review_notes: Optional[str] = Field(None, max_length=1000)

class DocumentRequest(BaseModel):
    document_type: Literal["drivers_license", "passport", "national_id", "income_statement", "bank_statement", "other"]
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=500)
    file_size: Optional[int] = Field(None, ge=1)
    content_type: Optional[str] = Field(None, max_length=100)

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["drivers_license", "passport", "national_id", "income_statement", "bank_statement", "other"]
    file_name: str
    file_url: str
    file_size: Optional[int] = None
    content_type: Optional[str] = None
    status: Literal["pending", "verified", "rejected"]
    verification_notes: Optional[str] = None
    created_at: datetime

class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    borrower_name: str
    borrower_email: str
    principal_amount: float
    interest_rate: float
    term_months: int
    monthly_payment: float
    outstanding_balance: float
    next_due_date: Optional[date] = None
    days_overdue: int = 0
    status: Literal["active", "paid_off", "defaulted", "charged_off"]
    funded_date: date
    maturity_date: date
    created_at: datetime

class PaymentRequest(BaseModel):
    amount: float = Field(..., gt=0)
    payment_method: Literal["ach", "debit_card", "credit_card", "bank_transfer"]
    payment_source: Optional[str] = Field(None, max_length=50)
    scheduled_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=500)

class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    amount: float
    payment_method: Literal["ach", "debit_card", "credit_card", "bank_transfer"]
    payment_source: Optional[str] = None
    status: Literal["pending", "completed", "failed", "refunded"]
    payment_date: date
    processed_date: Optional[datetime] = None
    transaction_id: Optional[str] = None
    failure_reason: Optional[str] = None
    principal_applied: float = 0.0
    interest_applied: float = 0.0
    fees_applied: float = 0.0
    notes: Optional[str] = None
    created_at: datetime

class AnalyticsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    total_approved: Optional[int] = None
    total_declined: Optional[int] = None
    approval_rate: float
    average_loan_amount: float
    total_portfolio_value: float
    active_loans_count: int
    overdue_loans_count: int
    overdue_loans_value: float
    payments_this_month: float
    recent_activity: List[dict]

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None