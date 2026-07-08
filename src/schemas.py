from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Wave Schemas
class WaveBase(BaseModel):
    name: str = Field(max_length=100)
    phase: Literal['phase_0', 'phase_1a', 'phase_1b', 'phase_2']
    status: Literal['planning', 'in_progress', 'completed', 'blocked']
    priority: Literal['high', 'medium', 'low']
    description: Optional[str] = Field(None, max_length=500)
    start_date: date
    end_date: date

class WaveCreate(WaveBase):
    pass

class WaveUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal['planning', 'in_progress', 'completed', 'blocked']] = None
    priority: Optional[Literal['high', 'medium', 'low']] = None
    description: Optional[str] = Field(None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class Wave(WaveBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_count: int = Field(ge=0)
    completion_percentage: float = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(max_length=100)
    current_framework: Literal['angular', 'react']
    target_framework: Literal['angular', 'react']
    status: Literal['not_started', 'in_progress', 'testing', 'completed']
    wave_id: str
    file_path: Optional[str] = Field(None, max_length=500)
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    estimated_hours: Optional[int] = Field(None, ge=0)

class ComponentCreate(ComponentBase):
    pass

class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal['not_started', 'in_progress', 'testing', 'completed']] = None
    wave_id: Optional[str] = None
    file_path: Optional[str] = Field(None, max_length=500)
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    test_coverage: Optional[float] = Field(None, ge=0, le=100)

class Component(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    actual_hours: Optional[int] = Field(None, ge=0)
    test_coverage: Optional[float] = Field(None, ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(max_length=100)
    type: Literal['shell', 'remote', 'shared']
    status: Literal['configured', 'deployed', 'active', 'disabled']
    remote_entry: str = Field(max_length=500)
    version: str = Field(max_length=20)
    exposed_modules: Optional[List[str]] = []
    shared_dependencies: Optional[dict[str, str]] = {}
    health_check_url: Optional[str] = Field(None, max_length=500)

class ModuleCreate(ModuleBase):
    pass

class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal['configured', 'deployed', 'active', 'disabled']] = None
    remote_entry: Optional[str] = Field(None, max_length=500)
    version: Optional[str] = Field(None, max_length=20)
    exposed_modules: Optional[List[str]] = None
    shared_dependencies: Optional[dict[str, str]] = None
    health_check_url: Optional[str] = Field(None, max_length=500)
    rollback_version: Optional[str] = Field(None, max_length=20)

class Module(ModuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rollback_version: Optional[str] = Field(None, max_length=20)
    created_at: datetime
    updated_at: datetime

# Dashboard Metrics Schema
class DashboardMetrics(BaseModel):
    total_components: int = Field(ge=0)
    completed_components: int = Field(ge=0)
    active_waves: int = Field(ge=0)
    overall_progress: float = Field(ge=0, le=100)
    sprint_velocity: float
    lcp_improvement: float
    test_coverage: float = Field(ge=0, le=100)
    waves_by_status: dict[str, int]
    components_by_framework: dict[str, int]

# Paginated Response Schemas
class WaveListResponse(BaseModel):
    items: List[Wave]
    total: int
    page: int
    page_size: int

class ComponentListResponse(BaseModel):
    items: List[Component]
    total: int
    page: int
    page_size: int

class ModuleListResponse(BaseModel):
    items: List[Module]
    total: int
    page: int
    page_size: int