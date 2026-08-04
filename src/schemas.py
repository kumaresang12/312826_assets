from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error and Pagination Schemas
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class PaginationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int

# Customer Schemas
class CustomerBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=15)
    date_of_birth: date
    pan_number: str = Field(..., max_length=10)
    aadhar_number: Optional[str] = Field(None, max_length=12)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=6)
    annual_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired"]] = None
    employer_name: Optional[str] = Field(None, max_length=200)

class CustomerRequest(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=15)
    date_of_birth: Optional[date] = None
    pan_number: Optional[str] = Field(None, max_length=10)
    aadhar_number: Optional[str] = Field(None, max_length=12)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=6)
    annual_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired"]] = None
    employer_name: Optional[str] = Field(None, max_length=200)

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    status: Literal["active", "inactive", "pending"]
    kyc_status: Literal["pending", "verified", "rejected"]
    credit_score: Optional[int] = Field(None, ge=300, le=850)
    created_at: datetime
    updated_at: datetime

# Loan Application Schemas
class LoanApplicationBase(BaseModel):
    customer_id: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    requested_amount: Decimal = Field(..., gt=0)
    tenure_months: int = Field(..., ge=1, le=360)
    purpose: str = Field(..., max_length=500)
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    existing_loans: Optional[Decimal] = Field(None, ge=0)
    collateral_value: Optional[Decimal] = Field(None, ge=0)
    guarantor_name: Optional[str] = Field(None, max_length=200)
    guarantor_phone: Optional[str] = Field(None, max_length=15)

class LoanApplicationRequest(LoanApplicationBase):
    pass

class LoanApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: Optional[str] = None
    loan_type: Optional[Literal["personal", "home", "auto", "sme"]] = None
    requested_amount: Optional[Decimal] = Field(None, gt=0)
    tenure_months: Optional[int] = Field(None, ge=1, le=360)
    purpose: Optional[str] = Field(None, max_length=500)
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    existing_loans: Optional[Decimal] = Field(None, ge=0)
    collateral_value: Optional[Decimal] = Field(None, ge=0)
    guarantor_name: Optional[str] = Field(None, max_length=200)
    guarantor_phone: Optional[str] = Field(None, max_length=15)

class LoanApplicationResponse(LoanApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_name: str
    approved_amount: Optional[Decimal] = Field(None, gt=0)
    interest_rate: Optional[Decimal] = Field(None, ge=0, le=50)
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed"]
    risk_score: Optional[int] = Field(None, ge=0, le=100)
    credit_bureau_score: Optional[int] = Field(None, ge=300, le=850)
    approval_comments: Optional[str] = Field(None, max_length=1000)
    created_at: datetime
    updated_at: datetime

class LoanApprovalRequest(BaseModel):
    approved_amount: Decimal = Field(..., gt=0)
    interest_rate: Decimal = Field(..., ge=0, le=50)
    tenure_months: int = Field(..., ge=1, le=360)
    comments: Optional[str] = Field(None, max_length=1000)

# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    customer_id: str
    customer_name: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    principal_amount: Decimal = Field(..., gt=0)
    outstanding_amount: Decimal = Field(..., ge=0)
    interest_rate: Decimal = Field(..., ge=0, le=50)
    tenure_months: int = Field(..., ge=1, le=360)
    emi_amount: Decimal = Field(..., ge=0)
    disbursement_date: date
    maturity_date: date
    next_due_date: date
    status: Literal["active", "closed", "default", "restructured"]
    overdue_days: int = Field(..., ge=0)
    penalty_amount: Decimal = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime

# Payment Schemas
class PaymentBase(BaseModel):
    amount: Decimal = Field(..., gt=0)
    payment_method: Literal["auto_debit", "manual_transfer", "cash", "cheque", "online"]
    payment_date: date
    transaction_reference: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)

class PaymentRequest(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    loan_id: str
    principal_component: Decimal = Field(..., ge=0)
    interest_component: Decimal = Field(..., ge=0)
    penalty_component: Decimal = Field(..., ge=0)
    status: Literal["pending", "completed", "failed", "cancelled"]
    created_at: datetime
    updated_at: datetime

# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int = Field(..., ge=0)
    active_loans: int = Field(..., ge=0)
    pending_applications: int = Field(..., ge=0)
    total_disbursed: Decimal = Field(..., ge=0)
    monthly_collections: Decimal = Field(..., ge=0)
    overdue_amount: Decimal = Field(..., ge=0)