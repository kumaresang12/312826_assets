from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ConversionRequest, ConversionResponse,
    FavoriteRequest, FavoriteResponse,
    CurrencyResponse, ExchangeRatesResponse
)
from src.services import core
from datetime import date

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/currencies", response_model=list[CurrencyResponse])
def get_currencies(
    search: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_currencies(store, search)

@router.get("/rates/latest", response_model=ExchangeRatesResponse)
def get_latest_rates(
    base: str,
    symbols: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_latest_rates(store, base, symbols)

@router.get("/rates/historical", response_model=ExchangeRatesResponse)
def get_historical_rates(
    date: date,
    base: str,
    symbols: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_historical_rates(store, date, base, symbols)

@router.post("/conversions", response_model=ConversionResponse, status_code=201)
def create_conversion(
    body: ConversionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_conversion(store, body)

@router.get("/conversions")
def get_conversions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    from_currency: Optional[str] = None,
    to_currency: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_conversions(store, page, page_size, from_currency, to_currency)

@router.get("/conversions/{id}", response_model=ConversionResponse)
def get_conversion(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    conversion = core.get_conversion(store, id)
    if not conversion:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return conversion

@router.delete("/conversions/{id}", status_code=204)
def delete_conversion(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_conversion(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Conversion not found")

@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    body: FavoriteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_favorite(store, body)

@router.get("/favorites", response_model=list[FavoriteResponse])
def get_favorites(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(store)

@router.get("/favorites/{id}", response_model=FavoriteResponse)
def get_favorite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    favorite = core.get_favorite(store, id)
    if not favorite:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return favorite

@router.put("/favorites/{id}", response_model=FavoriteResponse)
def update_favorite(
    id: str,
    body: FavoriteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    favorite = core.update_favorite(store, id, body)
    if not favorite:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return favorite

@router.delete("/favorites/{id}", status_code=204)
def delete_favorite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_favorite(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")