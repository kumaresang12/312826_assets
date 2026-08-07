from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Tenant Schemas
class TenantBase(BaseModel):
    tenant_code: str = Field(..., max_length=20)
    legal_name: str = Field(..., max_length=200)
    tax_id: Optional[str] = Field(default=None, max_length=50)
    email: str = Field(..., max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    base_rent_monthly: float = Field(default=0, ge=0)
    revenue_share_percentage: float = Field(default=0, ge=0, le=100)
    status: Literal["ACTIVE", "INACTIVE", "SUSPENDED"] = "ACTIVE"


class TenantCreate(TenantBase):
    pass


class TenantUpdate(BaseModel):
    legal_name: Optional[str] = Field(default=None, max_length=200)
    tax_id: Optional[str] = Field(default=None, max_length=50)
    email: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    base_rent_monthly: Optional[float] = Field(default=None, ge=0)
    revenue_share_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    status: Optional[Literal["ACTIVE", "INACTIVE", "SUSPENDED"]] = None


class TenantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    tenant_code: str
    legal_name: str
    tax_id: Optional[str] = None
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    base_rent_monthly: float
    revenue_share_percentage: float
    status: Literal["ACTIVE", "INACTIVE", "SUSPENDED"]
    outstanding_balance: float
    created_at: datetime
    updated_at: datetime


class TenantListResponse(BaseModel):
    items: List[TenantResponse]
    total: int
    page: int
    page_size: int


# Invoice Schemas
class InvoiceCreate(BaseModel):
    tenant_id: str
    billing_period_start: date
    billing_period_end: date
    base_rent_amount: Optional[float] = Field(default=None, ge=0)
    revenue_share_amount: float = Field(default=0, ge=0)
    adjustments: float = Field(default=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class InvoiceUpdate(BaseModel):
    base_rent_amount: Optional[float] = Field(default=None, ge=0)
    revenue_share_amount: Optional[float] = Field(default=None, ge=0)
    adjustments: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class InvoiceApproval(BaseModel):
    approved_by: str = Field(..., max_length=100)
    approval_notes: Optional[str] = Field(default=None, max_length=500)


class InvoiceRejection(BaseModel):
    rejected_by: str = Field(..., max_length=100)
    rejection_reason: str = Field(..., max_length=500)


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    invoice_number: Optional[str] = None
    tenant_id: str
    tenant_name: str
    billing_period_start: date
    billing_period_end: date
    base_rent_amount: float
    revenue_share_amount: float
    adjustments: float
    total_amount: float
    paid_amount: float
    outstanding_amount: float
    status: Literal["DRAFT", "SUBMITTED", "APPROVED", "ISSUED", "PARTIALLY_PAID", "PAID", "CANCELLED"]
    submitted_by: Optional[str] = None
    approved_by: Optional[str] = None
    approval_notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    notes: Optional[str] = None
    due_date: date
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class InvoiceListResponse(BaseModel):
    items: List[InvoiceResponse]
    total: int
    page: int
    page_size: int


# Payment Schemas
class PaymentCreate(BaseModel):
    payment_reference: str = Field(..., max_length=100)
    tenant_id: str
    payment_date: date
    payment_amount: float = Field(..., gt=0)
    payment_method: Literal["BANK_TRANSFER", "CHECK", "CASH", "CREDIT_CARD"] = "BANK_TRANSFER"
    bank_reference: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class PaymentUpdate(BaseModel):
    payment_reference: Optional[str] = Field(default=None, max_length=100)
    payment_date: Optional[date] = None
    payment_amount: Optional[float] = Field(default=None, gt=0)
    payment_method: Optional[Literal["BANK_TRANSFER", "CHECK", "CASH", "CREDIT_CARD"]] = None
    bank_reference: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class ReconciliationRequest(BaseModel):
    invoice_id: str
    allocated_amount: float = Field(..., gt=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    payment_reference: str
    tenant_id: str
    tenant_name: str
    payment_date: date
    payment_amount: float
    payment_method: Literal["BANK_TRANSFER", "CHECK", "CASH", "CREDIT_CARD"]
    bank_reference: Optional[str] = None
    reconciliation_status: Literal["RECEIVED", "MATCHING", "MATCHED", "RECONCILED", "UNMATCHED", "EXCEPTION"]
    matched_amount: float
    unmatched_amount: float
    matched_invoice_id: Optional[str] = None
    matched_invoice_number: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    total_tenants: int
    active_tenants: int
    total_invoices_this_month: int
    total_invoiced_amount: float
    total_collected_amount: float
    total_outstanding_amount: float
    pending_approvals_count: int
    unreconciled_payments_count: int
    overdue_invoices_count: int


class HealthResponse(BaseModel):
    status: str