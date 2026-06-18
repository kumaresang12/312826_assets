from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Literal["pilot", "core", "enterprise"]
    java_version: Optional[str] = Field(default=None, max_length=50)
    target_python_version: str = Field(default="3.11", max_length=50)
    estimated_loc: Optional[int] = Field(default=None, ge=0)
    team_size: Optional[int] = Field(default=None, ge=1)
    target_date: date
    owner_name: Optional[str] = Field(default=None, max_length=200)
    owner_email: Optional[str] = Field(default=None, max_length=255)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["pilot", "core", "enterprise"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "parallel_run", "migrated", "rolled_back"]] = None
    java_version: Optional[str] = Field(default=None, max_length=50)
    target_python_version: Optional[str] = Field(default=None, max_length=50)
    estimated_loc: Optional[int] = Field(default=None, ge=0)
    team_size: Optional[int] = Field(default=None, ge=1)
    target_date: Optional[date] = None
    owner_name: Optional[str] = Field(default=None, max_length=200)
    owner_email: Optional[str] = Field(default=None, max_length=255)
    migration_progress: Optional[int] = Field(default=None, ge=0, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    priority: Literal["pilot", "core", "enterprise"]
    status: Literal["pending", "in_progress", "testing", "parallel_run", "migrated", "rolled_back"]
    java_version: Optional[str] = None
    target_python_version: str
    estimated_loc: Optional[int] = None
    team_size: Optional[int] = None
    target_date: date
    owner_name: Optional[str] = None
    owner_email: Optional[str] = None
    migration_progress: int
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Milestone Schemas
class MilestoneBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: date


class MilestoneCreate(MilestoneBase):
    pass


class MilestoneUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: Optional[date] = None
    status: Optional[Literal["pending", "in_progress", "completed", "overdue"]] = None


class MilestoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    name: str
    description: Optional[str] = None
    due_date: date
    status: Literal["pending", "in_progress", "completed", "overdue"]
    created_at: datetime
    updated_at: datetime


class MilestoneListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MilestoneResponse]


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["developer", "architect", "tech_lead", "devops", "qa", "product_owner"]
    java_experience_years: Optional[int] = Field(default=None, ge=0)
    python_experience_years: int = Field(default=0, ge=0)


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["developer", "architect", "tech_lead", "devops", "qa", "product_owner"]] = None
    java_experience_years: Optional[int] = Field(default=None, ge=0)
    python_experience_years: Optional[int] = Field(default=None, ge=0)
    training_status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    training_progress: Optional[int] = Field(default=None, ge=0, le=100)
    modules_completed: Optional[int] = Field(default=None, ge=0)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["developer", "architect", "tech_lead", "devops", "qa", "product_owner"]
    java_experience_years: Optional[int] = None
    python_experience_years: int
    training_status: Literal["not_started", "in_progress", "completed"]
    training_progress: int
    modules_completed: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Test Result Schemas
class TestResultBase(BaseModel):
    application_id: str
    test_type: Literal["unit", "integration", "uat", "regression", "performance"]
    test_suite_name: str = Field(..., max_length=200)
    total_tests: int = Field(..., ge=0)
    passed_tests: int = Field(default=0, ge=0)
    failed_tests: int = Field(default=0, ge=0)
    blocked_tests: int = Field(default=0, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestResultCreate(TestResultBase):
    pass


class TestResultUpdate(BaseModel):
    test_suite_name: Optional[str] = Field(default=None, max_length=200)
    total_tests: Optional[int] = Field(default=None, ge=0)
    passed_tests: Optional[int] = Field(default=None, ge=0)
    failed_tests: Optional[int] = Field(default=None, ge=0)
    blocked_tests: Optional[int] = Field(default=None, ge=0)
    result: Optional[Literal["passed", "failed", "blocked", "in_progress"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    test_type: Literal["unit", "integration", "uat", "regression", "performance"]
    test_suite_name: str
    total_tests: int
    passed_tests: int
    failed_tests: int
    blocked_tests: int
    pass_rate: float
    result: Literal["passed", "failed", "blocked", "in_progress"]
    notes: Optional[str] = None
    executed_at: datetime
    created_at: datetime
    updated_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: dict[str, int]
    applications_by_priority: dict[str, int]
    overall_migration_progress: float
    total_team_members: int
    training_completion_rate: float
    average_uat_pass_rate: float
    applications_at_risk: int