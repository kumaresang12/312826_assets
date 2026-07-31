export const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'JPY', 'INR'] as const;
export type CurrencyCode = typeof CURRENCY_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'source_amount', 'converted_amount'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface CurrencyResponse {
  code: string;
  name: string;
  symbol: string;
  decimal_places: number;
}
export interface ExchangeRatesResponse {
  base_currency: string;
  rates: Record<string, number>;
  last_updated: string;
}
export interface ExchangeRateResponse {
  source_currency: string;
  target_currency: string;
  rate: number;
  last_updated: string;
}
export interface ConversionCreateRequest {
  source_currency: CurrencyCode;
  target_currency: CurrencyCode;
  source_amount: number;
}
export interface ConversionCalculateRequest {
  source_currency: CurrencyCode;
  target_currency: CurrencyCode;
  source_amount: number;
}
export interface ConversionCalculateResponse {
  source_currency: string;
  target_currency: string;
  source_amount: number;
  converted_amount: number;
  exchange_rate: number;
}
export interface ConversionResponse {
  id: string;
  source_currency: string;
  target_currency: string;
  source_amount: number;
  converted_amount: number;
  exchange_rate: number;
  created_at: string;
}
export interface ConversionListResponse {
  items: ConversionResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ConversionListParams {
  source_currency?: CurrencyCode;
  target_currency?: CurrencyCode;
  date_from?: string;
  date_to?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface FavoriteCreateRequest {
  source_currency: CurrencyCode;
  target_currency: CurrencyCode;
  label?: string;
}
export interface FavoriteResponse {
  id: string;
  source_currency: string;
  target_currency: string;
  label: string | null;
  created_at: string;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}