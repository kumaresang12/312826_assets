import type {
  CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest, CustomerListParams, CustomerListResponse,
  BillingRecordResponse, BillingRecordCreateRequest, BillingRecordUpdateRequest, BillingListParams, BillingListResponse,
  ClaimResponse, ClaimCreateRequest, ClaimUpdateRequest, ClaimListParams, ClaimListResponse,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/customers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_customer(customer_id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_billing_records(params: BillingListParams = {}): Promise<BillingListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/billing-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_billing_record(billing_id: string): Promise<BillingRecordResponse> {
  const res = await fetch(`${API_BASE}/billing-records/${billing_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_billing_record(data: BillingRecordCreateRequest): Promise<BillingRecordResponse> {
  const res = await fetch(`${API_BASE}/billing-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_billing_record(billing_id: string, data: BillingRecordUpdateRequest): Promise<BillingRecordResponse> {
  const res = await fetch(`${API_BASE}/billing-records/${billing_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_billing_record(billing_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/billing-records/${billing_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function get_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_claim(data: ClaimCreateRequest): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_claim(claim_id: string, data: ClaimUpdateRequest): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}