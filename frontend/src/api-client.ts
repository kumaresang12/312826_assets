export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  LoanApplicationRequest,
  LoanApplicationResponse,
  LoanApplicationListParams,
  LoanApplicationListResponse,
  LoanResponse,
  LoanListParams,
  LoanListResponse,
  PaymentRequest,
  PaymentResponse,
  DocumentResponse
} from './types';

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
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

export async function create_loan_application(data: LoanApplicationRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submit_loan_application(id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${id}/submit`, {
    method: 'POST'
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

export async function get_loan_payments(id: string): Promise<PaymentResponse[]> {
  const res = await fetch(`${BASE}/api/v1/loans/${id}/payments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_manual_payment(id: string, data: PaymentRequest): Promise<PaymentResponse> {
  const res = await fetch(`${BASE}/api/v1/loans/${id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(file: File, document_type: string, application_id: string): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('document_type', document_type);
  formData.append('application_id', application_id);

  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}