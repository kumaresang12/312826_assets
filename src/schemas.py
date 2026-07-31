from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Team Schemas
class TeamBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    member_count: int = Field(default=1, ge=1)
    lead_name: Optional[str] = Field(None, max_length=100)


class TeamCreate(TeamBase):
    pass


class TeamUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    member_count: Optional[int] = Field(None, ge=1)
    lead_name: Optional[str] = Field(None, max_length=100)


class TeamResponse(TeamBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    modules_assigned: int = 0
    created_at: datetime
    updated_at: datetime


class TeamListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    wave: int = Field(..., ge=1, le=5)
    team_id: str
    estimated_hours: Optional[int] = Field(None, ge=1)
    due_date: Optional[date] = None
    components_count: int = Field(default=0, ge=0)


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    wave: Optional[int] = Field(None, ge=1, le=5)
    team_id: Optional[str] = None
    status: Optional[Literal['not_started', 'in_progress', 'testing', 'completed', 'blocked']] = None
    progress: Optional[int] = Field(None, ge=0, le=100)
    estimated_hours: Optional[int] = Field(None, ge=1)
    actual_hours: Optional[int] = Field(None, ge=0)
    due_date: Optional[date] = None
    components_count: Optional[int] = Field(None, ge=0)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    team_id: str
    team_name: str = ""
    status: Literal['not_started', 'in_progress', 'testing', 'completed', 'blocked']
    progress: int
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    due_date: Optional[date] = None
    components_count: int
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    severity: Literal['p0', 'p1', 'p2', 'p3']
    module_id: str
    reported_by: Optional[str] = Field(None, max_length=100)


class DefectCreate(DefectBase):
    pass


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    severity: Optional[Literal['p0', 'p1', 'p2', 'p3']] = None
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    module_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    severity: Literal['p0', 'p1', 'p2', 'p3']
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    module_id: str
    module_name: str = ""
    reported_by: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    completed_modules: int
    in_progress_modules: int
    blocked_modules: int
    overall_progress: int
    total_defects: int
    open_defects: int
    p0_defects: int
    p1_defects: int
    days_without_critical_defect: int
    total_teams: int