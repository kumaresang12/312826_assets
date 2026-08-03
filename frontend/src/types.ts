export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR', 'MXN', 'BRL', 'SGD', 'HKD', 'NZD', 'SEK', 'NOK', 'DKK', 'ZAR', 'KRW', 'AED'] as const;
export type Currency = typeof CURRENCY_OPTIONS[number];

export interface ExchangeRateResponse {
  base: Currency;
  rates: Record<string, number>;
  last_updated: string;
}

export interface ConversionRequest {
  amount: number;
  from_currency: Currency;
  to_currency: Currency;
}

export interface ConversionResponse {
  amount: number;
  from_currency: Currency;
  to_currency: Currency;
  converted_amount: number;
  exchange_rate: number;
  converted_at: string;
}

export interface FavoriteRequest {
  from_currency: Currency;
  to_currency: Currency;
  nickname?: string;
}

export interface FavoriteResponse {
  id: string;
  from_currency: Currency;
  to_currency: Currency;
  nickname: string | null;
  created_at: string;
}

export interface ConversionHistoryRequest {
  amount: number;
  from_currency: Currency;
  to_currency: Currency;
  converted_amount: number;
  exchange_rate: number;
}

export interface ConversionHistoryResponse {
  id: string;
  amount: number;
  from_currency: Currency;
  to_currency: Currency;
  converted_amount: number;
  exchange_rate: number;
  created_at: string;
}

export interface ConversionHistoryListParams {
  from_currency?: Currency;
  to_currency?: Currency;
  page?: number;
  page_size?: number;
}

export interface ConversionHistoryListResponse {
  items: ConversionHistoryResponse[];
  total: number;
  page: number;
  page_size: number;
  has_next: boolean;
}

export interface ExchangeRateParams {
  base_currency?: Currency;
  target_currencies?: Currency[];
}