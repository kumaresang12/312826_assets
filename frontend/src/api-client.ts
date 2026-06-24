import type {
  WaveResponse, WaveCreate, WaveUpdate, WaveListParams, WaveListResponse,
  BundleResponse, BundleCreate, BundleUpdate, BundleListParams, BundleListResponse,
  ExecutionResponse, ExecutionCreate, ExecutionListParams, ExecutionListResponse,
  DashboardSummary
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_waves(params: WaveListParams = {}): Promise<WaveListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/waves?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_wave(wave_id: string): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_wave(data: WaveCreate): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_wave(wave_id: string, data: WaveUpdate): Promise<WaveResponse> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_wave(wave_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/waves/${wave_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_bundles(params: BundleListParams = {}): Promise<BundleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/bundles?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_bundle(bundle_id: string): Promise<BundleResponse> {
  const res = await fetch(`${BASE}/api/v1/bundles/${bundle_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_bundle(data: BundleCreate): Promise<BundleResponse> {
  const res = await fetch(`${BASE}/api/v1/bundles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_bundle(bundle_id: string, data: BundleUpdate): Promise<BundleResponse> {
  const res = await fetch(`${BASE}/api/v1/bundles/${bundle_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_bundle(bundle_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/bundles/${bundle_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_execution(execution_id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_execution(data: ExecutionCreate): Promise<ExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_execution(execution_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/executions/${execution_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}