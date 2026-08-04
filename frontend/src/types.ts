export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TickerSearchResponse {
  results: TickerSearchResult[];
  total: number;
}

export interface TickerSearchResult {
  symbol: string;
  name: string;
  exchange: 'NYSE' | 'NASDAQ';
  sector: string | null;
}

export const EXCHANGE_OPTIONS = ['NYSE', 'NASDAQ'] as const;
export type Exchange = typeof EXCHANGE_OPTIONS[number];

export interface StockQuote {
  symbol: string;
  name: string;
  current_price: number;
  change: number;
  change_percent: number;
  market_cap: number | null;
  pe_ratio: number | null;
  week_52_high: number | null;
  week_52_low: number | null;
  volume: number;
  last_updated: string;
}

export interface WatchlistResponse {
  items: WatchlistItem[];
  total: number;
}

export interface WatchlistItem {
  id: string;
  ticker: string;
  added_at: string;
  quote: StockQuote;
}

export interface AddWatchlistRequest {
  ticker: string;
}

export interface MarketStatus {
  is_open: boolean;
  current_time: string;
  market_state: 'OPEN' | 'CLOSED' | 'PRE_MARKET' | 'AFTER_HOURS';
  next_open: string | null;
  next_close: string | null;
}

export const MARKET_STATE_OPTIONS = ['OPEN', 'CLOSED', 'PRE_MARKET', 'AFTER_HOURS'] as const;
export type MarketState = typeof MARKET_STATE_OPTIONS[number];

export interface HealthCheck {
  status: 'healthy';
  timestamp?: string;
}