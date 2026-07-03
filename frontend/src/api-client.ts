import type { 
  CustomerListResponse, 
  CustomerListParams, 
  CreateCustomerRequest, 
  UpdateCustomerRequest, 
  CustomerResponse,
  LoanApplicationListResponse,
  LoanApplicationListParams,
  CreateLoanApplicationRequest,
  UpdateLoanApplicationRequest,
  LoanApplicationResponse,
  LoanListResponse,
  LoanListParams,
  LoanResponse,
  PaymentListResponse,
  PaymentListParams,
  CreatePaymentRequest,
  PaymentResponse
} from './types';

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

export async function create_customer(data: CreateCustomerRequest): Promise<CustomerResponse> {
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

export async function update_customer(id: string, data: UpdateCustomerRequest): Promise<CustomerResponse> {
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
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_loan_application(data: CreateLoanApplicationRequest): Promise<LoanApplicationResponse> {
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

export async function update_loan_application(id: string, data: UpdateLoanApplicationRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_loan_application(id: string, data: { approved_amount: number; interest_rate: number; tenure_months: number; remarks?: string }): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_loan_application(id: string, data: { rejection_reason: string }): Promise<LoanApplicationResponse> {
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
    q.set(k, String(v));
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

export async function get_loan_emi_schedule(id: string): Promise<{ loan_id: string; schedule: Array<{ installment_number: number; due_date: string; principal_amount: number; interest_amount: number; total_amount: number; outstanding_balance: number; status: string }> }> {
  const res = await fetch(`${BASE}/api/v1/loans/${id}/emi-schedule`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(data: CreatePaymentRequest): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment(id: string): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}