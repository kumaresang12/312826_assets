import type { ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListParams, ApplicationListResponse, VerificationResponse, DecisionCreate, DocumentCreate, DocumentResponse, DocumentListResponse, OfferCreate, OfferResponse, OfferListParams, OfferListResponse, DisbursementCreate, DisbursementResponse, DisbursementListParams, DisbursementListResponse, DashboardStats } from './types';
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
export async function delete_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function verify_application(application_id: string): Promise<VerificationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/verify`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function make_decision(application_id: string, data: DecisionCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_application_documents(application_id: string): Promise<DocumentListResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/documents`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_document(application_id: string, data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/documents`, {
    method: 'POST',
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
export async function list_offers(params: OfferListParams = {}): Promise<OfferListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/offers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_offer(data: OfferCreate): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_offer(offer_id: string): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${offer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function accept_offer(offer_id: string): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${offer_id}/accept`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function decline_offer(offer_id: string): Promise<OfferResponse> {
  const res = await fetch(`${BASE}/api/v1/offers/${offer_id}/decline`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_disbursements(params: DisbursementListParams = {}): Promise<DisbursementListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/disbursements?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_disbursement(data: DisbursementCreate): Promise<DisbursementResponse> {
  const res = await fetch(`${BASE}/api/v1/disbursements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_disbursement(disbursement_id: string): Promise<DisbursementResponse> {
  const res = await fetch(`${BASE}/api/v1/disbursements/${disbursement_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}