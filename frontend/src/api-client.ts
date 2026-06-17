import type { ClaimResponse, ClaimListResponse, ClaimCreateRequest, ClaimUpdateRequest, AdjudicationRequest, ClaimListParams, PolicyResponse, PolicyListResponse, PolicyCreateRequest, PolicyUpdateRequest, PolicyListParams, PaymentResponse, PaymentListResponse, PaymentCreateRequest, PaymentUpdateRequest, PaymentListParams, DashboardStatsResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_claim(data: ClaimCreateRequest): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_claim(claim_id: string, data: ClaimUpdateRequest): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function adjudicate_claim(claim_id: string, data: AdjudicationRequest): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}/adjudicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_policies(params: PolicyListParams = {}): Promise<PolicyListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/policies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_policy(data: PolicyCreateRequest): Promise<PolicyResponse> {
  const res = await fetch(`${API_BASE}/policies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_policy(policy_id: string): Promise<PolicyResponse> {
  const res = await fetch(`${API_BASE}/policies/${policy_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_policy(policy_id: string, data: PolicyUpdateRequest): Promise<PolicyResponse> {
  const res = await fetch(`${API_BASE}/policies/${policy_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_policy(policy_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/policies/${policy_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function create_payment(data: PaymentCreateRequest): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_payment(payment_id: string, data: PaymentUpdateRequest): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}