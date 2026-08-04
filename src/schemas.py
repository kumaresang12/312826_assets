from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict] = None

# Calculation schemas
class CalculationBase(BaseModel):
    session_id: str = Field(description="UUID of the session")
    expression: str = Field(max_length=500)
    result: float
    operation_type: Literal["addition", "subtraction", "multiplication", "division"]
    operand1: float
    operand2: float

class CreateCalculationRequest(CalculationBase):
    pass

class Calculation(CalculationBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime

# Session schemas
class SessionBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)

class CreateSessionRequest(SessionBase):
    pass

class UpdateSessionRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)

class Session(SessionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    calculation_count: int = 0
    created_at: datetime
    updated_at: datetime

# Calculation list response
class CalculationListResponse(BaseModel):
    calculations: list[Calculation]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)