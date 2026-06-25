"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Validation
class ValidationError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    field: str
    message: str
    rule: str


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_valid: bool
    errors: List[ValidationError] = []


class CustomerValidationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    field_name: Optional[str] = None
    field_value: Optional[str] = None
    all_fields: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(..., min_length=2, max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    ssn_last_four: Optional[str] = Field(default=None, min_length=4, max_length=4)
    address_line1: str = Field(..., max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=50)
    zip_code: str = Field(..., max_length=20)
    country: str = Field(default="USA", max_length=100)
    employer_name: Optional[str] = Field(default=None, max_length=200)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired", "student"]] = None
    annual_income: Optional[float] = Field(default=None, ge=0)
    preferred_contact_method: Literal["email", "phone", "mail"] = "email"


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    employer_name: Optional[str] = Field(default=None, max_length=200)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired", "student"]] = None
    annual_income: Optional[float] = Field(default=None, ge=0)
    preferred_contact_method: Optional[Literal["email", "phone", "mail"]] = None
    status: Optional[Literal["pending", "active", "suspended", "inactive"]] = None


class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    status: Literal["pending", "active", "suspended", "inactive"]
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Billing Record Schemas
class BillingRecordBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    billing_period_start: date
    billing_period_end: date
    amount: float = Field(..., gt=0)
    tax_amount: float = Field(default=0, ge=0)
    due_date: date
    payment_method: Optional[Literal["credit_card", "bank_transfer", "check", "auto_pay"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class BillingRecordCreate(BillingRecordBase):
    pass


class BillingRecordUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    amount: Optional[float] = Field(default=None, gt=0)
    tax_amount: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    payment_method: Optional[Literal["credit_card", "bank_transfer", "check", "auto_pay"]] = None
    status: Optional[Literal["draft", "pending", "paid", "overdue", "cancelled"]] = None
    paid_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class BillingRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    customer_id: str
    customer_name: str
    billing_period_start: date
    billing_period_end: date
    amount: float
    tax_amount: float
    total_amount: float
    due_date: date
    paid_date: Optional[date] = None
    payment_method: Optional[Literal["credit_card", "bank_transfer", "check", "auto_pay"]] = None
    status: Literal["draft", "pending", "paid", "overdue", "cancelled"]
    is_overdue: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BillingRecordListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BillingRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Claim Schemas
class ClaimBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    claim_type: Literal["medical", "dental", "vision", "pharmacy", "other"]
    service_date: date
    provider_name: str = Field(..., max_length=200)
    provider_npi: Optional[str] = Field(default=None, max_length=10)
    diagnosis_code: Optional[str] = Field(default=None, max_length=20)
    procedure_code: Optional[str] = Field(default=None, max_length=20)
    claim_amount: float = Field(..., gt=0)
    description: str = Field(..., max_length=2000)
    supporting_documents: Optional[List[str]] = None


class ClaimCreate(ClaimBase):
    pass


class ClaimUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    claim_type: Optional[Literal["medical", "dental", "vision", "pharmacy", "other"]] = None
    service_date: Optional[date] = None
    provider_name: Optional[str] = Field(default=None, max_length=200)
    provider_npi: Optional[str] = Field(default=None, max_length=10)
    diagnosis_code: Optional[str] = Field(default=None, max_length=20)
    procedure_code: Optional[str] = Field(default=None, max_length=20)
    claim_amount: Optional[float] = Field(default=None, gt=0)
    description: Optional[str] = Field(default=None, max_length=2000)
    supporting_documents: Optional[List[str]] = None


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    customer_id: str
    customer_name: str
    claim_type: Literal["medical", "dental", "vision", "pharmacy", "other"]
    service_date: date
    provider_name: str
    provider_npi: Optional[str] = None
    diagnosis_code: Optional[str] = None
    procedure_code: Optional[str] = None
    claim_amount: float
    approved_amount: Optional[float] = None
    description: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "closed"]
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    reviewer_notes: Optional[str] = None
    supporting_documents: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    active_customers: int
    pending_customers: int
    total_billing_records: int
    pending_invoices: int
    overdue_invoices: int
    total_claims: int
    pending_claims: int
    approved_claims: int
    total_revenue: float
    outstanding_balance: float