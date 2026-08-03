export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Conversion {
  id: string;
  amount: number;
  from_currency: string;
  to_currency: string;
  converted_amount: number;
  exchange_rate: number;
  rate_timestamp: string;
  created_at: string;
}

export interface CreateConversion {
  amount: number;
  from_currency: string;
  to_currency: string;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  flag_emoji?: string;
}

export interface FavoritePair {
  id: string;
  from_currency: string;
  to_currency: string;
  label?: string;
  created_at: string;
}

export interface CreateFavoritePair {
  from_currency: string;
  to_currency: string;
  label?: string;
}

export interface ExchangeRates {
  base_currency: string;
  rates: Record<string, number>;
  timestamp: string;
  source: 'live' | 'cached' | 'fallback';
}

export interface ConversionsListParams {
  from_currency?: string;
  to_currency?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'amount' | 'converted_amount';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ConversionsListResponse {
  items: Conversion[];
  total: number;
  page: number;
  page_size: number;
}

export interface HealthCheck {
  status: string;
  timestamp: string;
}

export const SORT_BY_OPTIONS = ['created_at', 'amount', 'converted_amount'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const SOURCE_OPTIONS = ['live', 'cached', 'fallback'] as const;
export type Source = typeof SOURCE_OPTIONS[number];