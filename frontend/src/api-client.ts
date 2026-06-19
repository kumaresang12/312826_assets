import type {
  ValidationRunCreate,
  ValidationRunUpdate,
  ValidationRunResponse,
  ValidationRunListParams,
  ValidationRunListResponse,
  PerformanceTestCreate,
  PerformanceTestUpdate,
  PerformanceTestResponse,
  PerformanceTestListParams,
  PerformanceTestListResponse,
  CutoverEventCreate,
  CutoverEventUpdate,
  CutoverEventResponse,
  CutoverEventListParams,
  CutoverEventListResponse,
  DashboardSummary,
  RollbackRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_validation_runs(params: ValidationRunListParams = {}): Promise<ValidationRunListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validation-runs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_validation_run(data: ValidationRunCreate): Promise<ValidationRunResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_validation_run(id: string): Promise<ValidationRunResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-runs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_validation_run(id: string, data: ValidationRunUpdate): Promise<ValidationRunResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-runs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_validation_run(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validation-runs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function cancel_validation_run(id: string): Promise<ValidationRunResponse> {
  const res = await fetch(`${BASE}/api/v1/validation-runs/${id}/cancel`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_performance_tests(params: PerformanceTestListParams = {}): Promise<PerformanceTestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/performance-tests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_performance_test(data: PerformanceTestCreate): Promise<PerformanceTestResponse> {
  const res = await fetch(`${BASE}/api/v1/performance-tests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_performance_test(id: string): Promise<PerformanceTestResponse> {
  const res = await fetch(`${BASE}/api/v1/performance-tests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_performance_test(id: string, data: PerformanceTestUpdate): Promise<PerformanceTestResponse> {
  const res = await fetch(`${BASE}/api/v1/performance-tests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_performance_test(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/performance-tests/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_cutover_events(params: CutoverEventListParams = {}): Promise<CutoverEventListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/cutover-events?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_cutover_event(data: CutoverEventCreate): Promise<CutoverEventResponse> {
  const res = await fetch(`${BASE}/api/v1/cutover-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_cutover_event(id: string): Promise<CutoverEventResponse> {
  const res = await fetch(`${BASE}/api/v1/cutover-events/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_cutover_event(id: string, data: CutoverEventUpdate): Promise<CutoverEventResponse> {
  const res = await fetch(`${BASE}/api/v1/cutover-events/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_cutover_event(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/cutover-events/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function start_cutover_event(id: string): Promise<CutoverEventResponse> {
  const res = await fetch(`${BASE}/api/v1/cutover-events/${id}/start`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function rollback_cutover_event(id: string, data: RollbackRequest): Promise<CutoverEventResponse> {
  const res = await fetch(`${BASE}/api/v1/cutover-events/${id}/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}