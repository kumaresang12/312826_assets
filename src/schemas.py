"""Pydantic schemas for request/response validation."""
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


# Phase Schemas
class PhaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_number: int = Field(ge=0, le=10)
    name: str = Field(max_length=100)
    description: str = Field(max_length=1000)
    budget: float = Field(ge=0)
    start_date: date
    end_date: date
    key_deliverables: Optional[str] = Field(default=None, max_length=2000)


class PhaseCreate(PhaseBase):
    pass


class PhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    budget: Optional[float] = Field(default=None, ge=0)
    budget_spent: Optional[float] = Field(default=None, ge=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal['not_started', 'in_progress', 'completed', 'blocked']] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    key_deliverables: Optional[str] = Field(default=None, max_length=2000)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_number: int
    name: str
    description: str
    budget: float
    budget_spent: float
    start_date: date
    end_date: date
    status: Literal['not_started', 'in_progress', 'completed', 'blocked']
    progress_percent: int
    key_deliverables: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=150)
    component_type: Literal['ui_component', 'route', 'dashboard', 'form', 'admin_panel', 'realtime_module']
    phase_id: str
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    component_type: Optional[Literal['ui_component', 'route', 'dashboard', 'form', 'admin_panel', 'realtime_module']] = None
    phase_id: Optional[str] = None
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    status: Optional[Literal['pending', 'in_progress', 'migrated', 'tested', 'deployed']] = None
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    component_type: Literal['ui_component', 'route', 'dashboard', 'form', 'admin_panel', 'realtime_module']
    phase_id: str
    phase_name: Optional[str] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    status: Literal['pending', 'in_progress', 'migrated', 'tested', 'deployed']
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    test_coverage: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Risk Schemas
class RiskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    severity: Literal['low', 'medium', 'high', 'critical']
    phase_id: Optional[str] = None
    mitigation_plan: Optional[str] = Field(default=None, max_length=2000)
    owner: Optional[str] = Field(default=None, max_length=100)


class RiskCreate(RiskBase):
    pass


class RiskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    status: Optional[Literal['identified', 'mitigating', 'resolved', 'accepted']] = None
    phase_id: Optional[str] = None
    mitigation_plan: Optional[str] = Field(default=None, max_length=2000)
    owner: Optional[str] = Field(default=None, max_length=100)


class RiskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    severity: Literal['low', 'medium', 'high', 'critical']
    status: Literal['identified', 'mitigating', 'resolved', 'accepted']
    phase_id: Optional[str] = None
    phase_name: Optional[str] = None
    mitigation_plan: Optional[str] = None
    owner: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RiskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RiskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_phases: int
    completed_phases: int
    total_components: int
    migrated_components: int
    total_budget: float
    budget_spent: float
    active_risks: int
    critical_risks: int
    overall_progress_percent: int