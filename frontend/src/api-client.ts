import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceListResponse, BenchmarkResponse, BenchmarkCreate, BenchmarkUpdate, BenchmarkListParams, BenchmarkListResponse, CutoverResponse, CutoverCreate, CutoverUpdate, CutoverListParams, CutoverListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
export async function create_benchmark(data: BenchmarkCreate): Promise<BenchmarkResponse> {
  const res = await fetch(`${BASE}/api/v1/benchmarks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_benchmark(benchmark_id: string): Promise<BenchmarkResponse> {
  const res = await fetch(`${BASE}/api/v1/benchmarks/${benchmark_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_benchmark(benchmark_id: string, data: BenchmarkUpdate): Promise<BenchmarkResponse> {
  const res = await fetch(`${BASE}/api/v1/benchmarks/${benchmark_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_benchmark(benchmark_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/benchmarks/${benchmark_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_cutovers(params: CutoverListParams = {}): Promise<CutoverListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/cutovers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_cutover(data: CutoverCreate): Promise<CutoverResponse> {
  const res = await fetch(`${BASE}/api/v1/cutovers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_cutover(cutover_id: string): Promise<CutoverResponse> {
  const res = await fetch(`${BASE}/api/v1/cutovers/${cutover_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_cutover(cutover_id: string, data: CutoverUpdate): Promise<CutoverResponse> {
  const res = await fetch(`${BASE}/api/v1/cutovers/${cutover_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_cutover(cutover_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/cutovers/${cutover_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}