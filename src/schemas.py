"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Any, Optional, List
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Calculation Schemas
class CalculationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    mode: Literal["basic", "scientific", "financial"]
    calculation_type: str = Field(..., max_length=50)
    expression: str = Field(..., max_length=500)
    result: float
    result_details: Optional[dict[str, Any]] = None


class CalculationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mode: Literal["basic", "scientific", "financial"]
    calculation_type: str
    expression: str
    result: float
    result_details: Optional[dict[str, Any]] = None
    created_at: datetime


class CalculationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CalculationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Basic Calculation Request
class BasicCalculationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    expression: str = Field(..., max_length=500)
    operand_a: Optional[float] = None
    operand_b: Optional[float] = None
    operator: Optional[Literal["+", "-", "*", "/", "%"]] = None


# Scientific Calculation Request
class ScientificCalculationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    function_name: Literal[
        "sin", "cos", "tan", "asin", "acos", "atan",
        "log", "ln", "exp", "pow", "sqrt", "cbrt",
        "factorial", "reciprocal"
    ]
    operand: float
    second_operand: Optional[float] = None
    angle_mode: Literal["deg", "rad"] = "deg"


# Financial Calculation Requests
class LoanCalculationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    principal: float = Field(..., gt=0)
    annual_rate: float = Field(..., ge=0)
    term_years: int = Field(..., ge=1, le=50)


class CompoundInterestRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    principal: float = Field(..., gt=0)
    annual_rate: float = Field(..., ge=0)
    time_years: float = Field(..., gt=0)
    compounding_frequency: Literal["annual", "semi-annual", "quarterly", "monthly", "daily"]
    periodic_contribution: float = Field(default=0, ge=0)


class RoiCalculationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    initial_investment: float = Field(..., gt=0)
    final_value: float = Field(..., ge=0)


# Memory Schemas
class MemoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    value: float
    has_value: bool
    updated_at: datetime


class MemoryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    operation: Literal["add", "subtract", "set", "clear"]
    value: Optional[float] = None


# Settings Schemas
class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    default_mode: Literal["basic", "scientific", "financial"]
    angle_mode: Literal["deg", "rad"]
    decimal_places: int
    theme: Literal["light", "dark"]
    thousand_separator: bool
    updated_at: datetime


class SettingsUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    default_mode: Optional[Literal["basic", "scientific", "financial"]] = None
    angle_mode: Optional[Literal["deg", "rad"]] = None
    decimal_places: Optional[int] = Field(default=None, ge=0, le=10)
    theme: Optional[Literal["light", "dark"]] = None
    thousand_separator: Optional[bool] = None