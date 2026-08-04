from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class TickerSearchResult(BaseModel):
    symbol: str = Field(max_length=5)
    name: str = Field(max_length=200)
    exchange: Literal['NYSE', 'NASDAQ']
    sector: Optional[str] = Field(default=None, max_length=100)

class TickerSearchResponse(BaseModel):
    results: List[TickerSearchResult]
    total: int = Field(ge=0)

class StockQuote(BaseModel):
    symbol: str = Field(max_length=5)
    name: str = Field(max_length=200)
    current_price: float = Field(ge=0)
    change: float
    change_percent: float
    market_cap: Optional[int] = Field(default=None, ge=0)
    pe_ratio: Optional[float] = None
    week_52_high: Optional[float] = None
    week_52_low: Optional[float] = None
    volume: int = Field(ge=0)
    last_updated: datetime

class WatchlistItemBase(BaseModel):
    ticker: str = Field(max_length=5, pattern="^[A-Z]{1,5}$")

class AddWatchlistRequest(WatchlistItemBase):
    pass

class WatchlistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticker: str = Field(max_length=5)
    added_at: datetime
    quote: StockQuote

class WatchlistResponse(BaseModel):
    items: List[WatchlistItem]
    total: int = Field(ge=0)

class MarketStatus(BaseModel):
    is_open: bool
    current_time: datetime
    market_state: Literal['OPEN', 'CLOSED', 'PRE_MARKET', 'AFTER_HOURS']
    next_open: Optional[datetime] = None
    next_close: Optional[datetime] = None

class HealthCheck(BaseModel):
    status: Literal['healthy']
    timestamp: Optional[datetime] = None