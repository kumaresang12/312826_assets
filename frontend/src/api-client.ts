import type { Customer, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerListResponse, LoanApplication, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanApplicationListResponse, Loan, LoanListParams, LoanListResponse, Payment, PaymentCreate, PaymentListResponse, DashboardStats, ApprovalRequest, RejectionRequest } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_customer(data: CustomerCreate): Promise<Customer> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(id: string): Promise<Customer> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(id: string, data: CustomerUpdate): Promise<Customer> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_application(id: string): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_loan_application(id: string, data: LoanApplicationUpdate): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_loan_application(id: string, data: ApprovalRequest): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_loan_application(id: string, data: RejectionRequest): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loans(params: LoanListParams = {}): Promise<LoanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/loans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan(id: string): Promise<Loan> {
  const res = await fetch(`${BASE}/api/v1/loans/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_payments(id: string, page?: number, page_size?: number): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  if (page !== undefined) q.set('page', String(page));
  if (page_size !== undefined) q.set('page_size', String(page_size));
  const res = await fetch(`${BASE}/api/v1/loans/${id}/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function record_payment(id: string, data: PaymentCreate): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/loans/${id}/payments`, {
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