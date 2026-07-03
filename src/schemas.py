from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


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


# User schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    role: Literal["Solution Architect", "Project Manager", "Consultant", "Team Member"]


class UserResponse(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime


# Task schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_name: str = Field(max_length=300)
    step_id: str
    assigned_user_id: str
    status: Literal["Review", "Approval", "Input Required", "Completed"] = "Input Required"
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_name: Optional[str] = Field(default=None, max_length=300)
    assigned_user_id: Optional[str] = None
    status: Optional[Literal["Review", "Approval", "Input Required", "Completed"]] = None
    due_date: Optional[date] = None


class TaskResponse(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime


# Worklist Item
class WorklistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    task_status: Literal["Review", "Approval", "Input Required", "Completed"]
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    due_date: Optional[date] = None
    can_complete: bool


# Worklist Flat Response
class WorklistFlatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[WorklistItem]
    pagination: PaginationMeta


# Filter Option
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


# Worklist Filter Options
class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]