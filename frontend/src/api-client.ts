import type { TimezoneListResponse, TimezoneDetailResponse, ConversionResponse, ConversionListResponse, FavoriteResponse, FavoriteListResponse, CreateConversionInput, CreateFavoriteInput, UpdateFavoriteInput, TimezoneListParams, ConversionListParams } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_timezones(params: TimezoneListParams = {}): Promise<TimezoneListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/timezones?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_timezone(timezone_id: string, reference_date?: string): Promise<TimezoneDetailResponse> {
  const encoded = encodeURIComponent(timezone_id);
  const q = reference_date ? `?reference_date=${reference_date}` : '';
  const res = await fetch(`${API_BASE}/api/v1/timezones/${encoded}${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_conversion(data: CreateConversionInput): Promise<ConversionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_conversions(params: ConversionListParams): Promise<ConversionListResponse> {
  const q = new URLSearchParams();
  q.set('session_id', params.session_id);
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.page_size !== undefined) q.set('page_size', String(params.page_size));
  const res = await fetch(`${API_BASE}/api/v1/conversions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_conversion(conversion_id: string): Promise<ConversionResponse> {
  const res = await fetch(`${API_BASE}/api/v1/conversions/${conversion_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_conversion(conversion_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/conversions/${conversion_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function clear_conversions(session_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/conversions/clear?session_id=${session_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_favorites(session_id: string): Promise<FavoriteListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/favorites?session_id=${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_favorite(data: CreateFavoriteInput): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorite(favorite_id: string): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/api/v1/favorites/${favorite_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_favorite(favorite_id: string, data: UpdateFavoriteInput): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/api/v1/favorites/${favorite_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}