from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category_id: Optional[str] = None
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[datetime] = None
    status: Literal["pending", "completed", "archived"] = "pending"

class TaskRequest(TaskBase):
    pass

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    category_name: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

class CategoryBase(BaseModel):
    name: str = Field(..., max_length=100)
    color: str = Field("#3B82F6", max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")
    description: Optional[str] = Field(None, max_length=500)

class CategoryRequest(CategoryBase):
    pass

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_count: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime

class ProfileBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: Optional[str] = Field(None, max_length=150)
    timezone: str = Field("UTC", max_length=50)
    theme: Literal["light", "dark", "auto"] = "light"
    notifications_enabled: bool = True

class ProfileRequest(ProfileBase):
    pass

class ProfileResponse(ProfileBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    total_tasks: int = Field(..., ge=0)
    completed_tasks: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime

class StatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = Field(..., ge=0)
    pending_tasks: int = Field(..., ge=0)
    completed_tasks: int = Field(..., ge=0)
    overdue_tasks: int = Field(..., ge=0)
    completion_rate: float = Field(..., ge=0, le=100)
    category_breakdown: List[dict] = Field(default_factory=list)

class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tasks: List[TaskResponse]
    total: int
    page: int
    page_size: int