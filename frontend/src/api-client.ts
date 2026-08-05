export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { Calculation, CalculationCreate, CalculationListParams, CalculationListResponse, Constant, ConstantCreate, ConstantUpdate, Settings, SettingsUpdate } from './types';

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

export async function create_calculation(data: CalculationCreate): Promise<Calculation> {
  const res = await fetch(`${BASE}/api/v1/calculations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_calculation(id: string): Promise<Calculation> {
  const res = await fetch(`${BASE}/api/v1/calculations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_calculation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function batch_delete_calculations(calculation_ids: string[]): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations/batch-delete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ calculation_ids })
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_constants(): Promise<Constant[]> {
  const res = await fetch(`${BASE}/api/v1/constants`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_constant(data: ConstantCreate): Promise<Constant> {
  const res = await fetch(`${BASE}/api/v1/constants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_constant(id: string, data: ConstantUpdate): Promise<Constant> {
  const res = await fetch(`${BASE}/api/v1/constants/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_constant(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/constants/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_settings(): Promise<Settings> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_settings(data: SettingsUpdate): Promise<Settings> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}