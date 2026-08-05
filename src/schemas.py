from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Inventory Item Schemas
class InventoryItemBase(BaseModel):
    sku_code: str = Field(..., max_length=50)
    description: str = Field(..., max_length=200)
    classification: Literal["A", "B", "C"]
    min_stock_level: int = Field(..., ge=0)
    max_stock_level: int = Field(..., ge=0)
    reorder_point: int = Field(..., ge=0)
    cost_per_unit: Decimal = Field(..., ge=0)
    supplier_code: str = Field(..., max_length=50)
    lead_time_days: int = Field(default=7, ge=1)

class InventoryItemRequest(InventoryItemBase):
    on_hand_qty: int = Field(default=0, ge=0)

class InventoryItemUpdate(BaseModel):
    sku_code: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = Field(None, max_length=200)
    classification: Optional[Literal["A", "B", "C"]] = None
    on_hand_qty: Optional[int] = Field(None, ge=0)
    min_stock_level: Optional[int] = Field(None, ge=0)
    max_stock_level: Optional[int] = Field(None, ge=0)
    reorder_point: Optional[int] = Field(None, ge=0)
    cost_per_unit: Optional[Decimal] = Field(None, ge=0)
    supplier_code: Optional[str] = Field(None, max_length=50)
    lead_time_days: Optional[int] = Field(None, ge=1)

class InventoryItemResponse(InventoryItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    on_hand_qty: int
    status: Literal["in_stock", "low_stock", "out_of_stock", "reorder_needed"]
    created_at: datetime
    updated_at: datetime

# Purchase Request Schemas
class PurchaseRequestBase(BaseModel):
    inventory_item_id: str
    requested_qty: int = Field(..., ge=1)
    cost_center: str = Field(..., max_length=50)
    justification: Optional[str] = Field(None, max_length=500)
    priority: Literal["critical", "high", "normal", "low"] = "normal"

class PurchaseRequestRequest(PurchaseRequestBase):
    pass

class PurchaseRequestUpdate(BaseModel):
    inventory_item_id: Optional[str] = None
    requested_qty: Optional[int] = Field(None, ge=1)
    cost_center: Optional[str] = Field(None, max_length=50)
    justification: Optional[str] = Field(None, max_length=500)
    priority: Optional[Literal["critical", "high", "normal", "low"]] = None

class PurchaseRequestResponse(PurchaseRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    sku_code: str
    description: str
    status: Literal["pending", "approved", "rejected", "released"]
    total_amount: Decimal
    approver_id: Optional[str] = None
    approved_at: Optional[datetime] = None
    approval_comments: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Warehouse Receipt Schemas
class WarehouseReceiptBase(BaseModel):
    purchase_request_id: str
    expected_date: date
    variance_notes: Optional[str] = Field(None, max_length=500)
    inspection_notes: Optional[str] = Field(None, max_length=500)

class WarehouseReceiptRequest(WarehouseReceiptBase):
    received_qty: Optional[int] = Field(None, ge=0)

class WarehouseReceiptUpdate(BaseModel):
    purchase_request_id: Optional[str] = None
    expected_date: Optional[date] = None
    received_qty: Optional[int] = Field(None, ge=0)
    variance_notes: Optional[str] = Field(None, max_length=500)
    inspection_notes: Optional[str] = Field(None, max_length=500)

class WarehouseReceiptResponse(WarehouseReceiptBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    receipt_number: str
    request_number: str
    sku_code: str
    expected_qty: int
    received_qty: Optional[int] = None
    received_date: Optional[date] = None
    status: Literal["pending", "received", "inspected", "posted"]
    created_at: datetime
    updated_at: datetime

# Pagination Response Schemas
class InventoryItemListResponse(BaseModel):
    items: List[InventoryItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PurchaseRequestListResponse(BaseModel):
    items: List[PurchaseRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class WarehouseReceiptListResponse(BaseModel):
    items: List[WarehouseReceiptResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    low_stock_items: int
    pending_approvals: int
    pending_receipts: int
    critical_alerts: int
    total_purchase_value: Decimal
    avg_approval_time_hours: Decimal

# Action Schemas
class ApprovalRequest(BaseModel):
    comments: str = Field(..., max_length=500)

class RejectionRequest(BaseModel):
    reason: str = Field(..., max_length=500)