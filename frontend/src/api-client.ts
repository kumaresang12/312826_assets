import type { HealthResponse, CalculationListParams, CalculationListResponse, CalculationRequest, CalculationResponse, StatsResponse, FormulaListParams, FormulaListResponse, FormulaRequest, FormulaResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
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
  const res = await fetch(`${BASE}/api/v1/calculations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_calculation_stats(): Promise<StatsResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_formulas(params: FormulaListParams = {}): Promise<FormulaListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/formulas?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_formula(data: FormulaRequest): Promise<FormulaResponse> {
  const res = await fetch(`${BASE}/api/v1/formulas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_formula(id: string): Promise<FormulaResponse> {
  const res = await fetch(`${BASE}/api/v1/formulas/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_formula(id: string, data: FormulaRequest): Promise<FormulaResponse> {
  const res = await fetch(`${BASE}/api/v1/formulas/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_formula(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/formulas/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}