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


# Currency Schemas
class CurrencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(..., max_length=3, example="USD")
    name: str = Field(..., max_length=50, example="US Dollar")
    symbol: str = Field(..., max_length=5, example="$")
    decimal_places: int = Field(..., ge=0, le=4, example=2)


# Exchange Rate Schemas
class ExchangeRatesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    base_currency: str = Field(..., max_length=3, example="USD")
    rates: dict[str, float]
    last_updated: datetime


class ExchangeRateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_currency: str = Field(..., max_length=3, example="USD")
    target_currency: str = Field(..., max_length=3, example="EUR")
    rate: float = Field(..., example=0.9234)
    last_updated: datetime


# Conversion Schemas
class ConversionCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_currency: Literal["USD", "EUR", "GBP", "JPY", "INR"]
    target_currency: Literal["USD", "EUR", "GBP", "JPY", "INR"]
    source_amount: float = Field(..., ge=0.01, le=1000000000)


class ConversionCalculateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_currency: Literal["USD", "EUR", "GBP", "JPY", "INR"]
    target_currency: Literal["USD", "EUR", "GBP", "JPY", "INR"]
    source_amount: float = Field(..., ge=0.01, le=1000000000)


class ConversionCalculateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_currency: str = Field(..., max_length=3)
    target_currency: str = Field(..., max_length=3)
    source_amount: float
    converted_amount: float
    exchange_rate: float


class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    source_currency: str = Field(..., max_length=3)
    target_currency: str = Field(..., max_length=3)
    source_amount: float
    converted_amount: float
    exchange_rate: float
    created_at: datetime


class ConversionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConversionResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    total_pages: int = Field(..., ge=0)


# Favorite Schemas
class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    source_currency: Literal["USD", "EUR", "GBP", "JPY", "INR"]
    target_currency: Literal["USD", "EUR", "GBP", "JPY", "INR"]
    label: Optional[str] = Field(default=None, max_length=50)


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    source_currency: str = Field(..., max_length=3)
    target_currency: str = Field(..., max_length=3)
    label: Optional[str] = Field(default=None, max_length=50)
    created_at: datetime