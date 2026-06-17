import type {
  CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerListResponse,
  LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanApplicationListResponse,
  ApprovalRequest, RejectionRequest,
  PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentListResponse,
  DashboardStats
} from './types';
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
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${customer_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_loan_application(application_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_loan_application(application_id: string, data: ApprovalRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${application_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_loan_application(application_id: string, data: RejectionRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${application_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_payment(payment_id: string, data: PaymentUpdate): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/payments/${payment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function process_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/payments/${payment_id}/process`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}