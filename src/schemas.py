from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# User Schemas
class UserBase(BaseModel):
    email: str
    role: Literal['CUSTOMER', 'LOAN_OFFICER', 'ADMIN']
    first_name: str
    last_name: str

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime

# Auth Schemas
class LoginRequest(BaseModel):
    email: str
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class AuthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    user: UserResponse

# Customer Schemas
class CustomerBase(BaseModel):
    first_name: str
    last_name: str
    phone: str
    date_of_birth: date
    address: Optional[str] = None
    annual_income: Optional[Decimal] = None

class CustomerCreateRequest(CustomerBase):
    email: str
    password: str

class CustomerUpdateRequest(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    annual_income: Optional[Decimal] = None
    status: Optional[Literal['ACTIVE', 'SUSPENDED', 'CLOSED']] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    status: Literal['ACTIVE', 'SUSPENDED', 'CLOSED']
    created_at: datetime
    updated_at: datetime

class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    active_loans: int
    pending_applications: int
    total_outstanding: Decimal
    next_payment_due: Optional[date] = None
    overdue_payments: int

# Loan Application Schemas
class LoanApplicationCreateRequest(BaseModel):
    customer_id: str
    loan_type: Literal['PERSONAL', 'HOME', 'AUTO', 'SME']
    amount: Decimal
    purpose: str
    tenure_months: Optional[int] = None
    property_value: Optional[Decimal] = None
    property_address: Optional[str] = None
    vehicle_make: Optional[str] = None
    vehicle_model: Optional[str] = None
    vehicle_year: Optional[int] = None
    business_name: Optional[str] = None
    business_type: Optional[str] = None

class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    loan_type: Literal['PERSONAL', 'HOME', 'AUTO', 'SME']
    amount: Decimal
    purpose: str
    tenure_months: Optional[int] = None
    status: Literal['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'DISBURSED']
    property_value: Optional[Decimal] = None
    property_address: Optional[str] = None
    vehicle_make: Optional[str] = None
    vehicle_model: Optional[str] = None
    vehicle_year: Optional[int] = None
    business_name: Optional[str] = None
    business_type: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class LoanApplicationUpdateRequest(BaseModel):
    status: Literal['UNDER_REVIEW', 'APPROVED', 'REJECTED', 'DISBURSED']
    notes: Optional[str] = None

class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    application_id: str
    loan_type: Literal['PERSONAL', 'HOME', 'AUTO', 'SME']
    principal_amount: Decimal
    interest_rate: Decimal
    tenure_months: int
    emi_amount: Decimal
    outstanding_balance: Decimal
    status: Literal['ACTIVE', 'CLOSED', 'DEFAULTED']
    disbursed_at: datetime
    created_at: datetime

class LoanListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# EMI Schedule Schemas
class EMIInstallment(BaseModel):
    installment_number: int
    due_date: date
    principal_amount: Decimal
    interest_amount: Decimal
    total_amount: Decimal
    status: Literal['PENDING', 'PAID', 'OVERDUE']

class EMIScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    loan_id: str
    installments: List[EMIInstallment]

# Payment Schemas
class PaymentCreateRequest(BaseModel):
    loan_id: str
    amount: Decimal
    payment_method: Literal['BANK_TRANSFER', 'UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'CASH']
    reference_number: Optional[str] = None
    payment_date: Optional[date] = None

class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    amount: Decimal
    payment_method: Literal['BANK_TRANSFER', 'UPI', 'DEBIT_CARD', 'CREDIT_CARD', 'CASH']
    reference_number: Optional[str] = None
    status: Literal['PENDING', 'COMPLETED', 'FAILED', 'OVERDUE']
    payment_date: date
    created_at: datetime

class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Document Schemas
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal['IDENTITY', 'INCOME', 'PROPERTY', 'VEHICLE', 'BANK_STATEMENT']
    filename: str
    file_size: int
    download_url: str
    uploaded_at: datetime