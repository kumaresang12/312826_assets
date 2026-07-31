import type {
  ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse, ApplicationListParams,
  CreditCheckResponse, DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse, DocumentListParams,
  LoanResponse, LoanListResponse, LoanListParams, EMIScheduleResponse, ForeclosureQuote,
  PaymentListResponse, PaymentListParams, ReceiptResponse, StatementResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(application_id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function withdraw_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/withdraw`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_credit_check(application_id: string): Promise<CreditCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/credit-check`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function replace_document(document_id: string, data: DocumentUpdate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_loans(params: LoanListParams = {}): Promise<LoanListResponse> {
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
export async function get_foreclosure_quote(loan_id: string): Promise<ForeclosureQuote> {
  const res = await fetch(`${BASE}/api/v1/loans/${loan_id}/foreclosure`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_payments(params: PaymentListParams): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function download_receipt(payment_id: string): Promise<ReceiptResponse> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}/receipt`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function download_statement(loan_id: string, from_date?: string, to_date?: string): Promise<StatementResponse> {
  const q = new URLSearchParams();
  if (from_date) q.set('from_date', from_date);
  if (to_date) q.set('to_date', to_date);
  const res = await fetch(`${BASE}/api/v1/loans/${loan_id}/statement?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}