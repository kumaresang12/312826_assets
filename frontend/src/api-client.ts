import type { 
  CustomerCreateRequest, 
  CustomerUpdateRequest, 
  CustomerResponse, 
  CustomerListParams, 
  CustomerListResponse,
  SendOtpRequest,
  SendOtpResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
  ResendOtpRequest,
  ResendOtpResponse,
  UpdateStatusRequest,
  DashboardStatsResponse,
  SettingsUpdateRequest,
  SettingsResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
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

export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_customer(id: string): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer(id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_customer_status(id: string, data: UpdateStatusRequest): Promise<CustomerResponse> {
  const res = await fetch(`${BASE}/api/v1/customers/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_otp(data: SendOtpRequest): Promise<SendOtpResponse> {
  const res = await fetch(`${BASE}/api/v1/otp/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_otp(data: VerifyOtpRequest): Promise<VerifyOtpResponse> {
  const res = await fetch(`${BASE}/api/v1/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resend_otp(data: ResendOtpRequest): Promise<ResendOtpResponse> {
  const res = await fetch(`${BASE}/api/v1/otp/resend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_settings(): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_settings(data: SettingsUpdateRequest): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}