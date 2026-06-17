import type { Policyholder, PolicyholderCreate, PolicyholderUpdate, PolicyholderListResponse, PolicyholderListParams, Claim, ClaimCreate, ClaimUpdate, ClaimStatusUpdate, ClaimListResponse, ClaimListParams, Document, DocumentCreate, DocumentUpdate, DocumentVerification, DocumentListResponse, DocumentListParams, Payment, PaymentCreate, PaymentListResponse, PaymentListParams, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_policyholders(params: PolicyholderListParams = {}): Promise<PolicyholderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/policyholders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_policyholder(policyholder_id: string): Promise<Policyholder> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_policyholder(data: PolicyholderCreate): Promise<Policyholder> {
  const res = await fetch(`${BASE}/api/v1/policyholders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_policyholder(policyholder_id: string, data: PolicyholderUpdate): Promise<Policyholder> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_policyholder(policyholder_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_claim(claim_id: string): Promise<Claim> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_claim(data: ClaimCreate): Promise<Claim> {
  const res = await fetch(`${BASE}/api/v1/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<Claim> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_claim_status(claim_id: string, data: ClaimStatusUpdate): Promise<Claim> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreate): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_document(document_id: string, data: DocumentUpdate): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_document(document_id: string, data: DocumentVerification): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}/verify`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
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
export async function get_payment(payment_id: string): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_payment(data: PaymentCreate): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}