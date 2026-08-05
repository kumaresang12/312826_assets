from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime
from decimal import Decimal

# Health check
class HealthResponse(BaseModel):
    status: str

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Calculation schemas
class CalculationBase(BaseModel):
    expression: str = Field(..., max_length=1000)
    result: str = Field(..., max_length=500)
    calculation_type: Literal["basic", "trigonometric", "logarithmic", "exponential", "factorial", "combination", "permutation"]
    angle_mode: Optional[Literal["degrees", "radians"]] = None
    error_message: Optional[str] = Field(None, max_length=200)

class CalculationCreate(CalculationBase):
    pass

class CalculationResponse(CalculationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime

class CalculationListResponse(BaseModel):
    calculations: List[CalculationResponse]
    total: int
    page: int
    page_size: int

class BatchDeleteRequest(BaseModel):
    calculation_ids: List[str] = Field(..., min_length=1, max_length=50)

# Constant schemas
class ConstantBase(BaseModel):
    name: str = Field(..., max_length=50)
    symbol: str = Field(..., max_length=10)
    value: float
    description: str = Field(..., max_length=200)
    category: Literal["mathematical", "physical", "chemical", "custom"] = "custom"

class ConstantCreate(ConstantBase):
    pass

class ConstantUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=50)
    symbol: Optional[str] = Field(None, max_length=10)
    value: Optional[float] = None
    description: Optional[str] = Field(None, max_length=200)
    category: Optional[Literal["mathematical", "physical", "chemical", "custom"]] = None

class ConstantResponse(ConstantBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_custom: bool
    created_at: datetime
    updated_at: datetime

# Settings schemas
class SettingsBase(BaseModel):
    theme: Literal["light", "dark", "system"] = "system"
    angle_mode: Literal["degrees", "radians"] = "degrees"
    decimal_places: int = Field(10, ge=0, le=15)
    scientific_notation: bool = False
    haptic_feedback: bool = True
    sound_enabled: bool = False
    history_limit: int = Field(100, ge=10, le=500)

class SettingsUpdate(BaseModel):
    theme: Optional[Literal["light", "dark", "system"]] = None
    angle_mode: Optional[Literal["degrees", "radians"]] = None
    decimal_places: Optional[int] = Field(None, ge=0, le=15)
    scientific_notation: Optional[bool] = None
    haptic_feedback: Optional[bool] = None
    sound_enabled: Optional[bool] = None
    history_limit: Optional[int] = Field(None, ge=10, le=500)

class SettingsResponse(SettingsBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime