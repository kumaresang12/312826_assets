"""API route handlers."""
from datetime import datetime
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ConversionRequest,
    ConversionResponse,
    ConversionHistoryResponse,
    ConversionListResponse,
    CurrencyResponse,
    ExchangeRatesResponse,
    FavoritePairCreate,
    FavoritePairUpdate,
    FavoritePairResponse,
    HealthResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def get_health(store: dict[str, Any] = Depends(get_store)):
    return HealthResponse(status="healthy", timestamp=datetime.utcnow())


@router.get("/exchange-rates", response_model=ExchangeRatesResponse)
def get_exchange_rates(
    base_currency: Optional[str] = Query(default="USD", max_length=3),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_exchange_rates(store, base_currency.upper() if base_currency else "USD")
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid base currency")
    return result


@router.get("/currencies", response_model=list[CurrencyResponse])
def get_currencies(store: dict[str, Any] = Depends(get_store)):
    return core.get_currencies(store)


@router.post("/convert", response_model=ConversionResponse)
def convert_currency(
    body: ConversionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.convert_currency(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid currency code")
    return result


@router.get("/conversions", response_model=ConversionListResponse)
def get_conversions(
    source_currency: Optional[str] = Query(default=None, max_length=3),
    target_currency: Optional[str] = Query(default=None, max_length=3),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_conversions(
        store,
        source_currency=source_currency.upper() if source_currency else None,
        target_currency=target_currency.upper() if target_currency else None,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/conversions/{id}", response_model=ConversionHistoryResponse)
def get_conversion(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_conversion(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return result


@router.delete("/conversions/{id}", status_code=204)
def delete_conversion(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_conversion(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return None


@router.get("/favorite-pairs", response_model=list[FavoritePairResponse])
def get_favorite_pairs(store: dict[str, Any] = Depends(get_store)):
    return core.get_favorite_pairs(store)


@router.post("/favorite-pairs", response_model=FavoritePairResponse, status_code=201)
def create_favorite_pair(
    body: FavoritePairCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_favorite_pair(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid currency code or duplicate pair")
    return result


@router.get("/favorite-pairs/{id}", response_model=FavoritePairResponse)
def get_favorite_pair(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_favorite_pair(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Favorite pair not found")
    return result


@router.put("/favorite-pairs/{id}", response_model=FavoritePairResponse)
def update_favorite_pair(
    id: str,
    body: FavoritePairUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_favorite_pair(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Favorite pair not found")
    return result


@router.delete("/favorite-pairs/{id}", status_code=204)
def delete_favorite_pair(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_favorite_pair(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Favorite pair not found")
    return None