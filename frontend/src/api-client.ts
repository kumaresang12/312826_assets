import type { CalculationCreate, CalculationResponse, CalculationListParams, CalculationListResponse, CalculationStatistics, MemoryResponse, MemoryUpdate } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function clear_calculations(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function get_calculation_statistics(): Promise<CalculationStatistics> {
  const res = await fetch(`${BASE}/api/v1/calculations/statistics`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_memory(): Promise<MemoryResponse> {
  const res = await fetch(`${BASE}/api/v1/memory`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_memory(data: MemoryUpdate): Promise<MemoryResponse> {
  const res = await fetch(`${BASE}/api/v1/memory`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function clear_memory(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/memory`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}