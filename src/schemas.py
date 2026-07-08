from pydantic import BaseModel, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Project schemas
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    organization: str
    codebase_size: Literal['small', 'medium', 'large']
    angular_version: Optional[str] = None
    react_version: Optional[str] = None
    target_completion: Optional[date] = None

class CreateProjectRequest(ProjectBase):
    pass

class UpdateProjectRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal['planning', 'in_progress', 'testing', 'completed', 'on_hold']] = None
    angular_version: Optional[str] = None
    react_version: Optional[str] = None
    target_completion: Optional[date] = None

class Project(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['planning', 'in_progress', 'testing', 'completed', 'on_hold']
    progress_percentage: int
    created_at: datetime
    updated_at: datetime

# Component schemas
class ComponentBase(BaseModel):
    project_id: str
    name: str
    component_type: Literal['component', 'service', 'directive', 'pipe', 'guard', 'resolver']
    complexity: Literal['low', 'medium', 'high']
    angular_path: Optional[str] = None
    estimated_hours: Optional[int] = None
    notes: Optional[str] = None

class CreateComponentRequest(ComponentBase):
    pass

class UpdateComponentRequest(BaseModel):
    name: Optional[str] = None
    status: Optional[Literal['pending', 'in_progress', 'migrated', 'tested', 'deployed']] = None
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    notes: Optional[str] = None

class Component(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'in_progress', 'migrated', 'tested', 'deployed']
    react_path: Optional[str] = None
    actual_hours: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Task schemas
class TaskBase(BaseModel):
    project_id: str
    title: str
    description: Optional[str] = None
    priority: Optional[Literal['low', 'medium', 'high']] = None
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[int] = None

class CreateTaskRequest(TaskBase):
    component_id: Optional[str] = None

class UpdateTaskRequest(BaseModel):
    component_id: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal['todo', 'in_progress', 'review', 'completed']] = None
    priority: Optional[Literal['low', 'medium', 'high']] = None
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None

class Task(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: Optional[str] = None
    status: Literal['todo', 'in_progress', 'review', 'completed']
    actual_hours: Optional[int] = None
    created_at: datetime
    updated_at: datetime