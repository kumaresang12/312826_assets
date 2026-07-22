import type { 
  AuthResponse, 
  CustomerListResponse, 
  CustomerResponse, 
  CustomerCreateRequest, 
  CustomerUpdateRequest,
  CustomerListParams,
  DashboardStatsResponse,
  LoanApplicationListResponse,
  LoanApplicationResponse,
  LoanApplicationCreateRequest,
  LoanApplicationListParams,
  LoanListResponse,
  LoanResponse,
  LoanListParams,
  EMIScheduleResponse,
  PaymentListResponse,
  PaymentResponse,
  PaymentCreateRequest,
  PaymentListParams,
  DocumentResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: { email: string; password: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function refresh_token(data: { refresh_token: string }): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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

export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(customer_id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_loan_application(data: LoanApplicationCreateRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_loan_application(application_id: string, data: { status: string; notes?: string }): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loans(params: LoanListParams = {}): Promise<LoanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_loan(loan_id: string): Promise<LoanResponse> {
  const res = await fetch(`${BASE}/api/v1/loans/${loan_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_emi_schedule(loan_id: string): Promise<EMIScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/loans/${loan_id}/emi-schedule`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function record_payment(data: PaymentCreateRequest): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment_receipt(payment_id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}/receipt`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function upload_document(data: FormData): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: data
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_document(document_id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}