from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    ssn: str = Field(max_length=11)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    insurance_provider: Optional[str] = Field(None, max_length=200)
    insurance_policy_number: Optional[str] = Field(None, max_length=50)
    insurance_status: Literal["active", "inactive", "pending"] = "pending"

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    ssn: Optional[str] = Field(None, max_length=11)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    insurance_provider: Optional[str] = Field(None, max_length=200)
    insurance_policy_number: Optional[str] = Field(None, max_length=50)
    insurance_status: Optional[Literal["active", "inactive", "pending"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_number: str
    created_at: datetime
    updated_at: datetime

# Invoice Schemas  
class InvoiceBase(BaseModel):
    patient_id: str
    service_date: date
    amount: Decimal = Field(ge=0)
    description: str = Field(max_length=1000)
    procedure_codes: Optional[List[str]] = Field(default_factory=list)
    diagnosis_codes: Optional[List[str]] = Field(default_factory=list) 
    notes: Optional[str] = Field(None, max_length=2000)

class InvoiceCreate(InvoiceBase):
    pass

class InvoiceUpdate(BaseModel):
    patient_id: Optional[str] = None
    service_date: Optional[date] = None
    amount: Optional[Decimal] = Field(None, ge=0)
    description: Optional[str] = Field(None, max_length=1000)
    procedure_codes: Optional[List[str]] = None
    diagnosis_codes: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=2000)

class InvoiceResponse(InvoiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    patient_name: str
    paid_amount: Decimal
    balance: Decimal
    status: Literal["draft", "sent", "paid", "overdue", "cancelled"]
    due_date: date
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

# Claim Schemas
class ClaimBase(BaseModel):
    patient_id: str
    invoice_id: str
    payer_name: str = Field(max_length=200)
    claim_amount: Decimal = Field(ge=0)
    procedure_codes: Optional[List[str]] = Field(default_factory=list)
    diagnosis_codes: Optional[List[str]] = Field(default_factory=list)
    notes: Optional[str] = Field(None, max_length=2000)

class ClaimCreate(ClaimBase):
    pass

class ClaimUpdate(BaseModel):
    patient_id: Optional[str] = None
    invoice_id: Optional[str] = None
    payer_name: Optional[str] = Field(None, max_length=200)
    claim_amount: Optional[Decimal] = Field(None, ge=0)
    procedure_codes: Optional[List[str]] = None
    diagnosis_codes: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=2000)

class ClaimResponse(ClaimBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    patient_name: str
    invoice_number: str
    approved_amount: Optional[Decimal] = None
    status: Literal["pending", "submitted", "approved", "denied", "resubmitted"]
    submitted_at: Optional[datetime] = None
    processed_at: Optional[datetime] = None
    denial_reason: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

# Dashboard Schema
class RevenueDashboardResponse(BaseModel):
    total_revenue: Decimal
    outstanding_ar: Decimal
    days_sales_outstanding: Decimal
    claim_submission_rate: Decimal
    pending_invoices_count: int
    overdue_invoices_count: int
    pending_claims_count: int
    denied_claims_count: int

# Pagination Response Wrappers
class PaginatedPatientsResponse(BaseModel):
    data: List[PatientResponse]
    total: int
    page: int
    page_size: int

class PaginatedInvoicesResponse(BaseModel):
    data: List[InvoiceResponse] 
    total: int
    page: int
    page_size: int

class PaginatedClaimsResponse(BaseModel):
    data: List[ClaimResponse]
    total: int
    page: int
    page_size: int