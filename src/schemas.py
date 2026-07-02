from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal, List
from datetime import datetime

# Common response wrapper for paginated results
class PaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int

# Component schemas
class ComponentBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = None
    type: Literal['api', 'entity', 'service', 'security', 'async', 'cache']
    wave: int = Field(ge=1, le=7)
    status: Literal['pending', 'in_progress', 'completed', 'blocked']
    priority: Literal['critical', 'high', 'medium', 'low']
    php_file_path: Optional[str] = Field(None, max_length=500)
    jakarta_class_name: Optional[str] = Field(None, max_length=200)
    estimated_hours: float = Field(ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    assignee: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = None

class ComponentRequest(ComponentBase):
    pass

class Component(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class ComponentListResponse(PaginatedResponse):
    data: List[Component]

# Test schemas
class TestBase(BaseModel):
    component_id: str
    name: str = Field(max_length=200)
    description: Optional[str] = None
    type: Literal['unit', 'integration', 'api', 'performance', 'security', 'e2e']
    test_class: Optional[str] = Field(None, max_length=200)
    test_method: Optional[str] = Field(None, max_length=200)
    expected_coverage: Optional[float] = Field(None, ge=0, le=100)
    timeout_seconds: int = Field(default=300, ge=1, le=3600)

class TestRequest(TestBase):
    pass

class Test(TestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['not_started', 'running', 'passed', 'failed', 'skipped'] = 'not_started'
    actual_coverage: Optional[float] = Field(None, ge=0, le=100)
    created_at: datetime
    updated_at: datetime

class TestListResponse(PaginatedResponse):
    data: List[Test]

# Execution schemas
class ExecutionBase(BaseModel):
    test_id: str
    status: Literal['queued', 'running', 'passed', 'failed', 'error', 'timeout']
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = Field(None, ge=0)
    coverage_percentage: Optional[float] = Field(None, ge=0, le=100)
    assertions_passed: Optional[int] = Field(None, ge=0)
    assertions_failed: Optional[int] = Field(None, ge=0)
    error_message: Optional[str] = None
    log_output: Optional[str] = None

class Execution(ExecutionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class ExecutionListResponse(PaginatedResponse):
    data: List[Execution]

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None