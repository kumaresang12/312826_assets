import type { IncidentResponse, IncidentRequest, IncidentListParams, IncidentListResponse, RemediationRequest, RemediationResponse, ExecutiveDashboard, OperationsDashboard, SystemResponse, SystemRequest, SystemListParams, SystemListResponse, SystemMetrics } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_incident(data: IncidentRequest): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incident(id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_incident(id: string, data: IncidentRequest): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_incident(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function execute_remediation(id: string, data: RemediationRequest): Promise<RemediationResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}/remediation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_executive_dashboard(): Promise<ExecutiveDashboard> {
  const res = await fetch(`${BASE}/api/v1/dashboards/executive`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_operations_dashboard(time_range = '6h'): Promise<OperationsDashboard> {
  const res = await fetch(`${BASE}/api/v1/dashboards/operations?time_range=${time_range}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_systems(params: SystemListParams = {}): Promise<SystemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/systems?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_system(data: SystemRequest): Promise<SystemResponse> {
  const res = await fetch(`${BASE}/api/v1/systems`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_system(id: string): Promise<SystemResponse> {
  const res = await fetch(`${BASE}/api/v1/systems/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_system(id: string, data: SystemRequest): Promise<SystemResponse> {
  const res = await fetch(`${BASE}/api/v1/systems/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_system(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/systems/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_system_metrics(id: string, time_range = '1h'): Promise<SystemMetrics> {
  const res = await fetch(`${BASE}/api/v1/systems/${id}/metrics?time_range=${time_range}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}