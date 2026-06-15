import type {
  InvoiceCreate, InvoiceUpdate, InvoiceResponse, InvoiceListParams,
  VendorCreate, VendorUpdate, VendorResponse, VendorListParams,
  PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse, PurchaseOrderListParams,
  ComplaintCreate, ComplaintUpdate, ComplaintResponse, ComplaintListParams,
  CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListParams,
  SupplyChainEventCreate, SupplyChainEventResponse, SupplyChainEventListParams,
  ShipmentCreate, ShipmentUpdate, ShipmentResponse, ShipmentListParams,
  InventoryItemCreate, InventoryItemUpdate, InventoryItemResponse, InventoryItemListParams,
  SupplierCreate, SupplierUpdate, SupplierResponse, SupplierListParams,
  PipelineExecutionResponse, PipelineExecutionListParams,
  ApprovalRequestResponse, ApprovalRequestListParams,
  AuditLogResponse, AuditLogListParams,
  PromptTemplateCreate, PromptTemplateUpdate, PromptTemplateResponse, PromptTemplateListParams,
  EscalationRuleCreate, EscalationRuleUpdate, EscalationRuleResponse, EscalationRuleListParams,
  IntegrationCreate, IntegrationUpdate, IntegrationResponse, IntegrationListParams,
  IntegrationTestResult, IntegrationSyncResponse,
  UserCreate, UserUpdate, UserResponse, UserListParams,
  ApprovalAction, RejectionAction, EscalationAction, ResolutionAction, ReorderRequest, ReorderResponse,
  DashboardMetrics, SLAStatusResponse, PaginatedResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
function buildParams(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q.toString();
}
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  return request(`${API}/health`);
}
export async function list_invoices(params: InvoiceListParams = {}): Promise<PaginatedResponse<InvoiceResponse>> {
  return request(`${API}/invoices?${buildParams(params)}`);
}
export async function create_invoice(data: InvoiceCreate): Promise<InvoiceResponse> {
  return request(`${API}/invoices`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_invoice(id: string): Promise<InvoiceResponse> {
  return request(`${API}/invoices/${id}`);
}
export async function update_invoice(id: string, data: InvoiceUpdate): Promise<InvoiceResponse> {
  return request(`${API}/invoices/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_invoice(id: string): Promise<void> {
  return request(`${API}/invoices/${id}`, { method: 'DELETE' });
}
export async function process_invoice(id: string): Promise<PipelineExecutionResponse> {
  return request(`${API}/invoices/${id}/process`, { method: 'POST' });
}
export async function approve_invoice(id: string, data: ApprovalAction): Promise<InvoiceResponse> {
  return request(`${API}/invoices/${id}/approve`, { method: 'POST', body: JSON.stringify(data) });
}
export async function reject_invoice(id: string, data: RejectionAction): Promise<InvoiceResponse> {
  return request(`${API}/invoices/${id}/reject`, { method: 'POST', body: JSON.stringify(data) });
}
export async function list_vendors(params: VendorListParams = {}): Promise<PaginatedResponse<VendorResponse>> {
  return request(`${API}/vendors?${buildParams(params)}`);
}
export async function create_vendor(data: VendorCreate): Promise<VendorResponse> {
  return request(`${API}/vendors`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_vendor(id: string): Promise<VendorResponse> {
  return request(`${API}/vendors/${id}`);
}
export async function update_vendor(id: string, data: VendorUpdate): Promise<VendorResponse> {
  return request(`${API}/vendors/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_vendor(id: string): Promise<void> {
  return request(`${API}/vendors/${id}`, { method: 'DELETE' });
}
export async function list_purchase_orders(params: PurchaseOrderListParams = {}): Promise<PaginatedResponse<PurchaseOrderResponse>> {
  return request(`${API}/purchase-orders?${buildParams(params)}`);
}
export async function create_purchase_order(data: PurchaseOrderCreate): Promise<PurchaseOrderResponse> {
  return request(`${API}/purchase-orders`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_purchase_order(id: string): Promise<PurchaseOrderResponse> {
  return request(`${API}/purchase-orders/${id}`);
}
export async function update_purchase_order(id: string, data: PurchaseOrderUpdate): Promise<PurchaseOrderResponse> {
  return request(`${API}/purchase-orders/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_purchase_order(id: string): Promise<void> {
  return request(`${API}/purchase-orders/${id}`, { method: 'DELETE' });
}
export async function list_complaints(params: ComplaintListParams = {}): Promise<PaginatedResponse<ComplaintResponse>> {
  return request(`${API}/complaints?${buildParams(params)}`);
}
export async function create_complaint(data: ComplaintCreate): Promise<ComplaintResponse> {
  return request(`${API}/complaints`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_complaint(id: string): Promise<ComplaintResponse> {
  return request(`${API}/complaints/${id}`);
}
export async function update_complaint(id: string, data: ComplaintUpdate): Promise<ComplaintResponse> {
  return request(`${API}/complaints/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_complaint(id: string): Promise<void> {
  return request(`${API}/complaints/${id}`, { method: 'DELETE' });
}
export async function analyze_complaint(id: string): Promise<PipelineExecutionResponse> {
  return request(`${API}/complaints/${id}/analyze`, { method: 'POST' });
}
export async function resolve_complaint(id: string, data: ResolutionAction): Promise<ComplaintResponse> {
  return request(`${API}/complaints/${id}/resolve`, { method: 'POST', body: JSON.stringify(data) });
}
export async function escalate_complaint(id: string, data: EscalationAction): Promise<ComplaintResponse> {
  return request(`${API}/complaints/${id}/escalate`, { method: 'POST', body: JSON.stringify(data) });
}
export async function list_customers(params: CustomerListParams = {}): Promise<PaginatedResponse<CustomerResponse>> {
  return request(`${API}/customers?${buildParams(params)}`);
}
export async function create_customer(data: CustomerCreate): Promise<CustomerResponse> {
  return request(`${API}/customers`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_customer(id: string): Promise<CustomerResponse> {
  return request(`${API}/customers/${id}`);
}
export async function update_customer(id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  return request(`${API}/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_customer(id: string): Promise<void> {
  return request(`${API}/customers/${id}`, { method: 'DELETE' });
}
export async function list_supply_chain_events(params: SupplyChainEventListParams = {}): Promise<PaginatedResponse<SupplyChainEventResponse>> {
  return request(`${API}/supply-chain-events?${buildParams(params)}`);
}
export async function create_supply_chain_event(data: SupplyChainEventCreate): Promise<SupplyChainEventResponse> {
  return request(`${API}/supply-chain-events`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_supply_chain_event(id: string): Promise<SupplyChainEventResponse> {
  return request(`${API}/supply-chain-events/${id}`);
}
export async function delete_supply_chain_event(id: string): Promise<void> {
  return request(`${API}/supply-chain-events/${id}`, { method: 'DELETE' });
}
export async function list_shipments(params: ShipmentListParams = {}): Promise<PaginatedResponse<ShipmentResponse>> {
  return request(`${API}/shipments?${buildParams(params)}`);
}
export async function create_shipment(data: ShipmentCreate): Promise<ShipmentResponse> {
  return request(`${API}/shipments`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_shipment(id: string): Promise<ShipmentResponse> {
  return request(`${API}/shipments/${id}`);
}
export async function update_shipment(id: string, data: ShipmentUpdate): Promise<ShipmentResponse> {
  return request(`${API}/shipments/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_shipment(id: string): Promise<void> {
  return request(`${API}/shipments/${id}`, { method: 'DELETE' });
}
export async function list_inventory_items(params: InventoryItemListParams = {}): Promise<PaginatedResponse<InventoryItemResponse>> {
  return request(`${API}/inventory-items?${buildParams(params)}`);
}
export async function create_inventory_item(data: InventoryItemCreate): Promise<InventoryItemResponse> {
  return request(`${API}/inventory-items`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_inventory_item(id: string): Promise<InventoryItemResponse> {
  return request(`${API}/inventory-items/${id}`);
}
export async function update_inventory_item(id: string, data: InventoryItemUpdate): Promise<InventoryItemResponse> {
  return request(`${API}/inventory-items/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_inventory_item(id: string): Promise<void> {
  return request(`${API}/inventory-items/${id}`, { method: 'DELETE' });
}
export async function trigger_reorder(id: string, data: ReorderRequest): Promise<ReorderResponse> {
  return request(`${API}/inventory-items/${id}/reorder`, { method: 'POST', body: JSON.stringify(data) });
}
export async function list_suppliers(params: SupplierListParams = {}): Promise<PaginatedResponse<SupplierResponse>> {
  return request(`${API}/suppliers?${buildParams(params)}`);
}
export async function create_supplier(data: SupplierCreate): Promise<SupplierResponse> {
  return request(`${API}/suppliers`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_supplier(id: string): Promise<SupplierResponse> {
  return request(`${API}/suppliers/${id}`);
}
export async function update_supplier(id: string, data: SupplierUpdate): Promise<SupplierResponse> {
  return request(`${API}/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_supplier(id: string): Promise<void> {
  return request(`${API}/suppliers/${id}`, { method: 'DELETE' });
}
export async function list_pipeline_executions(params: PipelineExecutionListParams = {}): Promise<PaginatedResponse<PipelineExecutionResponse>> {
  return request(`${API}/pipeline-executions?${buildParams(params)}`);
}
export async function get_pipeline_execution(id: string): Promise<PipelineExecutionResponse> {
  return request(`${API}/pipeline-executions/${id}`);
}
export async function cancel_pipeline_execution(id: string): Promise<PipelineExecutionResponse> {
  return request(`${API}/pipeline-executions/${id}/cancel`, { method: 'POST' });
}
export async function list_approval_requests(params: ApprovalRequestListParams = {}): Promise<PaginatedResponse<ApprovalRequestResponse>> {
  return request(`${API}/approval-requests?${buildParams(params)}`);
}
export async function get_approval_request(id: string): Promise<ApprovalRequestResponse> {
  return request(`${API}/approval-requests/${id}`);
}
export async function approve_request(id: string, data: ApprovalAction): Promise<ApprovalRequestResponse> {
  return request(`${API}/approval-requests/${id}/approve`, { method: 'POST', body: JSON.stringify(data) });
}
export async function reject_request(id: string, data: RejectionAction): Promise<ApprovalRequestResponse> {
  return request(`${API}/approval-requests/${id}/reject`, { method: 'POST', body: JSON.stringify(data) });
}
export async function escalate_request(id: string, data: EscalationAction): Promise<ApprovalRequestResponse> {
  return request(`${API}/approval-requests/${id}/escalate`, { method: 'POST', body: JSON.stringify(data) });
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<PaginatedResponse<AuditLogResponse>> {
  return request(`${API}/audit-logs?${buildParams(params)}`);
}
export async function get_audit_log(id: string): Promise<AuditLogResponse> {
  return request(`${API}/audit-logs/${id}`);
}
export async function list_prompt_templates(params: PromptTemplateListParams = {}): Promise<PaginatedResponse<PromptTemplateResponse>> {
  return request(`${API}/prompt-templates?${buildParams(params)}`);
}
export async function create_prompt_template(data: PromptTemplateCreate): Promise<PromptTemplateResponse> {
  return request(`${API}/prompt-templates`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_prompt_template(id: string): Promise<PromptTemplateResponse> {
  return request(`${API}/prompt-templates/${id}`);
}
export async function update_prompt_template(id: string, data: PromptTemplateUpdate): Promise<PromptTemplateResponse> {
  return request(`${API}/prompt-templates/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_prompt_template(id: string): Promise<void> {
  return request(`${API}/prompt-templates/${id}`, { method: 'DELETE' });
}
export async function list_escalation_rules(params: EscalationRuleListParams = {}): Promise<PaginatedResponse<EscalationRuleResponse>> {
  return request(`${API}/escalation-rules?${buildParams(params)}`);
}
export async function create_escalation_rule(data: EscalationRuleCreate): Promise<EscalationRuleResponse> {
  return request(`${API}/escalation-rules`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_escalation_rule(id: string): Promise<EscalationRuleResponse> {
  return request(`${API}/escalation-rules/${id}`);
}
export async function update_escalation_rule(id: string, data: EscalationRuleUpdate): Promise<EscalationRuleResponse> {
  return request(`${API}/escalation-rules/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_escalation_rule(id: string): Promise<void> {
  return request(`${API}/escalation-rules/${id}`, { method: 'DELETE' });
}
export async function get_dashboard_metrics(params: { pipeline_type?: string; period?: string } = {}): Promise<DashboardMetrics> {
  return request(`${API}/dashboard/metrics?${buildParams(params)}`);
}
export async function get_sla_status(params: { pipeline_type?: string } = {}): Promise<SLAStatusResponse> {
  return request(`${API}/dashboard/sla-status?${buildParams(params)}`);
}
export async function list_integrations(params: IntegrationListParams = {}): Promise<PaginatedResponse<IntegrationResponse>> {
  return request(`${API}/integrations?${buildParams(params)}`);
}
export async function create_integration(data: IntegrationCreate): Promise<IntegrationResponse> {
  return request(`${API}/integrations`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_integration(id: string): Promise<IntegrationResponse> {
  return request(`${API}/integrations/${id}`);
}
export async function update_integration(id: string, data: IntegrationUpdate): Promise<IntegrationResponse> {
  return request(`${API}/integrations/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_integration(id: string): Promise<void> {
  return request(`${API}/integrations/${id}`, { method: 'DELETE' });
}
export async function test_integration(id: string): Promise<IntegrationTestResult> {
  return request(`${API}/integrations/${id}/test`, { method: 'POST' });
}
export async function trigger_integration_sync(id: string): Promise<IntegrationSyncResponse> {
  return request(`${API}/integrations/${id}/sync`, { method: 'POST' });
}
export async function list_users(params: UserListParams = {}): Promise<PaginatedResponse<UserResponse>> {
  return request(`${API}/users?${buildParams(params)}`);
}
export async function create_user(data: UserCreate): Promise<UserResponse> {
  return request(`${API}/users`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_user(id: string): Promise<UserResponse> {
  return request(`${API}/users/${id}`);
}
export async function update_user(id: string, data: UserUpdate): Promise<UserResponse> {
  return request(`${API}/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_user(id: string): Promise<void> {
  return request(`${API}/users/${id}`, { method: 'DELETE' });
}