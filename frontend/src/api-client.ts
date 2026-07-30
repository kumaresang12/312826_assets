import type {
  CalculationResponse,
  CalculationListResponse,
  CalculationListParams,
  BasicCalculationRequest,
  ScientificCalculationRequest,
  LoanCalculationRequest,
  CompoundInterestRequest,
  RoiCalculationRequest,
  MemoryResponse,
  MemoryUpdateRequest,
  SettingsResponse,
  SettingsUpdate
} from './types';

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

export async function get_calculation(calculation_id: string): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/${calculation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_calculation(calculation_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations/${calculation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function clear_all_calculations(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/calculations`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function perform_basic_calculation(data: BasicCalculationRequest): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/basic`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function perform_scientific_calculation(data: ScientificCalculationRequest): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/scientific`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function calculate_loan_payment(data: LoanCalculationRequest): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/financial/loan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function calculate_compound_interest(data: CompoundInterestRequest): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/financial/compound-interest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function calculate_roi(data: RoiCalculationRequest): Promise<CalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/financial/roi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_memory(): Promise<MemoryResponse> {
  const res = await fetch(`${BASE}/api/v1/memory`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_memory(data: MemoryUpdateRequest): Promise<MemoryResponse> {
  const res = await fetch(`${BASE}/api/v1/memory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clear_memory(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/memory`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_settings(): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_settings(data: SettingsUpdate): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}