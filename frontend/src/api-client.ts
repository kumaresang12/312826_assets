import type {
  IncidentCreate,
  IncidentUpdate,
  IncidentResponse,
  IncidentListParams,
  IncidentListResponse,
  SapSystemCreate,
  SapSystemUpdate,
  SapSystemResponse,
  SapSystemListParams,
  SapSystemListResponse,
  RemediationExecute,
  RemediationActionUpdate,
  RemediationActionResponse,
  RemediationActionListParams,
  RemediationActionListResponse,
  DashboardMetricsResponse,
  DashboardMetricsParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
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

export async function create_incident(data: IncidentCreate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_incident(id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_incident(id: string, data: IncidentUpdate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function execute_remediation(id: string, data: RemediationExecute): Promise<RemediationActionResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}/remediation-actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_sap_systems(params: SapSystemListParams = {}): Promise<SapSystemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/sap-systems?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_sap_system(data: SapSystemCreate): Promise<SapSystemResponse> {
  const res = await fetch(`${BASE}/api/v1/sap-systems`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_sap_system(id: string): Promise<SapSystemResponse> {
  const res = await fetch(`${BASE}/api/v1/sap-systems/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_sap_system(id: string, data: SapSystemUpdate): Promise<SapSystemResponse> {
  const res = await fetch(`${BASE}/api/v1/sap-systems/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_sap_system(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/sap-systems/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_remediation_actions(params: RemediationActionListParams = {}): Promise<RemediationActionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/remediation-actions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_remediation_action(id: string): Promise<RemediationActionResponse> {
  const res = await fetch(`${BASE}/api/v1/remediation-actions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_remediation_action(id: string, data: RemediationActionUpdate): Promise<RemediationActionResponse> {
  const res = await fetch(`${BASE}/api/v1/remediation-actions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_metrics(params: DashboardMetricsParams = {}): Promise<DashboardMetricsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}