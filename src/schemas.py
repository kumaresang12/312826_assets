from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Customer schemas
class CustomerBase(BaseModel):
    full_name: str = Field(max_length=100)
    email: str = Field(max_length=100)
    phone: str = Field(pattern=r"^[0-9]{10}$")
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other"]] = None
    pan_number: str = Field(pattern=r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$")
    aadhaar_number: Optional[str] = Field(None, pattern=r"^[0-9]{12}$")
    marital_status: Optional[Literal["single", "married", "divorced", "widowed"]] = None
    current_address: Optional[str] = Field(None, max_length=500)
    permanent_address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, pattern=r"^[0-9]{6}$")

class CustomerRequest(CustomerBase):
    pass

class CustomerUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, pattern=r"^[0-9]{10}$")
    gender: Optional[Literal["male", "female", "other"]] = None
    marital_status: Optional[Literal["single", "married", "divorced", "widowed"]] = None
    current_address: Optional[str] = Field(None, max_length=500)
    permanent_address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, pattern=r"^[0-9]{6}$")
    kyc_status: Optional[Literal["pending", "in_progress", "verified", "rejected"]] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    age: int
    kyc_status: Literal["pending", "in_progress", "verified", "rejected"]
    total_applications: int
    active_loans: int
    created_at: datetime
    updated_at: datetime

# Application schemas
class ApplicationBase(BaseModel):
    customer_id: str
    loan_amount: Decimal = Field(ge=50000, le=2500000)
    purpose: Literal["personal", "medical", "education", "home_improvement", "debt_consolidation", "wedding", "travel", "other"]
    tenure_months: int = Field(ge=12, le=60)
    monthly_income: Decimal = Field(ge=0)
    employment_type: Literal["salaried", "self_employed", "business_owner", "professional"]
    employer_name: Optional[str] = Field(None, max_length=200)
    work_experience_years: Optional[int] = Field(None, ge=0, le=50)
    existing_emi: Decimal = Field(default=0, ge=0)

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationUpdateRequest(BaseModel):
    loan_amount: Optional[Decimal] = Field(None, ge=50000, le=2500000)
    purpose: Optional[Literal["personal", "medical", "education", "home_improvement", "debt_consolidation", "wedding", "travel", "other"]] = None
    tenure_months: Optional[int] = Field(None, ge=12, le=60)
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "professional"]] = None
    employer_name: Optional[str] = Field(None, max_length=200)
    work_experience_years: Optional[int] = Field(None, ge=0, le=50)
    existing_emi: Optional[Decimal] = Field(None, ge=0)

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_name: str
    approved_amount: Optional[Decimal] = None
    interest_rate: Optional[Decimal] = None
    status: Literal["pending", "under_review", "approved", "rejected", "disbursed"]
    risk_score: Optional[int] = None
    credit_score: Optional[int] = None
    assigned_officer_id: Optional[str] = None
    assigned_officer_name: Optional[str] = None
    rejection_reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Disbursement schemas
class DisbursementBase(BaseModel):
    application_id: str
    amount: Decimal = Field(ge=1)
    account_number: str = Field(max_length=20)
    ifsc_code: str = Field(pattern=r"^[A-Z]{4}0[A-Z0-9]{6}$")
    account_holder_name: Optional[str] = Field(None, max_length=100)
    bank_name: Optional[str] = Field(None, max_length=100)

class DisbursementRequest(DisbursementBase):
    pass

class DisbursementResponse(DisbursementBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    disbursement_number: str
    application_number: str
    customer_name: str
    status: Literal["pending", "processing", "completed", "failed"]
    transaction_id: Optional[str] = None
    failure_reason: Optional[str] = None
    notes: Optional[str] = None
    processed_by: Optional[str] = None
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Payment schemas
class PaymentBase(BaseModel):
    application_id: str
    emi_number: Optional[int] = Field(None, ge=1)
    amount_paid: Decimal = Field(ge=0.01)
    payment_date: date
    payment_method: Literal["bank_transfer", "cheque", "cash", "online", "upi"]
    transaction_reference: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=500)

class PaymentRequest(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    application_number: str
    customer_name: str
    due_amount: Decimal
    due_date: date
    status: Literal["pending", "paid", "overdue", "partial"]
    days_overdue: Optional[int] = None
    recorded_by: str
    created_at: datetime
    updated_at: datetime