import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerListResponse, LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanApplicationListResponse, ApproveApplicationRequest, RejectApplicationRequest, RepaymentResponse, RepaymentCreate, RepaymentUpdate, RepaymentListParams, RepaymentListResponse, RecordPaymentRequest, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer(data: CustomerCreate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_loan_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_loan_application(application_id: string, data: ApproveApplicationRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_loan_application(application_id: string, data: RejectApplicationRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_repayments(params: RepaymentListParams = {}): Promise<RepaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/repayments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_repayment(data: RepaymentCreate): Promise<RepaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/repayments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_repayment(repayment_id: string): Promise<RepaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/repayments/${repayment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_repayment(repayment_id: string, data: RepaymentUpdate): Promise<RepaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/repayments/${repayment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_repayment(repayment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/repayments/${repayment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function record_payment(repayment_id: string, data: RecordPaymentRequest): Promise<RepaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/repayments/${repayment_id}/record-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}