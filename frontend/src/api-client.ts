import type {
  CurrencyResponse,
  ExchangeRatesResponse,
  ConversionRequest,
  ConversionResponse,
  ConversionHistoryResponse,
  ConversionListResponse,
  ConversionListParams,
  FavoritePairCreate,
  FavoritePairUpdate,
  FavoritePairResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_exchange_rates(base_currency?: string): Promise<ExchangeRatesResponse> {
  const q = new URLSearchParams();
  if (base_currency) q.set('base_currency', base_currency);
  const res = await fetch(`${BASE}/api/v1/exchange-rates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_currencies(): Promise<CurrencyResponse[]> {
  const res = await fetch(`${BASE}/api/v1/currencies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function convert_currency(data: ConversionRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/convert`, {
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

export async function get_conversion(id: string): Promise<ConversionHistoryResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_conversion(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/conversions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_favorite_pairs(): Promise<FavoritePairResponse[]> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorite_pair(id: string): Promise<FavoritePairResponse> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_favorite_pair(data: FavoritePairCreate): Promise<FavoritePairResponse> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_favorite_pair(id: string, data: FavoritePairUpdate): Promise<FavoritePairResponse> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_favorite_pair(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}