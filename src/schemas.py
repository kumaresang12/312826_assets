from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: str = Field(..., max_length=500)
    java_technology: str = Field(..., max_length=100)
    python_technology: str = Field(..., max_length=100)
    priority: Literal['high', 'medium', 'low']
    status: Literal['pending', 'in_progress', 'completed', 'on_hold'] = 'pending'
    estimated_hours: Optional[int] = Field(None, ge=0)
    completion_percentage: int = Field(0, ge=0, le=100)

class ModuleRequest(ModuleBase):
    pass

class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    java_technology: Optional[str] = Field(None, max_length=100)
    python_technology: Optional[str] = Field(None, max_length=100)
    priority: Optional[Literal['high', 'medium', 'low']] = None
    status: Optional[Literal['pending', 'in_progress', 'completed', 'on_hold']] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    completion_percentage: Optional[int] = Field(None, ge=0, le=100)

class ModuleResponse(ModuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: str = Field(..., max_length=500)
    type: Literal['batch', 'streaming', 'api']
    schedule_cron: str = Field(..., max_length=100)
    status: Literal['active', 'inactive', 'migrated', 'deprecated'] = 'active'
    java_class: Optional[str] = Field(None, max_length=200)
    python_dag: Optional[str] = Field(None, max_length=200)
    config_json: dict[str, Any] = Field(default_factory=dict)

class PipelineRequest(PipelineBase):
    pass

class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    type: Optional[Literal['batch', 'streaming', 'api']] = None
    schedule_cron: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal['active', 'inactive', 'migrated', 'deprecated']] = None
    java_class: Optional[str] = Field(None, max_length=200)
    python_dag: Optional[str] = Field(None, max_length=200)
    config_json: Optional[dict[str, Any]] = None

class PipelineResponse(PipelineBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=1000)
    type: Literal['analysis', 'coding', 'testing', 'documentation', 'deployment']
    status: Literal['todo', 'in_progress', 'review', 'completed', 'blocked'] = 'todo'
    assignee: Optional[str] = Field(None, max_length=100)
    module_id: str
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: int = Field(0, ge=0)
    due_date: Optional[date] = None

class TaskRequest(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    type: Optional[Literal['analysis', 'coding', 'testing', 'documentation', 'deployment']] = None
    status: Optional[Literal['todo', 'in_progress', 'review', 'completed', 'blocked']] = None
    assignee: Optional[str] = Field(None, max_length=100)
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    due_date: Optional[date] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Pagination Response Schemas
class ModuleListResponse(BaseModel):
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int

class PipelineListResponse(BaseModel):
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int

class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int