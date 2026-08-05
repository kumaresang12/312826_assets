export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  flag_url: string | null;
}

export interface ConversionRequest {
  amount: number;
  from_currency: string;
  to_currency: string;
}

export interface ConversionResponse {
  id: string;
  amount: number;
  from_currency: string;
  to_currency: string;
  converted_amount: number;
  exchange_rate: number;
  created_at: string;
}

export interface Conversion {
  id: string;
  amount: number;
  from_currency: string;
  to_currency: string;
  converted_amount: number;
  exchange_rate: number;
  created_at: string;
}

export interface ConversionList {
  items: Conversion[];
  total: number;
  page: number;
  page_size: number;
}

export interface ConversionListParams {
  from_currency?: string;
  to_currency?: string;
  page?: number;
  page_size?: number;
}

export interface ExchangeRate {
  from_currency: string;
  to_currency: string;
  rate: number;
  updated_at: string;
}

export interface ExchangeRateList {
  base_currency: string;
  rates: ExchangeRate[];
  updated_at: string;
}

export interface ExchangeRateParams {
  base_currency?: string;
  target_currencies?: string[];
}

export interface CurrencyParams {
  search?: string;
}