from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Purchase Request Schemas
class PurchaseRequestBase(BaseModel):
    requester_id: str
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    category: Literal["IT Equipment", "Professional Services", "Facilities", "Compliance", "Other"]
    justification_type: Literal["Replacement", "New Capability", "Compliance/Regulatory", "Cost Optimization", "Strategic Initiative"]
    justification_text: Optional[str] = Field(None, max_length=1000)
    total_amount: float = Field(ge=0)
    currency: str = Field(default="USD", max_length=3)
    delivery_date: date
    vendor_id: Optional[str] = None

class PurchaseRequestCreate(PurchaseRequestBase):
    pass

class PurchaseRequestUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    category: Optional[Literal["IT Equipment", "Professional Services", "Facilities", "Compliance", "Other"]] = None
    justification_type: Optional[Literal["Replacement", "New Capability", "Compliance/Regulatory", "Cost Optimization", "Strategic Initiative"]] = None
    justification_text: Optional[str] = Field(None, max_length=1000)
    total_amount: Optional[float] = Field(None, ge=0)
    delivery_date: Optional[date] = None
    vendor_id: Optional[str] = None

class PurchaseRequestResponse(PurchaseRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pr_number: str
    status: Literal["draft", "submitted", "approved", "rejected", "cancelled"]
    created_at: datetime
    updated_at: datetime

# Approval Schemas
class ApprovalDecision(BaseModel):
    comments: str = Field(max_length=1000)

class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    purchase_request_id: str
    approver_id: str
    approval_tier: Literal["tier1", "tier2", "tier3", "tier4", "tier5"]
    status: Literal["pending", "approved", "rejected", "escalated"]
    comments: Optional[str] = Field(None, max_length=1000)
    decision_date: Optional[datetime] = None
    escalation_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Purchase Order Schemas
class PurchaseOrderCreate(BaseModel):
    purchase_request_id: str
    vendor_id: str
    payment_terms: str = Field(default="Net 30", max_length=100)
    shipping_address: Optional[str] = Field(None, max_length=500)
    special_instructions: Optional[str] = Field(None, max_length=1000)

class PurchaseOrderUpdate(BaseModel):
    payment_terms: Optional[str] = Field(None, max_length=100)
    shipping_address: Optional[str] = Field(None, max_length=500)
    special_instructions: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["draft", "sent", "acknowledged", "delivered", "cancelled"]] = None

class PurchaseOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    po_number: str
    purchase_request_id: str
    vendor_id: str
    total_amount: float
    currency: str
    payment_terms: str
    shipping_address: Optional[str] = None
    special_instructions: Optional[str] = None
    status: Literal["draft", "sent", "acknowledged", "delivered", "cancelled"]
    sent_date: Optional[datetime] = None
    acknowledgment_date: Optional[datetime] = None
    delivery_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Vendor Schemas
class VendorBase(BaseModel):
    name: str = Field(max_length=200)
    contact_email: str = Field(max_length=100)
    contact_phone: Optional[str] = Field(None, max_length=20)
    address: str = Field(max_length=500)
    tax_id: Optional[str] = Field(None, max_length=50)
    preferred_categories: Optional[List[Literal["IT Equipment", "Professional Services", "Facilities", "Compliance", "Other"]]] = None
    payment_terms: str = Field(default="Net 30", max_length=100)
    status: Literal["active", "inactive", "suspended"] = "active"

class VendorCreate(VendorBase):
    pass

class VendorUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    contact_email: Optional[str] = Field(None, max_length=100)
    contact_phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    tax_id: Optional[str] = Field(None, max_length=50)
    preferred_categories: Optional[List[Literal["IT Equipment", "Professional Services", "Facilities", "Compliance", "Other"]]] = None
    payment_terms: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal["active", "inactive", "suspended"]] = None

class VendorResponse(VendorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vendor_code: str
    performance_score: float = Field(ge=0, le=100)
    total_orders: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Pagination Response
class PaginatedPurchaseRequestResponse(BaseModel):
    items: List[PurchaseRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedApprovalResponse(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedPurchaseOrderResponse(BaseModel):
    items: List[PurchaseOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedVendorResponse(BaseModel):
    items: List[VendorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int