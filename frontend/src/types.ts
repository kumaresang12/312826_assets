/** Currency types */
export type Currency = 'AUD' | 'INR';

/** Rate source type */
export type RateSource = 'live' | 'cached';

/** Exchange rate data from API */
export interface RateData {
  rate: number;
  baseCurrency: 'AUD';
  targetCurrency: 'INR';
  lastUpdated: string;
  source: RateSource;
}

/** Response from GET /api/rate */
export interface RateResponse {
  success: boolean;
  data: RateData;
}

/** Conversion data from API */
export interface ConvertData {
  originalAmount: number;
  convertedAmount: number;
  rate: number;
  from: Currency;
  to: Currency;
  timestamp: string;
}

/** Response from POST /api/convert */
export interface ConvertResponse {
  success: boolean;
  data: ConvertData;
}

/** Request body for POST /api/convert */
export interface ConvertRequest {
  amount: number;
  from: Currency;
  to: Currency;
}

/** Conversion direction */
export type ConversionDirection = 'AUD_TO_INR' | 'INR_TO_AUD';

/** Local storage schema */
export interface PersistedData {
  lastAmount: string;
  lastDirection: ConversionDirection;
  cachedRate: {
    rate: number;
    timestamp: string;
  } | null;
}

/** Conversion state for the UI */
export interface ConversionState {
  amount: string;
  fromCurrency: Currency;
  toCurrency: Currency;
  convertedAmount: number | null;
  rate: number | null;
  lastUpdated: Date | null;
  isLoading: boolean;
  isOffline: boolean;
  error: string | null;
  rateSource: RateSource | null;
}
