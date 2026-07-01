from datetime import datetime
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


class ClientCreateRequest(ClientBase):
    pass


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    total: int


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["Active", "On Hold", "Completed", "Archived"] = "Active"


class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["Active", "On Hold", "Completed", "Archived"] = "Active"


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["Active", "On Hold", "Completed", "Archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["Active", "On Hold", "Completed", "Archived"]
    client_id: str
    client_name: str
    step_count: int = 0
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


# Step Schemas
class StepBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["Not Started", "In Progress", "Completed", "Blocked"] = "Not Started"
    order_index: int = Field(default=0, ge=0)


class StepCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["Not Started", "In Progress", "Completed", "Blocked"] = "Not Started"
    order_index: Optional[int] = Field(default=None, ge=0)


class StepUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["Not Started", "In Progress", "Completed", "Blocked"]] = None
    order_index: Optional[int] = Field(default=None, ge=0)


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["Not Started", "In Progress", "Completed", "Blocked"]
    order_index: int
    project_id: str
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]
    total: int


# Task Schemas
class TaskStatusUpdateRequest(BaseModel):
    status: Literal["Pending", "Completed"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_type: Literal["Review", "Approve", "Input Required"]
    status: Literal["Pending", "Completed"]
    assigned_at: datetime
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Project Detail Response (includes steps)
class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["Active", "On Hold", "Completed", "Archived"]
    client_id: str
    client_name: str
    steps: List[StepResponse]
    created_at: datetime
    updated_at: datetime


# Filter Options
class FilterOptionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionItem]
    projects: List[FilterOptionItem]
    task_types: List[str]