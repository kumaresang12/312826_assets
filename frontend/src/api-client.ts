import type { ExchangeRateResponse, ExchangeRateParams, ConversionRequest, ConversionResponse, FavoriteRequest, FavoriteResponse, ConversionHistoryRequest, ConversionHistoryResponse, ConversionHistoryListParams, ConversionHistoryListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_exchange_rates(params: ExchangeRateParams = {}): Promise<ExchangeRateResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/exchange-rates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function convert_currency(request: ConversionRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorites(): Promise<FavoriteResponse[]> {
  const res = await fetch(`${BASE}/api/v1/favorites`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_favorite(request: FavoriteRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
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

export async function get_conversion_history(params: ConversionHistoryListParams = {}): Promise<ConversionHistoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/history?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_conversion_history(request: ConversionHistoryRequest): Promise<ConversionHistoryResponse> {
  const res = await fetch(`${BASE}/api/v1/history`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_conversion_history(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/history/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}