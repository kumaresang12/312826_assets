from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import datetime

from src.database import get_store
from src.schemas import (
    HealthResponse,
    ConversionCreate, ConversionResponse, ConversionHistoryResponse,
    FavoritePairCreate, FavoritePairResponse,
    Currency, ExchangeRatesResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow()
    }

@router.post("/convert", response_model=ConversionResponse, status_code=201)
def convert_currency(
    body: ConversionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.convert_currency(store, body)

@router.get("/conversions", response_model=ConversionHistoryResponse)
def get_conversions(
    from_currency: Optional[str] = Query(default=None, min_length=3, max_length=3),
    to_currency: Optional[str] = Query(default=None, min_length=3, max_length=3),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at", regex="^(created_at|amount|converted_amount)$"),
    order: str = Query(default="desc", regex="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_conversions(
        store, from_currency, to_currency, date_from, date_to,
        sort_by, order, page, page_size
    )
    return {
        "items": result["items"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.delete("/conversions/{id}", status_code=204)
def delete_conversion(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_conversion(store, id):
        raise HTTPException(status_code=404, detail="Conversion not found")

@router.get("/rates", response_model=ExchangeRatesResponse)
def get_exchange_rates(
    base_currency: str = Query(default="USD", min_length=3, max_length=3),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_exchange_rates(store, base_currency)

@router.get("/currencies", response_model=List[Currency])
def get_currencies(store: dict[str, Any] = Depends(get_store)):
    return core.get_currencies(store)

@router.get("/favorites", response_model=List[FavoritePairResponse])
def get_favorites(store: dict[str, Any] = Depends(get_store)):
    return core.get_favorites(store)

@router.post("/favorites", response_model=FavoritePairResponse, status_code=201)
def create_favorite(
    body: FavoritePairCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_favorite(store, body)

@router.delete("/favorites/{id}", status_code=204)
def delete_favorite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_favorite(store, id):
        raise HTTPException(status_code=404, detail="Favorite not found")