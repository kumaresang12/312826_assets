import type {
  InvoiceCreate, InvoiceUpdate, InvoiceResponse, InvoiceListParams, InvoiceListResponse,
  VendorCreate, VendorUpdate, VendorResponse, VendorListParams, VendorListResponse,
  PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse, PurchaseOrderListParams, PurchaseOrderListResponse,
  ComplaintCreate, ComplaintUpdate, ComplaintResponse, ComplaintListParams, ComplaintListResponse,
  CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListParams, CustomerListResponse,
  SupplyChainEventCreate, SupplyChainEventUpdate, SupplyChainEventResponse, SupplyChainEventListParams, SupplyChainEventListResponse,
  ShipmentCreate, ShipmentUpdate, ShipmentResponse, ShipmentListParams, ShipmentListResponse,
  InventoryItemCreate, InventoryItemUpdate, InventoryItemResponse, InventoryItemListParams, InventoryItemListResponse,
  ReorderRequestCreate, ReorderRequestUpdate, ReorderRequestResponse, ReorderRequestListParams, ReorderRequestListResponse,
  SupplierCreate, SupplierUpdate, SupplierResponse, SupplierListParams, SupplierListResponse,
  PipelineExecutionResponse, PipelineExecutionListParams, PipelineExecutionListResponse,
  ApprovalQueueItemResponse, ApprovalQueueListParams, ApprovalQueueListResponse,
  AuditLogResponse, AuditLogListParams, AuditLogListResponse,
  PromptTemplateCreate, PromptTemplateUpdate, PromptTemplateResponse, PromptTemplateListParams, PromptTemplateListResponse,
  EscalationRuleCreate, EscalationRuleUpdate, EscalationRuleResponse, EscalationRuleListParams, EscalationRuleListResponse,
  DashboardMetricsResponse, IntegrationCreate, IntegrationUpdate, IntegrationResponse, IntegrationListParams, IntegrationListResponse, IntegrationTestResponse,
  ApprovalAction, RejectionAction, EscalationAction, ResolutionAction, PipelineType, Period
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function buildParams(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q.toString();
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/invoices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_invoice(data: InvoiceCreate): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_invoice(invoice_id: string, data: InvoiceUpdate): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_invoice(invoice_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function process_invoice(invoice_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/process`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_invoice(invoice_id: string, data: ApprovalAction): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_invoice(invoice_id: string, data: RejectionAction): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function escalate_invoice(invoice_id: string, data: EscalationAction): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/escalate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_vendors(params: VendorListParams = {}): Promise<VendorListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/vendors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_vendor(data: VendorCreate): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_vendor(vendor_id: string): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${vendor_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_vendor(vendor_id: string, data: VendorUpdate): Promise<VendorResponse> {
  const res = await fetch(`${BASE}/api/v1/vendors/${vendor_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_vendor(vendor_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vendors/${vendor_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_purchase_orders(params: PurchaseOrderListParams = {}): Promise<PurchaseOrderListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/purchase-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_purchase_order(data: PurchaseOrderCreate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_purchase_order(po_id: string): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-orders/${po_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_purchase_order(po_id: string, data: PurchaseOrderUpdate): Promise<PurchaseOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/purchase-orders/${po_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_purchase_order(po_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/purchase-orders/${po_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_complaints(params: ComplaintListParams = {}): Promise<ComplaintListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/complaints?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_complaint(data: ComplaintCreate): Promise<ComplaintResponse> {
  const res = await fetch(`${BASE}/api/v1/complaints`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_complaint(complaint_id: string): Promise<ComplaintResponse> {
  const res = await fetch(`${BASE}/api/v1/complaints/${complaint_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_complaint(complaint_id: string, data: ComplaintUpdate): Promise<ComplaintResponse> {
  const res = await fetch(`${BASE}/api/v1/complaints/${complaint_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_complaint(complaint_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/complaints/${complaint_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function analyze_complaint(complaint_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/complaints/${complaint_id}/analyze`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resolve_complaint(complaint_id: string, data: ResolutionAction): Promise<ComplaintResponse> {
  const res = await fetch(`${BASE}/api/v1/complaints/${complaint_id}/resolve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function escalate_complaint(complaint_id: string, data: EscalationAction): Promise<ComplaintResponse> {
  const res = await fetch(`${BASE}/api/v1/complaints/${complaint_id}/escalate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer(data: CustomerCreate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_supply_chain_events(params: SupplyChainEventListParams = {}): Promise<SupplyChainEventListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/supply-chain-events?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_supply_chain_event(data: SupplyChainEventCreate): Promise<SupplyChainEventResponse> {
  const res = await fetch(`${BASE}/api/v1/supply-chain-events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_supply_chain_event(event_id: string): Promise<SupplyChainEventResponse> {
  const res = await fetch(`${BASE}/api/v1/supply-chain-events/${event_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_supply_chain_event(event_id: string, data: SupplyChainEventUpdate): Promise<SupplyChainEventResponse> {
  const res = await fetch(`${BASE}/api/v1/supply-chain-events/${event_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_supply_chain_event(event_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/supply-chain-events/${event_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_shipments(params: ShipmentListParams = {}): Promise<ShipmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/shipments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_shipment(data: ShipmentCreate): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_shipment(shipment_id: string): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments/${shipment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_shipment(shipment_id: string, data: ShipmentUpdate): Promise<ShipmentResponse> {
  const res = await fetch(`${BASE}/api/v1/shipments/${shipment_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_shipment(shipment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/shipments/${shipment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_inventory_items(params: InventoryItemListParams = {}): Promise<InventoryItemListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/inventory-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_inventory_item(data: InventoryItemCreate): Promise<InventoryItemResponse> {
  const res = await fetch(`${BASE}/api/v1/inventory-items`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_inventory_item(item_id: string): Promise<InventoryItemResponse> {
  const res = await fetch(`${BASE}/api/v1/inventory-items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_inventory_item(item_id: string, data: InventoryItemUpdate): Promise<InventoryItemResponse> {
  const res = await fetch(`${BASE}/api/v1/inventory-items/${item_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_inventory_item(item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/inventory-items/${item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_reorder_requests(params: ReorderRequestListParams = {}): Promise<ReorderRequestListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reorder-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_reorder_request(data: ReorderRequestCreate): Promise<ReorderRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reorder-requests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_reorder_request(request_id: string): Promise<ReorderRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reorder-requests/${request_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_reorder_request(request_id: string, data: ReorderRequestUpdate): Promise<ReorderRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reorder-requests/${request_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_reorder_request(request_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/reorder-requests/${request_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_reorder_request(request_id: string, data: ApprovalAction): Promise<ReorderRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reorder-requests/${request_id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_reorder_request(request_id: string, data: RejectionAction): Promise<ReorderRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/reorder-requests/${request_id}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_suppliers(params: SupplierListParams = {}): Promise<SupplierListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/suppliers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_supplier(data: SupplierCreate): Promise<SupplierResponse> {
  const res = await fetch(`${BASE}/api/v1/suppliers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_supplier(supplier_id: string): Promise<SupplierResponse> {
  const res = await fetch(`${BASE}/api/v1/suppliers/${supplier_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_supplier(supplier_id: string, data: SupplierUpdate): Promise<SupplierResponse> {
  const res = await fetch(`${BASE}/api/v1/suppliers/${supplier_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_supplier(supplier_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/suppliers/${supplier_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_pipeline_executions(params: PipelineExecutionListParams = {}): Promise<PipelineExecutionListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/pipeline-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pipeline_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/pipeline-executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_pipeline_execution(execution_id: string): Promise<PipelineExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/pipeline-executions/${execution_id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approval_queue(params: ApprovalQueueListParams = {}): Promise<ApprovalQueueListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/approval-queue?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_audit_log(log_id: string): Promise<AuditLogResponse> {
  const res = await fetch(`${BASE}/api/v1/audit-logs/${log_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_prompt_templates(params: PromptTemplateListParams = {}): Promise<PromptTemplateListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/prompt-templates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_prompt_template(data: PromptTemplateCreate): Promise<PromptTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/prompt-templates`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_prompt_template(template_id: string): Promise<PromptTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/prompt-templates/${template_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_prompt_template(template_id: string, data: PromptTemplateUpdate): Promise<PromptTemplateResponse> {
  const res = await fetch(`${BASE}/api/v1/prompt-templates/${template_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_prompt_template(template_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/prompt-templates/${template_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_escalation_rules(params: EscalationRuleListParams = {}): Promise<EscalationRuleListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/escalation-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_escalation_rule(data: EscalationRuleCreate): Promise<EscalationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/escalation-rules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_escalation_rule(rule_id: string): Promise<EscalationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/escalation-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_escalation_rule(rule_id: string, data: EscalationRuleUpdate): Promise<EscalationRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/escalation-rules/${rule_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_escalation_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/escalation-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_metrics(params: { pipeline_type?: PipelineType; period?: Period } = {}): Promise<DashboardMetricsResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/dashboard/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_integrations(params: IntegrationListParams = {}): Promise<IntegrationListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/integrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_integration(data: IntegrationCreate): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_integration(integration_id: string): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_integration(integration_id: string, data: IntegrationUpdate): Promise<IntegrationResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_integration(integration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function test_integration(integration_id: string): Promise<IntegrationTestResponse> {
  const res = await fetch(`${BASE}/api/v1/integrations/${integration_id}/test`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}