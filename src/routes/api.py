from datetime import datetime
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    CurrencyResponse,
    CurrencyListResponse,
    ExchangeRatesResponse,
    RefreshRatesRequest,
    RateHistoryListResponse,
    ConversionCreateRequest,
    ConversionResponse,
    ConversionListResponse,
    SettingsResponse,
    SettingsUpdateRequest,
    FavoritePairCreateRequest,
    FavoritePairResponse,
    FavoritePairListResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health")
def get_health():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Currency endpoints
@router.get("/currencies", response_model=CurrencyListResponse)
def get_currencies(
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_currencies(store, is_active=is_active, search=search)


@router.get("/currencies/{currency_id}", response_model=CurrencyResponse)
def get_currency(
    currency_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_currency(store, currency_id)
    if not result:
        raise HTTPException(status_code=404, detail="Currency not found")
    return result


# Exchange Rate endpoints
@router.get("/exchange-rates", response_model=ExchangeRatesResponse)
def get_exchange_rates(
    base_currency: Optional[str] = Query(default=None, max_length=3),
    target_currencies: Optional[str] = Query(default=None, max_length=500),
    store: dict[str, Any] = Depends(get_store),
):
    targets = None
    if target_currencies:
        targets = [t.strip().upper() for t in target_currencies.split(",") if t.strip()]
    result = core.get_exchange_rates(store, base_currency=base_currency, target_currencies=targets)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/exchange-rates/refresh", response_model=ExchangeRatesResponse, status_code=201)
def refresh_exchange_rates(
    body: Optional[RefreshRatesRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    if body is None:
        body = RefreshRatesRequest()
    result = core.refresh_exchange_rates(store, body)
    if "error" in result:
        if result.get("status_code") == 429:
            raise HTTPException(status_code=429, detail=result["error"])
        elif result.get("status_code") == 500:
            raise HTTPException(status_code=500, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/exchange-rates/history", response_model=RateHistoryListResponse)
def get_exchange_rate_history(
    base_currency: str = Query(..., max_length=3),
    target_currency: str = Query(..., max_length=3),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_exchange_rate_history(
        store,
        base_currency=base_currency.upper(),
        target_currency=target_currency.upper(),
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size,
    )
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Conversion endpoints
@router.get("/conversions", response_model=ConversionListResponse)
def get_conversions(
    from_currency: Optional[str] = Query(default=None, max_length=3),
    to_currency: Optional[str] = Query(default=None, max_length=3),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_conversions(
        store,
        from_currency=from_currency.upper() if from_currency else None,
        to_currency=to_currency.upper() if to_currency else None,
        from_date=from_date,
        to_date=to_date,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/conversions", response_model=ConversionResponse, status_code=201)
def create_conversion(
    body: ConversionCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_conversion(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/conversions/{conversion_id}", response_model=ConversionResponse)
def get_conversion(
    conversion_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_conversion(store, conversion_id)
    if not result:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return result


@router.delete("/conversions/{conversion_id}", status_code=204)
def delete_conversion(
    conversion_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_conversion(store, conversion_id)
    if not success:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return None


# Settings endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(
    body: SettingsUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_settings(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Favorite Pair endpoints
@router.get("/favorite-pairs", response_model=FavoritePairListResponse)
def get_favorite_pairs(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorite_pairs(store)


@router.post("/favorite-pairs", response_model=FavoritePairResponse, status_code=201)
def create_favorite_pair(
    body: FavoritePairCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_favorite_pair(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/favorite-pairs/{pair_id}", status_code=204)
def delete_favorite_pair(
    pair_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_favorite_pair(store, pair_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite pair not found")
    return None