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


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal['todo', 'in_progress', 'in_review', 'done', 'cancelled'] = 'todo'
    priority: Literal['low', 'medium', 'high', 'urgent'] = 'medium'
    assignee_id: Optional[str] = None
    project_id: Optional[str] = None
    due_date: Optional[date] = None
    tags: Optional[List[str]] = Field(default_factory=list, max_length=10)


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[Literal['todo', 'in_progress', 'in_review', 'done', 'cancelled']] = None
    priority: Optional[Literal['low', 'medium', 'high', 'urgent']] = None
    assignee_id: Optional[str] = None
    project_id: Optional[str] = None
    due_date: Optional[date] = None
    tags: Optional[List[str]] = Field(default=None, max_length=10)


class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal['todo', 'in_progress', 'in_review', 'done', 'cancelled']


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: Literal['todo', 'in_progress', 'in_review', 'done', 'cancelled']
    priority: Literal['low', 'medium', 'high', 'urgent']
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool = False
    tags: List[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Project Schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal['active', 'archived', 'on_hold'] = 'active'
    color: str = Field(default='#6366f1', max_length=7, pattern=r'^#[0-9A-Fa-f]{6}$')


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal['active', 'archived', 'on_hold']] = None
    color: Optional[str] = Field(default=None, max_length=7, pattern=r'^#[0-9A-Fa-f]{6}$')


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal['active', 'archived', 'on_hold']
    color: str
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    avatar_url: Optional[str] = None


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Tags Response
class TagsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[str]