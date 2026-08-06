import type {
  AgeCalculationRequest,
  AgeCalculationResponse,
  AnniversaryCalculationRequest,
  AnniversaryCalculationResponse,
  ElapsedTimeCalculationRequest,
  ElapsedTimeCalculationResponse,
  CalculationHistoryCreateRequest,
  CalculationHistoryResponse,
  CalculationHistoryListResponse,
  CalculationHistoryListParams,
  SavedDateCreateRequest,
  SavedDateUpdateRequest,
  SavedDateResponse,
  SavedDateListResponse,
  SavedDateListParams,
  ShareLinkCreateRequest,
  ShareLinkResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function calculate_age(data: AgeCalculationRequest): Promise<AgeCalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/age`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function calculate_anniversary(data: AnniversaryCalculationRequest): Promise<AnniversaryCalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/anniversary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function calculate_elapsed_time(data: ElapsedTimeCalculationRequest): Promise<ElapsedTimeCalculationResponse> {
  const res = await fetch(`${BASE}/api/v1/calculations/elapsed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_calculation_history(params: CalculationHistoryListParams = {}): Promise<CalculationHistoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/history?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_calculation_history(data: CalculationHistoryCreateRequest): Promise<CalculationHistoryResponse> {
  const res = await fetch(`${BASE}/api/v1/history`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_calculation_history(id: string): Promise<CalculationHistoryResponse> {
  const res = await fetch(`${BASE}/api/v1/history/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_calculation_history(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/history/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function clear_calculation_history(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/history`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_saved_dates(params: SavedDateListParams = {}): Promise<SavedDateListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/saved-dates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_saved_date(data: SavedDateCreateRequest): Promise<SavedDateResponse> {
  const res = await fetch(`${BASE}/api/v1/saved-dates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_saved_date(id: string): Promise<SavedDateResponse> {
  const res = await fetch(`${BASE}/api/v1/saved-dates/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_saved_date(id: string, data: SavedDateUpdateRequest): Promise<SavedDateResponse> {
  const res = await fetch(`${BASE}/api/v1/saved-dates/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_saved_date(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/saved-dates/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function create_share_link(data: ShareLinkCreateRequest): Promise<ShareLinkResponse> {
  const res = await fetch(`${BASE}/api/v1/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_share_link(code: string): Promise<ShareLinkResponse> {
  const res = await fetch(`${BASE}/api/v1/share/${code}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}