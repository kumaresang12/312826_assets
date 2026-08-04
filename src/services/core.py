import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Dict
from src.schemas import (
    TickerSearchResponse, TickerSearchResult, StockQuote, 
    WatchlistResponse, WatchlistItem, MarketStatus
)
from src.database import get_store

_COLLECTION = "watchlist_items"

# Mock stock data and cache
_mock_tickers: Dict[str, Dict[str, Any]] = {
    "AAPL": {
        "symbol": "AAPL",
        "name": "Apple Inc.",
        "exchange": "NASDAQ",
        "sector": "Technology",
        "current_price": 175.43,
        "change": 2.15,
        "change_percent": 1.24,
        "market_cap": 2800000000000,
        "pe_ratio": 28.5,
        "week_52_high": 198.23,
        "week_52_low": 124.17,
        "volume": 45230000
    },
    "MSFT": {
        "symbol": "MSFT", 
        "name": "Microsoft Corporation",
        "exchange": "NASDAQ",
        "sector": "Technology",
        "current_price": 378.85,
        "change": -1.42,
        "change_percent": -0.37,
        "market_cap": 2810000000000,
        "pe_ratio": 32.1,
        "week_52_high": 384.30,
        "week_52_low": 213.43,
        "volume": 22140000
    },
    "GOOGL": {
        "symbol": "GOOGL",
        "name": "Alphabet Inc. Class A",
        "exchange": "NASDAQ", 
        "sector": "Technology",
        "current_price": 140.93,
        "change": 0.85,
        "change_percent": 0.61,
        "market_cap": 1780000000000,
        "pe_ratio": 25.8,
        "week_52_high": 151.55,
        "week_52_low": 83.34,
        "volume": 28560000
    },
    "TSLA": {
        "symbol": "TSLA",
        "name": "Tesla, Inc.",
        "exchange": "NASDAQ",
        "sector": "Consumer Cyclical",
        "current_price": 248.42,
        "change": 12.35,
        "change_percent": 5.23,
        "market_cap": 787000000000,
        "pe_ratio": 72.4,
        "week_52_high": 299.29,
        "week_52_low": 138.80,
        "volume": 87420000
    },
    "NVDA": {
        "symbol": "NVDA",
        "name": "NVIDIA Corporation",
        "exchange": "NASDAQ",
        "sector": "Technology",
        "current_price": 875.28,
        "change": 15.73,
        "change_percent": 1.83,
        "market_cap": 2160000000000,
        "pe_ratio": 65.2,
        "week_52_high": 974.00,
        "week_52_low": 180.96,
        "volume": 41280000
    },
    "JPM": {
        "symbol": "JPM",
        "name": "JPMorgan Chase & Co.",
        "exchange": "NYSE",
        "sector": "Financial Services",
        "current_price": 165.89,
        "change": -0.47,
        "change_percent": -0.28,
        "market_cap": 486000000000,
        "pe_ratio": 12.1,
        "week_52_high": 169.81,
        "week_52_low": 135.19,
        "volume": 8420000
    },
    "V": {
        "symbol": "V",
        "name": "Visa Inc.",
        "exchange": "NYSE",
        "sector": "Financial Services",
        "current_price": 259.47,
        "change": 1.83,
        "change_percent": 0.71,
        "market_cap": 541000000000,
        "pe_ratio": 31.7,
        "week_52_high": 261.49,
        "week_52_low": 194.16,
        "volume": 4280000
    },
    "JNJ": {
        "symbol": "JNJ",
        "name": "Johnson & Johnson",
        "exchange": "NYSE",
        "sector": "Healthcare",
        "current_price": 158.91,
        "change": 0.42,
        "change_percent": 0.26,
        "market_cap": 413000000000,
        "pe_ratio": 15.4,
        "week_52_high": 169.94,
        "week_52_low": 143.13,
        "volume": 5340000
    },
    "WMT": {
        "symbol": "WMT",
        "name": "Walmart Inc.",
        "exchange": "NYSE",
        "sector": "Consumer Defensive",
        "current_price": 166.84,
        "change": -0.29,
        "change_percent": -0.17,
        "market_cap": 540000000000,
        "pe_ratio": 27.3,
        "week_52_high": 169.94,
        "week_52_low": 117.27,
        "volume": 6820000
    },
    "PG": {
        "symbol": "PG",
        "name": "The Procter & Gamble Company",
        "exchange": "NYSE",
        "sector": "Consumer Defensive",
        "current_price": 154.28,
        "change": 0.73,
        "change_percent": 0.48,
        "market_cap": 364000000000,
        "pe_ratio": 24.9,
        "week_52_high": 165.35,
        "week_52_low": 129.50,
        "volume": 4180000
    }
}

def search_tickers(store: dict[str, Any], query: str, limit: int = 10) -> TickerSearchResponse:
    """Search for NYSE stock tickers with autocomplete"""
    query_upper = query.upper()
    
    # Filter tickers that match the query
    matching_tickers = []
    for symbol, data in _mock_tickers.items():
        if (query_upper in symbol or 
            query_upper in data["name"].upper() or
            symbol.startswith(query_upper)):
            matching_tickers.append(TickerSearchResult(
                symbol=data["symbol"],
                name=data["name"],
                exchange=data["exchange"],
                sector=data.get("sector")
            ))
    
    # Sort by symbol similarity (exact matches first, then startswith, then contains)
    def sort_key(ticker):
        if ticker.symbol == query_upper:
            return (0, ticker.symbol)
        elif ticker.symbol.startswith(query_upper):
            return (1, ticker.symbol)
        else:
            return (2, ticker.symbol)
    
    matching_tickers.sort(key=sort_key)
    
    # Apply limit
    results = matching_tickers[:limit]
    
    return TickerSearchResponse(
        results=results,
        total=len(results)
    )

def get_stock_quote(store: dict[str, Any], ticker: str) -> Optional[StockQuote]:
    """Fetch real-time stock quote"""
    ticker_data = _mock_tickers.get(ticker.upper())
    if not ticker_data:
        return None
    
    return StockQuote(
        symbol=ticker_data["symbol"],
        name=ticker_data["name"],
        current_price=ticker_data["current_price"],
        change=ticker_data["change"],
        change_percent=ticker_data["change_percent"],
        market_cap=ticker_data.get("market_cap"),
        pe_ratio=ticker_data.get("pe_ratio"),
        week_52_high=ticker_data.get("week_52_high"),
        week_52_low=ticker_data.get("week_52_low"),
        volume=ticker_data["volume"],
        last_updated=datetime.utcnow()
    )

def get_watchlist(store: dict[str, Any]) -> WatchlistResponse:
    """Retrieve all watchlist items with latest quotes"""
    items = []
    
    for item_id, item_data in store[_COLLECTION].items():
        quote = get_stock_quote(store, item_data["ticker"])
        if quote:
            watchlist_item = WatchlistItem(
                id=item_data["id"],
                ticker=item_data["ticker"],
                added_at=item_data["added_at"],
                quote=quote
            )
            items.append(watchlist_item)
    
    return WatchlistResponse(
        items=items,
        total=len(items)
    )

def add_to_watchlist(store: dict[str, Any], ticker: str) -> WatchlistItem:
    """Add a stock ticker to the user's watchlist"""
    # Check if ticker exists
    quote = get_stock_quote(store, ticker)
    if not quote:
        raise ValueError(f"Ticker {ticker} not found")
    
    # Check if already in watchlist
    for item_data in store[_COLLECTION].values():
        if item_data["ticker"] == ticker:
            raise ValueError(f"Ticker {ticker} already exists in watchlist")
    
    # Create new watchlist item
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "ticker": ticker,
        "added_at": now,
    }
    
    store[_COLLECTION][record_id] = record
    
    return WatchlistItem(
        id=record["id"],
        ticker=record["ticker"],
        added_at=record["added_at"],
        quote=quote
    )

def remove_from_watchlist(store: dict[str, Any], ticker: str) -> bool:
    """Remove a stock ticker from the user's watchlist"""
    for item_id, item_data in store[_COLLECTION].items():
        if item_data["ticker"] == ticker:
            del store[_COLLECTION][item_id]
            return True
    return False

def get_market_status(store: dict[str, Any]) -> MarketStatus:
    """Get current market status"""
    now = datetime.utcnow()
    
    # Mock market hours: 9:30 AM - 4:00 PM ET (converted to UTC: 14:30 - 21:00)
    market_open_hour = 14  # 9:30 AM ET in UTC
    market_open_minute = 30
    market_close_hour = 21  # 4:00 PM ET in UTC
    market_close_minute = 0
    
    current_time_et = now - timedelta(hours=5)  # Approximate ET conversion
    weekday = current_time_et.weekday()  # 0 = Monday, 6 = Sunday
    
    is_weekend = weekday >= 5  # Saturday or Sunday
    
    if is_weekend:
        market_state = "CLOSED"
        is_open = False
        # Next open is Monday 9:30 AM ET
        days_until_monday = (7 - weekday) % 7
        if days_until_monday == 0:  # If today is Sunday
            days_until_monday = 1
        next_open = current_time_et.replace(
            hour=9, minute=30, second=0, microsecond=0
        ) + timedelta(days=days_until_monday)
        next_close = None
    else:
        current_hour = current_time_et.hour
        current_minute = current_time_et.minute
        
        # Check if market is open
        market_open_minutes = market_open_hour * 60 + market_open_minute
        market_close_minutes = market_close_hour * 60 + market_close_minute
        current_minutes = current_hour * 60 + current_minute
        
        if market_open_minutes <= current_minutes < market_close_minutes:
            market_state = "OPEN"
            is_open = True
            next_open = None
            next_close = current_time_et.replace(
                hour=16, minute=0, second=0, microsecond=0
            )
        elif current_minutes < market_open_minutes:
            market_state = "PRE_MARKET"
            is_open = False
            next_open = current_time_et.replace(
                hour=9, minute=30, second=0, microsecond=0
            )
            next_close = None
        else:
            market_state = "AFTER_HOURS"
            is_open = False
            # Next open is tomorrow 9:30 AM ET
            next_open = current_time_et.replace(
                hour=9, minute=30, second=0, microsecond=0
            ) + timedelta(days=1)
            next_close = None
    
    return MarketStatus(
        is_open=is_open,
        current_time=now,
        market_state=market_state,
        next_open=next_open + timedelta(hours=5) if next_open else None,  # Convert back to UTC
        next_close=next_close + timedelta(hours=5) if next_close else None  # Convert back to UTC
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_COLLECTION]:
        return  # Already seeded
    
    # Add a few sample watchlist items
    sample_tickers = ["AAPL", "MSFT", "TSLA"]
    
    for ticker in sample_tickers:
        try:
            add_to_watchlist(store, ticker)
        except ValueError:
            # Skip if already exists or ticker not found
            pass