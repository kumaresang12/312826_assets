import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerListResponse, LoanResponse, LoanCreate, LoanUpdate, LoanApproval, LoanRejection, LoanListParams, LoanListResponse, PaymentResponse, PaymentCreate, PaymentListParams, PaymentListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer(data: CustomerCreate): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${customer_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_loans(params: LoanListParams = {}): Promise<LoanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/loans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_loan(data: LoanCreate): Promise<LoanResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan(loan_id: string): Promise<LoanResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loans/${loan_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan(loan_id: string, data: LoanUpdate): Promise<LoanResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loans/${loan_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_loan(loan_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/loans/${loan_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_loan(loan_id: string, data: LoanApproval): Promise<LoanResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loans/${loan_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_loan(loan_id: string, data: LoanRejection): Promise<LoanResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loans/${loan_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_payment(data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}