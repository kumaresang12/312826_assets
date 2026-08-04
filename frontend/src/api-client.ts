import type { CalculationRequest, CalculationResponse, CalculationListParams, CalculationListResponse, PreferencesRequest, PreferencesResponse, StatsResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_calculations(params: CalculationListParams = {}): Promise<CalculationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/calculations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_calculation(data: CalculationRequest): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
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
  const res = await fetch(`${BASE}/api/v1/calculations/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function clear_calculations(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations/clear`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_preferences(): Promise<PreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/preferences`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_preferences(data: PreferencesRequest): Promise<PreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_calculation_stats(period: 'today' | 'week' | 'month' | 'year' | 'all' = 'all'): Promise<StatsResponse> {
  const res = await fetch(`${BASE}/api/v1/stats?period=${period}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}