import type { WebinarListParams, WebinarListResponse, WebinarResponse, WebinarRequest, RegistrationListParams, RegistrationListResponse, RegistrationResponse, RegistrationRequest, DashboardStats } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_webinars(params: WebinarListParams = {}): Promise<WebinarListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/webinars?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_webinar(data: WebinarRequest): Promise<WebinarResponse> {
  const res = await fetch(`${BASE}/api/v1/webinars`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_webinar(id: string): Promise<WebinarResponse> {
  const res = await fetch(`${BASE}/api/v1/webinars/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_webinar(id: string, data: WebinarRequest): Promise<WebinarResponse> {
  const res = await fetch(`${BASE}/api/v1/webinars/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_webinar(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/webinars/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_registrations(params: RegistrationListParams = {}): Promise<RegistrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/registrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_registration(data: RegistrationRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_registration(id: string): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_registration(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/registrations/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}