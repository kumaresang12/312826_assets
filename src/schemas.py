from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["foundation", "pilot", "core", "complete"]
    priority: int = Field(ge=1, le=15)
    planned_start_week: int = Field(ge=1, le=36)
    planned_end_week: int = Field(ge=1, le=36)
    assigned_member_id: Optional[str] = None
    angular_components_count: int = Field(default=0, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["foundation", "pilot", "core", "complete"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=15)
    planned_start_week: Optional[int] = Field(default=None, ge=1, le=36)
    planned_end_week: Optional[int] = Field(default=None, ge=1, le=36)
    actual_start_week: Optional[int] = Field(default=None, ge=1, le=36)
    actual_end_week: Optional[int] = Field(default=None, ge=1, le=36)
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    assigned_member_id: Optional[str] = None
    angular_components_count: Optional[int] = Field(default=None, ge=0)
    react_components_migrated: Optional[int] = Field(default=None, ge=0)
    test_coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["foundation", "pilot", "core", "complete"]
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]
    priority: int
    planned_start_week: int
    planned_end_week: int
    actual_start_week: Optional[int] = None
    actual_end_week: Optional[int] = None
    progress_percent: int
    assigned_member_id: Optional[str] = None
    assigned_member_name: Optional[str] = None
    angular_components_count: int
    react_components_migrated: int
    test_coverage_percent: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    email: str = Field(max_length=150)
    role: Literal["react_developer", "angular_developer", "tech_lead", "qa_engineer", "consultant"]
    fte_allocation: float = Field(default=1.0, ge=0, le=1)
    react_proficiency: Literal["none", "beginner", "intermediate", "advanced", "expert"] = "none"
    training_hours_completed: int = Field(default=0, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[Literal["react_developer", "angular_developer", "tech_lead", "qa_engineer", "consultant"]] = None
    fte_allocation: Optional[float] = Field(default=None, ge=0, le=1)
    availability: Optional[Literal["available", "partially_allocated", "fully_allocated"]] = None
    react_proficiency: Optional[Literal["none", "beginner", "intermediate", "advanced", "expert"]] = None
    training_hours_completed: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["react_developer", "angular_developer", "tech_lead", "qa_engineer", "consultant"]
    fte_allocation: float
    availability: Literal["available", "partially_allocated", "fully_allocated"]
    react_proficiency: Literal["none", "beginner", "intermediate", "advanced", "expert"]
    training_hours_completed: int
    assigned_modules_count: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int


# Deployment Schemas
class DeploymentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    environment: Literal["staging", "production"]
    scheduled_at: datetime
    rollout_percentage: Literal[5, 25, 50, 75, 100]
    release_notes: Optional[str] = Field(default=None, max_length=2000)
    health_check_url: Optional[str] = Field(default=None, max_length=255)


class DeploymentCreate(DeploymentBase):
    pass


class DeploymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    environment: Optional[Literal["staging", "production"]] = None
    status: Optional[Literal["scheduled", "in_progress", "validating", "completed", "rolled_back", "failed"]] = None
    scheduled_at: Optional[datetime] = None
    rollout_percentage: Optional[Literal[5, 25, 50, 75, 100]] = None
    release_notes: Optional[str] = Field(default=None, max_length=2000)
    health_check_url: Optional[str] = Field(default=None, max_length=255)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    validation_passed: Optional[bool] = None


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    deployment_number: str
    module_id: str
    module_name: str
    environment: Literal["staging", "production"]
    status: Literal["scheduled", "in_progress", "validating", "completed", "rolled_back", "failed"]
    scheduled_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    rollout_percentage: int
    release_notes: Optional[str] = None
    health_check_url: Optional[str] = None
    lighthouse_score: Optional[int] = None
    validation_passed: Optional[bool] = None
    rollback_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int


class RollbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(max_length=500)


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_completed: int
    modules_in_progress: int
    modules_not_started: int
    overall_progress_percent: float
    current_week: int
    total_weeks: int
    team_members_count: int
    total_training_hours_completed: int
    deployments_this_week: int
    successful_deployments: int
    rolled_back_deployments: int
    average_test_coverage: float