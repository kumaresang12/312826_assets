from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    wave_number: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    wave_number: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    wave_number: int
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    component_count: int = 0
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    wave_id: str
    description: Optional[str] = Field(default=None, max_length=500)
    original_language: Literal["cpp", "c", "java"] = "cpp"
    target_language: Literal["python"] = "python"
    status: Literal["pending", "in_progress", "testing", "completed", "failed"] = "pending"
    test_coverage: float = Field(default=0, ge=0, le=100)
    defect_count: int = Field(default=0, ge=0)
    lines_of_code: Optional[int] = Field(default=None, ge=0)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    wave_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "failed"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    defect_count: Optional[int] = Field(default=None, ge=0)
    lines_of_code: Optional[int] = Field(default=None, ge=0)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    wave_id: str
    wave_name: Optional[str] = None
    description: Optional[str] = None
    original_language: Literal["cpp", "c", "java"]
    target_language: Literal["python"]
    status: Literal["pending", "in_progress", "testing", "completed", "failed"]
    test_coverage: float
    defect_count: int
    lines_of_code: Optional[int] = None
    defect_density: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Gate Schemas
class QualityGateCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: str
    component_id: str
    gate_type: Literal["functional_parity", "test_coverage", "defect_density", "performance", "data_integrity"]
    result: Literal["pass", "fail", "pending"] = "pending"
    threshold_value: Optional[float] = None
    actual_value: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityGateUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    result: Optional[Literal["pass", "fail", "pending"]] = None
    actual_value: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    wave_name: Optional[str] = None
    component_id: str
    component_name: Optional[str] = None
    gate_type: Literal["functional_parity", "test_coverage", "defect_density", "performance", "data_integrity"]
    result: Literal["pass", "fail", "pending"]
    threshold_value: Optional[float] = None
    actual_value: Optional[float] = None
    notes: Optional[str] = None
    assessed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class QualityGateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityGateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int = 0
    waves_completed: int = 0
    waves_in_progress: int = 0
    total_components: int = 0
    components_completed: int = 0
    components_in_progress: int = 0
    components_failed: int = 0
    average_test_coverage: float = 0.0
    total_quality_gates: int = 0
    quality_gates_passed: int = 0
    quality_gates_failed: int = 0
    quality_gates_pending: int = 0