from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    tasks_by_status: Optional[dict[str, int]] = None


class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    step_id: Optional[str] = None
    step_name: str
    status: Literal["review", "completed", "input_required", "approval"]
    can_complete: bool
    due_date: Optional[date] = None


class WorklistFlatTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    step_id: Optional[str] = None
    step_name: str
    project_id: Optional[str] = None
    project_name: str
    client_id: Optional[str] = None
    client_name: str
    status: Literal["review", "completed", "input_required", "approval"]
    can_complete: bool
    due_date: Optional[date] = None


class WorklistProjectGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class WorklistClientGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistProjectGroup]


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistClientGroup]
    flat_items: Optional[List[WorklistFlatTask]] = None
    pagination: PaginationInfo
    summary: WorklistSummary


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: Optional[int] = None
    task_count: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: Optional[str] = None
    step_count: Optional[int] = None
    task_count: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_id: str
    step_name: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    client_id: Optional[str] = None
    client_name: Optional[str] = None
    assigned_user_id: str
    assigned_user_name: Optional[str] = None
    status: Literal["review", "completed", "input_required", "approval"]
    can_complete: Optional[bool] = None
    due_date: Optional[date] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["review", "completed", "input_required", "approval"]


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: str
    label: str
    count: Optional[int] = None


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    statuses: List[FilterOption]


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None