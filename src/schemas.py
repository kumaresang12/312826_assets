from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, Any, Literal
from datetime import datetime
from decimal import Decimal

CurrencyEnum = Literal['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY', 'INR']
ProviderTypeEnum = Literal['static', 'periodic', 'live']
ProviderStatusEnum = Literal['healthy', 'degraded', 'unhealthy']

class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str = "healthy"
    timestamp: datetime

class ConvertCurrencyRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    amount: float = Field(ge=0.01, le=999999999.99)
    from_currency: CurrencyEnum
    to_currency: CurrencyEnum

class ConversionResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    amount: float
    from_currency: str
    to_currency: str
    rate: float
    converted_amount: float
    timestamp: datetime
    provider: str

class ExchangeRates(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    base_currency: str
    rates: Dict[str, float]
    timestamp: datetime
    provider: str

class RateProviderBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    type: ProviderTypeEnum
    is_active: bool = True
    status: ProviderStatusEnum = "healthy"
    config: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None

class RateProvider(RateProviderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_updated: datetime

class RateProviderUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_active: Optional[bool] = None
    config: Optional[Dict[str, Any]] = None

class ConversionRecordBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    amount: float = Field(ge=0.01)
    from_currency: CurrencyEnum
    to_currency: CurrencyEnum
    rate: float = Field(gt=0)
    converted_amount: float = Field(ge=0)

class ConversionRecordCreate(ConversionRecordBase):
    pass

class ConversionRecord(ConversionRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime

class ConversionHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ConversionRecord]
    total: int
    page: int
    page_size: int

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[Dict[str, Any]] = None