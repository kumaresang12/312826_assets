export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  ConversionResult, 
  ConvertCurrencyInput, 
  ExchangeRates, 
  ExchangeRatesParams,
  RateProvider, 
  UpdateRateProviderInput,
  ConversionHistoryResponse, 
  ConversionHistoryParams,
  ConversionRecord, 
  CreateConversionRecordInput 
} from './types';

export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function convert_currency(input: ConvertCurrencyInput): Promise<ConversionResult> {
  const res = await fetch(`${BASE}/api/v1/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_exchange_rates(params: ExchangeRatesParams = {}): Promise<ExchangeRates> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/rates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_rate_providers(): Promise<RateProvider[]> {
  const res = await fetch(`${BASE}/api/v1/rates/providers`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_rate_provider(provider_id: string): Promise<RateProvider> {
  const res = await fetch(`${BASE}/api/v1/rates/providers/${provider_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_rate_provider(provider_id: string, input: UpdateRateProviderInput): Promise<RateProvider> {
  const res = await fetch(`${BASE}/api/v1/rates/providers/${provider_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_conversion_history(params: ConversionHistoryParams = {}): Promise<ConversionHistoryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/conversions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_conversion_record(input: CreateConversionRecordInput): Promise<ConversionRecord> {
  const res = await fetch(`${BASE}/api/v1/conversions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}