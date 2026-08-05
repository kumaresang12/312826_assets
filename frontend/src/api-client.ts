import type { Currency, ConversionRequest, ConversionResponse, Conversion, ConversionList, ConversionListParams, ExchangeRateList, ExchangeRateParams, CurrencyParams } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_currencies(params: CurrencyParams = {}): Promise<Currency[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/currencies?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function convert_currency(request: ConversionRequest): Promise<ConversionResponse> {
  const res = await fetch(`${BASE}/api/v1/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversions(params: ConversionListParams = {}): Promise<ConversionList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/conversions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversion(id: string): Promise<Conversion> {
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

export async function get_exchange_rates(params: ExchangeRateParams = {}): Promise<ExchangeRateList> {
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