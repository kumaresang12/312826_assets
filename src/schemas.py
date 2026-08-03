from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal['planned', 'active', 'completed', 'cancelled']] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal['planned', 'active', 'completed', 'cancelled']
    application_count: int = 0
    created_at: datetime
    updated_at: datetime


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: str = Field(..., max_length=500)
    priority: Literal['low', 'medium', 'high', 'critical']


class ApplicationCreate(ApplicationBase):
    wave_id: Optional[str] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=255)
    estimated_effort_days: Optional[int] = Field(default=None, ge=1, le=365)


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    status: Optional[Literal['pending', 'in_progress', 'testing', 'completed', 'on_hold']] = None
    wave_id: Optional[str] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=255)
    estimated_effort_days: Optional[int] = Field(default=None, ge=1, le=365)
    completion_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: str
    priority: Literal['low', 'medium', 'high', 'critical']
    status: Literal['pending', 'in_progress', 'testing', 'completed', 'on_hold']
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    owner: Optional[str] = None
    repository_url: Optional[str] = None
    estimated_effort_days: Optional[int] = None
    completion_percentage: int = 0
    defect_count: int = 0
    created_at: datetime
    updated_at: datetime


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., max_length=2000)
    severity: Literal['low', 'medium', 'high', 'critical']


class DefectCreate(DefectBase):
    application_id: str
    reported_by: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    defect_number: str
    title: str
    description: str
    application_id: str
    application_name: str
    severity: Literal['low', 'medium', 'high', 'critical']
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Dashboard Stats
class DashboardStats(BaseModel):
    total_applications: int = 0
    completed_applications: int = 0
    in_progress_applications: int = 0
    pending_applications: int = 0
    total_waves: int = 0
    active_waves: int = 0
    open_defects: int = 0
    critical_defects: int = 0
    overall_completion_percentage: int = 0


# Paginated Response Schemas
class PaginatedApplicationsResponse(BaseModel):
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWavesResponse(BaseModel):
    items: list[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDefectsResponse(BaseModel):
    items: list[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int