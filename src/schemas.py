from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# --- Invoice Schemas ---
class InvoiceLineItem(BaseModel):
    description: Optional[str] = None
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    total: Optional[float] = None


class InvoiceCreate(BaseModel):
    vendor_id: str
    purchase_order_id: Optional[str] = None
    amount: float = Field(gt=0)
    currency: str = "USD"
    invoice_date: date
    due_date: Optional[date] = None
    description: Optional[str] = None
    line_items: Optional[List[InvoiceLineItem]] = None
    document_url: Optional[str] = None
    external_invoice_number: Optional[str] = None


class InvoiceUpdate(BaseModel):
    purchase_order_id: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    due_date: Optional[date] = None
    description: Optional[str] = None
    line_items: Optional[List[InvoiceLineItem]] = None
    gl_code: Optional[str] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    vendor_id: str
    vendor_name: Optional[str] = None
    purchase_order_id: Optional[str] = None
    po_number: Optional[str] = None
    amount: float
    currency: str
    invoice_date: date
    due_date: Optional[date] = None
    description: Optional[str] = None
    status: Literal["pending_extraction", "pending_validation", "pending_approval", "approved", "rejected", "escalated"]
    approval_tier: Optional[Literal["autonomous", "manager", "director", "executive"]] = None
    sla_deadline: Optional[datetime] = None
    risk_score: Optional[float] = None
    extraction_confidence: Optional[float] = None
    three_way_match_status: Optional[Literal["pending", "matched", "partial", "mismatch"]] = None
    is_duplicate: bool = False
    gl_code: Optional[str] = None
    line_items: List[InvoiceLineItem] = []
    document_url: Optional[str] = None
    external_invoice_number: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# --- Vendor Schemas ---
class VendorCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    tax_id: Optional[str] = None
    payment_terms: int = 30
    sap_vendor_code: Optional[str] = None
    netsuite_vendor_id: Optional[str] = None


class VendorUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    tax_id: Optional[str] = None
    payment_terms: Optional[int] = None
    status: Optional[Literal["active", "inactive", "blocked"]] = None
    sap_vendor_code: Optional[str] = None
    netsuite_vendor_id: Optional[str] = None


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
    sap_vendor_code: Optional[str] = None
    netsuite_vendor_id: Optional[str] = None
    total_invoices: int = 0
    total_amount: float = 0.0
    created_at: datetime
    updated_at: datetime


# --- Purchase Order Schemas ---
class POLineItem(BaseModel):
    description: Optional[str] = None
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    total: Optional[float] = None


class PurchaseOrderCreate(BaseModel):
    vendor_id: str
    total_amount: float = Field(gt=0)
    currency: str = "USD"
    description: Optional[str] = None
    line_items: Optional[List[POLineItem]] = None
    sap_po_number: Optional[str] = None


class PurchaseOrderUpdate(BaseModel):
    total_amount: Optional[float] = Field(default=None, gt=0)
    description: Optional[str] = None
    status: Optional[Literal["open", "partially_matched", "fully_matched", "closed"]] = None
    line_items: Optional[List[POLineItem]] = None


class PurchaseOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    po_number: str
    vendor_id: str
    vendor_name: Optional[str] = None
    total_amount: float
    matched_amount: float = 0.0
    currency: str
    description: Optional[str] = None
    status: Literal["open", "partially_matched", "fully_matched", "closed"]
    line_items: List[POLineItem] = []
    sap_po_number: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# --- Complaint Schemas ---
class ComplaintCreate(BaseModel):
    customer_id: str
    channel: Literal["email", "chat", "phone", "social"]
    subject: str
    description: str
    impact_amount: Optional[float] = None
    has_legal_risk: bool = False
    has_safety_risk: bool = False
    external_ticket_id: Optional[str] = None


class ComplaintUpdate(BaseModel):
    subject: Optional[str] = None
    description: Optional[str] = None
    impact_amount: Optional[float] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assigned_to: Optional[str] = None
    has_legal_risk: Optional[bool] = None
    has_safety_risk: Optional[bool] = None
    root_cause: Optional[str] = None


class ComplaintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    customer_id: str
    customer_name: Optional[str] = None
    channel: Literal["email", "chat", "phone", "social"]
    subject: str
    description: str
    status: Literal["new", "in_progress", "pending_approval", "resolved", "escalated", "closed"]
    priority: Literal["low", "medium", "high", "critical"]
    approval_tier: Optional[Literal["autonomous", "manager", "director", "executive"]] = None
    sla_deadline: Optional[datetime] = None
    impact_amount: Optional[float] = None
    sentiment_score: Optional[float] = None
    intent_classification: Optional[str] = None
    root_cause: Optional[str] = None
    has_legal_risk: bool = False
    has_safety_risk: bool = False
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    resolution_summary: Optional[str] = None
    resolution_type: Optional[Literal["refund", "replacement", "credit", "apology", "other"]] = None
    csat_score: Optional[int] = None
    external_ticket_id: Optional[str] = None
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# --- Customer Schemas ---
class CustomerCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    tier: Literal["standard", "premium", "enterprise"] = "standard"
    salesforce_account_id: Optional[str] = None


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    tier: Optional[Literal["standard", "premium", "enterprise"]] = None
    salesforce_account_id: Optional[str] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    tier: Literal["standard", "premium", "enterprise"]
    total_complaints: int = 0
    open_complaints: int = 0
    average_csat: Optional[float] = None
    salesforce_account_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# --- Supply Chain Event Schemas ---
class SupplyChainEventCreate(BaseModel):
    event_type: Literal["shipment_update", "inventory_alert", "delay_detected", "anomaly_detected", "reorder_triggered"]
    title: str
    description: Optional[str] = None
    severity: Literal["info", "warning", "critical"] = "info"
    shipment_id: Optional[str] = None
    inventory_item_id: Optional[str] = None
    supplier_id: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None


class SupplyChainEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[Literal["info", "warning", "critical"]] = None
    is_acknowledged: Optional[bool] = None
    acknowledged_by: Optional[str] = None


class SupplyChainEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: Literal["shipment_update", "inventory_alert", "delay_detected", "anomaly_detected", "reorder_triggered"]
    title: str
    description: Optional[str] = None
    severity: Literal["info", "warning", "critical"]
    shipment_id: Optional[str] = None
    shipment_tracking: Optional[str] = None
    inventory_item_id: Optional[str] = None
    inventory_item_name: Optional[str] = None
    supplier_id: Optional[str] = None
    supplier_name: Optional[str] = None
    is_acknowledged: bool = False
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[datetime] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


# --- Shipment Schemas ---
class ShipmentCreate(BaseModel):
    supplier_id: str
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    origin: Optional[str] = None
    destination: Optional[str] = None
    expected_delivery: date
    total_value: Optional[float] = None
    kinaxis_shipment_id: Optional[str] = None


class ShipmentUpdate(BaseModel):
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    status: Optional[Literal["pending", "in_transit", "delayed", "delivered", "cancelled"]] = None
    expected_delivery: Optional[date] = None
    actual_delivery: Optional[date] = None
    current_location: Optional[str] = None
    delay_reason: Optional[str] = None


class ShipmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    supplier_id: str
    supplier_name: Optional[str] = None
    tracking_number: Optional[str] = None
    carrier: Optional[str] = None
    origin: Optional[str] = None
    destination: Optional[str] = None
    status: Literal["pending", "in_transit", "delayed", "delivered", "cancelled"]
    expected_delivery: date
    actual_delivery: Optional[date] = None
    current_location: Optional[str] = None
    delay_reason: Optional[str] = None
    delay_days: Optional[int] = None
    has_anomaly: bool = False
    anomaly_description: Optional[str] = None
    total_value: Optional[float] = None
    kinaxis_shipment_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# --- Inventory Item Schemas ---
class InventoryItemCreate(BaseModel):
    name: str
    sku: str
    description: Optional[str] = None
    quantity: int = Field(ge=0)
    reorder_point: int = Field(ge=0)
    reorder_quantity: int = Field(default=100, ge=1)
    unit_cost: float = Field(ge=0)
    supplier_id: Optional[str] = None
    kinaxis_item_id: Optional[str] = None


class InventoryItemUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    quantity: Optional[int] = Field(default=None, ge=0)
    reorder_point: Optional[int] = Field(default=None, ge=0)
    reorder_quantity: Optional[int] = Field(default=None, ge=1)
    unit_cost: Optional[float] = Field(default=None, ge=0)
    supplier_id: Optional[str] = None


class InventoryItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    sku: str
    description: Optional[str] = None
    quantity: int
    reorder_point: int
    reorder_quantity: int
    unit_cost: float
    status: Literal["in_stock", "low_stock", "out_of_stock", "reorder_pending"]
    supplier_id: Optional[str] = None
    supplier_name: Optional[str] = None
    days_of_stock: Optional[int] = None
    kinaxis_item_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# --- Reorder Request Schemas ---
class ReorderRequestCreate(BaseModel):
    inventory_item_id: str
    supplier_id: Optional[str] = None
    quantity: int = Field(ge=1)
    urgency: Literal["normal", "urgent", "critical"] = "normal"
    notes: Optional[str] = None


class ReorderRequestUpdate(BaseModel):
    supplier_id: Optional[str] = None
    quantity: Optional[int] = Field(default=None, ge=1)
    urgency: Optional[Literal["normal", "urgent", "critical"]] = None
    notes: Optional[str] = None


class ReorderRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    inventory_item_id: str
    inventory_item_name: Optional[str] = None
    inventory_item_sku: Optional[str] = None
    supplier_id: Optional[str] = None
    supplier_name: Optional[str] = None
    quantity: int
    unit_cost: float
    total_cost: float
    urgency: Literal["normal", "urgent", "critical"]
    status: Literal["pending", "pending_approval", "approved", "rejected", "ordered", "completed"]
    approval_tier: Optional[Literal["autonomous", "manager", "director"]] = None
    sla_deadline: Optional[datetime] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# --- Supplier Schemas ---
class SupplierCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    lead_time_days: int = 7
    rating: Optional[float] = None
    kinaxis_supplier_id: Optional[str] = None


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    status: Optional[Literal["active", "inactive", "preferred", "blocked"]] = None
    lead_time_days: Optional[int] = None
    rating: Optional[float] = None


class SupplierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    status: Literal["active", "inactive", "preferred", "blocked"]
    lead_time_days: int
    rating: Optional[float] = None
    total_shipments: int = 0
    on_time_delivery_rate: Optional[float] = None
    kinaxis_supplier_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# --- Pipeline Execution Schemas ---
class PipelineExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    entity_id: str
    entity_type: str
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    current_step: Optional[str] = None
    steps_completed: List[str] = []
    steps_total: int
    progress_percent: float = 0.0
    error_message: Optional[str] = None
    tokens_used: Optional[int] = None
    model_used: Optional[str] = None
    duration_ms: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# --- Approval Queue Schemas ---
class ApprovalQueueItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["invoice", "complaint", "reorder_request"]
    entity_id: str
    reference_number: str
    title: str
    amount: Optional[float] = None
    approval_tier: Literal["manager", "director", "executive"]
    sla_deadline: datetime
    sla_status: Literal["on_track", "at_risk", "breached"]
    time_remaining_minutes: int
    risk_score: Optional[float] = None
    requester: Optional[str] = None
    created_at: datetime


# --- Audit Log Schemas ---
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action_type: Literal["create", "update", "delete", "approve", "reject", "escalate", "process", "analyze"]
    actor_type: Literal["system", "autonomous", "user"]
    actor_id: Optional[str] = None
    actor_name: Optional[str] = None
    description: str
    changes: Optional[dict[str, Any]] = None
    metadata: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime


# --- Prompt Template Schemas ---
class PromptTemplateCreate(BaseModel):
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    task_type: Literal["extraction", "validation", "classification", "routing", "analysis", "generation"]
    template_content: str
    model: Literal["gpt-4", "gpt-35-turbo"] = "gpt-4"
    temperature: float = Field(default=0.2, ge=0, le=2)
    max_tokens: int = Field(default=1000, ge=1, le=8000)
    is_active: bool = True


class PromptTemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    template_content: Optional[str] = None
    model: Optional[Literal["gpt-4", "gpt-35-turbo"]] = None
    temperature: Optional[float] = Field(default=None, ge=0, le=2)
    max_tokens: Optional[int] = Field(default=None, ge=1, le=8000)
    is_active: Optional[bool] = None


class PromptTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    task_type: Literal["extraction", "validation", "classification", "routing", "analysis", "generation"]
    template_content: str
    model: Literal["gpt-4", "gpt-35-turbo"]
    temperature: float
    max_tokens: int
    is_active: bool
    usage_count: int = 0
    avg_tokens_used: Optional[float] = None
    created_at: datetime
    updated_at: datetime


# --- Escalation Rule Schemas ---
class EscalationRuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    condition_type: Literal["amount_threshold", "risk_score", "sla_breach", "keyword_match", "legal_risk", "safety_risk"]
    condition_operator: Literal["gt", "gte", "lt", "lte", "eq", "contains"] = "gt"
    condition_value: str
    target_tier: Literal["manager", "director", "executive"]
    sla_hours: float = Field(gt=0)
    priority: int = Field(default=100, ge=1)
    is_active: bool = True


class EscalationRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    condition_type: Optional[Literal["amount_threshold", "risk_score", "sla_breach", "keyword_match", "legal_risk", "safety_risk"]] = None
    condition_operator: Optional[Literal["gt", "gte", "lt", "lte", "eq", "contains"]] = None
    condition_value: Optional[str] = None
    target_tier: Optional[Literal["manager", "director", "executive"]] = None
    sla_hours: Optional[float] = Field(default=None, gt=0)
    priority: Optional[int] = Field(default=None, ge=1)
    is_active: Optional[bool] = None


class EscalationRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    pipeline_type: Literal["invoice", "complaint", "supply_chain"]
    condition_type: Literal["amount_threshold", "risk_score", "sla_breach", "keyword_match", "legal_risk", "safety_risk"]
    condition_operator: Literal["gt", "gte", "lt", "lte", "eq", "contains"]
    condition_value: str
    target_tier: Literal["manager", "director", "executive"]
    sla_hours: float
    priority: int
    is_active: bool
    trigger_count: int = 0
    created_at: datetime
    updated_at: datetime


# --- Integration Schemas ---
class IntegrationCreate(BaseModel):
    name: str
    description: Optional[str] = None
    system_type: Literal["erp", "crm", "scm", "accounting", "email", "analytics"]
    system_name: Optional[Literal["sap", "salesforce", "netsuite", "kinaxis", "azure_email", "power_bi"]] = None
    base_url: str
    auth_type: Literal["api_key", "oauth2", "basic"] = "api_key"
    credentials: Optional[dict[str, Any]] = None
    sync_direction: Literal["inbound", "outbound", "bidirectional"] = "bidirectional"
    sync_interval_minutes: int = Field(default=15, ge=5)


class IntegrationUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    base_url: Optional[str] = None
    status: Optional[Literal["active", "inactive", "error"]] = None
    credentials: Optional[dict[str, Any]] = None
    sync_interval_minutes: Optional[int] = Field(default=None, ge=5)


class IntegrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    system_type: Literal["erp", "crm", "scm", "accounting", "email", "analytics"]
    system_name: Optional[str] = None
    base_url: str
    auth_type: Literal["api_key", "oauth2", "basic"]
    status: Literal["active", "inactive", "error"]
    sync_direction: Literal["inbound", "outbound", "bidirectional"]
    sync_interval_minutes: int
    last_sync_at: Optional[datetime] = None
    last_error: Optional[str] = None
    records_synced: int = 0
    created_at: datetime
    updated_at: datetime


class IntegrationTestResponse(BaseModel):
    success: bool
    latency_ms: int
    message: str
    details: Optional[dict[str, Any]] = None


# --- Action Schemas ---
class ApprovalAction(BaseModel):
    approver_name: Optional[str] = None
    comments: Optional[str] = None
    is_autonomous: bool = False


class RejectionAction(BaseModel):
    reason: str
    rejector_name: Optional[str] = None


class EscalationAction(BaseModel):
    reason: str
    target_tier: Optional[Literal["manager", "director", "executive"]] = None


class ResolutionAction(BaseModel):
    resolution_type: Literal["refund", "replacement", "credit", "apology", "other"]
    resolution_summary: str
    compensation_amount: Optional[float] = None
    resolver_name: Optional[str] = None
    is_autonomous: bool = False


# --- Dashboard Metrics ---
class InvoiceMetrics(BaseModel):
    total_processed: int = 0
    autonomous_rate: float = 0.0
    avg_processing_time_minutes: float = 0.0
    accuracy_rate: float = 0.0
    pending_approval: int = 0
    sla_compliance_rate: float = 0.0
    total_amount_processed: float = 0.0


class ComplaintMetrics(BaseModel):
    total_received: int = 0
    tier1_resolution_rate: float = 0.0
    avg_first_response_minutes: float = 0.0
    csat_score: float = 0.0
    escalation_rate: float = 0.0
    pending_resolution: int = 0
    sla_compliance_rate: float = 0.0


class SupplyChainMetrics(BaseModel):
    events_processed: int = 0
    anomalies_detected: int = 0
    prediction_accuracy: float = 0.0
    autonomous_reorder_rate: float = 0.0
    avg_detection_time_minutes: float = 0.0
    pending_reorders: int = 0
    low_stock_items: int = 0


class ApprovalQueueSummary(BaseModel):
    total_pending: int = 0
    at_risk: int = 0
    breached: int = 0
    by_tier: dict[str, int] = {}


class TokenUsage(BaseModel):
    total_tokens: int = 0
    invoice_tokens: int = 0
    complaint_tokens: int = 0
    supply_chain_tokens: int = 0
    budget_remaining_percent: float = 100.0


class DashboardMetricsResponse(BaseModel):
    period: str
    invoice_metrics: Optional[InvoiceMetrics] = None
    complaint_metrics: Optional[ComplaintMetrics] = None
    supply_chain_metrics: Optional[SupplyChainMetrics] = None
    approval_queue_summary: Optional[ApprovalQueueSummary] = None
    token_usage: Optional[TokenUsage] = None


# --- Paginated List Response ---
class PaginatedInvoices(BaseModel):
    items: List[InvoiceResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedVendors(BaseModel):
    items: List[VendorResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedPurchaseOrders(BaseModel):
    items: List[PurchaseOrderResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedComplaints(BaseModel):
    items: List[ComplaintResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedCustomers(BaseModel):
    items: List[CustomerResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedSupplyChainEvents(BaseModel):
    items: List[SupplyChainEventResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedShipments(BaseModel):
    items: List[ShipmentResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedInventoryItems(BaseModel):
    items: List[InventoryItemResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedReorderRequests(BaseModel):
    items: List[ReorderRequestResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedSuppliers(BaseModel):
    items: List[SupplierResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedPipelineExecutions(BaseModel):
    items: List[PipelineExecutionResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedApprovalQueue(BaseModel):
    items: List[ApprovalQueueItemResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedAuditLogs(BaseModel):
    items: List[AuditLogResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedPromptTemplates(BaseModel):
    items: List[PromptTemplateResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedEscalationRules(BaseModel):
    items: List[EscalationRuleResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class PaginatedIntegrations(BaseModel):
    items: List[IntegrationResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0