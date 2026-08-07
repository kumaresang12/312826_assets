from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Line Item Schemas
class LineItemInput(BaseModel):
    description: str = Field(max_length=500)
    category: str = Field(max_length=100)
    quantity: int = Field(ge=1)
    unit_cost: float = Field(ge=0.01)


class LineItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    description: str
    category: str
    quantity: int
    unit_cost: float
    total_cost: float


# Purchase Request Schemas
class PurchaseRequestCreate(BaseModel):
    title: str = Field(max_length=200)
    requester_name: str = Field(max_length=100)
    requester_email: EmailStr = Field(max_length=255)
    department: str = Field(max_length=100)
    request_type: Literal["CAPITAL", "OPERATIONAL", "ONE_TIME", "RECURRING"]
    priority: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
    cost_center_id: str
    business_justification: str = Field(max_length=2000)
    needed_by_date: Optional[date] = None
    line_items: List[LineItemInput] = Field(min_length=1)


class PurchaseRequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    request_type: Optional[Literal["CAPITAL", "OPERATIONAL", "ONE_TIME", "RECURRING"]] = None
    priority: Optional[Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]] = None
    cost_center_id: Optional[str] = None
    business_justification: Optional[str] = Field(default=None, max_length=2000)
    needed_by_date: Optional[date] = None
    line_items: Optional[List[LineItemInput]] = Field(default=None, min_length=1)


class PurchaseRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pr_number: str
    title: str
    requester_name: str
    requester_email: str
    department: str
    request_type: Literal["CAPITAL", "OPERATIONAL", "ONE_TIME", "RECURRING"]
    priority: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
    status: Literal["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED", "CANCELLED"]
    cost_center_id: str
    cost_center_code: Optional[str] = None
    business_justification: str
    needed_by_date: Optional[date] = None
    total_amount: float
    line_items: List[LineItemResponse]
    approval_comments: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Approval Action Schema
class ApprovalAction(BaseModel):
    approver_name: str = Field(max_length=100)
    comments: Optional[str] = Field(default=None, max_length=1000)


# Vendor Schemas
class VendorCreate(BaseModel):
    name: str = Field(max_length=200)
    legal_name: str = Field(max_length=300)
    tax_id: Optional[str] = Field(default=None, max_length=50)
    contact_email: EmailStr = Field(max_length=255)
    contact_phone: str = Field(max_length=30)
    address: str = Field(max_length=500)
    compliance_tier: Literal["TIER_1", "TIER_2", "STANDARD"] = "STANDARD"
    payment_terms: str = Field(default="Net 30", max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class VendorUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    legal_name: Optional[str] = Field(default=None, max_length=300)
    tax_id: Optional[str] = Field(default=None, max_length=50)
    contact_email: Optional[EmailStr] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=30)
    address: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["ACTIVE", "INACTIVE", "PENDING_REVIEW", "SUSPENDED"]] = None
    compliance_tier: Optional[Literal["TIER_1", "TIER_2", "STANDARD"]] = None
    payment_terms: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class VendorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    vendor_code: str
    name: str
    legal_name: str
    tax_id: Optional[str] = None
    contact_email: str
    contact_phone: str
    address: str
    status: Literal["ACTIVE", "INACTIVE", "PENDING_REVIEW", "SUSPENDED"]
    compliance_tier: Literal["TIER_1", "TIER_2", "STANDARD"]
    payment_terms: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Purchase Order Schemas
class PurchaseOrderCreate(BaseModel):
    purchase_request_id: str
    vendor_id: str
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    delivery_instructions: Optional[str] = Field(default=None, max_length=1000)
    expected_delivery_date: Optional[date] = None


class PurchaseOrderUpdate(BaseModel):
    vendor_id: Optional[str] = None
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    delivery_instructions: Optional[str] = Field(default=None, max_length=1000)
    expected_delivery_date: Optional[date] = None


class PurchaseOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    po_number: str
    purchase_request_id: str
    pr_number: Optional[str] = None
    vendor_id: str
    vendor_name: Optional[str] = None
    status: Literal["DRAFT", "APPROVED", "ISSUED", "ACKNOWLEDGED", "DELIVERED", "CLOSED", "CANCELLED"]
    total_amount: float
    delivery_address: Optional[str] = None
    delivery_instructions: Optional[str] = None
    expected_delivery_date: Optional[date] = None
    issued_at: Optional[datetime] = None
    acknowledged_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    line_items: List[LineItemResponse]
    created_at: datetime
    updated_at: datetime


# Acknowledge Schema
class AcknowledgeInput(BaseModel):
    acknowledged_at: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


# Goods Receipt Schema
class GoodsReceiptCreate(BaseModel):
    received_by: str = Field(max_length=100)
    quantity_received: int = Field(ge=1)
    condition: Literal["GOOD", "DAMAGED", "PARTIAL"]
    notes: Optional[str] = Field(default=None, max_length=1000)


# Cost Center Schemas
class CostCenterCreate(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    budget_amount: float = Field(ge=0)
    budget_owner: str = Field(max_length=100)


class CostCenterUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    budget_amount: Optional[float] = Field(default=None, ge=0)
    budget_owner: Optional[str] = Field(default=None, max_length=100)
    is_active: Optional[bool] = None


class CostCenterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    budget_amount: float
    spent_amount: float
    available_amount: float
    budget_owner: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class PurchaseRequestListResponse(BaseModel):
    items: List[PurchaseRequestResponse]
    total: int
    page: int
    page_size: int


class VendorListResponse(BaseModel):
    items: List[VendorResponse]
    total: int
    page: int
    page_size: int


class PurchaseOrderListResponse(BaseModel):
    items: List[PurchaseOrderResponse]
    total: int
    page: int
    page_size: int


class CostCenterListResponse(BaseModel):
    items: List[CostCenterResponse]
    total: int
    page: int
    page_size: int