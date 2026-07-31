import type {
  HealthResponse,
  ClientListParams,
  ClientListResponse,
  ClientCreateRequest,
  ClientCreateResponse,
  ClientResponse,
  ClientUpdateRequest,
  SecretRegenerateResponse,
  ConvertRequest,
  ConvertResponse,
  BatchConvertRequest,
  BatchConvertResponse,
  TimezoneListParams,
  TimezoneListResponse,
  TimezoneDetailResponse,
  CurrentTimeResponse,
  AuditLogListParams,
  AuditLogListResponse,
  AuditLogResponse,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_clients(params: ClientListParams = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(data: ClientCreateRequest): Promise<ClientCreateResponse> {
  const res = await fetch(`${API_BASE}/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(client_id: string): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(client_id: string, data: ClientUpdateRequest): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function regenerate_client_secret(client_id: string): Promise<SecretRegenerateResponse> {
  const res = await fetch(`${API_BASE}/clients/${client_id}/regenerate-secret`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function convert_timezone(data: ConvertRequest): Promise<ConvertResponse> {
  const res = await fetch(`${API_BASE}/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function convert_timezone_batch(data: BatchConvertRequest): Promise<BatchConvertResponse> {
  const res = await fetch(`${API_BASE}/convert/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_timezones(params: TimezoneListParams = {}): Promise<TimezoneListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/timezones?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_timezone(tz_name: string): Promise<TimezoneDetailResponse> {
  const res = await fetch(`${API_BASE}/timezones/${encodeURIComponent(tz_name)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_time(timezone: string): Promise<CurrentTimeResponse> {
  const q = new URLSearchParams({ timezone });
  const res = await fetch(`${API_BASE}/current?${q}`);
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
export async function get_audit_log(log_id: string): Promise<AuditLogResponse> {
  const res = await fetch(`${API_BASE}/audit-logs/${log_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}