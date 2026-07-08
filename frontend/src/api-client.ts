import type {
  ServiceRequest,
  ServiceResponse,
  ServicesListParams,
  ServicesListResponse,
  ParallelRunRequest,
  ParallelRunResponse,
  ParallelRunsListParams,
  ParallelRunsListResponse,
  ComplianceCheckRequest,
  ComplianceCheckResponse,
  ComplianceChecksListParams,
  ComplianceChecksListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_services(params: ServicesListParams = {}): Promise<ServicesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/services?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_service(service: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(service)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_service(id: string): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_service(id: string, service: ServiceRequest): Promise<ServiceResponse> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(service)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_service(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/services/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_parallel_runs(params: ParallelRunsListParams = {}): Promise<ParallelRunsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/parallel-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_parallel_run(run: ParallelRunRequest): Promise<ParallelRunResponse> {
  const res = await fetch(`${BASE}/api/v1/parallel-runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(run)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_parallel_run(id: string): Promise<ParallelRunResponse> {
  const res = await fetch(`${BASE}/api/v1/parallel-runs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_parallel_run(id: string, run: ParallelRunRequest): Promise<ParallelRunResponse> {
  const res = await fetch(`${BASE}/api/v1/parallel-runs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(run)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_compliance_checks(params: ComplianceChecksListParams = {}): Promise<ComplianceChecksListResponse> {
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

export async function create_compliance_check(check: ComplianceCheckRequest): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(check)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_compliance_check(id: string): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_compliance_check(id: string, check: ComplianceCheckRequest): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(check)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}