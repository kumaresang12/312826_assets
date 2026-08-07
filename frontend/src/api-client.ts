import type { InvoiceResponse, InvoiceCreateRequest, InvoiceUpdateRequest, InvoiceListParams, InvoiceListResponse, SupplierResponse, SupplierCreateRequest, SupplierUpdateRequest, SupplierListParams, SupplierListResponse, PaymentResponse, PaymentListParams, PaymentListResponse, ApprovalRuleResponse, ApprovalRuleCreateRequest, ApprovalRuleUpdateRequest, ApprovalRuleListParams, ApprovalRuleListResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/invoices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_invoice(data: InvoiceCreateRequest): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_invoice(invoice_id: string, data: InvoiceUpdateRequest): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_invoice(invoice_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function validate_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/validate`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_invoice(invoice_id: string, data?: { notes?: string }): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {}),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_invoice(invoice_id: string, data: { rejection_reason: string }): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function process_payment(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/pay`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_suppliers(params: SupplierListParams = {}): Promise<SupplierListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/suppliers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_supplier(data: SupplierCreateRequest): Promise<SupplierResponse> {
  const res = await fetch(`${BASE}/api/v1/suppliers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_supplier(supplier_id: string): Promise<SupplierResponse> {
  const res = await fetch(`${BASE}/api/v1/suppliers/${supplier_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_supplier(supplier_id: string, data: SupplierUpdateRequest): Promise<SupplierResponse> {
  const res = await fetch(`${BASE}/api/v1/suppliers/${supplier_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_supplier(supplier_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/suppliers/${supplier_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_supplier_bank(supplier_id: string): Promise<SupplierResponse> {
  const res = await fetch(`${BASE}/api/v1/suppliers/${supplier_id}/verify`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_approval_rules(params: ApprovalRuleListParams = {}): Promise<ApprovalRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/approval-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_approval_rule(data: ApprovalRuleCreateRequest): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/approval-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_approval_rule(rule_id: string): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/approval-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_approval_rule(rule_id: string, data: ApprovalRuleUpdateRequest): Promise<ApprovalRuleResponse> {
  const res = await fetch(`${BASE}/api/v1/approval-rules/${rule_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_approval_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/approval-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}