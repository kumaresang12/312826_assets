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
}

export interface ExchangeRatesResponse {
  base: string;
  date: string;
  rates: Record<string, number>;
}

export interface ConversionRequest {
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
  created_at: string;
  updated_at: string;
}

export interface ConversionListResponse {
  conversions: ConversionResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ConversionListParams {
  page?: number;
  page_size?: number;
  from_currency?: string;
  to_currency?: string;
}

export interface FavoriteRequest {
  from_currency: string;
  to_currency: string;
  nickname?: string | null;
}

export interface FavoriteResponse {
  id: string;
  from_currency: string;
  to_currency: string;
  nickname: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateFavoriteRequest {
  from_currency: string;
  to_currency: string;
  nickname?: string | null;
}

export interface HealthResponse {
  status: string;
}