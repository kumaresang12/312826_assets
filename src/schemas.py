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


# Client schemas
class ClientBase(BaseModel):
    name: str = Field(..., max_length=255)


class ClientCreate(ClientBase):
    pass


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=255)
    client_id: str


class ProjectCreate(ProjectBase):
    pass


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]


# Journey schemas
class JourneyBase(BaseModel):
    name: str = Field(..., max_length=255)
    project_id: str


class JourneyCreate(JourneyBase):
    pass


class JourneyResponse(JourneyBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Step schemas
class StepBase(BaseModel):
    name: str = Field(..., max_length=255)
    project_id: str
    journey_id: Optional[str] = None


class StepCreate(StepBase):
    pass


class StepResponse(StepBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Task schemas
class TaskBase(BaseModel):
    client_id: str
    client_name: str = Field(..., max_length=255)
    project_id: str
    project_name: str = Field(..., max_length=255)
    step_id: str
    step_name: str = Field(..., max_length=255)
    journey_id: Optional[str] = None
    journey_name: Optional[str] = Field(default=None, max_length=255)
    task_type: Literal["Review", "Approve", "Provide Input"]
    status: Literal["Mark as completed", "Completed"] = "Mark as completed"
    assigned_to_user_id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class TaskCreate(TaskBase):
    pass


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["Mark as completed", "Completed"]


class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    total_pages: int = Field(..., ge=0)