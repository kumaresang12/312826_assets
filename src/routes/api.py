from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import datetime
from src.database import get_store
from src.schemas import (
    HealthResponse, ConvertCurrencyRequest, ConversionResult,
    ExchangeRates, RateProvider, RateProviderUpdate,
    ConversionRecord, ConversionRecordCreate, ConversionHistoryResponse,
    CurrencyEnum
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(status="healthy", timestamp=datetime.utcnow())

@router.post("/convert", response_model=ConversionResult)
def convert_currency(
    body: ConvertCurrencyRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.convert_currency(store, body.amount, body.from_currency, body.to_currency)

@router.get("/rates", response_model=ExchangeRates)
def get_exchange_rates(
    base_currency: CurrencyEnum = Query(default="USD"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_exchange_rates(store, base_currency)

@router.get("/rates/providers", response_model=List[RateProvider])
def get_rate_providers(store: dict[str, Any] = Depends(get_store)):
    return core.get_rate_providers(store)

@router.get("/rates/providers/{provider_id}", response_model=RateProvider)
def get_rate_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    provider = core.get_rate_provider(store, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Rate provider not found")
    return provider

@router.put("/rates/providers/{provider_id}", response_model=RateProvider)
def update_rate_provider(
    provider_id: str,
    body: RateProviderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    provider = core.update_rate_provider(store, provider_id, body)
    if not provider:
        raise HTTPException(status_code=404, detail="Rate provider not found")
    return provider

@router.get("/conversions", response_model=ConversionHistoryResponse)
def get_conversion_history(
    from_currency: Optional[CurrencyEnum] = Query(default=None),
    to_currency: Optional[CurrencyEnum] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_conversion_history(
        store,
        from_currency=from_currency,
        to_currency=to_currency,
        page=page,
        page_size=page_size
    )

@router.post("/conversions", response_model=ConversionRecord, status_code=201)
def create_conversion_record(
    body: ConversionRecordCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_conversion_record(store, body)