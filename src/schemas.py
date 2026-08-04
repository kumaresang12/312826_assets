from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime
from decimal import Decimal

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict] = None

# Calculation schemas
class CalculationBase(BaseModel):
    expression: str = Field(..., max_length=200, example="15.5 + 24.3")
    result: float = Field(..., example=39.8)
    operation: Literal["add", "subtract", "multiply", "divide"]
    operand1: Optional[float] = Field(None, example=15.5)
    operand2: Optional[float] = Field(None, example=24.3)

class CalculationRequest(CalculationBase):
    pass

class CalculationResponse(CalculationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime

# Preferences schemas
class PreferencesBase(BaseModel):
    theme: Literal["light", "dark"] = "light"
    decimal_places: int = Field(2, ge=0, le=10)
    sound_enabled: bool = True
    keyboard_shortcuts: bool = True
    history_limit: int = Field(100, ge=10, le=1000)

class PreferencesRequest(PreferencesBase):
    theme: Optional[Literal["light", "dark"]] = None
    decimal_places: Optional[int] = Field(None, ge=0, le=10)
    sound_enabled: Optional[bool] = None
    keyboard_shortcuts: Optional[bool] = None
    history_limit: Optional[int] = Field(None, ge=10, le=1000)

class PreferencesResponse(PreferencesBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime