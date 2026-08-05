export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ConversionResult {
  amount: number;
  from_currency: string;
  to_currency: string;
  rate: number;
  converted_amount: number;
  timestamp: string;
  provider: string;
}

export interface ExchangeRates {
  base_currency: string;
  rates: Record<string, number>;
  timestamp: string;
  provider: string;
}

export interface RateProvider {
  id: string;
  name: string;
  type: 'static' | 'periodic' | 'live';
  is_active: boolean;
  status: 'healthy' | 'degraded' | 'unhealthy';
  config: Record<string, unknown>;
  last_updated: string;
  error_message: string | null;
}

export interface ConversionRecord {
  id: string;
  amount: number;
  from_currency: string;
  to_currency: string;
  rate: number;
  converted_amount: number;
  created_at: string;
}

export interface ConversionHistoryResponse {
  items: ConversionRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface ConvertCurrencyInput {
  amount: number;
  from_currency: Currency;
  to_currency: Currency;
}

export interface CreateConversionRecordInput {
  amount: number;
  from_currency: Currency;
  to_currency: Currency;
  rate: number;
  converted_amount: number;
}

export interface UpdateRateProviderInput {
  is_active?: boolean;
  config?: Record<string, unknown>;
}

export interface ConversionHistoryParams {
  from_currency?: Currency;
  to_currency?: Currency;
  page?: number;
  page_size?: number;
}

export interface ExchangeRatesParams {
  base_currency?: Currency;
}

export const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY', 'INR'] as const;
export type Currency = typeof CURRENCY_OPTIONS[number];

export const PROVIDER_TYPE_OPTIONS = ['static', 'periodic', 'live'] as const;
export type ProviderType = typeof PROVIDER_TYPE_OPTIONS[number];

export const PROVIDER_STATUS_OPTIONS = ['healthy', 'degraded', 'unhealthy'] as const;
export type ProviderStatus = typeof PROVIDER_STATUS_OPTIONS[number];