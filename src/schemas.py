from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Enums
ProjectStatus = Literal["planning", "in_progress", "testing", "completed", "on_hold"]
Priority = Literal["low", "medium", "high", "critical"]
DatabaseType = Literal["mysql", "postgresql", "oracle"]
CodebaseSize = Literal["small", "medium", "large"]
TaskStatus = Literal["pending", "in_progress", "completed", "blocked"]
TaskType = Literal["controller_migration", "model_migration", "middleware_migration", "validation_migration", "test_migration", "configuration", "optimization"]
DeveloperSkill = Literal["laravel", "spring_boot", "mysql", "jpa", "rest_api", "junit"]

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: str
    priority: Priority
    estimated_hours: int = Field(..., ge=1)
    laravel_version: Optional[str] = Field(None, max_length=50)
    target_spring_boot_version: Optional[str] = Field(None, max_length=50)
    database_type: DatabaseType = "mysql"
    codebase_size: CodebaseSize = "small"
    deadline: Optional[date] = None

class ProjectRequest(ProjectBase):
    status: ProjectStatus = "planning"
    actual_hours: Optional[int] = Field(None, ge=0)

class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    priority: Optional[Priority] = None
    status: Optional[ProjectStatus] = None
    estimated_hours: Optional[int] = Field(None, ge=1)
    actual_hours: Optional[int] = Field(None, ge=0)
    laravel_version: Optional[str] = Field(None, max_length=50)
    target_spring_boot_version: Optional[str] = Field(None, max_length=50)
    database_type: Optional[DatabaseType] = None
    codebase_size: Optional[CodebaseSize] = None
    deadline: Optional[date] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: ProjectStatus
    actual_hours: Optional[int] = None
    completion_percentage: float = Field(..., ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Task schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=255)
    task_type: TaskType
    estimated_hours: int = Field(..., ge=1)
    laravel_file_path: Optional[str] = Field(None, max_length=500)
    spring_boot_file_path: Optional[str] = Field(None, max_length=500)

class TaskRequest(TaskBase):
    project_id: str
    description: Optional[str] = None
    status: TaskStatus = "pending"
    priority: Priority = "medium"
    assigned_to: Optional[str] = None
    actual_hours: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = None

class TaskUpdate(BaseModel):
    project_id: Optional[str] = None
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    task_type: Optional[TaskType] = None
    status: Optional[TaskStatus] = None
    priority: Optional[Priority] = None
    assigned_to: Optional[str] = None
    estimated_hours: Optional[int] = Field(None, ge=1)
    actual_hours: Optional[int] = Field(None, ge=0)
    laravel_file_path: Optional[str] = Field(None, max_length=500)
    spring_boot_file_path: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    project_id: str
    project_name: Optional[str] = None
    description: Optional[str] = None
    status: TaskStatus
    priority: Priority
    assigned_to: Optional[str] = None
    assigned_developer_name: Optional[str] = None
    actual_hours: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Developer schemas
class DeveloperBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    skills: List[DeveloperSkill]
    hourly_rate: Optional[Decimal] = Field(None, ge=0)

class DeveloperRequest(DeveloperBase):
    available: bool = True
    current_project_id: Optional[str] = None

class DeveloperUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    skills: Optional[List[DeveloperSkill]] = None
    hourly_rate: Optional[Decimal] = Field(None, ge=0)
    available: Optional[bool] = None
    current_project_id: Optional[str] = None

class DeveloperResponse(DeveloperBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    available: bool
    current_project_id: Optional[str] = None
    current_project_name: Optional[str] = None
    active_tasks_count: int = Field(..., ge=0)
    total_hours_logged: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime