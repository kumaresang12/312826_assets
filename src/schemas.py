"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Invoice Schemas
class InvoiceBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    invoice_number: str = Field(..., max_length=50)
    supplier_id: str
    amount: float = Field(..., gt=0)
    currency: str = Field(..., max_length=3)
    due_date: date
    description: str = Field(..., max_length=500)


class InvoiceCreate(InvoiceBase):
    pass


class InvoiceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    invoice_number: Optional[str] = Field(default=None, max_length=50)
    amount: Optional[float] = Field(default=None, gt=0)
    currency: Optional[str] = Field(default=None, max_length=3)
    due_date: Optional[date] = None
    description: Optional[str] = Field(default=None, max_length=500)


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    supplier_id: str
    supplier_name: str
    amount: float
    currency: str
    due_date: date
    description: str
    status: Literal["pending_validation", "pending_approval", "approved", "rejected", "paid", "archived"]
    rejection_reason: Optional[str] = None
    approval_notes: Optional[str] = None
    required_approval_level: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Supplier Schemas
class SupplierBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    bank_account_number: str = Field(..., max_length=34)
    bank_routing_number: str = Field(..., max_length=20)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    bank_name: Optional[str] = Field(default=None, max_length=255)


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    bank_account_number: Optional[str] = Field(default=None, max_length=34)
    bank_routing_number: Optional[str] = Field(default=None, max_length=20)
    bank_name: Optional[str] = Field(default=None, max_length=255)


class SupplierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    bank_account_number: str
    bank_routing_number: str
    bank_name: Optional[str] = None
    verification_status: Literal["unverified", "verified", "failed"]
    verification_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Payment Schemas
class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_id: str
    invoice_number: str
    supplier_name: Optional[str] = None
    amount: float
    currency: str
    status: Literal["pending", "completed", "failed"]
    virtual_card_last_four: str
    transaction_reference: str
    settlement_confirmation: Optional[str] = None
    settled_at: Optional[datetime] = None
    failure_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Approval Rule Schemas
class ApprovalRuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    min_amount: float = Field(..., ge=0)
    approval_level: str = Field(..., max_length=100)
    max_amount: Optional[float] = Field(default=None, ge=0)
    is_active: bool = True


class ApprovalRuleCreate(ApprovalRuleBase):
    pass


class ApprovalRuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    min_amount: Optional[float] = Field(default=None, ge=0)
    max_amount: Optional[float] = Field(default=None, ge=0)
    approval_level: Optional[str] = Field(default=None, max_length=100)
    is_active: Optional[bool] = None


class ApprovalRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    min_amount: float
    max_amount: Optional[float] = None
    approval_level: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class PaginatedInvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[InvoiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedSupplierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SupplierResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedApprovalRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApprovalRuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Action Request Schemas
class ApproveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    notes: Optional[str] = Field(default=None, max_length=1000)


class RejectRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rejection_reason: str = Field(..., max_length=1000)