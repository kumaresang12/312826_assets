from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Calculation Schemas
class CalculationBase(BaseModel):
    expression: str = Field(max_length=500)
    result: float
    operation_type: Literal["add", "subtract", "multiply", "divide"]
    operand_a: Optional[float] = None
    operand_b: Optional[float] = None
    notes: Optional[str] = Field(None, max_length=1000)

class CalculationCreate(CalculationBase):
    pass

class CalculationResponse(CalculationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Formula Schemas
class FormulaBase(BaseModel):
    name: str = Field(max_length=100)
    formula: str = Field(max_length=500)
    description: Optional[str] = Field(None, max_length=1000)
    variables: List[str] = []

class FormulaCreate(FormulaBase):
    pass

class FormulaUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    formula: Optional[str] = Field(None, max_length=500)
    description: Optional[str] = Field(None, max_length=1000)
    variables: Optional[List[str]] = None

class FormulaResponse(FormulaBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    usage_count: int = 0
    created_at: datetime
    updated_at: datetime

# Stats Response Schema
class StatsResponse(BaseModel):
    total_calculations: int
    operations_breakdown: dict
    recent_activity: int
    average_per_day: Optional[float] = None

# Paginated Response Schemas
class CalculationListResponse(BaseModel):
    items: List[CalculationResponse]
    total: int
    page: int
    page_size: int

class FormulaListResponse(BaseModel):
    items: List[FormulaResponse]
    total: int
    page: int
    page_size: int