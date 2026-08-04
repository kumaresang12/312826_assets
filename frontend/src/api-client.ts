import type { TickerSearchResponse, StockQuote, WatchlistResponse, WatchlistItem, AddWatchlistRequest, MarketStatus, HealthCheck } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function search_tickers(q: string, limit: number = 10): Promise<TickerSearchResponse> {
  const params = new URLSearchParams();
  params.set('q', q);
  params.set('limit', String(limit));
  
  const res = await fetch(`${BASE}/api/v1/search?${params}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_stock_quote(ticker: string): Promise<StockQuote> {
  const res = await fetch(`${BASE}/api/v1/quote/${ticker}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_watchlist(): Promise<WatchlistResponse> {
  const res = await fetch(`${BASE}/api/v1/watchlist`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_to_watchlist(data: AddWatchlistRequest): Promise<WatchlistItem> {
  const res = await fetch(`${BASE}/api/v1/watchlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_from_watchlist(ticker: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/watchlist/${ticker}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_market_status(): Promise<MarketStatus> {
  const res = await fetch(`${BASE}/api/v1/market-status`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function health_check(): Promise<HealthCheck> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}