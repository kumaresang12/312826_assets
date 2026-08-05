from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    Currency, ConversionRequest, ConversionResponse, 
    Conversion, ConversionList, ExchangeRateList
)
from src.services import core

router = APIRouter()

@router.get("/currencies", response_model=List[Currency])
def get_currencies(
    search: Optional[str] = Query(default=None, description="Search by code or name"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_currencies(store, search=search)

@router.post("/convert", response_model=ConversionResponse, status_code=201)
def convert_currency(
    body: ConversionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.convert_currency(store, body)

@router.get("/conversions", response_model=ConversionList)
def get_conversions(
    from_currency: Optional[str] = Query(default=None, description="Filter by source currency code"),
    to_currency: Optional[str] = Query(default=None, description="Filter by target currency code"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_conversions(store, from_currency=from_currency, to_currency=to_currency, page=page, page_size=page_size)

@router.get("/conversions/{id}", response_model=Conversion)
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
    return Response(status_code=204)

@router.get("/exchange-rates", response_model=ExchangeRateList)
def get_exchange_rates(
    base_currency: str = Query(default="USD", description="Base currency code"),
    target_currencies: Optional[List[str]] = Query(default=None, description="Target currency codes"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_exchange_rates(store, base_currency=base_currency, target_currencies=target_currencies)