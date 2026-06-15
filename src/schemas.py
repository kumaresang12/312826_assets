from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveBase(BaseModel):
    wave_number: int = Field(ge=1, le=6)
    name: str = Field(max_length=100)
    module_name: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    description: Optional[str] = Field(default=None, max_length=500)
    planned_start_date: date
    planned_end_date: date
    target_component_count: int = Field(ge=1)
    target_test_pass_rate: float = Field(ge=0, le=100)


class WaveCreateRequest(WaveBase):
    pass


class WaveUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    migrated_component_count: Optional[int] = Field(default=None, ge=0)
    actual_test_pass_rate: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_number: int
    name: str
    module_name: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    description: Optional[str] = None
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    planned_start_date: date
    planned_end_date: date
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    target_component_count: int
    migrated_component_count: int
    progress_percent: float
    target_test_pass_rate: float
    actual_test_pass_rate: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentBase(BaseModel):
    wave_id: str
    name: str = Field(max_length=150)
    angular_path: str = Field(max_length=300)
    module: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    complexity: Literal["low", "medium", "high", "critical"]
    estimated_hours: float = Field(ge=0)


class ComponentCreateRequest(ComponentBase):
    react_path: Optional[str] = Field(default=None, max_length=300)
    assigned_to_id: Optional[str] = None
    has_websocket: bool = False
    has_redux_bridge: bool = False
    dependencies: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdateRequest(BaseModel):
    react_path: Optional[str] = Field(default=None, max_length=300)
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "testing", "verified", "blocked"]] = None
    assigned_to_id: Optional[str] = None
    has_websocket: Optional[bool] = None
    has_redux_bridge: Optional[bool] = None
    actual_hours: Optional[float] = Field(default=None, ge=0)
    dependencies: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    name: str
    angular_path: str
    react_path: Optional[str] = None
    module: Literal["settings", "search", "dashboard", "reports", "admin", "legacy"]
    complexity: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "migrated", "testing", "verified", "blocked"]
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    has_websocket: bool
    has_redux_bridge: bool
    estimated_hours: float
    actual_hours: Optional[float] = None
    dependencies: List[str]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Gate Schemas
class QualityGateBase(BaseModel):
    wave_id: str
    gate_type: Literal["test_coverage", "performance", "security", "code_review"]
    threshold_value: float = Field(ge=0)


class QualityGateCreateRequest(QualityGateBase):
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityGateUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "passed", "failed", "waived"]] = None
    actual_value: Optional[float] = None
    evaluated_by_id: Optional[str] = None
    waiver_reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    gate_type: Literal["test_coverage", "performance", "security", "code_review"]
    status: Literal["pending", "passed", "failed", "waived"]
    threshold_value: float
    actual_value: Optional[float] = None
    evaluated_by_id: Optional[str] = None
    evaluated_by_name: Optional[str] = None
    evaluated_at: Optional[datetime] = None
    waiver_reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class QualityGateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityGateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=150)
    role: Literal["migration_director", "react_platform_lead", "angular_sme", "qa_lead", "devops_lead", "react_specialist", "migration_engineer"]
    react_proficiency: float = Field(ge=1, le=5)
    angular_proficiency: float = Field(ge=1, le=5)
    availability_percent: float = Field(ge=0, le=100)


class TeamMemberCreateRequest(TeamMemberBase):
    notes: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["migration_director", "react_platform_lead", "angular_sme", "qa_lead", "devops_lead", "react_specialist", "migration_engineer"]] = None
    react_proficiency: Optional[float] = Field(default=None, ge=1, le=5)
    angular_proficiency: Optional[float] = Field(default=None, ge=1, le=5)
    availability_percent: Optional[float] = Field(default=None, ge=0, le=100)
    is_active: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["migration_director", "react_platform_lead", "angular_sme", "qa_lead", "devops_lead", "react_specialist", "migration_engineer"]
    react_proficiency: float
    angular_proficiency: float
    availability_percent: float
    assigned_component_count: int
    is_active: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=4000)
    severity: Literal["critical", "high", "medium", "low"]


class DefectCreateRequest(DefectBase):
    component_id: Optional[str] = None
    wave_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    reported_by_id: Optional[str] = None


class DefectUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "wont_fix"]] = None
    assigned_to_id: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    wave_id: Optional[str] = None
    title: str
    description: str
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed", "wont_fix"]
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    reported_by_id: Optional[str] = None
    reported_by_name: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Performance Metric Schemas
class PerformanceMetricBase(BaseModel):
    metric_type: Literal["bundle_size", "fcp", "tti", "memory_usage", "event_bus_throughput", "websocket_latency"]
    value: float
    unit: str = Field(max_length=20)
    recorded_at: datetime


class PerformanceMetricCreateRequest(PerformanceMetricBase):
    wave_id: Optional[str] = None
    target_value: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class PerformanceMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    metric_type: Literal["bundle_size", "fcp", "tti", "memory_usage", "event_bus_throughput", "websocket_latency"]
    value: float
    unit: str
    target_value: Optional[float] = None
    is_target_met: bool
    recorded_at: datetime
    notes: Optional[str] = None
    created_at: datetime


class PerformanceMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PerformanceMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Test Result Schemas
class TestResultBase(BaseModel):
    test_type: Literal["unit", "integration", "e2e", "performance", "api_contract"]
    test_suite_name: str = Field(max_length=200)
    total_tests: int = Field(ge=0)
    passed_tests: int = Field(ge=0)
    failed_tests: int = Field(ge=0)
    skipped_tests: int = Field(ge=0)
    duration_seconds: float = Field(ge=0)
    executed_at: datetime


class TestResultCreateRequest(TestResultBase):
    wave_id: Optional[str] = None
    component_id: Optional[str] = None
    failure_summary: Optional[str] = Field(default=None, max_length=4000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e", "performance", "api_contract"]
    test_suite_name: str
    total_tests: int
    passed_tests: int
    failed_tests: int
    skipped_tests: int
    pass_rate: float
    status: Literal["passed", "failed", "skipped"]
    duration_seconds: float
    executed_at: datetime
    failure_summary: Optional[str] = None
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Rollback Schemas
class RollbackBase(BaseModel):
    wave_id: str
    reason: str = Field(max_length=1000)
    initiated_by_id: str


class RollbackCreateRequest(RollbackBase):
    component_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class RollbackUpdateRequest(BaseModel):
    status: Optional[Literal["initiated", "in_progress", "completed", "failed"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class RollbackResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    reason: str
    status: Literal["initiated", "in_progress", "completed", "failed"]
    initiated_by_id: str
    initiated_by_name: str
    initiated_at: datetime
    completed_at: Optional[datetime] = None
    duration_minutes: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RollbackListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RollbackResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Budget Allocation Schemas
class BudgetAllocationBase(BaseModel):
    category: Literal["personnel", "infrastructure", "tools", "training", "contingency"]
    description: str = Field(max_length=300)
    allocated_amount: float = Field(ge=0)


class BudgetAllocationCreateRequest(BudgetAllocationBase):
    wave_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class BudgetAllocationUpdateRequest(BaseModel):
    description: Optional[str] = Field(default=None, max_length=300)
    allocated_amount: Optional[float] = Field(default=None, ge=0)
    spent_amount: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class BudgetAllocationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    category: Literal["personnel", "infrastructure", "tools", "training", "contingency"]
    description: str
    allocated_amount: float
    spent_amount: float
    remaining_amount: float
    utilization_percent: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BudgetAllocationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BudgetAllocationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Escalation Schemas
class EscalationBase(BaseModel):
    escalation_type: Literal["test_coverage", "performance", "critical_defect", "budget", "timeline"]
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    threshold_breached: str = Field(max_length=200)
    actual_value: str = Field(max_length=100)
    raised_by_id: str


class EscalationCreateRequest(EscalationBase):
    wave_id: Optional[str] = None
    assigned_to_id: Optional[str] = None


class EscalationUpdateRequest(BaseModel):
    status: Optional[Literal["open", "acknowledged", "resolved", "closed"]] = None
    assigned_to_id: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=2000)


class EscalationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    escalation_number: str
    wave_id: Optional[str] = None
    escalation_type: Literal["test_coverage", "performance", "critical_defect", "budget", "timeline"]
    title: str
    description: str
    threshold_breached: str
    actual_value: str
    status: Literal["open", "acknowledged", "resolved", "closed"]
    raised_by_id: str
    raised_by_name: str
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class EscalationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EscalationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    migrated_components: int
    migration_percent: float
    current_wave: int
    current_wave_progress: float
    bundle_size_kb: float
    bundle_size_target_kb: float
    fcp_seconds: float
    fcp_target_seconds: float
    tti_seconds: float
    tti_target_seconds: float
    test_pass_rate: float
    test_pass_rate_target: float
    technical_debt_score: float
    team_react_proficiency: float
    open_defects: int
    critical_defects: int
    active_escalations: int
    budget_utilized: float
    budget_total: float
    days_remaining: int