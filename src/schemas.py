"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# ============== Error Response ==============
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# ============== Invoice Line Item ==============
class InvoiceLineItem(BaseModel):
    description: str = Field(max_length=200)
    quantity: float = Field(gt=0)
    unit_price: float = Field(ge=0)
    total: Optional[float] = None


# ============== Invoice ==============
class InvoiceBase(BaseModel):
    vendor_id: str
    purchase_order_id: Optional[str] = None
    invoice_number_external: Optional[str] = Field(default=None, max_length=100)
    amount: float = Field(gt=0)
    currency: str = Field(default="USD", max_length=3)
    invoice_date: date
    due_date: date
    description: Optional[str] = Field(default=None, max_length=500)
    line_items: Optional[List[InvoiceLineItem]] = None
    document_url: Optional[str] = Field(default=None, max_length=500)
    gl_code: Optional[str] = Field(default=None, max_length=50)


class InvoiceCreate(InvoiceBase):
    pass


class InvoiceUpdate(BaseModel):
    purchase_order_id: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    due_date: Optional[date] = None
    description: Optional[str] = Field(default=None, max_length=500)
    line_items: Optional[List[InvoiceLineItem]] = None
    gl_code: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=1000)


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    invoice_number_external: Optional[str] = None
    vendor_id: str
    vendor_name: Optional[str] = None
    purchase_order_id: Optional[str] = None
    po_number: Optional[str] = None
    amount: float
    currency: str
    invoice_date: date
    due_date: date
    status: Literal["pending_ocr", "pending_validation", "pending_matching", "pending_approval", "approved", "rejected", "paid"]
    approval_tier: Literal["autonomous", "manager", "director", "executive"]
    approval_status: Optional[Literal["pending", "approved", "rejected"]] = None
    description: Optional[str] = None
    line_items: Optional[List[InvoiceLineItem]] = None
    document_url: Optional[str] = None
    gl_code: Optional[str] = None
    ocr_confidence: Optional[float] = None
    validation_score: Optional[float] = None
    po_match_score: Optional[float] = None
    duplicate_flag: bool = False
    risk_score: Optional[float] = None
    notes: Optional[str] = None
    processed_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    approved_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ============== Vendor ==============
class VendorBase(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    tax_id: Optional[str] = Field(default=None, max_length=50)
    payment_terms: int = Field(default=30, ge=0)
    sap_vendor_id: Optional[str] = Field(default=None, max_length=50)
    netsuite_vendor_id: Optional[str] = Field(default=None, max_length=50)


class VendorCreate(VendorBase):
    pass


class VendorUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    tax_id: Optional[str] = Field(default=None, max_length=50)
    payment_terms: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["active", "inactive", "blocked"]] = None
    sap_vendor_id: Optional[str] = Field(default=None, max_length=50)
    netsuite_vendor_id: Optional[str] = Field(default=None, max_length=50)


class VendorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    tax_id: Optional[str] = None
    payment_terms: int
    status: Literal["active", "inactive", "blocked"]
    sap_vendor_id: Optional[str] = None
    netsuite_vendor_id: Optional[str] = None
    total_invoices: int = 0
    total_amount: float = 0.0
    created_at: datetime
    updated_at: datetime


# ============== PO Line Item ==============
class POLineItem(BaseModel):
    description: str = Field(max_length=200)
    quantity: float = Field(gt=0)
    unit_price: float = Field(ge=0)
    received_quantity: float = Field(default=0, ge=0)


# ============== Purchase Order ==============
class PurchaseOrderBase(BaseModel):
    vendor_id: str
    po_number_external: Optional[str] = Field(default=None, max_length=100)
    total_amount: float = Field(gt=0)
    currency: str = Field(default="USD", max_length=3)
    order_date: Optional[date] = None
    expected_delivery_date: Optional[date] = None
    description: Optional[str] = Field(default=None, max_length=500)
    line_items: Optional[List[POLineItem]] = None
    sap_po_id: Optional[str] = Field(default=None, max_length=50)


class PurchaseOrderCreate(PurchaseOrderBase):
    pass


class PurchaseOrderUpdate(BaseModel):
    status: Optional[Literal["open", "partially_received", "fully_received", "closed", "cancelled"]] = None
    expected_delivery_date: Optional[date] = None
    description: Optional[str] = Field(default=None, max_length=500)
    received_amount: Optional[float] = Field(default=None, ge=0)


class PurchaseOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    po_number: str
    po_number_external: Optional[str] = None
    vendor_id: str
    vendor_name: Optional[str] = None
    total_amount: float
    received_amount: float = 0.0
    currency: str
    order_date: Optional[date] = None
    expected_delivery_date: Optional[date] = None
    status: Literal["open", "partially_received", "fully_received", "closed", "cancelled"]
    description: Optional[str] = None
    line_items: Optional[List[POLineItem]] = None
    sap_po_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ============== Customer ==============
class CustomerBase(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    company: Optional[str] = Field(default=None, max_length=200)
    tier: Literal["standard", "premium", "enterprise"] = "standard"
    salesforce_account_id: Optional[str] = Field(default=None, max_length=50)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    company: Optional[str] = Field(default=None, max_length=200)
    tier: Optional[Literal["standard", "premium", "enterprise"]] = None
    salesforce_account_id: Optional[str] = Field(default=None, max_length=50)


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    company: Optional[str] = None
    tier: Literal["standard", "premium", "enterprise"]
    salesforce_account_id: Optional[str] = None
    total_complaints: int = 0
    avg_csat: Optional[float] = None
    created_at: datetime
    updated_at: datetime


# ============== Complaint ==============
class ComplaintBase(BaseModel):
    customer_id: str
    channel: Literal["email", "chat", "phone", "social"]
    subject: str = Field(max_length=200)
    description: str = Field(max_length=5000)
    impact_amount: float = Field(default=0, ge=0)
    order_reference: Optional[str] = Field(default=None, max_length=100)
    attachments: Optional[List[str]] = None
    has_legal_risk: bool = False
    has_safety_risk: bool = False


class ComplaintCreate(ComplaintBase):
    pass


class ComplaintUpdate(BaseModel):
    subject: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    impact_amount: Optional[float] = Field(default=None, ge=0)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assigned_to: Optional[str] = None
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    has_legal_risk: Optional[bool] = None
    has_safety_risk: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComplaintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    customer_id: str
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None
    channel: Literal["email", "chat", "phone", "social"]
    subject: str
    description: str
    impact_amount: float
    order_reference: Optional[str] = None
    status: Literal["new", "in_progress", "pending_approval", "resolved", "escalated", "closed"]
    priority: Literal["low", "medium", "high", "critical"]
    approval_tier: Literal["autonomous", "manager", "director", "executive"]
    sentiment_score: Optional[float] = None
    sentiment_label: Optional[Literal["positive", "neutral", "negative", "very_negative"]] = None
    intent_category: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    resolution_type: Optional[Literal["refund", "replacement", "credit", "apology", "escalation", "no_action"]] = None
    compensation_amount: Optional[float] = None
    has_legal_risk: bool
    has_safety_risk: bool
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    sla_deadline: Optional[datetime] = None
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    csat_score: Optional[int] = Field(default=None, ge=1, le=5)
    attachments: Optional[List[str]] = None
    notes: Optional[str] = None
    salesforce_case_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ============== Supply Chain Event ==============
class SupplyChainEventCreate(BaseModel):
    event_type: Literal["shipment_created", "shipment_departed", "shipment_arrived", "delay_detected", "inventory_low", "inventory_received", "anomaly_detected"]
    shipment_id: Optional[str] = None
    inventory_item_id: Optional[str] = None
    source_system: str = Field(max_length=50)
    event_data: Optional[dict[str, Any]] = None
    location: Optional[str] = Field(default=None, max_length=200)
    severity: Literal["info", "warning", "critical"] = "info"


class SupplyChainEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: Literal["shipment_created", "shipment_departed", "shipment_arrived", "delay_detected", "inventory_low", "inventory_received", "anomaly_detected"]
    shipment_id: Optional[str] = None
    inventory_item_id: Optional[str] = None
    source_system: str
    event_data: Optional[dict[str, Any]] = None
    location: Optional[str] = None
    severity: Literal["info", "warning", "critical"]
    status: Literal["pending", "processing", "resolved", "escalated"]
    anomaly_score: Optional[float] = None
    predicted_impact: Optional[str] = None
    recommended_action: Optional[str] = None
    processed_at: Optional[datetime] = None
    created_at: datetime


# ============== Shipment ==============
class ShipmentBase(BaseModel):
    supplier_id: str
    purchase_order_id: Optional[str] = None
    tracking_number: Optional[str] = Field(default=None, max_length=100)
    carrier: Optional[str] = Field(default=None, max_length=100)
    origin: str = Field(max_length=200)
    destination: str = Field(max_length=200)
    estimated_arrival: datetime
    contents_description: Optional[str] = Field(default=None, max_length=500)
    total_value: Optional[float] = Field(default=None, ge=0)
    kinaxis_shipment_id: Optional[str] = Field(default=None, max_length=50)


class ShipmentCreate(ShipmentBase):
    pass


class ShipmentUpdate(BaseModel):
    tracking_number: Optional[str] = Field(default=None, max_length=100)
    carrier: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["pending", "in_transit", "delayed", "delivered", "cancelled"]] = None
    current_location: Optional[str] = Field(default=None, max_length=200)
    estimated_arrival: Optional[datetime] = None
    actual_arrival: Optional[datetime] = None
    delay_reason: Optional[str] = Field(default=None, max_length=500)


class ShipmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    shipment_number: str
    supplier_id: str
    supplier_name: Optional[str] = None
    purchase_order_id: Optional[str] = None
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    origin: str
    destination: str
    current_location: Optional[str] = None
    status: Literal["pending", "in_transit", "delayed", "delivered", "cancelled"]
    estimated_arrival: datetime
    actual_arrival: Optional[datetime] = None
    delay_days: Optional[int] = None
    delay_reason: Optional[str] = None
    contents_description: Optional[str] = None
    total_value: Optional[float] = None
    kinaxis_shipment_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ============== Inventory Item ==============
class InventoryItemBase(BaseModel):
    sku: str = Field(max_length=50)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    supplier_id: str
    quantity_on_hand: int = Field(ge=0)
    quantity_reserved: int = Field(default=0, ge=0)
    reorder_point: int = Field(ge=0)
    reorder_quantity: int = Field(ge=1)
    unit_cost: float = Field(ge=0)
    lead_time_days: int = Field(default=7, ge=0)
    location: Optional[str] = Field(default=None, max_length=100)
    kinaxis_item_id: Optional[str] = Field(default=None, max_length=50)


class InventoryItemCreate(InventoryItemBase):
    pass


class InventoryItemUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    supplier_id: Optional[str] = None
    quantity_on_hand: Optional[int] = Field(default=None, ge=0)
    quantity_reserved: Optional[int] = Field(default=None, ge=0)
    reorder_point: Optional[int] = Field(default=None, ge=0)
    reorder_quantity: Optional[int] = Field(default=None, ge=1)
    unit_cost: Optional[float] = Field(default=None, ge=0)
    lead_time_days: Optional[int] = Field(default=None, ge=0)
    location: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["in_stock", "low_stock", "out_of_stock", "reorder_pending"]] = None


class InventoryItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sku: str
    name: str
    description: Optional[str] = None
    supplier_id: str
    supplier_name: Optional[str] = None
    quantity_on_hand: int
    quantity_reserved: int
    quantity_available: int = 0
    reorder_point: int
    reorder_quantity: int
    unit_cost: float
    total_value: float = 0.0
    lead_time_days: int
    location: Optional[str] = None
    status: Literal["in_stock", "low_stock", "out_of_stock", "reorder_pending"]
    last_reorder_date: Optional[date] = None
    kinaxis_item_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ============== Reorder ==============
class ReorderRequest(BaseModel):
    quantity: int = Field(ge=1)
    supplier_id: Optional[str] = None
    urgency: Literal["normal", "expedited"] = "normal"
    notes: Optional[str] = Field(default=None, max_length=500)


class ReorderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    inventory_item_id: str
    quantity: int
    total_cost: float
    supplier_id: str
    supplier_name: Optional[str] = None
    approval_tier: Literal["autonomous", "manager", "director"]
    status: Literal["pending_approval", "approved", "rejected", "ordered"]
    expected_delivery: date
    created_at: datetime


# ============== Supplier ==============
class SupplierBase(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    country: Optional[str] = Field(default=None, max_length=100)
    lead_time_days: int = Field(default=7, ge=0)
    reliability_score: Optional[float] = Field(default=None, ge=0, le=100)
    kinaxis_supplier_id: Optional[str] = Field(default=None, max_length=50)


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    country: Optional[str] = Field(default=None, max_length=100)
    lead_time_days: Optional[int] = Field(default=None, ge=0)
    reliability_score: Optional[float] = Field(default=None, ge=0, le=100)
    status: Optional[Literal["active", "inactive", "blocked"]] = None
    kinaxis_supplier_id: Optional[str] = Field(default=None, max_length=50)


class SupplierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    country: Optional[str] = None
    lead_time_days: int
    reliability_score: Optional[float] = None
    status: Literal["active", "inactive", "blocked"]
    kinaxis_supplier_id: Optional[str] = None
    total_shipments: int = 0
    on_time_delivery_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


# ============== Pipeline Step ==============
class PipelineStep(BaseModel):
    step_name: str
    status: Literal["pending", "running", "completed", "failed", "skipped"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    output: Optional[dict[str, Any]] = None
    error: Optional[str] = None


# ============== Pipeline Execution ==============
class PipelineExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    entity_type: str
    entity_id: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    current_step: Optional[str] = None
    steps_completed: Optional[List[PipelineStep]] = None
    error_message: Optional[str] = None
    llm_model_used: Optional[str] = None
    tokens_used: Optional[int] = None
    duration_ms: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime


# ============== Approval Request ==============
class ApprovalAction(BaseModel):
    approver_id: str
    notes: Optional[str] = Field(default=None, max_length=1000)
    conditions: Optional[str] = Field(default=None, max_length=500)


class RejectionAction(BaseModel):
    rejector_id: str
    reason: str = Field(max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=1000)


class EscalationAction(BaseModel):
    reason: str = Field(max_length=1000)
    target_tier: Optional[Literal["manager", "director", "executive"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class ResolutionAction(BaseModel):
    resolution_type: Literal["refund", "replacement", "credit", "apology", "escalation", "no_action"]
    resolution_summary: str = Field(max_length=2000)
    compensation_amount: Optional[float] = Field(default=None, ge=0)
    resolver_id: Optional[str] = None
    follow_up_required: bool = False


class ApprovalRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    entity_type: Literal["invoice", "complaint", "reorder"]
    entity_id: str
    entity_reference: str
    tier: Literal["manager", "director", "executive"]
    status: Literal["pending", "approved", "rejected", "escalated", "expired"]
    amount: float
    currency: str
    reason: str
    risk_score: Optional[float] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    sla_deadline: datetime
    sla_status: Literal["on_track", "at_risk", "breached"]
    decision_notes: Optional[str] = None
    decided_by: Optional[str] = None
    decided_at: Optional[datetime] = None
    escalated_from: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ============== Audit Log ==============
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action: Literal["create", "update", "delete", "approve", "reject", "escalate", "process", "analyze"]
    actor_type: Literal["system", "user", "agent"]
    actor_id: Optional[str] = None
    actor_name: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    metadata: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime


# ============== Prompt Template ==============
class PromptTemplateBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    task_type: Literal["ocr_extraction", "validation", "sentiment_analysis", "intent_classification", "anomaly_detection", "decision_routing", "response_generation"]
    template_text: str = Field(max_length=10000)
    system_prompt: Optional[str] = Field(default=None, max_length=5000)
    model: Literal["gpt-4", "gpt-35-turbo"] = "gpt-4"
    temperature: float = Field(default=0.2, ge=0, le=2)
    max_tokens: int = Field(default=1000, ge=1, le=8000)
    input_variables: Optional[List[str]] = None
    is_active: bool = True


class PromptTemplateCreate(PromptTemplateBase):
    pass


class PromptTemplateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    template_text: Optional[str] = Field(default=None, max_length=10000)
    system_prompt: Optional[str] = Field(default=None, max_length=5000)
    model: Optional[Literal["gpt-4", "gpt-35-turbo"]] = None
    temperature: Optional[float] = Field(default=None, ge=0, le=2)
    max_tokens: Optional[int] = Field(default=None, ge=1, le=8000)
    input_variables: Optional[List[str]] = None
    is_active: Optional[bool] = None


class PromptTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    task_type: Literal["ocr_extraction", "validation", "sentiment_analysis", "intent_classification", "anomaly_detection", "decision_routing", "response_generation"]
    template_text: str
    system_prompt: Optional[str] = None
    model: str
    temperature: float
    max_tokens: int
    input_variables: Optional[List[str]] = None
    is_active: bool
    version: int
    created_at: datetime
    updated_at: datetime


# ============== Escalation Rule ==============
class EscalationRuleBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    condition_type: Literal["amount_threshold", "risk_score", "sla_breach", "keyword_match", "sentiment_threshold"]
    threshold_value: float
    threshold_operator: Literal["gt", "gte", "lt", "lte", "eq"] = "gt"
    target_tier: Literal["autonomous", "manager", "director", "executive"]
    sla_hours: float = Field(ge=0.5)
    priority: int = Field(default=100, ge=1)
    is_active: bool = True


class EscalationRuleCreate(EscalationRuleBase):
    pass


class EscalationRuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    threshold_value: Optional[float] = None
    threshold_operator: Optional[Literal["gt", "gte", "lt", "lte", "eq"]] = None
    target_tier: Optional[Literal["autonomous", "manager", "director", "executive"]] = None
    sla_hours: Optional[float] = Field(default=None, ge=0.5)
    priority: Optional[int] = Field(default=None, ge=1)
    is_active: Optional[bool] = None


class EscalationRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    condition_type: Literal["amount_threshold", "risk_score", "sla_breach", "keyword_match", "sentiment_threshold"]
    threshold_value: float
    threshold_operator: Literal["gt", "gte", "lt", "lte", "eq"]
    target_tier: Literal["autonomous", "manager", "director", "executive"]
    sla_hours: float
    priority: int
    is_active: bool
    times_triggered: int = 0
    created_at: datetime
    updated_at: datetime


# ============== Integration ==============
class ConnectionConfig(BaseModel):
    base_url: str = Field(max_length=500)
    auth_type: Literal["api_key", "oauth2", "basic"]
    credentials_key: str = Field(max_length=100)


class SyncConfig(BaseModel):
    sync_interval_minutes: int = Field(default=60, ge=5)
    sync_direction: Literal["inbound", "outbound", "bidirectional"] = "bidirectional"
    entities_to_sync: Optional[List[str]] = None


class IntegrationCreate(BaseModel):
    name: str = Field(max_length=100)
    system_type: Literal["sap_erp", "netsuite", "salesforce", "kinaxis"]
    description: Optional[str] = Field(default=None, max_length=500)
    connection_config: ConnectionConfig
    sync_config: Optional[SyncConfig] = None
    is_active: bool = True


class IntegrationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    connection_config: Optional[ConnectionConfig] = None
    sync_config: Optional[SyncConfig] = None
    is_active: Optional[bool] = None


class IntegrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    system_type: Literal["sap_erp", "netsuite", "salesforce", "kinaxis"]
    description: Optional[str] = None
    connection_config: Optional[dict[str, Any]] = None
    sync_config: Optional[dict[str, Any]] = None
    status: Literal["active", "inactive", "error"]
    last_sync_at: Optional[datetime] = None
    last_sync_status: Optional[Literal["success", "partial", "failed"]] = None
    last_error: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class IntegrationTestResult(BaseModel):
    success: bool
    response_time_ms: int
    message: str
    details: Optional[dict[str, Any]] = None


class IntegrationSyncResponse(BaseModel):
    sync_id: str
    status: Literal["started", "in_progress"]
    message: str
    started_at: datetime


# ============== User ==============
class UserBase(BaseModel):
    email: str = Field(max_length=255)
    name: str = Field(max_length=200)
    role: Literal["admin", "manager", "director", "executive", "analyst"]
    department: Optional[str] = Field(default=None, max_length=100)
    approval_limit: Optional[float] = Field(default=None, ge=0)


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    role: Optional[Literal["admin", "manager", "director", "executive", "analyst"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    approval_limit: Optional[float] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal["admin", "manager", "director", "executive", "analyst"]
    department: Optional[str] = None
    approval_limit: Optional[float] = None
    is_active: bool
    pending_approvals: int = 0
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# ============== Dashboard Metrics ==============
class InvoiceMetrics(BaseModel):
    total_processed: int = 0
    autonomous_rate: float = 0.0
    avg_processing_time_minutes: float = 0.0
    accuracy_rate: float = 0.0
    pending_approval: int = 0
    total_amount_processed: float = 0.0


class ComplaintMetrics(BaseModel):
    total_received: int = 0
    tier1_resolution_rate: float = 0.0
    avg_first_response_minutes: float = 0.0
    avg_csat: float = 0.0
    escalation_rate: float = 0.0
    open_complaints: int = 0


class SupplyChainMetrics(BaseModel):
    events_processed: int = 0
    anomalies_detected: int = 0
    predictive_accuracy: float = 0.0
    autonomous_reorder_rate: float = 0.0
    avg_detection_time_minutes: float = 0.0
    items_below_reorder: int = 0


class TokenUsage(BaseModel):
    total_tokens: int = 0
    invoice_tokens: int = 0
    complaint_tokens: int = 0
    supply_chain_tokens: int = 0


class DashboardMetrics(BaseModel):
    period: str
    invoice_metrics: Optional[InvoiceMetrics] = None
    complaint_metrics: Optional[ComplaintMetrics] = None
    supply_chain_metrics: Optional[SupplyChainMetrics] = None
    token_usage: Optional[TokenUsage] = None


# ============== SLA Status ==============
class SLAItem(BaseModel):
    id: str
    entity_type: str
    reference: str
    tier: str
    sla_deadline: datetime
    time_remaining_minutes: int
    status: Literal["on_track", "at_risk", "breached"]


class SLAStatusResponse(BaseModel):
    on_track: int = 0
    at_risk: int = 0
    breached: int = 0
    items: List[SLAItem] = []


# ============== Paginated Responses ==============
class PaginatedInvoiceResponse(BaseModel):
    items: List[InvoiceResponse]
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


class PaginatedPurchaseOrderResponse(BaseModel):
    items: List[PurchaseOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedComplaintResponse(BaseModel):
    items: List[ComplaintResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedCustomerResponse(BaseModel):
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedSupplyChainEventResponse(BaseModel):
    items: List[SupplyChainEventResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedShipmentResponse(BaseModel):
    items: List[ShipmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedInventoryItemResponse(BaseModel):
    items: List[InventoryItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedSupplierResponse(BaseModel):
    items: List[SupplierResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPipelineExecutionResponse(BaseModel):
    items: List[PipelineExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedApprovalRequestResponse(BaseModel):
    items: List[ApprovalRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAuditLogResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPromptTemplateResponse(BaseModel):
    items: List[PromptTemplateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEscalationRuleResponse(BaseModel):
    items: List[EscalationRuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedIntegrationResponse(BaseModel):
    items: List[IntegrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedUserResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int