from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveCreateRequest(BaseModel):
    wave_number: int = Field(..., ge=1, le=6)
    name: str = Field(..., max_length=100)
    module: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    description: Optional[str] = Field(None, max_length=1000)
    start_week: int = Field(..., ge=1, le=24)
    end_week: int = Field(..., ge=1, le=24)
    component_count: int = Field(..., ge=1)
    target_bundle_reduction_kb: Optional[float] = Field(None, ge=0)
    target_fcp_improvement_ms: Optional[float] = Field(None, ge=0)
    target_tti_improvement_ms: Optional[float] = Field(None, ge=0)


class WaveUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    start_week: Optional[int] = Field(None, ge=1, le=24)
    end_week: Optional[int] = Field(None, ge=1, le=24)
    actual_bundle_reduction_kb: Optional[float] = Field(None, ge=0)
    actual_fcp_improvement_ms: Optional[float] = Field(None, ge=0)
    actual_tti_improvement_ms: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_number: int
    name: str
    module: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    description: Optional[str] = None
    status: Literal["planned", "in_progress", "completed", "blocked"]
    start_week: int
    end_week: int
    component_count: int
    components_migrated: int
    target_bundle_reduction_kb: Optional[float] = None
    actual_bundle_reduction_kb: Optional[float] = None
    target_fcp_improvement_ms: Optional[float] = None
    actual_fcp_improvement_ms: Optional[float] = None
    target_tti_improvement_ms: Optional[float] = None
    actual_tti_improvement_ms: Optional[float] = None
    progress_percentage: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Component Schemas
class ComponentCreateRequest(BaseModel):
    wave_id: Optional[str] = None
    name: str = Field(..., max_length=200)
    module: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(None, max_length=500)
    complexity: Literal["low", "medium", "high", "critical"]
    dependencies: Optional[List[str]] = None
    has_websocket: bool = False
    has_redux_state: bool = False
    estimated_hours: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class ComponentUpdateRequest(BaseModel):
    wave_id: Optional[str] = None
    name: Optional[str] = Field(None, max_length=200)
    react_path: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "migrated", "validated", "failed"]] = None
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    dependencies: Optional[List[str]] = None
    has_websocket: Optional[bool] = None
    has_redux_state: Optional[bool] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    name: str
    module: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    angular_path: str
    react_path: Optional[str] = None
    status: Literal["pending", "in_progress", "migrated", "validated", "failed"]
    complexity: Literal["low", "medium", "high", "critical"]
    dependencies: List[str]
    has_websocket: bool
    has_redux_state: bool
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestSuite Schemas
class TestSuiteCreateRequest(BaseModel):
    wave_id: Optional[str] = None
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    type: Literal["unit", "integration", "e2e", "performance", "security"]
    test_count: int = Field(0, ge=0)
    config: Optional[dict[str, Any]] = None


class TestSuiteUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    type: Optional[Literal["unit", "integration", "e2e", "performance", "security"]] = None
    test_count: Optional[int] = Field(None, ge=0)
    config: Optional[dict[str, Any]] = None


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    name: str
    description: Optional[str] = None
    type: Literal["unit", "integration", "e2e", "performance", "security"]
    status: Literal["pending", "running", "passed", "failed"]
    test_count: int
    pass_count: int
    fail_count: int
    pass_rate: float
    last_run_at: Optional[datetime] = None
    config: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class TestSuiteListResponse(BaseModel):
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestRun Schemas
class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_suite_id: str
    test_suite_name: str
    status: Literal["pending", "running", "passed", "failed"]
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[float] = None
    tests_run: int
    tests_passed: int
    tests_failed: int
    pass_rate: float
    error_log: Optional[str] = None
    created_at: datetime


class TestRunListResponse(BaseModel):
    items: List[TestRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectCreateRequest(BaseModel):
    component_id: Optional[str] = None
    wave_id: Optional[str] = None
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(None, max_length=5000)
    severity: Literal["critical", "high", "medium", "low"]
    steps_to_reproduce: Optional[str] = Field(None, max_length=3000)
    expected_behavior: Optional[str] = Field(None, max_length=1000)
    actual_behavior: Optional[str] = Field(None, max_length=1000)
    assigned_to_id: Optional[str] = None


class DefectUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=300)
    description: Optional[str] = Field(None, max_length=5000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "wont_fix"]] = None
    steps_to_reproduce: Optional[str] = Field(None, max_length=3000)
    expected_behavior: Optional[str] = Field(None, max_length=1000)
    actual_behavior: Optional[str] = Field(None, max_length=1000)
    resolution: Optional[str] = Field(None, max_length=2000)
    assigned_to_id: Optional[str] = None


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed", "wont_fix"]
    steps_to_reproduce: Optional[str] = None
    expected_behavior: Optional[str] = None
    actual_behavior: Optional[str] = None
    resolution: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Metric Schemas
class MetricCreateRequest(BaseModel):
    wave_id: Optional[str] = None
    metric_type: Literal["bundle_size", "fcp", "tti", "memory", "load_time", "state_sync"]
    value: float
    unit: Optional[str] = Field(None, max_length=20)
    recorded_at: Optional[datetime] = None
    notes: Optional[str] = Field(None, max_length=500)


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    metric_type: Literal["bundle_size", "fcp", "tti", "memory", "load_time", "state_sync"]
    value: float
    unit: Optional[str] = None
    recorded_at: datetime
    notes: Optional[str] = None
    created_at: datetime


class MetricListResponse(BaseModel):
    items: List[MetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummaryResponse(BaseModel):
    total_components: int
    components_migrated: int
    components_in_progress: int
    components_pending: int
    migration_progress_percentage: float
    current_wave: int
    current_wave_name: str
    current_wave_progress: float
    open_defects_critical: int
    open_defects_high: int
    open_defects_total: int
    test_pass_rate: float
    current_bundle_size_kb: float
    target_bundle_size_kb: float
    current_fcp_ms: float
    target_fcp_ms: float
    current_tti_ms: float
    target_tti_ms: float
    budget_spent: float
    budget_total: float
    budget_percentage: float
    days_remaining: int
    on_track: bool


# TeamMember Schemas
class TeamMemberCreateRequest(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=200)
    role: Literal["migration_director", "react_lead", "qa_lead", "devops_lead", "security_lead", "developer", "tester"]
    avatar_url: Optional[str] = Field(None, max_length=500)
    skills: Optional[List[str]] = None
    availability_hours_per_week: Optional[float] = Field(None, ge=0, le=60)


class TeamMemberUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=200)
    role: Optional[Literal["migration_director", "react_lead", "qa_lead", "devops_lead", "security_lead", "developer", "tester"]] = None
    avatar_url: Optional[str] = Field(None, max_length=500)
    skills: Optional[List[str]] = None
    availability_hours_per_week: Optional[float] = Field(None, ge=0, le=60)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["migration_director", "react_lead", "qa_lead", "devops_lead", "security_lead", "developer", "tester"]
    avatar_url: Optional[str] = None
    skills: List[str]
    availability_hours_per_week: Optional[float] = None
    assigned_components_count: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Rollback Schemas
class RollbackCreateRequest(BaseModel):
    wave_id: str
    reason: str = Field(..., max_length=2000)
    affected_components: Optional[List[str]] = None
    initiated_by_id: Optional[str] = None


class RollbackUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "in_progress", "completed", "failed"]] = None
    completion_notes: Optional[str] = Field(None, max_length=2000)
    duration_minutes: Optional[int] = Field(None, ge=0)


class RollbackResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rollback_number: str
    wave_id: str
    wave_name: str
    status: Literal["pending", "in_progress", "completed", "failed"]
    reason: str
    affected_components: List[str]
    affected_components_count: int
    initiated_by_id: Optional[str] = None
    initiated_by_name: Optional[str] = None
    completion_notes: Optional[str] = None
    duration_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class RollbackListResponse(BaseModel):
    items: List[RollbackResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# BudgetItem Schemas
class BudgetItemCreateRequest(BaseModel):
    wave_id: Optional[str] = None
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal["personnel", "infrastructure", "tooling", "training", "contingency"]
    amount: float = Field(..., ge=0)
    spent: float = Field(0, ge=0)


class BudgetItemUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal["personnel", "infrastructure", "tooling", "training", "contingency"]] = None
    amount: Optional[float] = Field(None, ge=0)
    spent: Optional[float] = Field(None, ge=0)


class BudgetItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    name: str
    description: Optional[str] = None
    category: Literal["personnel", "infrastructure", "tooling", "training", "contingency"]
    amount: float
    spent: float
    remaining: float
    utilization_percentage: float
    created_at: datetime
    updated_at: datetime


class BudgetItemListResponse(BaseModel):
    items: List[BudgetItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CategoryBudget(BaseModel):
    category: str
    budget: float
    spent: float
    remaining: float


class WaveBudget(BaseModel):
    wave_id: str
    wave_name: str
    budget: float
    spent: float


class BudgetSummaryResponse(BaseModel):
    total_budget: float
    total_spent: float
    total_remaining: float
    utilization_percentage: float
    by_category: List[CategoryBudget]
    by_wave: List[WaveBudget]


# ValidationGate Schemas
class ValidationGateCreateRequest(BaseModel):
    wave_id: str
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    gate_type: Literal["test_pass_rate", "performance", "security", "code_review", "manual_approval"]
    criteria: dict[str, Any]
    is_blocking: bool = True


class ValidationGateUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["pending", "passed", "failed", "bypassed"]] = None
    criteria: Optional[dict[str, Any]] = None
    is_blocking: Optional[bool] = None
    evaluation_result: Optional[dict[str, Any]] = None
    bypass_reason: Optional[str] = Field(None, max_length=1000)
    approved_by_id: Optional[str] = None


class ValidationGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    wave_name: str
    name: str
    description: Optional[str] = None
    gate_type: Literal["test_pass_rate", "performance", "security", "code_review", "manual_approval"]
    status: Literal["pending", "passed", "failed", "bypassed"]
    criteria: dict[str, Any]
    is_blocking: bool
    evaluation_result: Optional[dict[str, Any]] = None
    evaluated_at: Optional[datetime] = None
    bypass_reason: Optional[str] = None
    approved_by_id: Optional[str] = None
    approved_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ValidationGateListResponse(BaseModel):
    items: List[ValidationGateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int