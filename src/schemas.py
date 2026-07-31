"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    """Standard error response schema."""
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict[str, Any]] = None


# Calculation Schemas
class CalculationBase(BaseModel):
    """Base calculation fields."""
    model_config = ConfigDict(from_attributes=True)
    
    expression: str = Field(..., max_length=255, description="Full expression string (e.g., '5 + 3')")
    operand1: float = Field(..., description="First operand")
    operation: Literal["add", "subtract", "multiply", "divide"] = Field(...)
    operand2: float = Field(..., description="Second operand")


class CalculationCreate(CalculationBase):
    """Schema for creating a calculation."""
    pass


class CalculationResponse(CalculationBase):
    """Schema for calculation response."""
    id: str = Field(..., description="Unique identifier")
    result: Optional[float] = Field(None, description="Calculation result")
    result_display: str = Field(..., max_length=50, description="Formatted result with scientific notation if needed")
    is_error: bool = Field(default=False, description="True if calculation resulted in error")
    error_message: Optional[str] = Field(None, max_length=100)
    created_at: datetime = Field(..., description="Creation timestamp")


class CalculationListResponse(BaseModel):
    """Schema for paginated calculation list."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[CalculationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Memory Schemas
class MemoryBase(BaseModel):
    """Base memory fields."""
    model_config = ConfigDict(from_attributes=True)
    
    value: float = Field(..., description="Numeric value to store")


class MemoryCreate(MemoryBase):
    """Schema for creating a memory."""
    name: Optional[str] = Field(None, max_length=50, description="Optional label for the memory slot")


class MemoryUpdate(BaseModel):
    """Schema for updating a memory."""
    model_config = ConfigDict(from_attributes=True)
    
    name: Optional[str] = Field(None, max_length=50)
    value: Optional[float] = None


class MemoryResponse(BaseModel):
    """Schema for memory response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str = Field(..., description="Unique identifier")
    name: Optional[str] = Field(None, max_length=50)
    value: float
    value_display: str = Field(..., max_length=50, description="Formatted value for display")
    created_at: datetime
    updated_at: datetime


class MemoryListResponse(BaseModel):
    """Schema for memory list."""
    model_config = ConfigDict(from_attributes=True)
    
    items: List[MemoryResponse]
    total: int