"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict[str, Any]] = None


# Currency
class CurrencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(..., max_length=3, example="USD")
    name: str = Field(..., max_length=100, example="United States Dollar")
    symbol: str = Field(..., max_length=5, example="$")
    flag_emoji: Optional[str] = Field(None, max_length=10, example="🇺🇸")


# Exchange Rates
class ExchangeRatesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    base_currency: str = Field(..., max_length=3, example="USD")
    rates: dict[str, float]
    last_updated: datetime
    source: Optional[Literal["api", "cache", "stale_cache"]] = Field(None, example="api")


# Conversion Request
class ConversionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_currency: str = Field(..., max_length=3, example="USD")
    target_currency: str = Field(..., max_length=3, example="EUR")
    amount: float = Field(..., ge=0.01, le=999999999.99, example=100.0)
    save_to_history: bool = Field(default=True)


# Conversion Response
class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: Optional[str] = None
    source_currency: str = Field(..., max_length=3, example="USD")
    target_currency: str = Field(..., max_length=3, example="EUR")
    source_amount: float = Field(..., example=100.0)
    target_amount: float = Field(..., example=85.42)
    exchange_rate: float = Field(..., example=0.8542)
    inverse_rate: Optional[float] = Field(None, example=1.1707)
    converted_at: datetime
    rate_source: Optional[Literal["api", "cache", "stale_cache"]] = Field(None, example="api")


# Conversion History Response
class ConversionHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    source_currency: str = Field(..., max_length=3, example="USD")
    target_currency: str = Field(..., max_length=3, example="EUR")
    source_amount: float = Field(..., example=100.0)
    target_amount: float = Field(..., example=85.42)
    exchange_rate: float = Field(..., example=0.8542)
    inverse_rate: Optional[float] = Field(None, example=1.1707)
    rate_source: Optional[Literal["api", "cache", "stale_cache"]] = Field(None, example="api")
    created_at: datetime


# Conversion List Response
class ConversionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConversionHistoryResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    total_pages: int = Field(..., ge=0)


# Favorite Pair
class FavoritePairCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_currency: str = Field(..., max_length=3, example="USD")
    target_currency: str = Field(..., max_length=3, example="EUR")
    label: Optional[str] = Field(None, max_length=50, example="US to Europe")
    display_order: int = Field(default=0, ge=0)


class FavoritePairUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    label: Optional[str] = Field(None, max_length=50, example="US to Europe")
    display_order: Optional[int] = Field(None, ge=0)


class FavoritePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    source_currency: str = Field(..., max_length=3, example="USD")
    target_currency: str = Field(..., max_length=3, example="EUR")
    label: Optional[str] = Field(None, max_length=50, example="US to Europe")
    display_order: int = Field(..., ge=0, example=1)
    created_at: datetime
    updated_at: datetime


# Health Check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str = Field(..., example="healthy")
    timestamp: datetime