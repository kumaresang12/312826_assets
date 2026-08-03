from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Literal["P0", "P1", "P2", "P3", "P4"]
    complexity: Literal["low", "medium", "high"]
    estimated_hours: int = Field(ge=1)


class ComponentCreate(ComponentBase):
    assigned_to: Optional[str] = None


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[Literal["P0", "P1", "P2", "P3", "P4"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "testing", "deployed"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    assigned_to: Optional[str] = None


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2", "P3", "P4"]
    status: Literal["pending", "in_progress", "migrated", "testing", "deployed"]
    complexity: Literal["low", "medium", "high"]
    estimated_hours: int
    actual_hours: Optional[int] = None
    test_coverage: Optional[float] = None
    assigned_to: Optional[str] = None
    assigned_member_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(max_length=100)
    email: EmailStr = Field(max_length=255)
    role: Literal["react_expert", "junior_developer", "tech_lead", "qa_engineer"]
    skills: Optional[str] = Field(default=None, max_length=500)


class TeamMemberCreate(TeamMemberBase):
    is_active: bool = True


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    role: Optional[Literal["react_expert", "junior_developer", "tech_lead", "qa_engineer"]] = None
    skills: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    role: Literal["react_expert", "junior_developer", "tech_lead", "qa_engineer"]
    skills: Optional[str] = None
    is_active: bool
    components_assigned: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    severity: Literal["critical", "major", "minor", "trivial"]
    component_id: str
    reported_by: str = Field(max_length=100)


class DefectCreate(DefectBase):
    pass


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["critical", "major", "minor", "trivial"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    defect_number: str
    title: str
    description: str
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    component_id: str
    component_name: Optional[str] = None
    reported_by: str
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_components: int
    components_migrated: int
    components_in_progress: int
    components_pending: int
    migration_percentage: float
    total_defects: int
    open_defects: int
    critical_defects: int
    average_test_coverage: Optional[float] = None
    total_estimated_hours: int
    total_actual_hours: int