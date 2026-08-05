from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime

# Error schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Calculation schemas
class CalculationResult(BaseModel):
    result: float
    formatted_result: str
    error: Optional[str] = None

class CalculationBase(BaseModel):
    operand1: float = Field(..., ge=-999999999.99, le=999999999.99)
    operator: Literal["+", "-", "*", "/"]
    operand2: float = Field(..., ge=-999999999.99, le=999999999.99)

class CreateCalculation(BaseModel):
    operand1: float
    operator: Literal["+", "-", "*", "/"]
    operand2: float
    result: Optional[float] = None
    formatted_result: str
    error_message: Optional[str] = None

class Calculation(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    operand1: float
    operator: Literal["+", "-", "*", "/"]
    operand2: float
    result: Optional[float] = None
    formatted_result: str
    error_message: Optional[str] = None
    created_at: datetime

class CalculationsList(BaseModel):
    items: list[Calculation]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    pages: int = Field(..., ge=0)

# Settings schemas
class UpdateSettings(BaseModel):
    decimal_places: Optional[int] = Field(None, ge=0, le=10)
    max_display_length: Optional[int] = Field(None, ge=8, le=32)
    result_timeout: Optional[int] = Field(None, ge=1000, le=10000)
    thousands_separator: Optional[bool] = None

class Settings(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    decimal_places: int = Field(default=2, ge=0, le=10)
    max_display_length: int = Field(default=16, ge=8, le=32)
    result_timeout: int = Field(default=3000, ge=1000, le=10000)
    thousands_separator: bool = True
    created_at: datetime
    updated_at: datetime