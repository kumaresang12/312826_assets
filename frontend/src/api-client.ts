import type {
  PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams, PolicyholderListResponse,
  ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimListResponse, ClaimApproval, ClaimDenial,
  PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function get_health(): Promise<{ status: string }> {
  return request('/api/v1/health');
}
export async function list_policyholders(params: PolicyholderListParams = {}): Promise<PolicyholderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/policyholders?${q}`);
}
export async function get_policyholder(id: string): Promise<PolicyholderResponse> {
  return request(`/api/v1/policyholders/${id}`);
}
export async function create_policyholder(data: PolicyholderCreate): Promise<PolicyholderResponse> {
  return request('/api/v1/policyholders', { method: 'POST', body: JSON.stringify(data) });
}
export async function update_policyholder(id: string, data: PolicyholderUpdate): Promise<PolicyholderResponse> {
  return request(`/api/v1/policyholders/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_policyholder(id: string): Promise<void> {
  return request(`/api/v1/policyholders/${id}`, { method: 'DELETE' });
}
export async function list_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/claims?${q}`);
}
export async function get_claim(id: string): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${id}`);
}
export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
  return request('/api/v1/claims', { method: 'POST', body: JSON.stringify(data) });
}
export async function update_claim(id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_claim(id: string): Promise<void> {
  return request(`/api/v1/claims/${id}`, { method: 'DELETE' });
}
export async function approve_claim(id: string, data: ClaimApproval): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${id}/approve`, { method: 'POST', body: JSON.stringify(data) });
}
export async function deny_claim(id: string, data: ClaimDenial): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${id}/deny`, { method: 'POST', body: JSON.stringify(data) });
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) q.set(k, String(v)); });
  return request(`/api/v1/payments?${q}`);
}
export async function get_payment(id: string): Promise<PaymentResponse> {
  return request(`/api/v1/payments/${id}`);
}
export async function create_payment(data: PaymentCreate): Promise<PaymentResponse> {
  return request('/api/v1/payments', { method: 'POST', body: JSON.stringify(data) });
}
export async function update_payment(id: string, data: PaymentUpdate): Promise<PaymentResponse> {
  return request(`/api/v1/payments/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  return request('/api/v1/dashboard/stats');
}