export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface CurrencyResponse {
  code: string;
  name: string;
  symbol: string;
  flag_emoji?: string;
}
export interface ExchangeRatesResponse {
  base_currency: string;
  rates: Record<string, number>;
  last_updated: string;
  source?: RateSource;
}
export const RATE_SOURCE_OPTIONS = ['api', 'cache', 'stale_cache'] as const;
export type RateSource = typeof RATE_SOURCE_OPTIONS[number];
export interface ConversionRequest {
  source_currency: string;
  target_currency: string;
  amount: number;
  save_to_history?: boolean;
}
export interface ConversionResponse {
  id?: string;
  source_currency: string;
  target_currency: string;
  source_amount: number;
  target_amount: number;
  exchange_rate: number;
  inverse_rate?: number;
  converted_at: string;
  rate_source?: RateSource;
}
export interface ConversionHistoryResponse {
  id: string;
  source_currency: string;
  target_currency: string;
  source_amount: number;
  target_amount: number;
  exchange_rate: number;
  inverse_rate?: number;
  rate_source?: RateSource;
  created_at: string;
}
export interface ConversionListResponse {
  items: ConversionHistoryResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ConversionListParams {
  source_currency?: string;
  target_currency?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'source_amount' | 'target_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface FavoritePairCreate {
  source_currency: string;
  target_currency: string;
  label?: string;
  display_order?: number;
}
export interface FavoritePairUpdate {
  label?: string;
  display_order?: number;
}
export interface FavoritePairResponse {
  id: string;
  source_currency: string;
  target_currency: string;
  label: string | null;
  display_order?: number;
  created_at: string;
  updated_at?: string;
}