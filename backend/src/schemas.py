"""
Pydantic schemas for Planify project management application.
"""
from datetime import date, datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


# ============== ENUMS ==============

class ProjectStatus(str, Enum):
    """Project status enum."""
    PLANNING = "planning"
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    OVERDUE = "overdue"


class TaskStatus(str, Enum):
    """Task status enum."""
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


class UserRole(str, Enum):
    """User role enum."""
    ADMIN = "admin"
    MEMBER = "member"


class UserStatus(str, Enum):
    """User status enum."""
    ACTIVE = "active"
    INACTIVE = "inactive"
    PENDING = "pending"


# ============== USER SCHEMAS ==============

class UserBase(BaseModel):
    """Base user fields."""
    full_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.PENDING
    avatar_color: str = Field(default="#6366F1", pattern=r"^#[0-9A-Fa-f]{6}$")


class UserCreate(UserBase):
    """Schema for creating a user."""
    pass


class UserUpdate(BaseModel):
    """Schema for updating a user."""
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class User(UserBase):
    """User response schema with all fields."""
    id: str
    joined_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class UserWithDetails(User):
    """User with additional computed details."""
    assigned_projects: list["ProjectSummary"] = []
    task_count: int = 0


# ============== PROJECT SCHEMAS ==============

class ProjectBase(BaseModel):
    """Base project fields."""
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    """Schema for creating a project."""
    member_ids: list[str] = []


class ProjectUpdate(BaseModel):
    """Schema for updating a project."""
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class Project(ProjectBase):
    """Project response schema."""
    id: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class ProjectSummary(BaseModel):
    """Minimal project info for listings."""
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    task_count: int = 0


class MemberSummary(BaseModel):
    """Minimal member info for listings."""
    id: str
    full_name: str
    initials: str
    avatar_color: str


class ProjectWithDetails(Project):
    """Project with computed details for dashboard."""
    members: list[MemberSummary] = []
    total_tasks: int = 0
    completed_tasks: int = 0
    progress_percent: int = 0


# ============== TASK SCHEMAS ==============

class TaskBase(BaseModel):
    """Base task fields."""
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[date] = None
    assigned_to: Optional[str] = None


class TaskCreate(TaskBase):
    """Schema for creating a task."""
    project_id: str


class TaskUpdate(BaseModel):
    """Schema for updating a task."""
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None
    assigned_to: Optional[str] = None


class Task(TaskBase):
    """Task response schema."""
    id: str
    project_id: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class TaskSummary(BaseModel):
    """Task summary for project details."""
    completed: int = 0
    in_progress: int = 0
    overdue: int = 0
    total: int = 0


# ============== PROJECT MEMBER SCHEMAS ==============

class ProjectMemberCreate(BaseModel):
    """Schema for adding a member to a project."""
    user_id: str


class ProjectMember(BaseModel):
    """Project member association."""
    id: str
    project_id: str
    user_id: str
    assigned_at: datetime
    assigned_by: Optional[str] = None
    
    class Config:
        from_attributes = True


# ============== DASHBOARD SCHEMAS ==============

class DashboardStats(BaseModel):
    """Dashboard statistics."""
    total_projects: int = 0
    on_track_projects: int = 0
    at_risk_projects: int = 0
    planning_projects: int = 0
    overdue_projects: int = 0
    total_tasks: int = 0
    total_users: int = 0
    admin_users: int = 0
    member_users: int = 0
    active_users: int = 0
    pending_users: int = 0


# ============== PAGINATION SCHEMAS ==============

class PaginatedResponse(BaseModel):
    """Generic paginated response."""
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


class ProjectsListResponse(BaseModel):
    """Paginated projects list response."""
    items: list[ProjectWithDetails]
    total: int
    page: int
    page_size: int
    total_pages: int


class UsersListResponse(BaseModel):
    """Paginated users list response."""
    items: list[UserWithDetails]
    total: int
    page: int
    page_size: int
    total_pages: int


# Forward reference update
ProjectSummary.model_rebuild()
UserWithDetails.model_rebuild()
