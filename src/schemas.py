from datetime import datetime, date
from typing import Optional, List, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Category Schemas
class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    color_code: str = Field(default="#6B7280", max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    color_code: Optional[str] = Field(default=None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    color_code: str
    work_item_count: int = 0
    created_at: datetime
    updated_at: datetime


# Status History Schemas
class StatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    work_item_id: str
    previous_status: Optional[Literal["pending", "in_progress", "on_hold", "completed", "cancelled"]] = None
    new_status: Literal["pending", "in_progress", "on_hold", "completed", "cancelled"]
    comment: Optional[str] = None
    changed_at: datetime


# Work Item Schemas
class WorkItemBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["pending", "in_progress", "on_hold", "completed", "cancelled"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    category_id: Optional[str] = None
    assigned_to: Optional[str] = Field(default=None, max_length=255)


class WorkItemCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["pending", "in_progress", "on_hold", "completed", "cancelled"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    category_id: Optional[str] = None
    assigned_to: Optional[str] = Field(default=None, max_length=255)


class WorkItemUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[Literal["pending", "in_progress", "on_hold", "completed", "cancelled"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[date] = None
    category_id: Optional[str] = None
    assigned_to: Optional[str] = Field(default=None, max_length=255)


class StatusUpdateRequest(BaseModel):
    status: Literal["pending", "in_progress", "on_hold", "completed", "cancelled"]
    comment: Optional[str] = Field(default=None, max_length=1000)


class WorkItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_number: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "on_hold", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    assigned_to: Optional[str] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class WorkItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_number: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "on_hold", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    assigned_to: Optional[str] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime
    status_history: List[StatusHistoryResponse] = []


class WorkItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class WorkItemSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total: int = 0
    pending: int = 0
    in_progress: int = 0
    on_hold: int = 0
    completed: int = 0
    cancelled: int = 0
    overdue: int = 0