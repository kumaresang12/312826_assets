export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  CurrencyResponse, 
  ExchangeRatesResponse, 
  ConversionRequest, 
  ConversionResponse, 
  ConversionListResponse, 
  ConversionListParams,
  FavoriteRequest, 
  FavoriteResponse, 
  UpdateFavoriteRequest,
  HealthResponse 
} from './types';

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_currencies(search?: string): Promise<CurrencyResponse[]> {
  const q = new URLSearchParams();
  if (search) q.set('search', search);
  const res = await fetch(`${BASE}/api/v1/currencies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_latest_rates(base: string, symbols?: string): Promise<ExchangeRatesResponse> {
  const q = new URLSearchParams();
  q.set('base', base);
  if (symbols) q.set('symbols', symbols);
  const res = await fetch(`${BASE}/api/v1/rates/latest?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_historical_rates(date: string, base: string, symbols?: string): Promise<ExchangeRatesResponse> {
  const q = new URLSearchParams();
  q.set('date', date);
  q.set('base', base);
  if (symbols) q.set('symbols', symbols);
  const res = await fetch(`${BASE}/api/v1/rates/historical?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_conversion(data: ConversionRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversions(params: ConversionListParams = {}): Promise<ConversionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/conversions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversion(id: string): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_conversion(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/conversions/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function create_favorite(data: FavoriteRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorites(): Promise<FavoriteResponse[]> {
  const res = await fetch(`${BASE}/api/v1/favorites`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorite(id: string): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_favorite(id: string, data: UpdateFavoriteRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_favorite(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}