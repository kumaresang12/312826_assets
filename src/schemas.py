from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Any
from datetime import datetime
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class Currency(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(max_length=3)
    name: str = Field(max_length=100)
    symbol: str = Field(max_length=10)
    flag_url: Optional[str] = None

class ConversionRequest(BaseModel):
    amount: float = Field(ge=0.01, le=999999999.99)
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)

class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    amount: float
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)
    converted_amount: float
    exchange_rate: float
    created_at: datetime

class Conversion(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    amount: float
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)
    converted_amount: float
    exchange_rate: float
    created_at: datetime

class ConversionList(BaseModel):
    items: List[Conversion]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

class ExchangeRate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    from_currency: str = Field(max_length=3)
    to_currency: str = Field(max_length=3)
    rate: float
    updated_at: datetime

class ExchangeRateList(BaseModel):
    base_currency: str = Field(max_length=3)
    rates: List[ExchangeRate]
    updated_at: datetime