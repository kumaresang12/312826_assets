from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any
from src.database import get_store
from src.schemas import (
    TickerSearchResponse, StockQuote, WatchlistResponse, 
    WatchlistItem, AddWatchlistRequest, MarketStatus, HealthCheck
)
from src.services import core
from datetime import datetime

router = APIRouter()

@router.get("/search", response_model=TickerSearchResponse)
def search_tickers(
    q: str = Query(min_length=1, max_length=5),
    limit: int = Query(default=10, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store)
):
    try:
        return core.search_tickers(store, q, limit)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=429, detail="Rate limit exceeded or service unavailable")

@router.get("/quote/{ticker}", response_model=StockQuote)
def get_stock_quote(
    ticker: str,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate ticker format
    if not ticker.upper().isalpha() or len(ticker) > 5:
        raise HTTPException(status_code=400, detail="Invalid ticker format")
    
    try:
        quote = core.get_stock_quote(store, ticker.upper())
        if not quote:
            raise HTTPException(status_code=404, detail="Ticker not found")
        return quote
    except HTTPException:
        raise
    except Exception as e:
        if "not found" in str(e).lower():
            raise HTTPException(status_code=404, detail="Ticker not found")
        elif "rate limit" in str(e).lower():
            raise HTTPException(status_code=429, detail="Rate limit exceeded")
        else:
            raise HTTPException(status_code=503, detail="Service temporarily unavailable")

@router.get("/watchlist", response_model=WatchlistResponse)
def get_watchlist(store: dict[str, Any] = Depends(get_store)):
    return core.get_watchlist(store)

@router.post("/watchlist", response_model=WatchlistItem, status_code=201)
def add_to_watchlist(
    body: AddWatchlistRequest,
    store: dict[str, Any] = Depends(get_store)
):
    try:
        return core.add_to_watchlist(store, body.ticker.upper())
    except ValueError as e:
        if "already exists" in str(e):
            raise HTTPException(status_code=400, detail="Ticker already in watchlist")
        elif "not found" in str(e):
            raise HTTPException(status_code=404, detail="Ticker not found")
        else:
            raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=422, detail="Unable to add ticker to watchlist")

@router.delete("/watchlist/{ticker}", status_code=204)
def remove_from_watchlist(
    ticker: str,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate ticker format
    if not ticker.upper().isalpha() or len(ticker) > 5:
        raise HTTPException(status_code=400, detail="Invalid ticker format")
    
    success = core.remove_from_watchlist(store, ticker.upper())
    if not success:
        raise HTTPException(status_code=404, detail="Ticker not found in watchlist")

@router.get("/market-status", response_model=MarketStatus)
def get_market_status(store: dict[str, Any] = Depends(get_store)):
    return core.get_market_status(store)

@router.get("/health", response_model=HealthCheck)
def health_check():
    return HealthCheck(
        status="healthy",
        timestamp=datetime.utcnow()
    )