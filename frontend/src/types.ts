export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface CurrencyResponse {
  id: string;
  code: string;
  name: string;
  symbol: string;
  flag_emoji: string;
  decimal_places: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export const FRESHNESS_STATUS_OPTIONS = ['fresh', 'stale', 'critically_stale'] as const;
export type FreshnessStatus = typeof FRESHNESS_STATUS_OPTIONS[number];
export interface ExchangeRatesResponse {
  base_currency: string;
  rates: Record<string, number>;
  fetched_at: string;
  freshness_status: FreshnessStatus;
  age_hours: number;
  next_refresh_at: string | null;
}
export interface RefreshRatesRequest {
  base_currency?: string;
  force?: boolean;
}
export interface RateHistoryResponse {
  id: string;
  base_currency: string;
  target_currency: string;
  rate: number;
  recorded_at: string;
}
export interface ConversionCreateRequest {
  from_currency: string;
  to_currency: string;
  amount: number;
}
export interface ConversionResponse {
  id: string;
  from_currency: string;
  to_currency: string;
  amount: number;
  converted_amount: number;
  exchange_rate: number;
  rate_freshness_status: FreshnessStatus;
  was_offline: boolean;
  created_at: string;
}
export interface SettingsResponse {
  id: string;
  default_from_currency: string;
  default_to_currency: string;
  cache_expiry_hours: 1 | 4 | 12 | 24;
  auto_refresh_enabled: boolean;
  decimal_display_places: number;
  updated_at: string;
}
export interface SettingsUpdateRequest {
  default_from_currency?: string;
  default_to_currency?: string;
  cache_expiry_hours?: 1 | 4 | 12 | 24;
  auto_refresh_enabled?: boolean;
  decimal_display_places?: number;
}
export interface FavoritePairCreateRequest {
  from_currency: string;
  to_currency: string;
  display_order?: number;
}
export interface FavoritePairResponse {
  id: string;
  from_currency: string;
  to_currency: string;
  display_order: number;
  created_at: string;
}
export interface CurrencyListResponse {
  items: CurrencyResponse[];
  total: number;
}
export interface ConversionListResponse {
  items: ConversionResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface FavoritePairListResponse {
  items: FavoritePairResponse[];
  total: number;
}
export interface RateHistoryListResponse {
  items: RateHistoryResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface CurrencyListParams {
  is_active?: boolean;
  search?: string;
}
export interface ConversionListParams {
  from_currency?: string;
  to_currency?: string;
  from_date?: string;
  to_date?: string;
  sort_by?: 'created_at' | 'amount' | 'converted_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ExchangeRatesParams {
  base_currency?: string;
  target_currencies?: string;
}
export interface RateHistoryParams {
  base_currency: string;
  target_currency: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
}