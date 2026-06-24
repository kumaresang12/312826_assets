import type {
  ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleListResponse,
  ValidationResponse, ValidationCreate, ValidationListParams, ValidationListResponse,
  BenchmarkResponse, BenchmarkCreate, BenchmarkListParams, BenchmarkListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_modules(params: ModuleListParams = {}): Promise<ModuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/modules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_module(data: ModuleCreate): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_module(module_id: string): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_module(module_id: string, data: ModuleUpdate): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_module(module_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`, { method: 'DELETE' });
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_validation(validation_id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_validation(validation_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validations/${validation_id}`, { method: 'DELETE' });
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_benchmark(benchmark_id: string): Promise<BenchmarkResponse> {
  const res = await fetch(`${BASE}/api/v1/benchmarks/${benchmark_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_benchmark(benchmark_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/benchmarks/${benchmark_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}