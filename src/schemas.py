from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# TestCase Schemas
class TestCaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Literal[
        "login_authentication",
        "core_workflow",
        "data_entry_validation",
        "search_filtering",
        "error_handling",
        "reporting_export",
        "third_party_integrations",
    ]
    priority: Literal["p0", "p1", "p2", "p3"]
    playwright_file_path: str = Field(..., max_length=500)
    assertion_count: int = Field(..., ge=0)
    tags: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestCaseCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Literal[
        "login_authentication",
        "core_workflow",
        "data_entry_validation",
        "search_filtering",
        "error_handling",
        "reporting_export",
        "third_party_integrations",
    ]
    priority: Literal["p0", "p1", "p2", "p3"]
    playwright_file_path: str = Field(..., max_length=500)
    assertion_count: int = Field(..., ge=0)
    tags: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestCaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[
        Literal[
            "login_authentication",
            "core_workflow",
            "data_entry_validation",
            "search_filtering",
            "error_handling",
            "reporting_export",
            "third_party_integrations",
        ]
    ] = None
    priority: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    migration_status: Optional[
        Literal["pending", "in_progress", "migrated", "validated", "failed"]
    ] = None
    selenium_file_path: Optional[str] = Field(default=None, max_length=500)
    assertion_count: Optional[int] = Field(default=None, ge=0)
    tags: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_id: str
    name: str
    description: Optional[str] = None
    category: str
    priority: str
    migration_status: str
    playwright_file_path: str
    selenium_file_path: Optional[str] = None
    assertion_count: int
    tags: Optional[List[str]] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestCaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# PageObject Schemas
class PageObjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    class_name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    page_url_pattern: str = Field(..., max_length=500)
    extends_base_page: bool = True
    method_count: int = Field(default=0, ge=0)
    file_path: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PageObjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    class_name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    page_url_pattern: str = Field(..., max_length=500)
    extends_base_page: bool = True
    method_count: int = Field(default=0, ge=0)
    file_path: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PageObjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    class_name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    page_url_pattern: Optional[str] = Field(default=None, max_length=500)
    extends_base_page: Optional[bool] = None
    status: Optional[Literal["draft", "implemented", "tested", "deprecated"]] = None
    method_count: Optional[int] = Field(default=None, ge=0)
    file_path: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PageObjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    class_name: str
    description: Optional[str] = None
    page_url_pattern: str
    extends_base_page: bool
    status: str
    locator_count: int
    method_count: int
    file_path: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PageObjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PageObjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Locator Schemas
class LocatorCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page_object_id: str
    name: str = Field(..., max_length=100)
    locator_type: Literal["css", "xpath", "id", "name", "class_name", "test_id"]
    locator_value: str = Field(..., max_length=500)
    element_description: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class LocatorUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    locator_type: Optional[
        Literal["css", "xpath", "id", "name", "class_name", "test_id"]
    ] = None
    locator_value: Optional[str] = Field(default=None, max_length=500)
    element_description: Optional[str] = Field(default=None, max_length=500)
    stability_status: Optional[Literal["stable", "unstable", "needs_review"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class LocatorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    page_object_id: str
    name: str
    locator_type: str
    locator_value: str
    element_description: Optional[str] = None
    stability_status: str
    last_validated_at: Optional[datetime] = None
    failure_count: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LocatorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LocatorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestExecution Schemas
class TestExecutionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_case_id: str
    framework: Literal["playwright", "selenium"]
    status: Literal["passed", "failed", "skipped", "error"]
    browser: Literal["chrome", "firefox", "edge"]
    browser_version: Optional[str] = Field(default=None, max_length=50)
    execution_mode: Literal["headed", "headless"]
    duration_ms: int = Field(..., ge=0)
    assertion_results: int = Field(..., ge=0)
    error_message: Optional[str] = Field(default=None, max_length=5000)
    stack_trace: Optional[str] = None
    screenshot_path: Optional[str] = Field(default=None, max_length=500)
    executed_at: datetime
    executed_by: str = Field(..., max_length=100)


class TestExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    test_case_id: str
    framework: str
    status: str
    browser: str
    browser_version: Optional[str] = None
    execution_mode: str
    duration_ms: int
    assertion_results: int
    error_message: Optional[str] = None
    stack_trace: Optional[str] = None
    screenshot_path: Optional[str] = None
    executed_at: datetime
    executed_by: str
    created_at: datetime


class TestExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ParityValidation Schemas
class ParityValidationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_case_id: str
    playwright_execution_id: str
    selenium_execution_id: str
    mismatch_details: Optional[str] = Field(default=None, max_length=5000)
    validated_by: str = Field(..., max_length=100)


class ParityValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_case_id: str
    playwright_execution_id: str
    selenium_execution_id: str
    parity_status: str
    status_match: bool
    assertion_match: bool
    duration_variance_percent: float
    duration_within_tolerance: bool
    mismatch_details: Optional[str] = None
    validated_at: datetime
    validated_by: str
    created_at: datetime


class ParityValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ParityValidationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=5000)
    test_case_id: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    defect_type: Literal["timing", "locator", "data", "environment", "logic", "flaky"]
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    reported_by: str = Field(..., max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[
        Literal["open", "in_progress", "resolved", "closed", "wont_fix"]
    ] = None
    defect_type: Optional[
        Literal["timing", "locator", "data", "environment", "logic", "flaky"]
    ] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: str
    test_case_id: Optional[str] = None
    severity: str
    status: str
    defect_type: str
    assigned_to: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    reported_by: str
    resolved_at: Optional[datetime] = None
    sla_due_at: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Milestone Schemas
class MilestoneCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    week_number: int = Field(..., ge=1, le=4)
    due_date: date
    deliverables: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class MilestoneUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[
        Literal["not_started", "in_progress", "completed", "at_risk", "blocked"]
    ] = None
    due_date: Optional[date] = None
    completion_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    deliverables: Optional[List[str]] = None
    blockers: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MilestoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    week_number: int
    status: str
    due_date: date
    completion_percentage: int
    deliverables: Optional[List[str]] = None
    blockers: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MilestoneListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MilestoneResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TeamMember Schemas
class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=200)
    role: Literal["tech_lead", "qa_engineer", "qa_manager", "developer"]
    competency_level: Literal["foundational", "intermediate", "advanced"] = "foundational"
    notes: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=200)
    role: Optional[Literal["tech_lead", "qa_engineer", "qa_manager", "developer"]] = None
    competency_level: Optional[
        Literal["foundational", "intermediate", "advanced"]
    ] = None
    training_completed: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    competency_level: str
    training_completed: bool
    training_completed_at: Optional[datetime] = None
    assigned_test_count: int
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


# Dashboard Schemas
class CategoryStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    category: str
    total: int
    migrated: int
    validated: int


class MigrationStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tests: int
    pending_count: int
    in_progress_count: int
    migrated_count: int
    validated_count: int
    failed_count: int
    migration_percentage: float
    validation_percentage: float
    by_category: List[CategoryStats]


class ParitySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_validations: int
    matched_count: int
    mismatched_count: int
    pending_count: int
    parity_rate: float
    avg_duration_variance_percent: float
    within_tolerance_count: int


class SeverityCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    severity: str
    count: int


class TypeCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: str
    count: int


class DefectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_defects: int
    open_count: int
    in_progress_count: int
    resolved_count: int
    by_severity: List[SeverityCount]
    by_type: List[TypeCount]
    overdue_count: int


# Report Schemas
class DateRange(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    from_date: Optional[datetime] = Field(default=None, alias="from")
    to_date: Optional[datetime] = Field(default=None, alias="to")


class ParityTestResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_case_id: str
    test_name: str
    category: str
    parity_status: str
    playwright_status: str
    selenium_status: str
    playwright_duration_ms: int
    selenium_duration_ms: int
    duration_variance_percent: float


class ParityReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    generated_at: datetime
    date_range: dict[str, Optional[datetime]]
    summary: ParitySummary
    test_results: List[ParityTestResult]


class FrameworkStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_executions: int
    pass_rate: float
    avg_duration_ms: int
    min_duration_ms: int
    max_duration_ms: int


class PerformanceComparison(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    avg_duration_diff_percent: float
    pass_rate_diff: float
    within_tolerance: bool


class ExecutionPerformanceReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    generated_at: datetime
    date_range: dict[str, Optional[datetime]]
    playwright_stats: FrameworkStats
    selenium_stats: FrameworkStats
    comparison: PerformanceComparison


class ReportExportRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    report_type: Literal[
        "parity", "execution_performance", "defect_summary", "migration_status"
    ]
    format: Literal["csv", "json", "pdf"]
    from_date: Optional[datetime] = None
    to_date: Optional[datetime] = None
    filters: Optional[dict[str, Any]] = None


class ReportExportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    export_id: str
    download_url: str
    expires_at: datetime
    file_name: str