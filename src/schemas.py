from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Vendor Schemas
class VendorBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    legal_name: str = Field(max_length=255)
    dba_name: Optional[str] = Field(default=None, max_length=255)
    business_type: Literal["CORPORATION", "LLC", "PARTNERSHIP", "SOLE_PROPRIETORSHIP", "NON_PROFIT"]
    business_registration_number: Optional[str] = Field(default=None, max_length=100)
    country: str = Field(max_length=2)
    state: Optional[str] = Field(default=None, max_length=100)
    city: Optional[str] = Field(default=None, max_length=100)
    address_line_1: Optional[str] = Field(default=None, max_length=255)
    address_line_2: Optional[str] = Field(default=None, max_length=255)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    primary_contact_name: str = Field(max_length=255)
    primary_contact_email: str = Field(max_length=255)
    primary_contact_phone: str = Field(max_length=50)
    bank_name: Optional[str] = Field(default=None, max_length=255)
    risk_tier: Literal["HIGH", "MEDIUM", "LOW"] = "MEDIUM"
    payment_terms: Literal["NET_30", "NET_45", "NET_60"] = "NET_30"


class VendorCreate(VendorBase):
    tax_id: str = Field(max_length=50)
    bank_account_number: Optional[str] = Field(default=None, max_length=50)
    bank_routing_number: Optional[str] = Field(default=None, max_length=50)


class VendorUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dba_name: Optional[str] = Field(default=None, max_length=255)
    state: Optional[str] = Field(default=None, max_length=100)
    city: Optional[str] = Field(default=None, max_length=100)
    address_line_1: Optional[str] = Field(default=None, max_length=255)
    address_line_2: Optional[str] = Field(default=None, max_length=255)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    primary_contact_name: Optional[str] = Field(default=None, max_length=255)
    primary_contact_email: Optional[str] = Field(default=None, max_length=255)
    primary_contact_phone: Optional[str] = Field(default=None, max_length=50)
    bank_name: Optional[str] = Field(default=None, max_length=255)
    bank_account_number: Optional[str] = Field(default=None, max_length=50)
    bank_routing_number: Optional[str] = Field(default=None, max_length=50)
    risk_tier: Optional[Literal["HIGH", "MEDIUM", "LOW"]] = None
    payment_terms: Optional[Literal["NET_30", "NET_45", "NET_60"]] = None


class VendorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vendor_id: str
    legal_name: str
    dba_name: Optional[str] = None
    tax_id_masked: str
    business_type: Literal["CORPORATION", "LLC", "PARTNERSHIP", "SOLE_PROPRIETORSHIP", "NON_PROFIT"]
    business_registration_number: Optional[str] = None
    country: str
    state: Optional[str] = None
    city: Optional[str] = None
    address_line_1: Optional[str] = None
    address_line_2: Optional[str] = None
    postal_code: Optional[str] = None
    primary_contact_name: str
    primary_contact_email: str
    primary_contact_phone: str
    bank_name: Optional[str] = None
    bank_account_masked: Optional[str] = None
    risk_tier: Literal["HIGH", "MEDIUM", "LOW"]
    status: Literal["DRAFT", "PENDING_REVIEW", "PENDING_APPROVAL", "APPROVED", "REJECTED", "BLOCKED"]
    payment_terms: Literal["NET_30", "NET_45", "NET_60"]
    verification_score: Optional[float] = None
    document_completion_percent: int
    created_at: datetime
    updated_at: datetime


class VendorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[VendorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    vendor_id: str
    document_type: Literal["W9_TAX_FORM", "BUSINESS_LICENSE", "INSURANCE_CERTIFICATE", "BANK_VERIFICATION", "COMPLIANCE_CERTIFICATE", "OTHER"]
    file_name: str = Field(max_length=255)
    file_size: int = Field(gt=0)
    mime_type: Literal["application/pdf", "image/jpeg", "image/png"]
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["PENDING", "VERIFIED", "REJECTED", "EXPIRED"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vendor_id: str
    document_type: Literal["W9_TAX_FORM", "BUSINESS_LICENSE", "INSURANCE_CERTIFICATE", "BANK_VERIFICATION", "COMPLIANCE_CERTIFICATE", "OTHER"]
    file_name: str
    file_size: int
    mime_type: str
    status: Literal["PENDING", "VERIFIED", "REJECTED", "EXPIRED"]
    notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    virus_scan_status: Literal["PENDING", "CLEAN", "INFECTED"]
    uploaded_by: str
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Approval Schemas
class ApprovalDecision(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    decision: Literal["APPROVED", "REJECTED"]
    approver_name: str = Field(max_length=255)
    comments: Optional[str] = Field(default=None, max_length=1000)
    electronic_signature: Optional[str] = Field(default=None, max_length=500)


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vendor_id: str
    vendor_name: str
    approval_stage: Literal["VP_PROCUREMENT", "COMPLIANCE_OFFICER"]
    status: Literal["PENDING", "APPROVED", "REJECTED"]
    approver_name: Optional[str] = None
    comments: Optional[str] = None
    decided_at: Optional[datetime] = None
    due_date: str
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class ApprovalListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["VENDOR", "DOCUMENT", "APPROVAL"]
    entity_id: str
    action: Literal["CREATE", "UPDATE", "DELETE", "SUBMIT", "APPROVE", "REJECT"]
    actor_name: str
    actor_role: str
    changes: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    integrity_hash: str
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    action: str
    entity_name: str
    actor_name: str
    timestamp: datetime


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_vendors: int
    vendors_pending_review: int
    vendors_pending_approval: int
    vendors_approved: int
    vendors_rejected: int
    approvals_overdue: int
    documents_pending_verification: int
    high_risk_vendors: int
    recent_activity: List[RecentActivity]