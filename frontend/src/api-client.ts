import type {
  RegistrationResponse,
  RegistrationCreate,
  RegistrationUpdate,
  RegistrationListParams,
  RegistrationListResponse,
  AuditLogListParams,
  AuditLogListResponse,
  DashboardStats,
  EmailAvailability,
  PhoneAvailability,
  HealthCheck,
  RejectReason
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<HealthCheck> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_registrations(params: RegistrationListParams = {}): Promise<RegistrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/registrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_registration(data: RegistrationCreate): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_registration(id: string): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_registration(id: string, data: RegistrationUpdate): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_registration(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/registrations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function check_email_availability(email: string): Promise<EmailAvailability> {
  const q = new URLSearchParams({ email });
  const res = await fetch(`${API_BASE}/registrations/check-email?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function check_phone_availability(phone: string): Promise<PhoneAvailability> {
  const q = new URLSearchParams({ phone });
  const res = await fetch(`${API_BASE}/registrations/check-phone?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_registration(id: string): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations/${id}/verify`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_registration(id: string, data: RejectReason): Promise<RegistrationResponse> {
  const res = await fetch(`${API_BASE}/registrations/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}