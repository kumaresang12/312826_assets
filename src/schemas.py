from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime
from decimal import Decimal

class CalculationBase(BaseModel):
    operand1: float = Field(..., description="First operand")
    operation_type: Literal["addition", "subtraction", "multiplication", "division"] = Field(..., description="Operation type")
    operand2: float = Field(..., description="Second operand")
    expression: Optional[str] = Field(None, max_length=255, description="Human-readable expression like '5 + 3'")
    result: Optional[float] = Field(None, description="Result of the calculation")
    error_message: Optional[str] = Field(None, max_length=500, description="Error message if calculation failed")

class CalculationRequest(CalculationBase):
    pass

class CalculationResponse(CalculationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str = Field(..., description="Unique identifier")
    has_error: bool = Field(..., description="Whether the calculation has an error")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

class PreferencesBase(BaseModel):
    decimal_places: int = Field(2, ge=0, le=10, description="Number of decimal places to display")
    display_mode: Literal["standard", "scientific"] = Field("standard", description="Display mode")
    save_history: bool = Field(True, description="Whether to save calculation history")
    sound_enabled: bool = Field(False, description="Whether sound is enabled")
    theme: Literal["dark", "light"] = Field("dark", description="UI theme")
    auto_clear_errors: bool = Field(True, description="Whether to auto-clear errors")

class PreferencesRequest(PreferencesBase):
    pass

class PreferencesResponse(PreferencesBase):
    model_config = ConfigDict(from_attributes=True)
    id: str = Field(..., description="Unique identifier")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

class CalculationListResponse(BaseModel):
    calculations: list[CalculationResponse]
    total: int = Field(..., ge=0, description="Total number of calculations")
    page: int = Field(..., ge=1, description="Current page number")
    page_size: int = Field(..., ge=1, description="Number of items per page")
    total_pages: int = Field(..., ge=0, description="Total number of pages")

class StatsResponse(BaseModel):
    total_calculations: int = Field(..., ge=0, description="Total number of calculations")
    operation_counts: dict[str, int] = Field(..., description="Count by operation type")
    error_rate: float = Field(..., ge=0, le=100, description="Percentage of calculations with errors")
    most_used_operation: Optional[str] = Field(None, description="Most frequently used operation")
    average_calculations_per_day: float = Field(..., ge=0, description="Average calculations per day")

class HealthResponse(BaseModel):
    status: str = Field("healthy", description="Service health status")