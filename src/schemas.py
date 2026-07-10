from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class CategoryBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=50)
    color: str = Field(default="#6B7280", max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=50)
    color: str = Field(default="#6B7280", max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    color: Optional[str] = Field(default=None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    color: str
    created_at: datetime
    updated_at: datetime


class WorkItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["pending", "in_progress", "completed", "on_hold"] = "pending"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[datetime] = None
    category_id: Optional[str] = None


class WorkItemCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["pending", "in_progress", "completed", "on_hold"] = "pending"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[datetime] = None
    category_id: Optional[str] = None


class WorkItemUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["pending", "in_progress", "completed", "on_hold"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[datetime] = None
    category_id: Optional[str] = None


class WorkItemStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "in_progress", "completed", "on_hold"]


class WorkItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "on_hold"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[datetime] = None
    is_overdue: bool
    category_id: Optional[str] = None
    category: Optional[CategoryResponse] = None
    created_at: datetime
    updated_at: datetime


class WorkItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[WorkItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StatusCounts(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    completed: int = 0
    on_hold: int = 0


class PriorityCounts(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    low: int = 0
    medium: int = 0
    high: int = 0
    critical: int = 0


class WorkItemStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total: int
    by_status: StatusCounts
    by_priority: PriorityCounts
    overdue_count: int