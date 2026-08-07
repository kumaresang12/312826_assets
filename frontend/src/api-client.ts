import type { TenantResponse, TenantCreate, TenantUpdate, TenantListParams, TenantListResponse, InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceApproval, InvoiceRejection, InvoiceListParams, InvoiceListResponse, PaymentResponse, PaymentCreate, PaymentUpdate, ReconciliationRequest, PaymentListParams, PaymentListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tenants(params: TenantListParams = {}): Promise<TenantListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/tenants?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_tenant(data: TenantCreate): Promise<TenantResponse> {
  const res = await fetch(`${API}/tenants`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tenant(tenant_id: string): Promise<TenantResponse> {
  const res = await fetch(`${API}/tenants/${tenant_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_tenant(tenant_id: string, data: TenantUpdate): Promise<TenantResponse> {
  const res = await fetch(`${API}/tenants/${tenant_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_tenant(tenant_id: string): Promise<void> {
  const res = await fetch(`${API}/tenants/${tenant_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/invoices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_invoice(data: InvoiceCreate): Promise<InvoiceResponse> {
  const res = await fetch(`${API}/invoices`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${API}/invoices/${invoice_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_invoice(invoice_id: string, data: InvoiceUpdate): Promise<InvoiceResponse> {
  const res = await fetch(`${API}/invoices/${invoice_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_invoice(invoice_id: string): Promise<void> {
  const res = await fetch(`${API}/invoices/${invoice_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${API}/invoices/${invoice_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_invoice(invoice_id: string, data: InvoiceApproval): Promise<InvoiceResponse> {
  const res = await fetch(`${API}/invoices/${invoice_id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_invoice(invoice_id: string, data: InvoiceRejection): Promise<InvoiceResponse> {
  const res = await fetch(`${API}/invoices/${invoice_id}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_payment(data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_payment(payment_id: string, data: PaymentUpdate): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments/${payment_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_payment(payment_id: string): Promise<void> {
  const res = await fetch(`${API}/payments/${payment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function reconcile_payment(payment_id: string, data: ReconciliationRequest): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments/${payment_id}/reconcile`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_invoices(limit: number = 5): Promise<InvoiceResponse[]> {
  const res = await fetch(`${API}/dashboard/recent-invoices?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_pending_approvals(limit: number = 5): Promise<InvoiceResponse[]> {
  const res = await fetch(`${API}/dashboard/pending-approvals?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}