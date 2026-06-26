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


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    wave: int = Field(..., ge=0, le=4)
    description: str = Field(..., max_length=500)


class ModuleCreate(ModuleBase):
    traffic_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_load_time_ms: Optional[int] = Field(default=None, ge=0)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    wave: Optional[int] = Field(default=None, ge=0, le=4)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["not_started", "in_progress", "testing", "deployed", "deprecated"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    traffic_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_load_time_ms: Optional[int] = Field(default=None, ge=0)


class ModuleResponse(ModuleBase):
    id: str
    status: Literal["not_started", "in_progress", "testing", "deployed", "deprecated"]
    progress_percent: int
    traffic_percent: Optional[int] = None
    target_load_time_ms: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# Audit Schemas
class AuditBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    audit_type: Literal["security_scan", "performance_test", "compliance_check", "code_review"]
    audit_date: date


class AuditCreate(AuditBase):
    module_id: str
    result: Optional[Literal["passed", "failed", "pending"]] = None
    findings: Optional[str] = Field(default=None, max_length=2000)
    auditor_name: Optional[str] = Field(default=None, max_length=100)


class AuditUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    audit_type: Optional[Literal["security_scan", "performance_test", "compliance_check", "code_review"]] = None
    audit_date: Optional[date] = None
    result: Optional[Literal["passed", "failed", "pending"]] = None
    findings: Optional[str] = Field(default=None, max_length=2000)
    auditor_name: Optional[str] = Field(default=None, max_length=100)


class AuditResponse(AuditBase):
    id: str
    module_id: str
    module_name: Optional[str] = None
    result: Literal["passed", "failed", "pending"]
    findings: Optional[str] = None
    auditor_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AuditListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    priority: Literal["low", "medium", "high", "critical"]


class TaskCreate(TaskBase):
    module_id: str
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: Optional[date] = None
    assignee: Optional[str] = Field(default=None, max_length=100)


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["todo", "in_progress", "blocked", "done"]] = None
    due_date: Optional[date] = None
    assignee: Optional[str] = Field(default=None, max_length=100)


class TaskResponse(TaskBase):
    id: str
    module_id: str
    module_name: Optional[str] = None
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "blocked", "done"]
    due_date: Optional[date] = None
    assignee: Optional[str] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_completed: int
    modules_in_progress: int
    overall_progress_percent: int
    total_tasks: int
    tasks_done: int
    tasks_overdue: int
    audits_passed: int
    audits_failed: int
    audits_pending: int