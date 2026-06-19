from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# TestSuite Schemas
class TestSuiteBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "archived", "draft"] = "draft"


class TestSuiteCreate(TestSuiteBase):
    pass


class TestSuiteUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "archived", "draft"]] = None


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "archived", "draft"]
    test_case_count: int = 0
    created_at: datetime
    updated_at: datetime


class TestSuiteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestCase Schemas
class TestCaseBase(BaseModel):
    test_suite_id: str
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    preconditions: Optional[str] = Field(default=None, max_length=1000)
    steps: str = Field(..., min_length=1, max_length=5000)
    expected_result: str = Field(..., min_length=1, max_length=2000)
    priority: Literal["critical", "high", "medium", "low"]
    test_type: Literal["unit", "integration", "functional", "performance", "acceptance"]


class TestCaseCreate(TestCaseBase):
    pass


class TestCaseUpdate(BaseModel):
    test_suite_id: Optional[str] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    preconditions: Optional[str] = Field(default=None, max_length=1000)
    steps: Optional[str] = Field(default=None, min_length=1, max_length=5000)
    expected_result: Optional[str] = Field(default=None, min_length=1, max_length=2000)
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    test_type: Optional[Literal["unit", "integration", "functional", "performance", "acceptance"]] = None


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_case_number: str
    test_suite_id: str
    test_suite_name: str
    title: str
    description: Optional[str] = None
    preconditions: Optional[str] = None
    steps: str
    expected_result: str
    priority: Literal["critical", "high", "medium", "low"]
    test_type: Literal["unit", "integration", "functional", "performance", "acceptance"]
    created_at: datetime
    updated_at: datetime


class TestCaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestExecution Schemas
class TestExecutionBase(BaseModel):
    test_case_id: str
    result: Literal["passed", "failed", "blocked", "skipped"]
    duration_ms: Optional[int] = Field(default=None, ge=0)
    executed_by: str = Field(..., min_length=1, max_length=100)
    environment: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=2000)
    executed_at: datetime


class TestExecutionCreate(TestExecutionBase):
    pass


class TestExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    test_case_id: str
    test_case_title: str
    test_suite_name: str
    result: Literal["passed", "failed", "blocked", "skipped"]
    duration_ms: Optional[int] = None
    executed_by: str
    environment: Optional[str] = None
    notes: Optional[str] = None
    executed_at: datetime
    created_at: datetime


class TestExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_test_suites: int
    total_test_cases: int
    total_executions: int
    passed_count: int
    failed_count: int
    blocked_count: int
    skipped_count: int
    pass_rate_percentage: float
    recent_executions: List[TestExecutionResponse]