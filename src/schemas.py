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


# Client Schemas
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=50)
    is_active: bool = True


class ClientCreateRequest(ClientBase):
    pass


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=50)
    is_active: Optional[bool] = None


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["Active", "On Hold", "Completed", "Archived"] = "Active"
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectCreateRequest(ProjectBase):
    pass


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: Optional[str] = None
    status: Optional[Literal["Active", "On Hold", "Completed", "Archived"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["Active", "On Hold", "Completed", "Archived"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskUpdateRequest(BaseModel):
    status: Literal["Mark as completed", "Completed"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    journey_id: Optional[str] = None
    task_type: Literal["Review", "Approve", "Input Required"]
    status: Literal["Mark as completed", "Completed"]
    assigned_to_user_id: str
    assigned_at: datetime
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approve: int = 0
    input_required: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pending_tasks: int
    tasks_by_type: TasksByType
    completed_today: int
    active_projects: int
    total_clients: int