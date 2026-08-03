from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int

# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: str
    status: Literal["active", "completed", "archived"]
    due_date: Optional[date] = None

class ProjectRequest(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal["active", "completed", "archived"]] = None
    due_date: Optional[date] = None

class ProjectResponse(ProjectBase):
    id: str
    task_count: int = Field(..., ge=0)
    completed_tasks: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime

# Task schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = None
    project_id: str
    assignee_id: Optional[str] = None
    status: Literal["todo", "in_progress", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None

class TaskRequest(TaskBase):
    pass

class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    project_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None

class TaskResponse(TaskBase):
    id: str
    project_name: str
    assignee_name: Optional[str] = None
    assignee_avatar: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

# TeamMember schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=200)
    role: Literal["admin", "manager", "developer", "designer", "qa"]
    avatar_url: Optional[str] = Field(None, max_length=500)

class TeamMemberRequest(TeamMemberBase):
    pass

class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=200)
    role: Optional[Literal["admin", "manager", "developer", "designer", "qa"]] = None
    avatar_url: Optional[str] = Field(None, max_length=500)

class TeamMemberResponse(TeamMemberBase):
    id: str
    assigned_tasks: int = Field(..., ge=0)
    completed_tasks: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime