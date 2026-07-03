from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Filter Option
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


# Worklist Task
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["Pending", "Completed"]
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTask]
    pagination: PaginationMeta


# Worklist Filters Response
class WorklistFiltersResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Task Response
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["Pending", "Completed"]
    step_id: str
    assigned_user_id: Optional[str] = None
    assigned_user_name: Optional[str] = None
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# User schemas
class UserBase(BaseModel):
    user_name: str
    email: str
    role: Literal["Solution Architect", "Project Manager", "Consultant", "Developer", "Analyst"]
    title: str
    avatar_url: Optional[str] = None


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    user_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[Literal["Solution Architect", "Project Manager", "Consultant", "Developer", "Analyst"]] = None
    title: Optional[str] = None
    avatar_url: Optional[str] = None


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Client schemas
class ClientBase(BaseModel):
    client_name: str
    description: Optional[str] = None


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    client_name: Optional[str] = None
    description: Optional[str] = None


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Project schemas
class ProjectBase(BaseModel):
    project_name: str
    client_id: str
    description: Optional[str] = None
    status: Literal["Active", "Completed", "On Hold", "Cancelled"] = "Active"


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    project_name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["Active", "Completed", "On Hold", "Cancelled"]] = None


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Step schemas
class StepBase(BaseModel):
    step_name: str
    project_id: str
    phase_name: Optional[str] = None
    order_index: int = 0


class StepCreate(StepBase):
    pass


class StepUpdate(BaseModel):
    step_name: Optional[str] = None
    phase_name: Optional[str] = None
    order_index: Optional[int] = None


class StepResponse(StepBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Task schemas
class TaskBase(BaseModel):
    task_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["Pending", "Completed"] = "Pending"
    step_id: str
    assigned_user_id: Optional[str] = None
    description: Optional[str] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    task_name: Optional[str] = None
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    status: Optional[Literal["Pending", "Completed"]] = None
    assigned_user_id: Optional[str] = None
    description: Optional[str] = None


# Activity schemas
class ActivityBase(BaseModel):
    user_id: str
    activity_type: Literal["task_completed", "task_assigned", "project_created", "project_updated", "comment_added"]
    description: str
    entity_type: Literal["task", "project", "client"]
    entity_id: str
    entity_name: str


class ActivityCreate(ActivityBase):
    pass


class ActivityResponse(ActivityBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    timestamp: datetime