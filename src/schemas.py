from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Health Response
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Conversion schemas
class ConversionBase(BaseModel):
    amount: float = Field(ge=0.01, le=999999999.99)
    from_currency: str = Field(min_length=3, max_length=3)
    to_currency: str = Field(min_length=3, max_length=3)

class ConversionCreate(ConversionBase):
    pass

class ConversionResponse(ConversionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    converted_amount: float
    exchange_rate: float
    rate_timestamp: datetime
    created_at: datetime

# Currency schemas
class Currency(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(min_length=3, max_length=3)
    name: str = Field(max_length=100)
    symbol: str = Field(max_length=10)
    flag_emoji: Optional[str] = Field(default=None, max_length=10)

# Favorite Pair schemas
class FavoritePairBase(BaseModel):
    from_currency: str = Field(min_length=3, max_length=3)
    to_currency: str = Field(min_length=3, max_length=3)

class FavoritePairCreate(FavoritePairBase):
    label: Optional[str] = Field(default=None, max_length=100)

class FavoritePairResponse(FavoritePairBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    label: Optional[str] = None
    created_at: datetime

# Exchange rates response
class ExchangeRatesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    base_currency: str
    rates: dict[str, float]
    timestamp: datetime
    source: Literal['live', 'cached', 'fallback']

# Conversion history response
class ConversionHistoryResponse(BaseModel):
    items: List[ConversionResponse]
    total: int
    page: int
    page_size: int