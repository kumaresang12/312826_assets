import type {
  ApplicationResponse,
  ApplicationCreate,
  ApplicationUpdate,
  ApplicationListParams,
  ApplicationListResponse,
  BenchmarkResponse,
  BenchmarkCreate,
  BenchmarkListParams,
  BenchmarkListResponse,
  IncidentResponse,
  IncidentCreate,
  IncidentUpdate,
  IncidentListParams,
  IncidentListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_application(application_id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_application(application_id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_application(application_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_benchmarks_for_application(application_id: string): Promise<{ items: BenchmarkResponse[] }> {
  const res = await fetch(`${BASE}/api/v1/applications/${application_id}/benchmarks`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_benchmarks(params: BenchmarkListParams = {}): Promise<BenchmarkListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/benchmarks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_benchmark(benchmark_id: string): Promise<BenchmarkResponse> {
  const res = await fetch(`${BASE}/api/v1/benchmarks/${benchmark_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_benchmark(data: BenchmarkCreate): Promise<BenchmarkResponse> {
  const res = await fetch(`${BASE}/api/v1/benchmarks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_benchmark(benchmark_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/benchmarks/${benchmark_id}`, { method: 'DELETE' });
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

export async function get_incident(incident_id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`);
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

export async function update_incident(incident_id: string, data: IncidentUpdate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_incident(incident_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}