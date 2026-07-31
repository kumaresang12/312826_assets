import type { LocationCreate, LocationUpdate, LocationResponse, LocationListResponse, LocationListParams, BulkImportRequest, BulkImportResponse, ImportValidationResponse, AdminLoginRequest, AdminLoginResponse, AdminSessionResponse, AuditLogListResponse, TimezoneListResponse, HealthResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_locations(params: LocationListParams = {}): Promise<LocationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const res = await fetch(`${BASE}/api/v1/locations${queryString ? '?' + queryString : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_location(id: string): Promise<LocationResponse> {
  const res = await fetch(`${BASE}/api/v1/locations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_location(data: LocationCreate): Promise<LocationResponse> {
  const res = await fetch(`${BASE}/api/v1/locations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_location(id: string, data: LocationUpdate): Promise<LocationResponse> {
  const res = await fetch(`${BASE}/api/v1/locations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_location(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/locations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function bulk_import_locations(data: BulkImportRequest): Promise<BulkImportResponse> {
  const res = await fetch(`${BASE}/api/v1/locations/bulk-import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function validate_import(data: BulkImportRequest): Promise<ImportValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/locations/validate-import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_timezones(search?: string): Promise<TimezoneListResponse> {
  const q = new URLSearchParams();
  if (search) q.set('search', search);
  const queryString = q.toString();
  const res = await fetch(`${BASE}/api/v1/timezones${queryString ? '?' + queryString : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function admin_login(data: AdminLoginRequest): Promise<AdminLoginResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function admin_logout(): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/admin/logout`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_admin_session(): Promise<AdminSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/session`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_audit_logs(limit?: number): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const queryString = q.toString();
  const res = await fetch(`${BASE}/api/v1/admin/audit-logs${queryString ? '?' + queryString : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}