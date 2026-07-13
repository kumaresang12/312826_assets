from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Base Models
class Currency(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str
    name: str
    symbol: str

class ExchangeRate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    base: str
    target: str
    rate: float
    updated_at: datetime

class ConversionRequest(BaseModel):
    amount: float = Field(ge=0)
    from_currency: str
    to_currency: str

class ConversionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    original_amount: float
    converted_amount: float
    from_currency: str
    to_currency: str
    rate: float
    converted_at: datetime

# Trip Schemas
class TripBase(BaseModel):
    name: str = Field(max_length=200)
    destination: str = Field(max_length=200)
    start_date: date
    end_date: date
    base_currency: str = Field(max_length=3)
    description: Optional[str] = None

class TripCreateRequest(TripBase):
    pass

class TripUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    destination: Optional[str] = Field(None, max_length=200)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    base_currency: Optional[str] = Field(None, max_length=3)
    status: Optional[Literal['upcoming', 'active', 'completed']] = None
    description: Optional[str] = None

class Trip(TripBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['upcoming', 'active', 'completed']
    created_at: datetime
    updated_at: datetime

# Expense Schemas
class ExpenseBase(BaseModel):
    trip_id: str
    amount: float = Field(ge=0)
    currency: str = Field(max_length=3)
    category: Literal['accommodation', 'food', 'transport', 'activities', 'shopping', 'other']
    description: str = Field(max_length=500)
    date: date
    receipt_url: Optional[str] = None
    notes: Optional[str] = None

class ExpenseCreateRequest(ExpenseBase):
    pass

class ExpenseUpdateRequest(BaseModel):
    amount: Optional[float] = Field(None, ge=0)
    currency: Optional[str] = Field(None, max_length=3)
    category: Optional[Literal['accommodation', 'food', 'transport', 'activities', 'shopping', 'other']] = None
    description: Optional[str] = Field(None, max_length=500)
    date: Optional[date] = None
    receipt_url: Optional[str] = None
    notes: Optional[str] = None

class Expense(ExpenseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Budget Schemas
class BudgetBase(BaseModel):
    trip_id: str
    category: Literal['accommodation', 'food', 'transport', 'activities', 'shopping', 'other']
    amount: float = Field(ge=0)
    currency: str = Field(max_length=3)

class BudgetCreateRequest(BudgetBase):
    pass

class BudgetUpdateRequest(BaseModel):
    amount: Optional[float] = Field(None, ge=0)
    currency: Optional[str] = Field(None, max_length=3)

class Budget(BudgetBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    spent_amount: float
    created_at: datetime
    updated_at: datetime

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None