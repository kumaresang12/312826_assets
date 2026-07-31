"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    CurrencyResponse,
    ExchangeRatesResponse,
    ExchangeRateResponse,
    ConversionCreateRequest,
    ConversionCalculateRequest,
    ConversionCalculateResponse,
    ConversionResponse,
    ConversionListResponse,
    FavoriteCreateRequest,
    FavoriteResponse,
)
from src.services import core

router = APIRouter()


# Currency endpoints
@router.get("/currencies", response_model=List[CurrencyResponse])
def list_currencies(store: dict[str, Any] = Depends(get_store)):
    """List all supported currencies."""
    return core.list_currencies(store)


@router.get("/currencies/{code}", response_model=CurrencyResponse)
def get_currency(code: str, store: dict[str, Any] = Depends(get_store)):
    """Get currency by code."""
    result = core.get_currency(store, code.upper())
    if not result:
        raise HTTPException(status_code=404, detail=f"Currency {code} not found")
    return result


# Exchange Rate endpoints
@router.get("/exchange-rates", response_model=ExchangeRatesResponse)
def list_exchange_rates(
    base_currency: Optional[str] = Query(default="USD"),
    store: dict[str, Any] = Depends(get_store),
):
    """List all exchange rates."""
    return core.list_exchange_rates(store, base_currency.upper() if base_currency else "USD")


@router.get("/exchange-rates/{source_currency}/{target_currency}", response_model=ExchangeRateResponse)
def get_exchange_rate(
    source_currency: str,
    target_currency: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get specific exchange rate."""
    result = core.get_exchange_rate(store, source_currency.upper(), target_currency.upper())
    if not result:
        raise HTTPException(
            status_code=404,
            detail=f"Exchange rate for {source_currency}/{target_currency} not found",
        )
    return result


# Conversion endpoints
@router.get("/conversions", response_model=ConversionListResponse)
def list_conversions(
    source_currency: Optional[str] = Query(default=None),
    target_currency: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List conversion history."""
    return core.list_conversions(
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


@router.post("/conversions", response_model=ConversionResponse, status_code=201)
def create_conversion(
    body: ConversionCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Perform currency conversion."""
    if body.source_currency == body.target_currency:
        raise HTTPException(
            status_code=400,
            detail="Source and target currency must be different",
        )
    
    # Validate currencies exist
    if not core.get_currency(store, body.source_currency):
        raise HTTPException(status_code=404, detail=f"Currency {body.source_currency} not found")
    if not core.get_currency(store, body.target_currency):
        raise HTTPException(status_code=404, detail=f"Currency {body.target_currency} not found")
    
    return core.create_conversion(store, body)


@router.get("/conversions/{id}", response_model=ConversionResponse)
def get_conversion(id: str, store: dict[str, Any] = Depends(get_store)):
    """Get conversion by ID."""
    result = core.get_conversion(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Conversion not found")
    return result


@router.delete("/conversions/{id}", status_code=204)
def delete_conversion(id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete conversion from history."""
    if not core.delete_conversion(store, id):
        raise HTTPException(status_code=404, detail="Conversion not found")
    return None


@router.post("/conversions/calculate", response_model=ConversionCalculateResponse)
def calculate_conversion(
    body: ConversionCalculateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Calculate conversion without saving."""
    if body.source_currency == body.target_currency:
        raise HTTPException(
            status_code=400,
            detail="Source and target currency must be different",
        )
    
    # Validate currencies exist
    if not core.get_currency(store, body.source_currency):
        raise HTTPException(status_code=404, detail=f"Currency {body.source_currency} not found")
    if not core.get_currency(store, body.target_currency):
        raise HTTPException(status_code=404, detail=f"Currency {body.target_currency} not found")
    
    return core.calculate_conversion(store, body)


# Favorite endpoints
@router.get("/favorites", response_model=List[FavoriteResponse])
def list_favorites(store: dict[str, Any] = Depends(get_store)):
    """List favorite currency pairs."""
    return core.list_favorites(store)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Add favorite currency pair."""
    if body.source_currency == body.target_currency:
        raise HTTPException(
            status_code=400,
            detail="Source and target currency must be different",
        )
    
    # Validate currencies exist
    if not core.get_currency(store, body.source_currency):
        raise HTTPException(status_code=404, detail=f"Currency {body.source_currency} not found")
    if not core.get_currency(store, body.target_currency):
        raise HTTPException(status_code=404, detail=f"Currency {body.target_currency} not found")
    
    # Check for duplicate
    if core.favorite_exists(store, body.source_currency, body.target_currency):
        raise HTTPException(
            status_code=422,
            detail="Favorite pair already exists",
        )
    
    return core.create_favorite(store, body)


@router.get("/favorites/{id}", response_model=FavoriteResponse)
def get_favorite(id: str, store: dict[str, Any] = Depends(get_store)):
    """Get favorite by ID."""
    result = core.get_favorite(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return result


@router.delete("/favorites/{id}", status_code=204)
def delete_favorite(id: str, store: dict[str, Any] = Depends(get_store)):
    """Remove favorite currency pair."""
    if not core.delete_favorite(store, id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None