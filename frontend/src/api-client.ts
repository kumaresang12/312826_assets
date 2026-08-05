import type {
  ApplicationCreate,
  ApplicationUpdate,
  ApplicationResponse,
  ApplicationListParams,
  ApplicationListResponse,
  EligibilityResultResponse,
  ReviewItemResponse,
  ReviewItemUpdate,
  ReviewResolution,
  ReviewListParams,
  ReviewListResponse,
  TransferCreditCreate,
  TransferCreditUpdate,
  TransferCreditResponse,
  TransferCreditListParams,
  TransferCreditListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application_eligibility(id: string): Promise<EligibilityResultResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${id}/eligibility`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_review_queue(params: ReviewListParams = {}): Promise<ReviewListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/review-queue?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_review_item(id: string): Promise<ReviewItemResponse> {
  const res = await fetch(`${BASE}/api/v1/review-queue/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_review_item(id: string, data: ReviewItemUpdate): Promise<ReviewItemResponse> {
  const res = await fetch(`${BASE}/api/v1/review-queue/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function resolve_review_item(id: string, data: ReviewResolution): Promise<ReviewItemResponse> {
  const res = await fetch(`${BASE}/api/v1/review-queue/${id}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_transfer_credits(params: TransferCreditListParams = {}): Promise<TransferCreditListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/transfer-credits?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_transfer_credit(data: TransferCreditCreate): Promise<TransferCreditResponse> {
  const res = await fetch(`${BASE}/api/v1/transfer-credits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_transfer_credit(id: string): Promise<TransferCreditResponse> {
  const res = await fetch(`${BASE}/api/v1/transfer-credits/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_transfer_credit(id: string, data: TransferCreditUpdate): Promise<TransferCreditResponse> {
  const res = await fetch(`${BASE}/api/v1/transfer-credits/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_transfer_credit(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/transfer-credits/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}