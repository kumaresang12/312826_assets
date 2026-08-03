from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime
from decimal import Decimal

# Currency enum type
Currency = Literal[
    "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "CNY", "INR", "MXN",
    "BRL", "SGD", "HKD", "NZD", "SEK", "NOK", "DKK", "ZAR", "KRW", "AED"
]

# Health check response
class HealthResponse(BaseModel):
    status: str

# Exchange rate schemas
class ExchangeRateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    base: Currency
    rates: dict[str, float]
    last_updated: datetime

# Conversion schemas
class ConversionRequest(BaseModel):
    amount: float = Field(ge=0.01)
    from_currency: Currency
    to_currency: Currency

class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    amount: float
    from_currency: Currency
    to_currency: Currency
    converted_amount: float
    exchange_rate: float
    converted_at: datetime

# Favorite schemas
class FavoriteBase(BaseModel):
    from_currency: Currency
    to_currency: Currency
    nickname: Optional[str] = Field(None, max_length=100)

class FavoriteCreate(FavoriteBase):
    pass

class FavoriteResponse(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime

# Conversion history schemas
class ConversionHistoryBase(BaseModel):
    amount: float = Field(ge=0.01)
    from_currency: Currency
    to_currency: Currency
    converted_amount: float
    exchange_rate: float

class ConversionHistoryRequest(ConversionHistoryBase):
    pass

class ConversionHistoryResponse(ConversionHistoryBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime

class ConversionHistoryList(BaseModel):
    items: List[ConversionHistoryResponse]
    total: int
    page: int
    page_size: int
    has_next: bool

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None