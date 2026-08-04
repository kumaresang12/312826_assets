from datetime import datetime, date
from typing import Optional, List, Literal
from pydantic import BaseModel, Field, ConfigDict
from decimal import Decimal

# Customer schemas
class CustomerBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=15)
    customer_type: Literal["individual", "business"]
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    annual_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired"]] = None
    pan_number: Optional[str] = Field(None, max_length=10)

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=15)
    customer_type: Optional[Literal["individual", "business"]] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    annual_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired"]] = None
    pan_number: Optional[str] = Field(None, max_length=10)

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    kyc_status: Literal["pending", "verified", "rejected"]
    credit_score: Optional[int] = Field(None, ge=300, le=900)
    created_at: datetime
    updated_at: datetime

# Loan Application schemas
class LoanApplicationBase(BaseModel):
    customer_id: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    requested_amount: Decimal = Field(..., ge=1000)
    purpose: str = Field(..., max_length=500)
    tenure_months: int = Field(..., ge=1, le=360)
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    existing_emi: Optional[Decimal] = Field(None, ge=0)
    collateral_details: Optional[str] = Field(None, max_length=1000)

class LoanApplicationCreate(LoanApplicationBase):
    pass

class LoanApplicationUpdate(BaseModel):
    customer_id: Optional[str] = None
    loan_type: Optional[Literal["personal", "home", "auto", "sme"]] = None
    requested_amount: Optional[Decimal] = Field(None, ge=1000)
    purpose: Optional[str] = Field(None, max_length=500)
    tenure_months: Optional[int] = Field(None, ge=1, le=360)
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    existing_emi: Optional[Decimal] = Field(None, ge=0)
    collateral_details: Optional[str] = Field(None, max_length=1000)

class LoanApplicationResponse(LoanApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    approved_amount: Optional[Decimal] = Field(None, ge=0)
    interest_rate: Optional[Decimal] = Field(None, ge=0, le=100)
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed"]
    risk_score: Optional[Decimal] = Field(None, ge=0, le=100)
    customer_name: str
    created_at: datetime
    updated_at: datetime

# Loan schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    application_id: str
    loan_number: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    principal_amount: Decimal = Field(..., ge=0)
    interest_rate: Decimal = Field(..., ge=0, le=100)
    tenure_months: int = Field(..., ge=1, le=360)
    emi_amount: Decimal = Field(..., ge=0)
    outstanding_balance: Decimal = Field(..., ge=0)
    next_due_date: Optional[date] = None
    status: Literal["active", "overdue", "closed", "defaulted"]
    customer_name: str
    disbursed_at: datetime
    created_at: datetime
    updated_at: datetime

# Payment schemas
class PaymentBase(BaseModel):
    amount: Decimal = Field(..., gt=0)
    payment_method: Literal["cash", "cheque", "bank_transfer", "online", "auto_debit"]
    transaction_reference: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)

class PaymentCreate(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    status: Literal["pending", "completed", "failed"]
    principal_amount: Decimal = Field(..., ge=0)
    interest_amount: Decimal = Field(..., ge=0)
    payment_date: datetime
    created_at: datetime

# EMI Schedule schema
class EMIScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    installment_number: int = Field(..., ge=1)
    due_date: date
    emi_amount: Decimal = Field(..., ge=0)
    principal_amount: Decimal = Field(..., ge=0)
    interest_amount: Decimal = Field(..., ge=0)
    outstanding_balance: Decimal = Field(..., ge=0)
    status: Literal["pending", "paid", "overdue"]
    payment_date: Optional[date] = None

# Approval/Rejection schemas
class ApprovalRequest(BaseModel):
    approved_amount: Decimal = Field(..., ge=0)
    interest_rate: Decimal = Field(..., ge=0, le=100)
    tenure_months: int = Field(..., ge=1, le=360)
    comments: Optional[str] = Field(None, max_length=1000)

class RejectionRequest(BaseModel):
    reason: str = Field(..., max_length=1000)

# Credit Score Response
class CreditScoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    credit_score: int = Field(..., ge=300, le=900)
    bureau: Literal["CIBIL", "Equifax", "Experian"]
    checked_at: datetime

# Dashboard Stats Response
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    active_loans: int
    pending_applications: int
    total_disbursed: Decimal
    overdue_amount: Decimal
    collection_rate: Decimal = Field(..., ge=0, le=100)