import type {
  CurrencyResponse,
  CurrencyListResponse,
  CurrencyListParams,
  ExchangeRatesResponse,
  ExchangeRatesParams,
  RefreshRatesRequest,
  RateHistoryListResponse,
  RateHistoryParams,
  ConversionResponse,
  ConversionListResponse,
  ConversionListParams,
  ConversionCreateRequest,
  SettingsResponse,
  SettingsUpdateRequest,
  FavoritePairResponse,
  FavoritePairListResponse,
  FavoritePairCreateRequest
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_currencies(params: CurrencyListParams = {}): Promise<CurrencyListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/currencies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_currency(currency_id: string): Promise<CurrencyResponse> {
  const res = await fetch(`${BASE}/api/v1/currencies/${currency_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exchange_rates(params: ExchangeRatesParams = {}): Promise<ExchangeRatesResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/exchange-rates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function refresh_exchange_rates(data?: RefreshRatesRequest): Promise<ExchangeRatesResponse> {
  const res = await fetch(`${BASE}/api/v1/exchange-rates/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_exchange_rate_history(params: RateHistoryParams): Promise<RateHistoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/exchange-rates/history?${q}`);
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
export async function create_conversion(data: ConversionCreateRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_conversion(conversion_id: string): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/conversions/${conversion_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_conversion(conversion_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/conversions/${conversion_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_settings(): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_settings(data: SettingsUpdateRequest): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorite_pairs(): Promise<FavoritePairListResponse> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_favorite_pair(data: FavoritePairCreateRequest): Promise<FavoritePairResponse> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_favorite_pair(pair_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorite-pairs/${pair_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}