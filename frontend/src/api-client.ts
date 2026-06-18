import type { Customer, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerListResponse, LoanApplication, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanApplicationListResponse, ApprovalDecision, RejectionDecision, Document, DocumentCreate, DocumentVerification, DocumentListParams, DocumentListResponse, EMISchedule, EMIPayment, EMIScheduleListParams, EMIScheduleListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
export async function create_customer(data: CustomerCreate): Promise<Customer> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(customer_id: string): Promise<Customer> {
  const res = await fetch(`${BASE}/api/v1/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<Customer> {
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
export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_application(application_id: string): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplication> {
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
export async function submit_loan_application(application_id: string): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_loan_application(application_id: string, data: ApprovalDecision): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_loan_application(application_id: string, data: RejectionDecision): Promise<LoanApplication> {
  const res = await fetch(`${BASE}/api/v1/loan-applications/${application_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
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
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(data: DocumentCreate): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_document(document_id: string, data: DocumentVerification): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_emi_schedules(params: EMIScheduleListParams = {}): Promise<EMIScheduleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/emi-schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_emi_schedule(emi_id: string): Promise<EMISchedule> {
  const res = await fetch(`${BASE}/api/v1/emi-schedules/${emi_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_emi_paid(emi_id: string, data: EMIPayment): Promise<EMISchedule> {
  const res = await fetch(`${BASE}/api/v1/emi-schedules/${emi_id}/mark-paid`, {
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