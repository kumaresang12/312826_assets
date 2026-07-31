from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Currency Schemas
class CurrencyBase(BaseModel):
    code: str = Field(..., max_length=3)
    name: str = Field(..., max_length=100)
    symbol: str = Field(..., max_length=10)
    flag_emoji: Optional[str] = Field(None, max_length=10)
    decimal_places: int = Field(default=2, ge=0, le=4)
    is_active: bool = True


class CurrencyCreate(CurrencyBase):
    pass


class CurrencyUpdate(BaseModel):
    code: Optional[str] = Field(None, max_length=3)
    name: Optional[str] = Field(None, max_length=100)
    symbol: Optional[str] = Field(None, max_length=10)
    flag_emoji: Optional[str] = Field(None, max_length=10)
    decimal_places: Optional[int] = Field(None, ge=0, le=4)
    is_active: Optional[bool] = None


class CurrencyResponse(CurrencyBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class CurrencyListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[CurrencyResponse]
    total: int


# Exchange Rate Schemas
class ExchangeRatesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    base_currency: str
    rates: dict[str, float]
    fetched_at: datetime
    freshness_status: Literal["fresh", "stale", "critically_stale"]
    age_hours: float
    next_refresh_at: Optional[datetime] = None


class RefreshRatesRequest(BaseModel):
    base_currency: str = Field(default="USD", max_length=3)
    force: bool = False


class RateHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    base_currency: str
    target_currency: str
    rate: float
    recorded_at: datetime


class RateHistoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[RateHistoryResponse]
    total: int
    page: int
    page_size: int


# Conversion Schemas
class ConversionCreateRequest(BaseModel):
    from_currency: str = Field(..., max_length=3)
    to_currency: str = Field(..., max_length=3)
    amount: float = Field(..., gt=0)


class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    from_currency: str
    to_currency: str
    amount: float
    converted_amount: float
    exchange_rate: float
    rate_freshness_status: Literal["fresh", "stale", "critically_stale"]
    was_offline: bool
    created_at: datetime


class ConversionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ConversionResponse]
    total: int
    page: int
    page_size: int


# Settings Schemas
class SettingsBase(BaseModel):
    default_from_currency: str = Field(default="USD", max_length=3)
    default_to_currency: str = Field(default="EUR", max_length=3)
    cache_expiry_hours: Literal[1, 4, 12, 24] = 4
    auto_refresh_enabled: bool = True
    decimal_display_places: int = Field(default=2, ge=2, le=6)


class SettingsUpdateRequest(BaseModel):
    default_from_currency: Optional[str] = Field(None, max_length=3)
    default_to_currency: Optional[str] = Field(None, max_length=3)
    cache_expiry_hours: Optional[Literal[1, 4, 12, 24]] = None
    auto_refresh_enabled: Optional[bool] = None
    decimal_display_places: Optional[int] = Field(None, ge=2, le=6)


class SettingsResponse(SettingsBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    updated_at: datetime


# Favorite Pair Schemas
class FavoritePairCreateRequest(BaseModel):
    from_currency: str = Field(..., max_length=3)
    to_currency: str = Field(..., max_length=3)
    display_order: int = Field(default=0, ge=0)


class FavoritePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    from_currency: str
    to_currency: str
    display_order: int
    created_at: datetime


class FavoritePairListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[FavoritePairResponse]
    total: int