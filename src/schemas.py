from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Vendor Schemas
class VendorBase(BaseModel):
    name: str = Field(max_length=200)
    contact_email: str = Field(max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    website: Optional[str] = Field(default=None, max_length=255)
    payment_terms: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class VendorCreate(VendorBase):
    pass


class VendorUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    website: Optional[str] = Field(default=None, max_length=255)
    payment_terms: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['active', 'inactive', 'pending_approval']] = None


class VendorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    contact_email: str
    contact_phone: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    payment_terms: Optional[str] = None
    notes: Optional[str] = None
    status: Literal['active', 'inactive', 'pending_approval']
    total_orders: int
    created_at: datetime
    updated_at: datetime


# Procurement Request Schemas
class ProcurementRequestBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Literal['hardware', 'software', 'services']
    priority: Literal['low', 'medium', 'high', 'urgent'] = 'medium'
    estimated_amount: float = Field(gt=0)
    budget_code: str = Field(max_length=50)
    business_justification: str = Field(min_length=50, max_length=2000)
    requestor_name: str = Field(max_length=100)
    requestor_email: str = Field(max_length=255)
    department: str = Field(max_length=100)
    vendor_id: Optional[str] = None
    needed_by_date: Optional[date] = None


class ProcurementRequestCreate(ProcurementRequestBase):
    pass


class ProcurementRequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[Literal['hardware', 'software', 'services']] = None
    priority: Optional[Literal['low', 'medium', 'high', 'urgent']] = None
    estimated_amount: Optional[float] = Field(default=None, gt=0)
    budget_code: Optional[str] = Field(default=None, max_length=50)
    business_justification: Optional[str] = Field(default=None, min_length=50, max_length=2000)
    vendor_id: Optional[str] = None
    needed_by_date: Optional[date] = None


class ProcurementRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    title: str
    description: Optional[str] = None
    category: Literal['hardware', 'software', 'services']
    priority: Literal['low', 'medium', 'high', 'urgent']
    status: Literal['draft', 'submitted', 'pending_approval', 'approved', 'rejected', 'cancelled']
    estimated_amount: float
    budget_code: str
    business_justification: str
    requestor_name: str
    requestor_email: str
    department: str
    vendor_id: Optional[str] = None
    vendor_name: Optional[str] = None
    needed_by_date: Optional[date] = None
    approval_level: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Approval Schemas
class ApprovalDecision(BaseModel):
    comments: str = Field(max_length=1000)


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    procurement_request_id: str
    request_number: str
    request_title: str
    estimated_amount: float
    approver_name: str
    approver_email: str
    approval_level: str
    status: Literal['pending', 'approved', 'rejected']
    comments: Optional[str] = None
    due_date: datetime
    is_overdue: bool
    decided_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Purchase Order Line Item Schemas
class LineItemCreate(BaseModel):
    description: str = Field(max_length=500)
    quantity: int = Field(ge=1)
    unit_price: float = Field(gt=0)


class LineItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    description: str
    quantity: int
    unit_price: float
    total_price: float
    quantity_received: int


class ReceivedItemInput(BaseModel):
    line_item_id: str
    quantity_received: int = Field(ge=0)


# Purchase Order Schemas
class PurchaseOrderCreate(BaseModel):
    procurement_request_id: str
    vendor_id: str
    shipping_address: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    expected_delivery_date: Optional[date] = None
    line_items: List[LineItemCreate] = Field(min_length=1)


class PurchaseOrderUpdate(BaseModel):
    shipping_address: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    expected_delivery_date: Optional[date] = None


class PurchaseOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    po_number: str
    procurement_request_id: str
    request_number: str
    vendor_id: str
    vendor_name: str
    status: Literal['draft', 'sent', 'acknowledged', 'partially_received', 'received', 'cancelled']
    total_amount: float
    shipping_address: Optional[str] = None
    notes: Optional[str] = None
    expected_delivery_date: Optional[date] = None
    actual_delivery_date: Optional[date] = None
    sent_at: Optional[datetime] = None
    line_items: List[LineItemResponse]
    created_at: datetime
    updated_at: datetime


class DeliveryReceipt(BaseModel):
    received_items: List[ReceivedItemInput] = Field(min_length=1)
    notes: Optional[str] = Field(default=None, max_length=1000)


# Pagination Response
class PaginatedProcurementRequests(BaseModel):
    items: List[ProcurementRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedApprovals(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPurchaseOrders(BaseModel):
    items: List[PurchaseOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedVendors(BaseModel):
    items: List[VendorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class StatusCount(BaseModel):
    status: str
    count: int


class DashboardStats(BaseModel):
    total_requests: int
    pending_approvals: int
    active_purchase_orders: int
    total_spend_mtd: float
    requests_by_status: List[StatusCount]
    recent_requests: List[ProcurementRequestResponse]
    overdue_approvals: List[ApprovalResponse]