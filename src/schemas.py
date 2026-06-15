from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# PlaywrightTest Schemas
class PlaywrightTestBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal["authentication", "core_workflow", "data_entry", "search_filtering", "error_handling"]
    priority: Literal["high", "medium", "low"] = "medium"
    source_file_path: str = Field(..., max_length=500)
    source_code: str
    assertions_count: int = Field(0, ge=0)
    has_async_await: bool = True
    estimated_complexity: Literal["simple", "moderate", "complex"] = "moderate"
    tags: Optional[List[str]] = None


class PlaywrightTestCreate(PlaywrightTestBase):
    pass


class PlaywrightTestUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal["authentication", "core_workflow", "data_entry", "search_filtering", "error_handling"]] = None
    priority: Optional[Literal["high", "medium", "low"]] = None
    source_code: Optional[str] = None
    assertions_count: Optional[int] = Field(None, ge=0)
    has_async_await: Optional[bool] = None
    estimated_complexity: Optional[Literal["simple", "moderate", "complex"]] = None
    migration_status: Optional[Literal["pending", "in_progress", "migrated", "validated"]] = None
    tags: Optional[List[str]] = None


class PlaywrightTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["authentication", "core_workflow", "data_entry", "search_filtering", "error_handling"]
    priority: Literal["high", "medium", "low"]
    source_file_path: str
    source_code: str
    assertions_count: int
    has_async_await: bool
    estimated_complexity: Literal["simple", "moderate", "complex"]
    migration_status: Literal["pending", "in_progress", "migrated", "validated"]
    tags: List[str]
    created_at: datetime
    updated_at: datetime


# PageObject Schemas
class PageObjectBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    component_type: Literal["base", "form", "navigation", "table", "modal", "custom"]
    class_name: str = Field(..., max_length=100)
    package_path: Optional[str] = Field(None, max_length=300)
    source_code: Optional[str] = None
    locators: Optional[dict[str, str]] = None
    methods: Optional[List[str]] = None
    dependencies: Optional[List[str]] = None


class PageObjectCreate(PageObjectBase):
    pass


class PageObjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    component_type: Optional[Literal["base", "form", "navigation", "table", "modal", "custom"]] = None
    class_name: Optional[str] = Field(None, max_length=100)
    package_path: Optional[str] = Field(None, max_length=300)
    source_code: Optional[str] = None
    locators: Optional[dict[str, str]] = None
    methods: Optional[List[str]] = None
    dependencies: Optional[List[str]] = None
    status: Optional[Literal["draft", "implemented", "tested", "approved"]] = None


class PageObjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_type: Literal["base", "form", "navigation", "table", "modal", "custom"]
    class_name: str
    package_path: Optional[str] = None
    source_code: Optional[str] = None
    locators: dict[str, str]
    methods: List[str]
    dependencies: List[str]
    status: Literal["draft", "implemented", "tested", "approved"]
    reuse_count: int
    created_at: datetime
    updated_at: datetime


# SeleniumTest Schemas
class SeleniumTestBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal["authentication", "core_workflow", "data_entry", "search_filtering", "error_handling"]
    class_name: str = Field(..., max_length=100)
    method_name: Optional[str] = Field(None, max_length=100)
    package_path: Optional[str] = Field(None, max_length=300)
    source_code: Optional[str] = None
    playwright_test_id: str
    page_objects_used: Optional[List[str]] = None
    wait_strategy: Literal["explicit", "fluent", "custom"] = "explicit"
    retry_enabled: bool = True


class SeleniumTestCreate(SeleniumTestBase):
    pass


class SeleniumTestUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal["authentication", "core_workflow", "data_entry", "search_filtering", "error_handling"]] = None
    class_name: Optional[str] = Field(None, max_length=100)
    method_name: Optional[str] = Field(None, max_length=100)
    package_path: Optional[str] = Field(None, max_length=300)
    source_code: Optional[str] = None
    page_objects_used: Optional[List[str]] = None
    wait_strategy: Optional[Literal["explicit", "fluent", "custom"]] = None
    retry_enabled: Optional[bool] = None
    status: Optional[Literal["draft", "implemented", "passing", "failing", "validated"]] = None
    execution_time_ms: Optional[int] = Field(None, ge=0)


class SeleniumTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["authentication", "core_workflow", "data_entry", "search_filtering", "error_handling"]
    class_name: str
    method_name: Optional[str] = None
    package_path: Optional[str] = None
    source_code: Optional[str] = None
    playwright_test_id: str
    playwright_test_name: str
    page_objects_used: List[str]
    wait_strategy: Literal["explicit", "fluent", "custom"]
    retry_enabled: bool
    status: Literal["draft", "implemented", "passing", "failing", "validated"]
    execution_time_ms: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# TestExecution Schemas
class TestExecutionCreate(BaseModel):
    selenium_test_id: str
    browser: Literal["chrome", "firefox", "edge"]
    execution_mode: Literal["headed", "headless"]
    result: Literal["passed", "failed", "skipped", "error"]
    duration_ms: Optional[int] = Field(None, ge=0)
    error_message: Optional[str] = Field(None, max_length=2000)
    stack_trace: Optional[str] = None
    screenshot_url: Optional[str] = Field(None, max_length=500)
    logs: Optional[str] = None


class TestExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    selenium_test_id: str
    selenium_test_name: str
    browser: Literal["chrome", "firefox", "edge"]
    execution_mode: Literal["headed", "headless"]
    result: Literal["passed", "failed", "skipped", "error"]
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    stack_trace: Optional[str] = None
    screenshot_url: Optional[str] = None
    logs: Optional[str] = None
    executed_at: datetime


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2", "P3"]
    defect_type: Literal["migration_bug", "flakiness", "assertion_mismatch", "timing_issue", "locator_issue", "framework_bug"]
    selenium_test_id: Optional[str] = None
    test_execution_id: Optional[str] = None
    assigned_to: Optional[str] = Field(None, max_length=100)
    root_cause: Optional[str] = Field(None, max_length=1000)
    resolution_notes: Optional[str] = None


class DefectCreate(DefectBase):
    pass


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=300)
    description: Optional[str] = None
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "deferred"]] = None
    defect_type: Optional[Literal["migration_bug", "flakiness", "assertion_mismatch", "timing_issue", "locator_issue", "framework_bug"]] = None
    assigned_to: Optional[str] = Field(None, max_length=100)
    root_cause: Optional[str] = Field(None, max_length=1000)
    resolution_notes: Optional[str] = None


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["open", "in_progress", "resolved", "closed", "deferred"]
    defect_type: Literal["migration_bug", "flakiness", "assertion_mismatch", "timing_issue", "locator_issue", "framework_bug"]
    selenium_test_id: Optional[str] = None
    selenium_test_name: Optional[str] = None
    test_execution_id: Optional[str] = None
    assigned_to: Optional[str] = None
    root_cause: Optional[str] = None
    resolution_notes: Optional[str] = None
    sla_due_at: Optional[datetime] = None
    sla_breached: bool
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None


# ParityValidation Schemas
class ParityValidationCreate(BaseModel):
    playwright_tests_run: int = Field(..., ge=0)
    playwright_tests_passed: int = Field(0, ge=0)
    selenium_tests_run: int = Field(..., ge=0)
    selenium_tests_passed: int = Field(0, ge=0)
    mismatched_tests: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=2000)


class ParityValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    playwright_tests_run: int
    playwright_tests_passed: int
    playwright_pass_rate: float
    selenium_tests_run: int
    selenium_tests_passed: int
    selenium_pass_rate: float
    parity_percentage: float
    validation_result: Literal["matched", "mismatched", "partial"]
    mismatched_tests: List[str]
    notes: Optional[str] = None
    validated_at: datetime


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=200)
    role: Literal["developer", "qa_engineer", "tech_lead", "project_manager"]
    proficiency_level: Literal["beginner", "foundational", "intermediate", "advanced"] = "beginner"
    training_completed: bool = False
    specializations: Optional[List[str]] = None


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=200)
    role: Optional[Literal["developer", "qa_engineer", "tech_lead", "project_manager"]] = None
    proficiency_level: Optional[Literal["beginner", "foundational", "intermediate", "advanced"]] = None
    training_completed: Optional[bool] = None
    tests_migrated: Optional[int] = Field(None, ge=0)
    specializations: Optional[List[str]] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["developer", "qa_engineer", "tech_lead", "project_manager"]
    proficiency_level: Literal["beginner", "foundational", "intermediate", "advanced"]
    training_completed: bool
    tests_migrated: int
    specializations: List[str]
    created_at: datetime
    updated_at: datetime


# Documentation Schemas
class DocumentationBase(BaseModel):
    title: str = Field(..., max_length=300)
    doc_type: Literal["framework_architecture", "page_object_guide", "execution_guide", "training_material", "api_reference"]
    content: str
    version: str = Field("1.0", max_length=20)
    author: Optional[str] = Field(None, max_length=100)
    tags: Optional[List[str]] = None


class DocumentationCreate(DocumentationBase):
    pass


class DocumentationUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=300)
    doc_type: Optional[Literal["framework_architecture", "page_object_guide", "execution_guide", "training_material", "api_reference"]] = None
    content: Optional[str] = None
    version: Optional[str] = Field(None, max_length=20)
    author: Optional[str] = Field(None, max_length=100)
    tags: Optional[List[str]] = None


class DocumentationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    doc_type: Literal["framework_architecture", "page_object_guide", "execution_guide", "training_material", "api_reference"]
    content: str
    version: str
    author: Optional[str] = None
    tags: List[str]
    created_at: datetime
    updated_at: datetime


# Dashboard Schemas
class TrendDataPoint(BaseModel):
    date: date
    value: float


class CategoryProgress(BaseModel):
    category: str
    total_tests: int
    migrated_tests: int
    validated_tests: int
    progress_percentage: float


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_playwright_tests: int
    total_selenium_tests: int
    migration_percentage: float
    tests_pending: int
    tests_in_progress: int
    tests_migrated: int
    tests_validated: int
    page_objects_count: int
    component_reuse_percentage: float
    open_defects_count: int
    p0_defects_count: int
    latest_parity_percentage: Optional[float] = None
    average_execution_time_ms: Optional[int] = None
    flakiness_rate: float
    team_members_trained: int
    team_members_total: int


class QualityMetricsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pass_rate_trend: List[TrendDataPoint]
    flakiness_trend: List[TrendDataPoint]
    execution_time_trend: List[TrendDataPoint]
    defects_trend: List[TrendDataPoint]


# Pagination Schemas
class PaginatedPlaywrightTests(BaseModel):
    items: List[PlaywrightTestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPageObjects(BaseModel):
    items: List[PageObjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedSeleniumTests(BaseModel):
    items: List[SeleniumTestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTestExecutions(BaseModel):
    items: List[TestExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDefects(BaseModel):
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedParityValidations(BaseModel):
    items: List[ParityValidationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTeamMembers(BaseModel):
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDocumentation(BaseModel):
    items: List[DocumentationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BatchImportRequest(BaseModel):
    tests: List[PlaywrightTestCreate]


class BatchImportResponse(BaseModel):
    imported_count: int
    failed_count: int
    errors: List[str]


class MigrationProgressResponse(BaseModel):
    categories: List[CategoryProgress]