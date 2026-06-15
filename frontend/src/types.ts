export const INVOICE_STATUS_OPTIONS = ['pending_ocr', 'pending_validation', 'pending_matching', 'pending_approval', 'approved', 'rejected', 'paid'] as const;
export type InvoiceStatus = typeof INVOICE_STATUS_OPTIONS[number];
export const APPROVAL_TIER_OPTIONS = ['autonomous', 'manager', 'director', 'executive'] as const;
export type ApprovalTier = typeof APPROVAL_TIER_OPTIONS[number];
export const APPROVAL_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = typeof APPROVAL_STATUS_OPTIONS[number];
export const VENDOR_STATUS_OPTIONS = ['active', 'inactive', 'blocked'] as const;
export type VendorStatus = typeof VENDOR_STATUS_OPTIONS[number];
export const PO_STATUS_OPTIONS = ['open', 'partially_received', 'fully_received', 'closed', 'cancelled'] as const;
export type POStatus = typeof PO_STATUS_OPTIONS[number];
export const COMPLAINT_STATUS_OPTIONS = ['new', 'in_progress', 'pending_approval', 'resolved', 'escalated', 'closed'] as const;
export type ComplaintStatus = typeof COMPLAINT_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const CHANNEL_OPTIONS = ['email', 'chat', 'phone', 'social'] as const;
export type Channel = typeof CHANNEL_OPTIONS[number];
export const SENTIMENT_LABEL_OPTIONS = ['positive', 'neutral', 'negative', 'very_negative'] as const;
export type SentimentLabel = typeof SENTIMENT_LABEL_OPTIONS[number];
export const RESOLUTION_TYPE_OPTIONS = ['refund', 'replacement', 'credit', 'apology', 'escalation', 'no_action'] as const;
export type ResolutionType = typeof RESOLUTION_TYPE_OPTIONS[number];
export const CUSTOMER_TIER_OPTIONS = ['standard', 'premium', 'enterprise'] as const;
export type CustomerTier = typeof CUSTOMER_TIER_OPTIONS[number];
export const EVENT_TYPE_OPTIONS = ['shipment_created', 'shipment_departed', 'shipment_arrived', 'delay_detected', 'inventory_low', 'inventory_received', 'anomaly_detected'] as const;
export type EventType = typeof EVENT_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['info', 'warning', 'critical'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const EVENT_STATUS_OPTIONS = ['pending', 'processing', 'resolved', 'escalated'] as const;
export type EventStatus = typeof EVENT_STATUS_OPTIONS[number];
export const SHIPMENT_STATUS_OPTIONS = ['pending', 'in_transit', 'delayed', 'delivered', 'cancelled'] as const;
export type ShipmentStatus = typeof SHIPMENT_STATUS_OPTIONS[number];
export const INVENTORY_STATUS_OPTIONS = ['in_stock', 'low_stock', 'out_of_stock', 'reorder_pending'] as const;
export type InventoryStatus = typeof INVENTORY_STATUS_OPTIONS[number];
export const REORDER_TIER_OPTIONS = ['autonomous', 'manager', 'director'] as const;
export type ReorderTier = typeof REORDER_TIER_OPTIONS[number];
export const REORDER_STATUS_OPTIONS = ['pending_approval', 'approved', 'rejected', 'ordered'] as const;
export type ReorderStatus = typeof REORDER_STATUS_OPTIONS[number];
export const URGENCY_OPTIONS = ['normal', 'expedited'] as const;
export type Urgency = typeof URGENCY_OPTIONS[number];
export const PIPELINE_TYPE_OPTIONS = ['invoice', 'complaint', 'supply_chain'] as const;
export type PipelineType = typeof PIPELINE_TYPE_OPTIONS[number];
export const PIPELINE_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'cancelled'] as const;
export type PipelineStatus = typeof PIPELINE_STATUS_OPTIONS[number];
export const STEP_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed', 'skipped'] as const;
export type StepStatus = typeof STEP_STATUS_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['invoice', 'complaint', 'reorder'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const APPROVAL_REQUEST_STATUS_OPTIONS = ['pending', 'approved', 'rejected', 'escalated', 'expired'] as const;
export type ApprovalRequestStatus = typeof APPROVAL_REQUEST_STATUS_OPTIONS[number];
export const SLA_STATUS_OPTIONS = ['on_track', 'at_risk', 'breached'] as const;
export type SLAStatus = typeof SLA_STATUS_OPTIONS[number];
export const AUDIT_ENTITY_TYPE_OPTIONS = ['invoice', 'complaint', 'supply_chain_event', 'shipment', 'inventory_item', 'approval_request'] as const;
export type AuditEntityType = typeof AUDIT_ENTITY_TYPE_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete', 'approve', 'reject', 'escalate', 'process', 'analyze'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const ACTOR_TYPE_OPTIONS = ['system', 'user', 'agent'] as const;
export type ActorType = typeof ACTOR_TYPE_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['ocr_extraction', 'validation', 'sentiment_analysis', 'intent_classification', 'anomaly_detection', 'decision_routing', 'response_generation'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const MODEL_OPTIONS = ['gpt-4', 'gpt-35-turbo'] as const;
export type Model = typeof MODEL_OPTIONS[number];
export const CONDITION_TYPE_OPTIONS = ['amount_threshold', 'risk_score', 'sla_breach', 'keyword_match', 'sentiment_threshold'] as const;
export type ConditionType = typeof CONDITION_TYPE_OPTIONS[number];
export const OPERATOR_OPTIONS = ['gt', 'gte', 'lt', 'lte', 'eq'] as const;
export type Operator = typeof OPERATOR_OPTIONS[number];
export const SYSTEM_TYPE_OPTIONS = ['sap_erp', 'netsuite', 'salesforce', 'kinaxis'] as const;
export type SystemType = typeof SYSTEM_TYPE_OPTIONS[number];
export const INTEGRATION_STATUS_OPTIONS = ['active', 'inactive', 'error'] as const;
export type IntegrationStatus = typeof INTEGRATION_STATUS_OPTIONS[number];
export const AUTH_TYPE_OPTIONS = ['api_key', 'oauth2', 'basic'] as const;
export type AuthType = typeof AUTH_TYPE_OPTIONS[number];
export const SYNC_DIRECTION_OPTIONS = ['inbound', 'outbound', 'bidirectional'] as const;
export type SyncDirection = typeof SYNC_DIRECTION_OPTIONS[number];
export const SYNC_STATUS_OPTIONS = ['success', 'partial', 'failed'] as const;
export type SyncStatus = typeof SYNC_STATUS_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['admin', 'manager', 'director', 'executive', 'analyst'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unit_price: number;
  total?: number;
}
export interface InvoiceCreate {
  vendor_id: string;
  purchase_order_id?: string | null;
  invoice_number_external?: string;
  amount: number;
  currency?: string;
  invoice_date: string;
  due_date: string;
  description?: string;
  line_items?: InvoiceLineItem[];
  document_url?: string | null;
  gl_code?: string | null;
}
export interface InvoiceUpdate {
  purchase_order_id?: string | null;
  amount?: number;
  due_date?: string;
  description?: string;
  line_items?: InvoiceLineItem[];
  gl_code?: string | null;
  notes?: string;
}
export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  invoice_number_external?: string;
  vendor_id: string;
  vendor_name: string;
  purchase_order_id?: string | null;
  po_number?: string | null;
  amount: number;
  currency: string;
  invoice_date: string;
  due_date: string;
  status: InvoiceStatus;
  approval_tier: ApprovalTier;
  approval_status?: ApprovalStatus | null;
  description?: string;
  line_items?: InvoiceLineItem[];
  document_url?: string | null;
  gl_code?: string | null;
  ocr_confidence?: number | null;
  validation_score?: number | null;
  po_match_score?: number | null;
  duplicate_flag?: boolean;
  risk_score?: number | null;
  notes?: string | null;
  processed_at?: string | null;
  approved_at?: string | null;
  approved_by?: string | null;
  created_at: string;
  updated_at: string;
}
export interface VendorCreate {
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  tax_id?: string | null;
  payment_terms?: number;
  sap_vendor_id?: string | null;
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
  sap_vendor_id?: string | null;
  netsuite_vendor_id?: string | null;
}
export interface VendorResponse {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  tax_id?: string | null;
  payment_terms: number;
  status: VendorStatus;
  sap_vendor_id?: string | null;
  netsuite_vendor_id?: string | null;
  total_invoices: number;
  total_amount: number;
  created_at: string;
  updated_at: string;
}
export interface POLineItem {
  description: string;
  quantity: number;
  unit_price: number;
  received_quantity?: number;
}
export interface PurchaseOrderCreate {
  vendor_id: string;
  po_number_external?: string | null;
  total_amount: number;
  currency?: string;
  order_date?: string;
  expected_delivery_date?: string | null;
  description?: string | null;
  line_items?: POLineItem[];
  sap_po_id?: string | null;
}
export interface PurchaseOrderUpdate {
  status?: POStatus;
  expected_delivery_date?: string | null;
  description?: string | null;
  received_amount?: number;
}
export interface PurchaseOrderResponse {
  id: string;
  po_number: string;
  po_number_external?: string | null;
  vendor_id: string;
  vendor_name: string;
  total_amount: number;
  received_amount: number;
  currency: string;
  order_date: string;
  expected_delivery_date?: string | null;
  status: POStatus;
  description?: string | null;
  line_items?: POLineItem[];
  sap_po_id?: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComplaintCreate {
  customer_id: string;
  channel: Channel;
  subject: string;
  description: string;
  impact_amount?: number;
  order_reference?: string | null;
  attachments?: string[];
  has_legal_risk?: boolean;
  has_safety_risk?: boolean;
}
export interface ComplaintUpdate {
  subject?: string;
  description?: string;
  impact_amount?: number;
  priority?: Priority;
  assigned_to?: string | null;
  root_cause?: string | null;
  has_legal_risk?: boolean;
  has_safety_risk?: boolean;
  notes?: string;
}
export interface ComplaintResponse {
  id: string;
  ticket_number: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  channel: Channel;
  subject: string;
  description: string;
  impact_amount: number;
  order_reference?: string | null;
  status: ComplaintStatus;
  priority: Priority;
  approval_tier: ApprovalTier;
  sentiment_score?: number | null;
  sentiment_label?: SentimentLabel | null;
  intent_category?: string | null;
  root_cause?: string | null;
  resolution?: string | null;
  resolution_type?: ResolutionType | null;
  compensation_amount?: number | null;
  has_legal_risk: boolean;
  has_safety_risk: boolean;
  assigned_to?: string | null;
  assigned_to_name?: string | null;
  sla_deadline?: string | null;
  first_response_at?: string | null;
  resolved_at?: string | null;
  csat_score?: number | null;
  attachments?: string[];
  notes?: string | null;
  salesforce_case_id?: string | null;
  created_at: string;
  updated_at: string;
}
export interface CustomerCreate {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  tier?: CustomerTier;
  salesforce_account_id?: string | null;
}
export interface CustomerUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  company?: string | null;
  tier?: CustomerTier;
  salesforce_account_id?: string | null;
}
export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  tier: CustomerTier;
  salesforce_account_id?: string | null;
  total_complaints: number;
  avg_csat?: number | null;
  created_at: string;
  updated_at: string;
}
export interface SupplyChainEventCreate {
  event_type: EventType;
  shipment_id?: string | null;
  inventory_item_id?: string | null;
  source_system: string;
  event_data?: Record<string, unknown>;
  location?: string | null;
  severity?: Severity;
}
export interface SupplyChainEventResponse {
  id: string;
  event_type: EventType;
  shipment_id?: string | null;
  inventory_item_id?: string | null;
  source_system: string;
  event_data?: Record<string, unknown>;
  location?: string | null;
  severity: Severity;
  status: EventStatus;
  anomaly_score?: number | null;
  predicted_impact?: string | null;
  recommended_action?: string | null;
  processed_at?: string | null;
  created_at: string;
}
export interface ShipmentCreate {
  supplier_id: string;
  purchase_order_id?: string | null;
  tracking_number?: string | null;
  carrier?: string | null;
  origin: string;
  destination: string;
  estimated_arrival: string;
  contents_description?: string | null;
  total_value?: number | null;
  kinaxis_shipment_id?: string | null;
}
export interface ShipmentUpdate {
  tracking_number?: string | null;
  carrier?: string | null;
  status?: ShipmentStatus;
  current_location?: string | null;
  estimated_arrival?: string;
  actual_arrival?: string | null;
  delay_reason?: string | null;
}
export interface ShipmentResponse {
  id: string;
  shipment_number: string;
  supplier_id: string;
  supplier_name: string;
  purchase_order_id?: string | null;
  tracking_number?: string | null;
  carrier?: string | null;
  origin: string;
  destination: string;
  current_location?: string | null;
  status: ShipmentStatus;
  estimated_arrival: string;
  actual_arrival?: string | null;
  delay_days?: number | null;
  delay_reason?: string | null;
  contents_description?: string | null;
  total_value?: number | null;
  kinaxis_shipment_id?: string | null;
  created_at: string;
  updated_at: string;
}
export interface InventoryItemCreate {
  sku: string;
  name: string;
  description?: string | null;
  supplier_id: string;
  quantity_on_hand: number;
  quantity_reserved?: number;
  reorder_point: number;
  reorder_quantity: number;
  unit_cost: number;
  lead_time_days?: number;
  location?: string | null;
  kinaxis_item_id?: string | null;
}
export interface InventoryItemUpdate {
  name?: string;
  description?: string | null;
  supplier_id?: string;
  quantity_on_hand?: number;
  quantity_reserved?: number;
  reorder_point?: number;
  reorder_quantity?: number;
  unit_cost?: number;
  lead_time_days?: number;
  location?: string | null;
  status?: InventoryStatus;
}
export interface InventoryItemResponse {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  supplier_id: string;
  supplier_name: string;
  quantity_on_hand: number;
  quantity_reserved: number;
  quantity_available: number;
  reorder_point: number;
  reorder_quantity: number;
  unit_cost: number;
  total_value: number;
  lead_time_days: number;
  location?: string | null;
  status: InventoryStatus;
  last_reorder_date?: string | null;
  kinaxis_item_id?: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReorderRequest {
  quantity: number;
  supplier_id?: string | null;
  urgency?: Urgency;
  notes?: string | null;
}
export interface ReorderResponse {
  id: string;
  inventory_item_id: string;
  quantity: number;
  total_cost: number;
  supplier_id: string;
  supplier_name: string;
  approval_tier: ReorderTier;
  status: ReorderStatus;
  expected_delivery: string;
  created_at: string;
}
export interface SupplierCreate {
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  country?: string | null;
  lead_time_days?: number;
  reliability_score?: number | null;
  kinaxis_supplier_id?: string | null;
}
export interface SupplierUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  address?: string | null;
  country?: string | null;
  lead_time_days?: number;
  reliability_score?: number | null;
  status?: VendorStatus;
  kinaxis_supplier_id?: string | null;
}
export interface SupplierResponse {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  country?: string | null;
  lead_time_days: number;
  reliability_score?: number | null;
  status: VendorStatus;
  kinaxis_supplier_id?: string | null;
  total_shipments: number;
  on_time_delivery_rate?: number | null;
  created_at: string;
  updated_at: string;
}
export interface PipelineStep {
  step_name: string;
  status: StepStatus;
  started_at?: string | null;
  completed_at?: string | null;
  output?: Record<string, unknown> | null;
  error?: string | null;
}
export interface PipelineExecutionResponse {
  id: string;
  pipeline_type: PipelineType;
  entity_type: string;
  entity_id: string;
  status: PipelineStatus;
  current_step?: string | null;
  steps_completed?: PipelineStep[];
  error_message?: string | null;
  llm_model_used?: string | null;
  tokens_used?: number | null;
  duration_ms?: number | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
}
export interface ApprovalRequestResponse {
  id: string;
  request_number: string;
  entity_type: EntityType;
  entity_id: string;
  entity_reference: string;
  tier: ApprovalTier;
  status: ApprovalRequestStatus;
  amount: number;
  currency: string;
  reason: string;
  risk_score?: number | null;
  assignee_id?: string | null;
  assignee_name?: string | null;
  sla_deadline: string;
  sla_status: SLAStatus;
  decision_notes?: string | null;
  decided_by?: string | null;
  decided_at?: string | null;
  escalated_from?: string | null;
  created_at: string;
  updated_at: string;
}
export interface ApprovalAction {
  approver_id: string;
  notes?: string | null;
  conditions?: string | null;
}
export interface RejectionAction {
  rejector_id: string;
  reason: string;
  notes?: string | null;
}
export interface EscalationAction {
  reason: string;
  target_tier?: ApprovalTier | null;
  notes?: string | null;
}
export interface ResolutionAction {
  resolution_type: ResolutionType;
  resolution_summary: string;
  compensation_amount?: number | null;
  resolver_id?: string | null;
  follow_up_required?: boolean;
}
export interface AuditLogResponse {
  id: string;
  entity_type: string;
  entity_id: string;
  action: AuditAction;
  actor_type: ActorType;
  actor_id?: string | null;
  actor_name?: string | null;
  changes?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
}
export interface PromptTemplateCreate {
  name: string;
  description?: string | null;
  pipeline_type: PipelineType;
  task_type: TaskType;
  template_text: string;
  system_prompt?: string | null;
  model?: Model;
  temperature?: number;
  max_tokens?: number;
  input_variables?: string[];
  is_active?: boolean;
}
export interface PromptTemplateUpdate {
  name?: string;
  description?: string | null;
  template_text?: string;
  system_prompt?: string | null;
  model?: Model;
  temperature?: number;
  max_tokens?: number;
  input_variables?: string[];
  is_active?: boolean;
}
export interface PromptTemplateResponse {
  id: string;
  name: string;
  description?: string | null;
  pipeline_type: PipelineType;
  task_type: TaskType;
  template_text: string;
  system_prompt?: string | null;
  model: string;
  temperature: number;
  max_tokens: number;
  input_variables?: string[];
  is_active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}
export interface EscalationRuleCreate {
  name: string;
  description?: string | null;
  pipeline_type: PipelineType;
  condition_type: ConditionType;
  threshold_value: number;
  threshold_operator?: Operator;
  target_tier: ApprovalTier;
  sla_hours: number;
  priority?: number;
  is_active?: boolean;
}
export interface EscalationRuleUpdate {
  name?: string;
  description?: string | null;
  threshold_value?: number;
  threshold_operator?: Operator;
  target_tier?: ApprovalTier;
  sla_hours?: number;
  priority?: number;
  is_active?: boolean;
}
export interface EscalationRuleResponse {
  id: string;
  name: string;
  description?: string | null;
  pipeline_type: PipelineType;
  condition_type: ConditionType;
  threshold_value: number;
  threshold_operator: Operator;
  target_tier: ApprovalTier;
  sla_hours: number;
  priority: number;
  is_active: boolean;
  times_triggered: number;
  created_at: string;
  updated_at: string;
}
export interface ConnectionConfig {
  base_url: string;
  auth_type: AuthType;
  credentials_key?: string;
}
export interface SyncConfig {
  sync_interval_minutes?: number;
  sync_direction?: SyncDirection;
  entities_to_sync?: string[];
}
export interface IntegrationCreate {
  name: string;
  system_type: SystemType;
  description?: string | null;
  connection_config: ConnectionConfig;
  sync_config?: SyncConfig;
  is_active?: boolean;
}
export interface IntegrationUpdate {
  name?: string;
  description?: string | null;
  connection_config?: Partial<ConnectionConfig>;
  sync_config?: SyncConfig;
  is_active?: boolean;
}
export interface IntegrationResponse {
  id: string;
  name: string;
  system_type: SystemType;
  description?: string | null;
  connection_config: ConnectionConfig;
  sync_config?: SyncConfig;
  status: IntegrationStatus;
  last_sync_at?: string | null;
  last_sync_status?: SyncStatus | null;
  last_error?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface IntegrationTestResult {
  success: boolean;
  response_time_ms: number;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface IntegrationSyncResponse {
  sync_id: string;
  status: 'started' | 'in_progress';
  message: string;
  started_at: string;
}
export interface UserCreate {
  email: string;
  name: string;
  role: UserRole;
  department?: string | null;
  approval_limit?: number | null;
}
export interface UserUpdate {
  name?: string;
  role?: UserRole;
  department?: string | null;
  approval_limit?: number | null;
  is_active?: boolean;
}
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string | null;
  approval_limit?: number | null;
  is_active: boolean;
  pending_approvals: number;
  last_login_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface DashboardMetrics {
  period: string;
  invoice_metrics?: {
    total_processed: number;
    autonomous_rate: number;
    avg_processing_time_minutes: number;
    accuracy_rate: number;
    pending_approval: number;
    total_amount_processed: number;
  };
  complaint_metrics?: {
    total_received: number;
    tier1_resolution_rate: number;
    avg_first_response_minutes: number;
    avg_csat: number;
    escalation_rate: number;
    open_complaints: number;
  };
  supply_chain_metrics?: {
    events_processed: number;
    anomalies_detected: number;
    predictive_accuracy: number;
    autonomous_reorder_rate: number;
    avg_detection_time_minutes: number;
    items_below_reorder: number;
  };
  token_usage?: {
    total_tokens: number;
    invoice_tokens: number;
    complaint_tokens: number;
    supply_chain_tokens: number;
  };
}
export interface SLAStatusItem {
  id: string;
  entity_type: string;
  reference: string;
  tier: string;
  sla_deadline: string;
  time_remaining_minutes: number;
  status: SLAStatus;
}
export interface SLAStatusResponse {
  on_track: number;
  at_risk: number;
  breached: number;
  items: SLAStatusItem[];
}
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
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
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface VendorListParams {
  search?: string;
  status?: VendorStatus;
  page?: number;
  page_size?: number;
}
export interface PurchaseOrderListParams {
  search?: string;
  status?: POStatus;
  vendor_id?: string;
  page?: number;
  page_size?: number;
}
export interface ComplaintListParams {
  search?: string;
  status?: ComplaintStatus;
  priority?: Priority;
  channel?: Channel;
  approval_tier?: ApprovalTier;
  customer_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CustomerListParams {
  search?: string;
  tier?: CustomerTier;
  page?: number;
  page_size?: number;
}
export interface SupplyChainEventListParams {
  search?: string;
  event_type?: EventType;
  status?: EventStatus;
  shipment_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ShipmentListParams {
  search?: string;
  status?: ShipmentStatus;
  supplier_id?: string;
  page?: number;
  page_size?: number;
}
export interface InventoryItemListParams {
  search?: string;
  status?: InventoryStatus;
  supplier_id?: string;
  page?: number;
  page_size?: number;
}
export interface SupplierListParams {
  search?: string;
  status?: VendorStatus;
  page?: number;
  page_size?: number;
}
export interface PipelineExecutionListParams {
  pipeline_type?: PipelineType;
  status?: PipelineStatus;
  entity_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApprovalRequestListParams {
  entity_type?: EntityType;
  status?: ApprovalRequestStatus;
  tier?: ApprovalTier;
  assignee_id?: string;
  sla_status?: SLAStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AuditLogListParams {
  entity_type?: AuditEntityType;
  entity_id?: string;
  action?: AuditAction;
  actor_type?: ActorType;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}
export interface PromptTemplateListParams {
  pipeline_type?: PipelineType;
  task_type?: TaskType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface EscalationRuleListParams {
  pipeline_type?: PipelineType;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface IntegrationListParams {
  system_type?: SystemType;
  status?: IntegrationStatus;
  page?: number;
  page_size?: number;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}