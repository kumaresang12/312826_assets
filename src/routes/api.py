from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    HealthResponse, ExchangeRateResponse, ConversionRequest, ConversionResponse,
    FavoriteCreate, FavoriteResponse, ConversionHistoryRequest, ConversionHistoryResponse,
    ConversionHistoryList, Currency
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    return {"status": "healthy"}

@router.get("/exchange-rates", response_model=ExchangeRateResponse)
async def get_exchange_rates(
    base_currency: Currency = "USD",
    target_currencies: List[Currency] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_exchange_rates(store, base_currency, target_currencies)

@router.post("/convert", response_model=ConversionResponse)
async def convert_currency(
    body: ConversionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if body.from_currency == body.to_currency:
        raise HTTPException(
            status_code=400,
            detail="Source and target currencies must be different"
        )
    return core.convert_currency(store, body)

@router.get("/favorites", response_model=List[FavoriteResponse])
async def get_favorites(store: dict[str, Any] = Depends(get_store)):
    return core.get_favorites(store)

@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
async def create_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store)
):
    if body.from_currency == body.to_currency:
        raise HTTPException(
            status_code=400,
            detail="Source and target currencies must be different"
        )
    return core.create_favorite(store, body)

@router.delete("/favorites/{id}", status_code=204)
async def delete_favorite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_favorite(store, id):
        raise HTTPException(status_code=404, detail="Favorite not found")

@router.get("/history", response_model=ConversionHistoryList)
async def get_conversion_history(
    from_currency: Optional[Currency] = None,
    to_currency: Optional[Currency] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_conversion_history(
        store, from_currency, to_currency, page, page_size
    )

@router.post("/history", response_model=ConversionHistoryResponse, status_code=201)
async def create_conversion_history(
    body: ConversionHistoryRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if body.from_currency == body.to_currency:
        raise HTTPException(
            status_code=400,
            detail="Source and target currencies must be different"
        )
    return core.create_conversion_history(store, body)

@router.delete("/history/{id}", status_code=204)
async def delete_conversion_history(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_conversion_history(store, id):
        raise HTTPException(status_code=404, detail="History entry not found")