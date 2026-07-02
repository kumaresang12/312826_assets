from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


class FilterCounts(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    all: int
    created_by_me: int
    assigned_to_me: int


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    initials: str
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    initials: str
    avatar_url: Optional[str] = None
    created_at: datetime


class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    description: Optional[str] = None


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    created_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    assigned_user_ids: List[str] = Field(default_factory=list)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client: ClientResponse
    status: Literal["active", "archived"]
    is_shared: bool
    is_favorite: bool
    created_by: UserSummary
    assigned_users: List[UserSummary]
    assigned_users_count: int
    created_at: datetime
    updated_at: datetime
    archived_at: Optional[datetime] = None


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta
    filter_counts: FilterCounts


class ArchiveSuccessResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    project: ProjectResponse


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str