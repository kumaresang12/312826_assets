from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class CurrencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(max_length=3)
    name: str = Field(max_length=100)
    symbol: str = Field(max_length=10)

class ExchangeRatesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    base: str = Field(max_length=3)
    date: date
    rates: dict[str, float]

class ConversionRequest(BaseModel):
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)
    amount: float = Field(ge=0)

class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)
    amount: float
    converted_amount: float
    exchange_rate: float
    created_at: datetime
    updated_at: datetime

class FavoriteRequest(BaseModel):
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)
    nickname: Optional[str] = Field(None, max_length=50)

class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)
    nickname: Optional[str] = Field(None, max_length=50)
    created_at: datetime
    updated_at: datetime