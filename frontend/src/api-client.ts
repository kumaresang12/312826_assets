import type { 
  Conversion, 
  CreateConversion, 
  Currency, 
  FavoritePair, 
  CreateFavoritePair, 
  ExchangeRates, 
  ConversionsListParams, 
  ConversionsListResponse,
  HealthCheck 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthCheck> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function convert_currency(data: CreateConversion): Promise<Conversion> {
  const res = await fetch(`${BASE}/api/v1/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversions(params: ConversionsListParams = {}): Promise<ConversionsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/conversions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_conversion(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/conversions/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_exchange_rates(base_currency: string = 'USD'): Promise<ExchangeRates> {
  const q = new URLSearchParams();
  if (base_currency) q.set('base_currency', base_currency);
  const res = await fetch(`${BASE}/api/v1/rates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_currencies(): Promise<Currency[]> {
  const res = await fetch(`${BASE}/api/v1/currencies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorites(): Promise<FavoritePair[]> {
  const res = await fetch(`${BASE}/api/v1/favorites`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_favorite(data: CreateFavoritePair): Promise<FavoritePair> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_favorite(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}