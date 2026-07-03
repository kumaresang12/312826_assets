export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  AuditLogResponse, 
  AuditLogListParams, 
  AuditLogListResponse,
  IncidentRequest,
  IncidentResponse,
  IncidentListParams,
  IncidentListResponse,
  ComplianceCheckRequest,
  ComplianceCheckResponse,
  ComplianceCheckListParams,
  ComplianceCheckListResponse,
  DashboardMetricsResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_log(id: string): Promise<AuditLogResponse> {
  const res = await fetch(`${BASE}/api/v1/audit-logs/${id}`);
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

export async function update_incident(id: string, data: IncidentRequest): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_compliance_checks(params: ComplianceCheckListParams = {}): Promise<ComplianceCheckListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/compliance-checks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_compliance_check(data: ComplianceCheckRequest): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_compliance_check(id: string): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_compliance_check(id: string, data: ComplianceCheckRequest): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function run_compliance_check(id: string): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}/run`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_metrics(params: { timeframe?: string } = {}): Promise<DashboardMetricsResponse> {
  const q = new URLSearchParams();
  if (params.timeframe) {
    q.set('timeframe', params.timeframe);
  }
  const res = await fetch(`${BASE}/api/v1/dashboard/metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}