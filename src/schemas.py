from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Dashboard Schemas
class VelocityDataPoint(BaseModel):
    date: date
    components_migrated: int = 0
    lines_of_code_migrated: int = 0


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int = 0
    total_components: int = 0
    migrated_components: int = 0
    migration_progress_percent: float = 0.0
    lines_of_code_migrated: int = 0
    total_lines_of_code: int = 0
    current_wave: Optional[str] = None
    days_until_wave_end: Optional[int] = None
    test_coverage_percent: float = 0.0
    uptime_percent: float = 99.9
    team_training_progress_percent: float = 0.0
    active_feature_flags: int = 0
    blocking_issues: int = 0


class VelocityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: Literal["week", "month", "quarter"]
    data_points: List[VelocityDataPoint] = []


# Wave Schemas
class WaveBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_number: int = Field(ge=1)
    start_date: date
    end_date: date
    target_migration_percent: float = Field(ge=0, le=100)
    objectives: Optional[List[str]] = None


class WaveCreateRequest(WaveBase):
    pass


class WaveUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    target_migration_percent: Optional[float] = Field(default=None, ge=0, le=100)
    actual_migration_percent: Optional[float] = Field(default=None, ge=0, le=100)
    objectives: Optional[List[str]] = None


class WaveResponse(WaveBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    actual_migration_percent: float = 0.0
    created_at: datetime
    updated_at: datetime


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None
    priority: Literal["critical", "high", "medium", "low"]
    lines_of_code: int = Field(default=0, ge=0)
    owner_name: Optional[str] = Field(default=None, max_length=100)


class ApplicationCreateRequest(ApplicationBase):
    pass


class ApplicationUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None
    status: Optional[Literal["not_started", "in_progress", "migrated", "decommissioned"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    lines_of_code: Optional[int] = Field(default=None, ge=0)
    owner_name: Optional[str] = Field(default=None, max_length=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    repository_url: Optional[str] = None
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    status: Literal["not_started", "in_progress", "migrated", "decommissioned"] = "not_started"
    priority: Literal["critical", "high", "medium", "low"]
    lines_of_code: int = 0
    component_count: int = 0
    migrated_component_count: int = 0
    progress_percent: float = 0.0
    owner_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: List[ApplicationResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    application_id: str
    framework: Literal["angular", "react"]
    component_type: Literal["shared", "feature", "page", "utility"]
    file_path: Optional[str] = Field(default=None, max_length=500)
    lines_of_code: int = Field(default=0, ge=0)
    complexity_score: int = Field(default=5, ge=1, le=10)
    react_equivalent_id: Optional[str] = None


class ComponentCreateRequest(ComponentBase):
    pass


class ComponentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "migrating", "migrated", "deprecated", "decommissioned"]] = None
    file_path: Optional[str] = Field(default=None, max_length=500)
    lines_of_code: Optional[int] = Field(default=None, ge=0)
    complexity_score: Optional[int] = Field(default=None, ge=1, le=10)
    test_coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    react_equivalent_id: Optional[str] = None


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    application_id: str
    application_name: Optional[str] = None
    framework: Literal["angular", "react"]
    component_type: Literal["shared", "feature", "page", "utility"]
    status: Literal["active", "migrating", "migrated", "deprecated", "decommissioned"] = "active"
    file_path: Optional[str] = None
    lines_of_code: int = 0
    complexity_score: int = 5
    test_coverage_percent: float = 0.0
    react_equivalent_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    items: List[ComponentResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class MigrationStartRequest(BaseModel):
    assignee_id: str
    target_wave_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


# Feature Flag Schemas
class FeatureFlagBase(BaseModel):
    name: str = Field(max_length=100)
    key: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_id: Optional[str] = None
    status: Literal["enabled", "disabled", "rollout"] = "disabled"
    rollout_percentage: int = Field(default=0, ge=0, le=100)
    target_environments: Optional[List[Literal["development", "staging", "production"]]] = None


class FeatureFlagCreateRequest(FeatureFlagBase):
    pass


class FeatureFlagUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["enabled", "disabled", "rollout"]] = None
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    target_environments: Optional[List[Literal["development", "staging", "production"]]] = None


class FeatureFlagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    key: str
    description: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    status: Literal["enabled", "disabled", "rollout"] = "disabled"
    rollout_percentage: int = 0
    target_environments: Optional[List[Literal["development", "staging", "production"]]] = None
    created_at: datetime
    updated_at: datetime


class FeatureFlagListResponse(BaseModel):
    items: List[FeatureFlagResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


class RolloutUpdateRequest(BaseModel):
    rollout_percentage: int = Field(ge=0, le=100)


# Test Suite Schemas
class TestSuiteBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_component_id: str
    react_component_id: str
    test_type: Literal["visual", "functional", "performance", "integration"]


class TestSuiteCreateRequest(TestSuiteBase):
    pass


class TestSuiteUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    test_type: Optional[Literal["visual", "functional", "performance", "integration"]] = None


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_component_id: str
    react_component_id: str
    test_type: Literal["visual", "functional", "performance", "integration"]
    status: Literal["pending", "running", "passed", "failed"] = "pending"
    pass_rate: float = 0.0
    total_runs: int = 0
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TestSuiteListResponse(BaseModel):
    items: List[TestSuiteResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Test Run Schemas
class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    suite_id: str
    suite_name: Optional[str] = None
    status: Literal["pending", "running", "passed", "failed"] = "pending"
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    total_assertions: int = 0
    passed_assertions: int = 0
    failed_assertions: int = 0
    angular_output_snapshot: Optional[str] = None
    react_output_snapshot: Optional[str] = None
    diff_report_url: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime


class TestRunListResponse(BaseModel):
    items: List[TestRunResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Dependency Schemas
class DependencyBase(BaseModel):
    source_component_id: str
    target_component_id: Optional[str] = None
    dependency_type: Literal["npm", "internal", "angular_module"]
    package_name: Optional[str] = Field(default=None, max_length=200)
    version: Optional[str] = Field(default=None, max_length=50)
    is_blocking: bool = False
    react_alternative: Optional[str] = Field(default=None, max_length=200)
    migration_notes: Optional[str] = Field(default=None, max_length=2000)


class DependencyCreateRequest(DependencyBase):
    pass


class DependencyUpdateRequest(BaseModel):
    is_blocking: Optional[bool] = None
    react_alternative: Optional[str] = Field(default=None, max_length=200)
    migration_notes: Optional[str] = Field(default=None, max_length=2000)


class DependencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    source_component_id: str
    source_component_name: Optional[str] = None
    target_component_id: Optional[str] = None
    target_component_name: Optional[str] = None
    dependency_type: Literal["npm", "internal", "angular_module"]
    package_name: Optional[str] = None
    version: Optional[str] = None
    is_blocking: bool = False
    react_alternative: Optional[str] = None
    migration_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DependencyListResponse(BaseModel):
    items: List[DependencyResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["developer", "tech_lead", "architect", "qa", "product_owner"]
    team: Optional[str] = Field(default=None, max_length=100)
    react_skill_level: Literal["beginner", "intermediate", "advanced", "expert"] = "beginner"
    angular_skill_level: Literal["beginner", "intermediate", "advanced", "expert"] = "intermediate"
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class TeamMemberCreateRequest(TeamMemberBase):
    pass


class TeamMemberUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["developer", "tech_lead", "architect", "qa", "product_owner"]] = None
    team: Optional[str] = Field(default=None, max_length=100)
    react_skill_level: Optional[Literal["beginner", "intermediate", "advanced", "expert"]] = None
    angular_skill_level: Optional[Literal["beginner", "intermediate", "advanced", "expert"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["developer", "tech_lead", "architect", "qa", "product_owner"]
    team: Optional[str] = None
    react_skill_level: Literal["beginner", "intermediate", "advanced", "expert"] = "beginner"
    angular_skill_level: Literal["beginner", "intermediate", "advanced", "expert"] = "intermediate"
    training_progress_percent: float = 0.0
    assigned_tasks_count: int = 0
    completed_tasks_count: int = 0
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: List[TeamMemberResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Training Module Schemas
class TrainingModuleBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=2000)
    skill_level: Literal["beginner", "intermediate", "advanced"]
    category: Literal["fundamentals", "hooks", "state_management", "testing", "performance", "patterns"]
    duration_hours: float = Field(ge=0)
    order_index: int = Field(default=0, ge=0)
    content_url: Optional[str] = Field(default=None, max_length=500)
    is_required: bool = False


class TrainingModuleCreateRequest(TrainingModuleBase):
    pass


class TrainingModuleUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=2000)
    skill_level: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    category: Optional[Literal["fundamentals", "hooks", "state_management", "testing", "performance", "patterns"]] = None
    duration_hours: Optional[float] = Field(default=None, ge=0)
    order_index: Optional[int] = Field(default=None, ge=0)
    content_url: Optional[str] = Field(default=None, max_length=500)
    is_required: Optional[bool] = None


class TrainingModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    skill_level: Literal["beginner", "intermediate", "advanced"]
    category: Literal["fundamentals", "hooks", "state_management", "testing", "performance", "patterns"]
    duration_hours: float = 0.0
    order_index: int = 0
    content_url: Optional[str] = None
    is_required: bool = False
    enrolled_count: int = 0
    completion_count: int = 0
    created_at: datetime
    updated_at: datetime


# Training Progress Schemas
class TrainingProgressBase(BaseModel):
    member_id: str
    module_id: str


class TrainingProgressCreateRequest(TrainingProgressBase):
    pass


class TrainingProgressUpdateRequest(BaseModel):
    status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    progress_percent: Optional[float] = Field(default=None, ge=0, le=100)
    score: Optional[int] = Field(default=None, ge=0, le=100)


class TrainingProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_id: str
    member_name: Optional[str] = None
    module_id: str
    module_name: Optional[str] = None
    status: Literal["not_started", "in_progress", "completed"] = "not_started"
    progress_percent: float = 0.0
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class TrainingProgressListResponse(BaseModel):
    items: List[TrainingProgressResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Quality Gate Schemas
class QualityGateBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_id: Optional[str] = None
    gate_type: Literal["code_coverage", "performance", "accessibility", "security", "parity"]
    threshold_value: float
    threshold_operator: Literal["gte", "lte", "eq"]
    is_blocking: bool = True


class QualityGateCreateRequest(QualityGateBase):
    pass


class QualityGateUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    threshold_value: Optional[float] = None
    threshold_operator: Optional[Literal["gte", "lte", "eq"]] = None
    is_blocking: Optional[bool] = None


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    gate_type: Literal["code_coverage", "performance", "accessibility", "security", "parity"]
    threshold_value: float
    threshold_operator: Literal["gte", "lte", "eq"]
    is_blocking: bool = True
    created_at: datetime
    updated_at: datetime


# Quality Check Schemas
class QualityCheckRunRequest(BaseModel):
    gate_id: str
    component_id: str


class QualityCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    gate_id: str
    gate_name: Optional[str] = None
    component_id: str
    component_name: Optional[str] = None
    score: float
    passed: bool
    checked_at: datetime
    details: Optional[dict[str, Any]] = None
    created_at: datetime


class QualityCheckListResponse(BaseModel):
    items: List[QualityCheckResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    wave_id: Optional[str] = None
    component_id: Optional[str] = None
    assignee_id: Optional[str] = None
    priority: Literal["critical", "high", "medium", "low"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None


class MigrationTaskCreateRequest(MigrationTaskBase):
    pass


class MigrationTaskUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    wave_id: Optional[str] = None
    component_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "testing", "done", "blocked"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    blockers: Optional[List[str]] = None


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["todo", "in_progress", "review", "testing", "done", "blocked"]


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "testing", "done", "blocked"] = "todo"
    priority: Literal["critical", "high", "medium", "low"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    due_date: Optional[date] = None
    is_overdue: bool = False
    blockers: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    items: List[MigrationTaskResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Decommission Record Schemas
class VerificationChecklistItem(BaseModel):
    item: str = Field(max_length=200)
    checked: bool = False


class DecommissionRecordBase(BaseModel):
    component_id: str
    react_replacement_id: str
    scheduled_date: date
    verification_checklist: Optional[List[VerificationChecklistItem]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class DecommissionRecordCreateRequest(DecommissionRecordBase):
    pass


class DecommissionRecordUpdateRequest(BaseModel):
    scheduled_date: Optional[date] = None
    verification_checklist: Optional[List[VerificationChecklistItem]] = None
    approved_by_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class RollbackRequest(BaseModel):
    reason: str = Field(max_length=1000)


class DecommissionRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    react_replacement_id: str
    react_replacement_name: Optional[str] = None
    status: Literal["scheduled", "in_progress", "completed", "rolled_back"] = "scheduled"
    scheduled_date: date
    completed_at: Optional[datetime] = None
    rollback_reason: Optional[str] = None
    verification_checklist: Optional[List[VerificationChecklistItem]] = None
    approved_by_id: Optional[str] = None
    approved_by_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DecommissionRecordListResponse(BaseModel):
    items: List[DecommissionRecordResponse] = []
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0