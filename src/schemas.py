from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tests: int = 0
    migrated_tests: int = 0
    validated_tests: int = 0
    pending_tests: int = 0
    migration_progress_percent: float = 0.0
    parity_pass_rate: float = 0.0
    open_defects_p0: int = 0
    open_defects_p1: int = 0
    open_defects_p2: int = 0
    page_objects_implemented: int = 0
    component_reuse_percent: float = 0.0
    avg_execution_time_diff_percent: float = 0.0
    flakiness_rate: float = 0.0
    team_foundational_proficiency: float = 0.0
    team_intermediate_proficiency: float = 0.0


# TestCase Schemas
class TestCaseBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    category: Literal["authentication", "core_workflow", "data_entry_validation", "search_filtering", "error_handling"]
    priority: Literal["p0", "p1", "p2", "p3"]
    migration_status: Literal["pending", "in_progress", "migrated", "validated", "failed"] = "pending"
    playwright_file_path: Optional[str] = Field(None, max_length=500)
    selenium_file_path: Optional[str] = Field(None, max_length=500)
    assigned_to: Optional[str] = Field(None, max_length=100)
    page_objects_used: Optional[List[str]] = []
    estimated_effort_hours: Optional[float] = Field(None, ge=0)
    actual_effort_hours: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class TestCaseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    category: Literal["authentication", "core_workflow", "data_entry_validation", "search_filtering", "error_handling"]
    priority: Literal["p0", "p1", "p2", "p3"]
    migration_status: Optional[Literal["pending", "in_progress", "migrated", "validated", "failed"]] = "pending"
    playwright_file_path: Optional[str] = Field(None, max_length=500)
    selenium_file_path: Optional[str] = Field(None, max_length=500)
    assigned_to: Optional[str] = Field(None, max_length=100)
    page_objects_used: Optional[List[str]] = []
    estimated_effort_hours: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class TestCaseUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    category: Optional[Literal["authentication", "core_workflow", "data_entry_validation", "search_filtering", "error_handling"]] = None
    priority: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    migration_status: Optional[Literal["pending", "in_progress", "migrated", "validated", "failed"]] = None
    playwright_file_path: Optional[str] = Field(None, max_length=500)
    selenium_file_path: Optional[str] = Field(None, max_length=500)
    assigned_to: Optional[str] = Field(None, max_length=100)
    page_objects_used: Optional[List[str]] = None
    estimated_effort_hours: Optional[float] = Field(None, ge=0)
    actual_effort_hours: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=2000)


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_id: str
    name: str
    description: Optional[str] = None
    category: str
    priority: str
    migration_status: str
    playwright_file_path: Optional[str] = None
    selenium_file_path: Optional[str] = None
    assigned_to: Optional[str] = None
    page_objects_used: List[str] = []
    estimated_effort_hours: Optional[float] = None
    actual_effort_hours: Optional[float] = None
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
    name: str = Field(..., min_length=1, max_length=255)
    class_name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)
    component_type: Literal["base_page", "form_component", "navigation_component", "table_component", "modal_component", "custom_component"]
    file_path: Optional[str] = Field(None, max_length=500)
    status: Literal["draft", "implemented", "tested", "deprecated"] = "draft"
    parent_component_id: Optional[str] = None
    locators: Optional[dict[str, str]] = None
    methods: Optional[List[str]] = None
    wait_strategies: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=2000)


class PageObjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    class_name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)
    component_type: Literal["base_page", "form_component", "navigation_component", "table_component", "modal_component", "custom_component"]
    file_path: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["draft", "implemented", "tested", "deprecated"]] = "draft"
    parent_component_id: Optional[str] = None
    locators: Optional[dict[str, str]] = None
    methods: Optional[List[str]] = None
    wait_strategies: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=2000)


class PageObjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    class_name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)
    component_type: Optional[Literal["base_page", "form_component", "navigation_component", "table_component", "modal_component", "custom_component"]] = None
    file_path: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["draft", "implemented", "tested", "deprecated"]] = None
    parent_component_id: Optional[str] = None
    locators: Optional[dict[str, str]] = None
    methods: Optional[List[str]] = None
    wait_strategies: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=2000)


class PageObjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    class_name: str
    description: Optional[str] = None
    component_type: str
    file_path: Optional[str] = None
    status: str
    parent_component_id: Optional[str] = None
    locators: Optional[dict[str, str]] = None
    methods: Optional[List[str]] = None
    wait_strategies: Optional[List[str]] = None
    reuse_count: int = 0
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


# TestExecution Schemas
class TestExecutionCreate(BaseModel):
    test_case_id: str
    framework: Literal["playwright", "selenium"]
    result: Literal["passed", "failed", "skipped", "error"]
    browser: Literal["chrome", "firefox", "edge"]
    execution_mode: Literal["headed", "headless"]
    duration_ms: int = Field(..., ge=0)
    error_message: Optional[str] = Field(None, max_length=5000)
    stack_trace: Optional[str] = None
    screenshot_path: Optional[str] = Field(None, max_length=500)
    executed_by: Optional[str] = Field(None, max_length=100)
    executed_at: datetime


class TestExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_case_id: str
    framework: str
    result: str
    browser: str
    execution_mode: str
    duration_ms: int
    error_message: Optional[str] = None
    stack_trace: Optional[str] = None
    screenshot_path: Optional[str] = None
    executed_by: Optional[str] = None
    executed_at: datetime
    created_at: datetime


class TestExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str = Field(..., min_length=1, max_length=5000)
    severity: Literal["p0", "p1", "p2"]
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "wont_fix"]] = "open"
    defect_type: Literal["locator_issue", "timing_issue", "assertion_mismatch", "framework_bug", "environment_issue", "other"]
    test_case_id: Optional[str] = None
    test_execution_id: Optional[str] = None
    assigned_to: Optional[str] = Field(None, max_length=100)
    reported_by: str = Field(..., max_length=100)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, min_length=1, max_length=5000)
    severity: Optional[Literal["p0", "p1", "p2"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "wont_fix"]] = None
    defect_type: Optional[Literal["locator_issue", "timing_issue", "assertion_mismatch", "framework_bug", "environment_issue", "other"]] = None
    assigned_to: Optional[str] = Field(None, max_length=100)
    resolution_notes: Optional[str] = Field(None, max_length=2000)
    resolved_at: Optional[datetime] = None


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_id: str
    title: str
    description: str
    severity: str
    status: str
    defect_type: str
    test_case_id: Optional[str] = None
    test_execution_id: Optional[str] = None
    assigned_to: Optional[str] = None
    reported_by: str
    resolution_notes: Optional[str] = None
    sla_due_at: datetime
    is_sla_breached: bool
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


# ParityValidation Schemas
class ParityValidationCreate(BaseModel):
    test_case_id: str
    playwright_execution_id: str
    selenium_execution_id: str
    validation_result: Literal["match", "mismatch", "pending"]
    playwright_result: Literal["passed", "failed", "skipped", "error"]
    selenium_result: Literal["passed", "failed", "skipped", "error"]
    playwright_duration_ms: int = Field(..., ge=0)
    selenium_duration_ms: int = Field(..., ge=0)
    mismatch_details: Optional[str] = Field(None, max_length=5000)
    validated_by: Optional[str] = Field(None, max_length=100)
    validated_at: datetime


class ParityValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_case_id: str
    playwright_execution_id: str
    selenium_execution_id: str
    validation_result: str
    playwright_result: str
    selenium_result: str
    playwright_duration_ms: int
    selenium_duration_ms: int
    execution_time_diff_percent: float
    mismatch_details: Optional[str] = None
    validated_by: Optional[str] = None
    validated_at: datetime
    created_at: datetime


class ParityValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ParityValidationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ParitySummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_validations: int = 0
    match_count: int = 0
    mismatch_count: int = 0
    pending_count: int = 0
    parity_rate_percent: float = 0.0
    avg_execution_time_diff_percent: float = 0.0
    tests_within_15_percent_threshold: int = 0
    tests_exceeding_threshold: int = 0


# TeamMember Schemas
class TeamMemberCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    email: str = Field(..., max_length=255)
    role: Literal["lead", "senior_developer", "developer", "tester", "trainee"]
    proficiency_level: Optional[Literal["foundational", "intermediate", "advanced"]] = "foundational"
    notes: Optional[str] = Field(None, max_length=2000)


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["lead", "senior_developer", "developer", "tester", "trainee"]] = None
    proficiency_level: Optional[Literal["foundational", "intermediate", "advanced"]] = None
    notes: Optional[str] = Field(None, max_length=2000)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    proficiency_level: str
    tests_migrated: int = 0
    defects_resolved: int = 0
    training_sessions_completed: int = 0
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


# TrainingSession Schemas
class TrainingSessionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    session_type: Literal["walkthrough", "hands_on", "video", "documentation_review"]
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = "scheduled"
    scheduled_at: datetime
    duration_minutes: int = Field(..., ge=1)
    presenter: Optional[str] = Field(None, max_length=100)
    attendees: Optional[List[str]] = []
    recording_url: Optional[str] = Field(None, max_length=500)
    materials_url: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=2000)


class TrainingSessionUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    session_type: Optional[Literal["walkthrough", "hands_on", "video", "documentation_review"]] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=1)
    presenter: Optional[str] = Field(None, max_length=100)
    attendees: Optional[List[str]] = None
    recording_url: Optional[str] = Field(None, max_length=500)
    materials_url: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=2000)


class TrainingSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    session_type: str
    status: str
    scheduled_at: datetime
    duration_minutes: int
    presenter: Optional[str] = None
    attendees: List[str] = []
    recording_url: Optional[str] = None
    materials_url: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TrainingSessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TrainingSessionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Documentation Schemas
class DocumentationCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    doc_type: Literal["framework_architecture", "page_object_guide", "execution_guide", "api_reference", "troubleshooting"]
    status: Optional[Literal["draft", "review", "published", "archived"]] = "draft"
    content: str = Field(..., min_length=1)
    file_path: Optional[str] = Field(None, max_length=500)
    version: str = Field(..., max_length=20)
    author: str = Field(..., max_length=100)
    reviewer: Optional[str] = Field(None, max_length=100)
    tags: Optional[List[str]] = []


class DocumentationUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    doc_type: Optional[Literal["framework_architecture", "page_object_guide", "execution_guide", "api_reference", "troubleshooting"]] = None
    status: Optional[Literal["draft", "review", "published", "archived"]] = None
    content: Optional[str] = Field(None, min_length=1)
    file_path: Optional[str] = Field(None, max_length=500)
    version: Optional[str] = Field(None, max_length=20)
    author: Optional[str] = Field(None, max_length=100)
    reviewer: Optional[str] = Field(None, max_length=100)
    tags: Optional[List[str]] = None


class DocumentationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    doc_type: str
    status: str
    content: str
    file_path: Optional[str] = None
    version: str
    author: str
    reviewer: Optional[str] = None
    tags: List[str] = []
    created_at: datetime
    updated_at: datetime


class DocumentationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Meeting Schemas
class MeetingCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    meeting_type: Literal["technical_deep_dive", "status_review", "steering_committee", "defect_triage", "ad_hoc"]
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = "scheduled"
    scheduled_at: datetime
    duration_minutes: int = Field(..., ge=1)
    organizer: str = Field(..., max_length=100)
    attendees: Optional[List[str]] = []
    agenda: Optional[str] = Field(None, max_length=5000)
    meeting_link: Optional[str] = Field(None, max_length=500)


class MeetingUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    meeting_type: Optional[Literal["technical_deep_dive", "status_review", "steering_committee", "defect_triage", "ad_hoc"]] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=1)
    organizer: Optional[str] = Field(None, max_length=100)
    attendees: Optional[List[str]] = None
    agenda: Optional[str] = Field(None, max_length=5000)
    meeting_notes: Optional[str] = None
    action_items: Optional[List[str]] = None
    meeting_link: Optional[str] = Field(None, max_length=500)


class MeetingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    meeting_type: str
    status: str
    scheduled_at: datetime
    duration_minutes: int
    organizer: str
    attendees: List[str] = []
    agenda: Optional[str] = None
    meeting_notes: Optional[str] = None
    action_items: List[str] = []
    meeting_link: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MeetingListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MeetingResponse]
    total: int
    page: int
    page_size: int
    total_pages: int