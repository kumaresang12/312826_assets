import type { ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListParams, ApplicationListResponse, BenchmarkCreate, BenchmarkUpdate, BenchmarkResponse, BenchmarkListParams, BenchmarkListResponse, QualityGateCreate, QualityGateUpdate, QualityGateResponse, QualityGateListParams, QualityGateListResponse, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_applications(params: ApplicationListParams = {}): Promise<ApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_application(id: string): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_application(data: ApplicationCreate): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_application(id: string, data: ApplicationUpdate): Promise<ApplicationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_application(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/applications/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_benchmarks(params: BenchmarkListParams = {}): Promise<BenchmarkListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/benchmarks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_benchmark(id: string): Promise<BenchmarkResponse> {
  const res = await fetch(`${API_BASE}/api/v1/benchmarks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_benchmark(data: BenchmarkCreate): Promise<BenchmarkResponse> {
  const res = await fetch(`${API_BASE}/api/v1/benchmarks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_benchmark(id: string, data: BenchmarkUpdate): Promise<BenchmarkResponse> {
  const res = await fetch(`${API_BASE}/api/v1/benchmarks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_benchmark(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/benchmarks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_quality_gates(params: QualityGateListParams = {}): Promise<QualityGateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/quality-gates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_quality_gate(id: string): Promise<QualityGateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/quality-gates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_quality_gate(data: QualityGateCreate): Promise<QualityGateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/quality-gates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_quality_gate(id: string, data: QualityGateUpdate): Promise<QualityGateResponse> {
  const res = await fetch(`${API_BASE}/api/v1/quality-gates/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_quality_gate(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/quality-gates/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}