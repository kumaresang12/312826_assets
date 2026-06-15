export const INVOICE_STATUS_OPTIONS = ['pending_extraction', 'pending_validation', 'pending_approval', 'approved', 'rejected', 'escalated'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const APPROVAL_TIER_OPTIONS = ['autonomous', 'manager', 'director', 'executive'] as const;
export type ApprovalTier = typeof APPROVAL_TIER_OPTIONS[number];
export const THREE_WAY_MATCH_STATUS_OPTIONS = ['pending', 'matched', 'partial', 'mismatch'] as const;
export type ThreeWayMatchStatus = typeof THREE_WAY_MATCH_STATUS_OPTIONS[number];
export const VENDOR_STATUS_OPTIONS = ['active', 'inactive', 'blocked'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];
export const PO_STATUS_OPTIONS = ['open', 'partially_matched', 'fully_matched', 'closed'] as const;
export type POStatus = typeof PO_STATUS_OPTIONS[number];
export const COMPLAINT_STATUS_OPTIONS = ['new', 'in_progress', 'pending_approval', 'resolved', 'escalated', 'closed'] as const;
export type ComplaintStatus = typeof COMPLAINT_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const CHANNEL_OPTIONS = ['email', 'chat', 'phone', 'social'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const RESOLUTION_TYPE_OPTIONS = ['refund', 'replacement', 'credit', 'apology', 'other'] as const;
export type ResolutionType = typeof RESOLUTION_TYPE_OPTIONS[number];
export const CUSTOMER_TIER_OPTIONS = ['standard', 'premium', 'enterprise'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];
export const EVENT_TYPE_OPTIONS = ['shipment_update', 'inventory_alert', 'delay_detected', 'anomaly_detected', 'reorder_triggered'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['info', 'warning', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const SHIPMENT_STATUS_OPTIONS = ['pending', 'in_transit', 'delayed', 'delivered', 'cancelled'] as const;
export type ShipmentStatus = typeof SHIPMENT_STATUS_OPTIONS[number];
export const INVENTORY_STATUS_OPTIONS = ['in_stock', 'low_stock', 'out_of_stock', 'reorder_pending'] as const;
export type InventoryStatus = typeof INVENTORY_STATUS_OPTIONS[number];
export const URGENCY_OPTIONS = ['normal', 'urgent', 'critical'] as const;
export type Urgency = typeof URGENCY_OPTIONS[number];
export const REORDER_STATUS_OPTIONS = ['pending', 'pending_approval', 'approved', 'rejected', 'ordered', 'completed'] as const;
export type ReorderStatus = typeof REORDER_STATUS_OPTIONS[number];
export const REORDER_APPROVAL_TIER_OPTIONS = ['autonomous', 'manager', 'director'] as const;
export type ReorderApprovalTier = typeof REORDER_APPROVAL_TIER_OPTIONS[number];
export const SUPPLIER_STATUS_OPTIONS = ['active', 'inactive', 'preferred', 'blocked'] as const;
export type SupplierStatus = typeof SUPPLIER_STATUS_OPTIONS[number];
export const PIPELINE_TYPE_OPTIONS = ['invoice', 'complaint', 'supply_chain'] as const;
export type PipelineType = typeof PIPELINE_TYPE_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['invoice', 'complaint', 'reorder_request'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const QUEUE_APPROVAL_TIER_OPTIONS = ['manager', 'director', 'executive'] as const;
export type QueueApprovalTier = typeof QUEUE_APPROVAL_TIER_OPTIONS[number];
export const SLA_STATUS_OPTIONS = ['on_track', 'at_risk', 'breached'] as const;
export type SlaStatus = typeof SLA_STATUS_OPTIONS[number];
export const ACTION_TYPE_OPTIONS = ['create', 'update', 'delete', 'approve', 'reject', 'escalate', 'process', 'analyze'] as const;
export type ActionType = typeof ACTION_TYPE_OPTIONS[number];
export const ACTOR_TYPE_OPTIONS = ['system', 'autonomous', 'user'] as const;
export type ActorType = typeof ACTOR_TYPE_OPTIONS[number];
export const AUDIT_ENTITY_TYPE_OPTIONS = ['invoice', 'complaint', 'reorder_request', 'shipment', 'inventory_item'] as const;
export type AuditEntityType = typeof AUDIT_ENTITY_TYPE_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['extraction', 'validation', 'classification', 'routing', 'analysis', 'generation'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const MODEL_OPTIONS = ['gpt-4', 'gpt-35-turbo'] as const;
export type Model = typeof MODEL_OPTIONS[number];
export const CONDITION_TYPE_OPTIONS = ['amount_threshold', 'risk_score', 'sla_breach', 'keyword_match', 'legal_risk', 'safety_risk'] as const;
export type ConditionType = typeof CONDITION_TYPE_OPTIONS[number];
export const CONDITION_OPERATOR_OPTIONS = ['gt', 'gte', 'lt', 'lte', 'eq', 'contains'] as const;
export type ConditionOperator = typeof CONDITION_OPERATOR_OPTIONS[number];
export const SYSTEM_TYPE_OPTIONS = ['erp', 'crm', 'scm', 'accounting', 'email', 'analytics'] as const;
export type SystemType = typeof SYSTEM_TYPE_OPTIONS[number];
export const SYSTEM_NAME_OPTIONS = ['sap', 'salesforce', 'netsuite', 'kinaxis', 'azure_email', 'power_bi'] as const;
export type SystemName = typeof SYSTEM_NAME_OPTIONS[number];
export const INTEGRATION_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type IntegrationStatus = typeof INTEGRATION_STATUS_OPTIONS[number];
export const AUTH_TYPE_OPTIONS = ['api_key', 'oauth2', 'basic'] as const;
export type AuthType = typeof AUTH_TYPE_OPTIONS[number];
export const SYNC_DIRECTION_OPTIONS = ['inbound', 'outbound', 'bidirectional'] as const;
export type SyncDirection = typeof SYNC_DIRECTION_OPTIONS[number];
export const PERIOD_OPTIONS = ['today', 'week', 'month', 'quarter'] as const;
export type Period = typeof PERIOD_OPTIONS[number];
export interface InvoiceLineItem {
  description?: string;
  quantity?: number;
  unit_price?: number;
  total?: number;
}
export interface InvoiceCreate {
  vendor_id: string;
  purchase_order_id?: string | null;
  amount: number;
  currency?: string;
  invoice_date: string;
  due_date?: string | null;
  description?: string | null;
  line_items?: InvoiceLineItem[] | null;
  document_url?: string | null;
  external_invoice_number?: string | null;
}
export interface InvoiceUpdate {
  purchase_order_id?: string | null;
  amount?: number;
  due_date?: string | null;
  description?: string | null;
  line_items?: InvoiceLineItem[] | null;
  gl_code?: string | null;
}
export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  vendor_id: string;
  vendor_name: string;
  purchase_order_id: string | null;
  po_number: string | null;
  amount: number;
  currency: string;
  invoice_date: string;
  due_date: string | null;
  description: string | null;
  status: InvoiceStatus;
  approval_tier: ApprovalTier | null;
  sla_deadline: string | null;
  risk_score: number | null;
  extraction_confidence: number | null;
  three_way_match_status: ThreeWayMatchStatus | null;
  is_duplicate: boolean;
  gl_code: string | null;
  line_items: InvoiceLineItem[];
  document_url: string | null;
  external_invoice_number: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface InvoiceListParams {
  search?: string;
  status?: InvoiceStatus;
  approval_tier?: ApprovalTier;
  vendor_id?: string;
  min_amount?: number;
  max_amount?: number;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'amount' | 'due_date' | 'invoice_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InvoiceListResponse {
  items: InvoiceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface VendorCreate {
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  tax_id?: string | null;
  payment_terms?: number;
  sap_vendor_code?: string | null;
  netsuite_vendor_id?: string | null;
}
export interface VendorUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  address?: string | null;
  tax_id?: string | null;
  payment_terms?: number;
  status?: VendorStatus;
  sap_vendor_code?: string | null;
  netsuite_vendor_id?: string | null;
}
export interface VendorResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  tax_id: string | null;
  payment_terms: number;
  status: VendorStatus;
  sap_vendor_code: string | null;
  netsuite_vendor_id: string | null;
  total_invoices: number;
  total_amount: number;
  created_at: string;
  updated_at: string;
}
export interface VendorListParams {
  search?: string;
  status?: VendorStatus;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface VendorListResponse {
  items: VendorResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface POLineItem {
  description?: string;
  quantity?: number;
  unit_price?: number;
  total?: number;
}
export interface PurchaseOrderCreate {
  vendor_id: string;
  total_amount: number;
  currency?: string;
  description?: string | null;
  line_items?: POLineItem[] | null;
  sap_po_number?: string | null;
}
export interface PurchaseOrderUpdate {
  total_amount?: number;
  description?: string | null;
  status?: POStatus;
  line_items?: POLineItem[] | null;
}
export interface PurchaseOrderResponse {
  id: string;
  po_number: string;
  vendor_id: string;
  vendor_name: string;
  total_amount: number;
  matched_amount: number;
  currency: string;
  description: string | null;
  status: POStatus;
  line_items: POLineItem[];
  sap_po_number: string | null;
  created_at: string;
  updated_at: string;
}
export interface PurchaseOrderListParams {
  search?: string;
  status?: POStatus;
  vendor_id?: string;
  sort_by?: 'po_number' | 'created_at' | 'total_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PurchaseOrderListResponse {
  items: PurchaseOrderResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ComplaintCreate {
  customer_id: string;
  channel: Channel;
  subject: string;
  description: string;
  impact_amount?: number | null;
  has_legal_risk?: boolean;
  has_safety_risk?: boolean;
  external_ticket_id?: string | null;
}
export interface ComplaintUpdate {
  subject?: string;
  description?: string;
  impact_amount?: number | null;
  priority?: Priority;
  assigned_to?: string | null;
  has_legal_risk?: boolean;
  has_safety_risk?: boolean;
  root_cause?: string | null;
}
export interface ComplaintResponse {
  id: string;
  ticket_number: string;
  customer_id: string;
  customer_name: string;
  channel: Channel;
  subject: string;
  description: string;
  status: ComplaintStatus;
  priority: Priority;
  approval_tier: ApprovalTier | null;
  sla_deadline: string | null;
  impact_amount: number | null;
  sentiment_score: number | null;
  intent_classification: string | null;
  root_cause: string | null;
  has_legal_risk: boolean;
  has_safety_risk: boolean;
  assigned_to: string | null;
  assigned_to_name: string | null;
  resolution_summary: string | null;
  resolution_type: ResolutionType | null;
  csat_score: number | null;
  external_ticket_id: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComplaintListParams {
  search?: string;
  status?: ComplaintStatus;
  priority?: Priority;
  channel?: Channel;
  approval_tier?: ApprovalTier;
  customer_id?: string;
  assigned_to?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'impact_amount' | 'priority' | 'sla_deadline';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ComplaintListResponse {
  items: ComplaintResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CustomerCreate {
  name: string;
  email: string;
  phone?: string | null;
  tier?: CustomerTier;
  salesforce_account_id?: string | null;
}
export interface CustomerUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  tier?: CustomerTier;
  salesforce_account_id?: string | null;
}
export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  tier: CustomerTier;
  total_complaints: number;
  open_complaints: number;
  average_csat: number | null;
  salesforce_account_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface CustomerListParams {
  search?: string;
  tier?: CustomerTier;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CustomerListResponse {
  items: CustomerResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SupplyChainEventCreate {
  event_type: EventType;
  title: string;
  description?: string | null;
  severity?: Severity;
  shipment_id?: string | null;
  inventory_item_id?: string | null;
  supplier_id?: string | null;
  metadata?: Record<string, unknown> | null;
}
export interface SupplyChainEventUpdate {
  title?: string;
  description?: string | null;
  severity?: Severity;
  is_acknowledged?: boolean;
  acknowledged_by?: string | null;
}
export interface SupplyChainEventResponse {
  id: string;
  event_type: EventType;
  title: string;
  description: string | null;
  severity: Severity;
  shipment_id: string | null;
  shipment_tracking: string | null;
  inventory_item_id: string | null;
  inventory_item_name: string | null;
  supplier_id: string | null;
  supplier_name: string | null;
  is_acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
export interface SupplyChainEventListParams {
  search?: string;
  event_type?: EventType;
  severity?: Severity;
  shipment_id?: string;
  supplier_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'severity';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SupplyChainEventListResponse {
  items: SupplyChainEventResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ShipmentCreate {
  supplier_id: string;
  tracking_number?: string | null;
  carrier?: string | null;
  origin?: string | null;
  destination?: string | null;
  expected_delivery: string;
  total_value?: number | null;
  kinaxis_shipment_id?: string | null;
}
export interface ShipmentUpdate {
  tracking_number?: string | null;
  carrier?: string | null;
  status?: ShipmentStatus;
  expected_delivery?: string;
  actual_delivery?: string | null;
  current_location?: string | null;
  delay_reason?: string | null;
}
export interface ShipmentResponse {
  id: string;
  supplier_id: string;
  supplier_name: string;
  tracking_number: string | null;
  carrier: string | null;
  origin: string | null;
  destination: string | null;
  status: ShipmentStatus;
  expected_delivery: string;
  actual_delivery: string | null;
  current_location: string | null;
  delay_reason: string | null;
  delay_days: number | null;
  has_anomaly: boolean;
  anomaly_description: string | null;
  total_value: number | null;
  kinaxis_shipment_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface ShipmentListParams {
  search?: string;
  status?: ShipmentStatus;
  supplier_id?: string;
  has_anomaly?: boolean;
  sort_by?: 'created_at' | 'expected_delivery' | 'tracking_number';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ShipmentListResponse {
  items: ShipmentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface InventoryItemCreate {
  name: string;
  sku: string;
  description?: string | null;
  quantity: number;
  reorder_point: number;
  reorder_quantity?: number;
  unit_cost: number;
  supplier_id?: string | null;
  kinaxis_item_id?: string | null;
}
export interface InventoryItemUpdate {
  name?: string;
  description?: string | null;
  quantity?: number;
  reorder_point?: number;
  reorder_quantity?: number;
  unit_cost?: number;
  supplier_id?: string | null;
}
export interface InventoryItemResponse {
  id: string;
  name: string;
  sku: string;
  description: string | null;
  quantity: number;
  reorder_point: number;
  reorder_quantity: number;
  unit_cost: number;
  status: InventoryStatus;
  supplier_id: string | null;
  supplier_name: string | null;
  days_of_stock: number | null;
  kinaxis_item_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface InventoryItemListParams {
  search?: string;
  status?: InventoryStatus;
  supplier_id?: string;
  below_reorder_point?: boolean;
  sort_by?: 'sku' | 'name' | 'quantity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InventoryItemListResponse {
  items: InventoryItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ReorderRequestCreate {
  inventory_item_id: string;
  supplier_id?: string | null;
  quantity: number;
  urgency?: Urgency;
  notes?: string | null;
}
export interface ReorderRequestUpdate {
  supplier_id?: string | null;
  quantity?: number;
  urgency?: Urgency;
  notes?: string | null;
}
export interface ReorderRequestResponse {
  id: string;
  request_number: string;
  inventory_item_id: string;
  inventory_item_name: string;
  inventory_item_sku: string;
  supplier_id: string | null;
  supplier_name: string | null;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  urgency: Urgency;
  status: ReorderStatus;
  approval_tier: ReorderApprovalTier | null;
  sla_deadline: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReorderRequestListParams {
  search?: string;
  status?: ReorderStatus;
  approval_tier?: ReorderApprovalTier;
  supplier_id?: string;
  inventory_item_id?: string;
  sort_by?: 'created_at' | 'total_cost' | 'urgency';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ReorderRequestListResponse {
  items: ReorderRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface SupplierCreate {
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  lead_time_days?: number;
  rating?: number | null;
  kinaxis_supplier_id?: string | null;
}
export interface SupplierUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  address?: string | null;
  status?: SupplierStatus;
  lead_time_days?: number;
  rating?: number | null;
}
export interface SupplierResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  status: SupplierStatus;
  lead_time_days: number;
  rating: number | null;
  total_shipments: number;
  on_time_delivery_rate: number | null;
  kinaxis_supplier_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface SupplierListParams {
  search?: string;
  status?: SupplierStatus;
  sort_by?: 'name' | 'rating' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SupplierListResponse {
  items: SupplierResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PipelineExecutionResponse {
  id: string;
  pipeline_type: PipelineType;
  entity_id: string;
  entity_type: string;
  status: PipelineStatus;
  current_step: string | null;
  steps_completed: string[];
  steps_total: number;
  progress_percent: number;
  error_message: string | null;
  tokens_used: number | null;
  model_used: string | null;
  duration_ms: number | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface PipelineExecutionListParams {
  pipeline_type?: PipelineType;
  status?: PipelineStatus;
  entity_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'duration_ms';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PipelineExecutionListResponse {
  items: PipelineExecutionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApprovalQueueItemResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  reference_number: string;
  title: string;
  amount: number | null;
  approval_tier: QueueApprovalTier;
  sla_deadline: string;
  sla_status: SlaStatus;
  time_remaining_minutes: number;
  risk_score: number | null;
  requester: string | null;
  created_at: string;
}
export interface ApprovalQueueListParams {
  entity_type?: EntityType;
  approval_tier?: QueueApprovalTier;
  sla_status?: SlaStatus;
  sort_by?: 'sla_deadline' | 'amount' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalQueueListResponse {
  items: ApprovalQueueItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AuditLogResponse {
  id: string;
  entity_type: string;
  entity_id: string;
  action_type: ActionType;
  actor_type: ActorType;
  actor_id: string | null;
  actor_name: string | null;
  description: string;
  changes: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}
export interface AuditLogListParams {
  entity_type?: AuditEntityType;
  entity_id?: string;
  action_type?: ActionType;
  actor_type?: ActorType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface PromptTemplateCreate {
  name: string;
  description?: string | null;
  pipeline_type: PipelineType;
  task_type: TaskType;
  template_content: string;
  model?: Model;
  temperature?: number;
  max_tokens?: number;
  is_active?: boolean;
}
export interface PromptTemplateUpdate {
  name?: string;
  description?: string | null;
  template_content?: string;
  model?: Model;
  temperature?: number;
  max_tokens?: number;
  is_active?: boolean;
}
export interface PromptTemplateResponse {
  id: string;
  name: string;
  description: string | null;
  pipeline_type: PipelineType;
  task_type: TaskType;
  template_content: string;
  model: Model;
  temperature: number;
  max_tokens: number;
  is_active: boolean;
  usage_count: number;
  avg_tokens_used: number | null;
  created_at: string;
  updated_at: string;
}
export interface PromptTemplateListParams {
  pipeline_type?: PipelineType;
  task_type?: TaskType;
  is_active?: boolean;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface PromptTemplateListResponse {
  items: PromptTemplateResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface EscalationRuleCreate {
  name: string;
  description?: string | null;
  pipeline_type: PipelineType;
  condition_type: ConditionType;
  condition_operator?: ConditionOperator;
  condition_value: string;
  target_tier: QueueApprovalTier;
  sla_hours?: number;
  priority?: number;
  is_active?: boolean;
}
export interface EscalationRuleUpdate {
  name?: string;
  description?: string | null;
  condition_type?: ConditionType;
  condition_operator?: ConditionOperator;
  condition_value?: string;
  target_tier?: QueueApprovalTier;
  sla_hours?: number;
  priority?: number;
  is_active?: boolean;
}
export interface EscalationRuleResponse {
  id: string;
  name: string;
  description: string | null;
  pipeline_type: PipelineType;
  condition_type: ConditionType;
  condition_operator: ConditionOperator;
  condition_value: string;
  target_tier: QueueApprovalTier;
  sla_hours: number;
  priority: number;
  is_active: boolean;
  trigger_count: number;
  created_at: string;
  updated_at: string;
}
export interface EscalationRuleListParams {
  pipeline_type?: PipelineType;
  is_active?: boolean;
  sort_by?: 'name' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface EscalationRuleListResponse {
  items: EscalationRuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardMetricsResponse {
  period: string;
  invoice_metrics: {
    total_processed: number;
    autonomous_rate: number;
    avg_processing_time_minutes: number;
    accuracy_rate: number;
    pending_approval: number;
    sla_compliance_rate: number;
    total_amount_processed: number;
  };
  complaint_metrics: {
    total_received: number;
    tier1_resolution_rate: number;
    avg_first_response_minutes: number;
    csat_score: number;
    escalation_rate: number;
    pending_resolution: number;
    sla_compliance_rate: number;
  };
  supply_chain_metrics: {
    events_processed: number;
    anomalies_detected: number;
    prediction_accuracy: number;
    autonomous_reorder_rate: number;
    avg_detection_time_minutes: number;
    pending_reorders: number;
    low_stock_items: number;
  };
  approval_queue_summary: {
    total_pending: number;
    at_risk: number;
    breached: number;
    by_tier: {
      manager: number;
      director: number;
      executive: number;
    };
  };
  token_usage: {
    total_tokens: number;
    invoice_tokens: number;
    complaint_tokens: number;
    supply_chain_tokens: number;
    budget_remaining_percent: number;
  };
}
export interface IntegrationCreate {
  name: string;
  description?: string | null;
  system_type: SystemType;
  system_name?: SystemName | null;
  base_url: string;
  auth_type?: AuthType;
  credentials?: Record<string, unknown> | null;
  sync_direction?: SyncDirection;
  sync_interval_minutes?: number;
}
export interface IntegrationUpdate {
  name?: string;
  description?: string | null;
  base_url?: string;
  status?: IntegrationStatus;
  credentials?: Record<string, unknown> | null;
  sync_interval_minutes?: number;
}
export interface IntegrationResponse {
  id: string;
  name: string;
  description: string | null;
  system_type: SystemType;
  system_name: string | null;
  base_url: string;
  auth_type: AuthType;
  status: IntegrationStatus;
  sync_direction: SyncDirection;
  sync_interval_minutes: number;
  last_sync_at: string | null;
  last_error: string | null;
  records_synced: number;
  created_at: string;
  updated_at: string;
}
export interface IntegrationListParams {
  system_type?: SystemType;
  status?: IntegrationStatus;
  page?: number;
  page_size?: number;
}
export interface IntegrationListResponse {
  items: IntegrationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface IntegrationTestResponse {
  success: boolean;
  latency_ms: number;
  message: string;
  details: Record<string, unknown> | null;
}
export interface ApprovalAction {
  approver_name?: string | null;
  comments?: string | null;
  is_autonomous?: boolean;
}
export interface RejectionAction {
  reason: string;
  rejector_name?: string | null;
}
export interface EscalationAction {
  reason: string;
  target_tier?: QueueApprovalTier | null;
}
export interface ResolutionAction {
  resolution_type: ResolutionType;
  resolution_summary: string;
  compensation_amount?: number | null;
  resolver_name?: string | null;
  is_autonomous?: boolean;
}