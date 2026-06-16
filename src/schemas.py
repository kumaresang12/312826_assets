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


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    client_id: str
    status: Optional[Literal['active', 'completed', 'archived']] = 'active'


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    client_id: Optional[str] = None
    status: Optional[Literal['active', 'completed', 'archived']] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal['active', 'completed', 'archived'] = 'active'
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]


# Step Schemas
class StepBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    project_id: str
    journey_id: Optional[str] = None
    is_deleted: bool = False


class StepCreate(StepBase):
    pass


class StepUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    journey_id: Optional[str] = None
    is_deleted: Optional[bool] = None


class StepResponse(StepBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Journey Schemas
class JourneyBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    project_id: str
    is_deleted: bool = False


class JourneyCreate(JourneyBase):
    pass


class JourneyUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    is_deleted: Optional[bool] = None


class JourneyResponse(JourneyBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_id: str
    assigned_user_id: str
    task_type: Literal['Review', 'Approval', 'Input Required']
    status: Literal['pending', 'completed'] = 'pending'
    assigned_at: datetime


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_id: Optional[str] = None
    assigned_user_id: Optional[str] = None
    task_type: Optional[Literal['Review', 'Approval', 'Input Required']] = None
    status: Optional[Literal['pending', 'completed']] = None
    assigned_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal['pending', 'completed']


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
    journey_name: Optional[str] = None
    task_type: Literal['Review', 'Approval', 'Input Required']
    status: Literal['pending', 'completed']
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# Grouped Task Schemas
class ProjectGroupedTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[TaskResponse]


class ClientGroupedTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[ProjectGroupedTasks]


class GroupedTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroupedTasks]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    pagination: PaginationMeta


# Dashboard Schemas
class TasksByTypeItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: str
    count: int = Field(ge=0)


class TasksByClientItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    count: int = Field(ge=0)


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pending_tasks: int = Field(ge=0)
    total_completed_tasks: int = Field(ge=0)
    tasks_by_type: List[TasksByTypeItem]
    tasks_by_client: List[TasksByClientItem]
    recent_activity: List[TaskResponse]


# Favorite Schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal['project', 'journey', 'step']
    item_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal['project', 'journey', 'step']
    item_id: str
    item_name: str
    item_description: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    category: Literal['template', 'accelerator', 'journey', 'integration']
    description: str = Field(max_length=2000)
    short_description: Optional[str] = Field(default=None, max_length=255)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    popularity: int = Field(default=0, ge=0)
    tags: Optional[List[str]] = None


class MarketplaceItemCreate(MarketplaceItemBase):
    pass


class MarketplaceItemUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    category: Optional[Literal['template', 'accelerator', 'journey', 'integration']] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    short_description: Optional[str] = Field(default=None, max_length=255)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    popularity: Optional[int] = Field(default=None, ge=0)
    tags: Optional[List[str]] = None


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta