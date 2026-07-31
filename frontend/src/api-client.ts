import type {
  CurrencyResponse,
  ExchangeRatesResponse,
  ExchangeRateResponse,
  ConversionCreateRequest,
  ConversionCalculateRequest,
  ConversionCalculateResponse,
  ConversionResponse,
  ConversionListResponse,
  ConversionListParams,
  FavoriteCreateRequest,
  FavoriteResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_currencies(): Promise<CurrencyResponse[]> {
  const res = await fetch(`${BASE}/api/v1/currencies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_currency(code: string): Promise<CurrencyResponse> {
  const res = await fetch(`${BASE}/api/v1/currencies/${code}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_exchange_rates(base_currency?: string): Promise<ExchangeRatesResponse> {
  const q = new URLSearchParams();
  if (base_currency) q.set('base_currency', base_currency);
  const res = await fetch(`${BASE}/api/v1/exchange-rates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exchange_rate(source_currency: string, target_currency: string): Promise<ExchangeRateResponse> {
  const res = await fetch(`${BASE}/api/v1/exchange-rates/${source_currency}/${target_currency}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_conversions(params: ConversionListParams = {}): Promise<ConversionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/conversions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_conversion(data: ConversionCreateRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_conversion(id: string): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_conversion(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/conversions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function calculate_conversion(data: ConversionCalculateRequest): Promise<ConversionCalculateResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_favorites(): Promise<FavoriteResponse[]> {
  const res = await fetch(`${BASE}/api/v1/favorites`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_favorite(data: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorite(id: string): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_favorite(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}