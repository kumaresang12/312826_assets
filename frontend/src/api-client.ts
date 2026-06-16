import type {
  CustomerResponse, CustomerListResponse, CustomerCreateRequest, CustomerUpdateRequest,
  CustomerListParams, KYCInitiateRequest, KYCUpdateRequest,
  LoanApplicationResponse, LoanApplicationListResponse, LoanApplicationCreateRequest,
  LoanApplicationUpdateRequest, LoanApplicationListParams, LoanApprovalRequest, LoanRejectionRequest,
  DocumentResponse, DocumentListResponse, DocumentCreateRequest, DocumentVerificationRequest,
  DocumentListParams, DashboardStatsResponse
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
export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function initiate_kyc(id: string, data: KYCInitiateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${id}/kyc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_kyc_status(id: string, data: KYCUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/api/v1/customers/${id}/kyc`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function create_loan_application(data: LoanApplicationCreateRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_application(id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan_application(id: string, data: LoanApplicationUpdateRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_loan_application(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_loan_application(id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_loan_application(id: string, data: LoanApprovalRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_loan_application(id: string, data: LoanRejectionRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/loan-applications/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreateRequest): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/documents/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_document(id: string, data: DocumentVerificationRequest): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/documents/${id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}