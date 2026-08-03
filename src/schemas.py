"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Calculation schemas
class CalculationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    operand1: float
    operand2: float
    operation: Literal["add", "subtract", "multiply", "divide"]
    expression: Optional[str] = Field(default=None, max_length=255)


class CalculationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    operand1: float
    operand2: float
    operation: Literal["add", "subtract", "multiply", "divide"]
    result: float
    expression: Optional[str] = None
    is_error: bool
    error_message: Optional[str] = None
    created_at: datetime


class CalculationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[CalculationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class OperationsBreakdown(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    add: int = 0
    subtract: int = 0
    multiply: int = 0
    divide: int = 0


class CalculationStatistics(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_calculations: int
    operations_breakdown: OperationsBreakdown
    error_count: int
    last_calculation_at: Optional[datetime] = None


# Memory schemas
class MemoryUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: float


class MemoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    value: float
    updated_at: datetime