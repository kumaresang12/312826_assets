from datetime import datetime
from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field


class RateSource(str, Enum):
    LIVE = "live"
    CACHED = "cached"


class Currency(str, Enum):
    AUD = "AUD"
    INR = "INR"


class RateData(BaseModel):
    rate: float = Field(..., description="Exchange rate (AUD to INR)")
    baseCurrency: Literal["AUD"] = "AUD"
    targetCurrency: Literal["INR"] = "INR"
    lastUpdated: datetime
    source: RateSource


class RateResponse(BaseModel):
    success: bool = True
    data: RateData


class RateErrorDetail(BaseModel):
    code: str
    message: str


class RateErrorResponse(BaseModel):
    success: bool = False
    error: RateErrorDetail


class ConvertRequest(BaseModel):
    model_config = {"populate_by_name": True}
    
    amount: float = Field(..., gt=0, le=999999999, description="Amount to convert")
    from_currency: Currency = Field(..., alias="from", description="Source currency")
    to_currency: Currency = Field(..., alias="to", description="Target currency")


class ConvertData(BaseModel):
    originalAmount: float
    convertedAmount: float
    rate: float
    from_currency: Currency = Field(..., serialization_alias="from")
    to_currency: Currency = Field(..., serialization_alias="to")
    timestamp: datetime


class ConvertResponse(BaseModel):
    success: bool = True
    data: ConvertData


class HealthResponse(BaseModel):
    status: str = "healthy"
    service: str = "aud-inr-converter"
