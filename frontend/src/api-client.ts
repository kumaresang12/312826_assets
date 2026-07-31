import type {
  CalculationCreate,
  CalculationResponse,
  CalculationListParams,
  CalculationListResponse,
  MemoryCreate,
  MemoryUpdate,
  MemoryResponse,
  MemoryListParams,
  MemoryListResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_calculations(params: CalculationListParams = {}): Promise<CalculationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/calculations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_calculation(data: CalculationCreate): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_calculation(id: string): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_calculation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function clear_calculations(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_memories(params: MemoryListParams = {}): Promise<MemoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/memories?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_memory(data: MemoryCreate): Promise<MemoryResponse> {
  const res = await fetch(`${BASE}/api/v1/memories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_memory(id: string): Promise<MemoryResponse> {
  const res = await fetch(`${BASE}/api/v1/memories/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_memory(id: string, data: MemoryUpdate): Promise<MemoryResponse> {
  const res = await fetch(`${BASE}/api/v1/memories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_memory(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/memories/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function clear_memories(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/memories`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}