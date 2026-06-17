import type {
  Borrower, BorrowerCreate, BorrowerUpdate, BorrowerListParams, BorrowerListResponse,
  LoanApplication, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanApplicationListResponse,
  LoanApprovalRequest, LoanRejectionRequest,
  Payment, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentListResponse,
  Document, DocumentCreate, DocumentUpdate, DocumentListParams, DocumentListResponse, DocumentVerificationRequest,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_borrowers(params: BorrowerListParams = {}): Promise<BorrowerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/borrowers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_borrower(borrower_id: string): Promise<Borrower> {
  const res = await fetch(`${API_BASE}/borrowers/${borrower_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_borrower(data: BorrowerCreate): Promise<Borrower> {
  const res = await fetch(`${API_BASE}/borrowers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_borrower(borrower_id: string, data: BorrowerUpdate): Promise<Borrower> {
  const res = await fetch(`${API_BASE}/borrowers/${borrower_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_borrower(borrower_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/borrowers/${borrower_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_application(application_id: string): Promise<LoanApplication> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplication> {
  const res = await fetch(`${API_BASE}/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplication> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_loan_application(application_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_loan_application(application_id: string): Promise<LoanApplication> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_loan_application(application_id: string, data: LoanApprovalRequest): Promise<LoanApplication> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_loan_application(application_id: string, data: LoanRejectionRequest): Promise<LoanApplication> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/reject`, {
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
  const res = await fetch(`${API_BASE}/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<Payment> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_payment(data: PaymentCreate): Promise<Payment> {
  const res = await fetch(`${API_BASE}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_payment(payment_id: string, data: PaymentUpdate): Promise<Payment> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function process_payment(payment_id: string): Promise<Payment> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}/process`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<Document> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreate): Promise<Document> {
  const res = await fetch(`${API_BASE}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_document(document_id: string, data: DocumentUpdate): Promise<Document> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_document(document_id: string, data: DocumentVerificationRequest): Promise<Document> {
  const res = await fetch(`${API_BASE}/documents/${document_id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}