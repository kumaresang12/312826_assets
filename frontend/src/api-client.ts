import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceListResponse, ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, ValidationListResponse, IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, IncidentListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_services(params: ServiceListParams = {}): Promise<ServiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/services?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_service(data: ServiceCreate): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_service(service_id: string): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${service_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_service(service_id: string, data: ServiceUpdate): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${service_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_service(service_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/services/${service_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_validations(params: ValidationListParams = {}): Promise<ValidationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation(data: ValidationCreate): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation(validation_id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation(validation_id: string, data: ValidationUpdate): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation(validation_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_incident(data: IncidentCreate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_incident(incident_id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_incident(incident_id: string, data: IncidentUpdate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_incident(incident_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}