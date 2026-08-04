import type { 
  CustomerListParams, CustomerListResponse, CustomerRequest, CustomerResponse,
  ApplicationListParams, ApplicationListResponse, LoanApplicationRequest, LoanApplicationResponse,
  LoanListParams, LoanListResponse, LoanResponse,
  PaymentListParams, PaymentListResponse, PaymentRequest, PaymentResponse,
  DashboardStats, ApprovalRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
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

export async function create_customer(data: CustomerRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(id: string, data: CustomerRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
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

export async function create_loan_application(data: LoanApplicationRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_application(id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_loan_application(id: string, data: LoanApplicationRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_loan_application(id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}/submit`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_loan_application(id: string, data: ApprovalRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}/approve`, {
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

export async function get_loan(id: string): Promise<LoanResponse> {
  const res = await fetch(`${BASE}/api/v1/loans/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_payments(id: string, params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loans/${id}/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(id: string, data: PaymentRequest): Promise<PaymentResponse> {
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