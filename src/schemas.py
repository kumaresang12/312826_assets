from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Test Suite Schemas
class TestSuiteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    name: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    service_name: str = Field(max_length=100)
    test_type: Literal["functional", "contract", "performance", "reliability"]
    endpoints: Optional[List[str]] = Field(default=[])
    configuration: Optional[dict[str, Any]] = None
    status: Literal["active", "disabled", "draft"] = "draft"

class TestSuiteRequest(TestSuiteBase):
    pass

class TestSuiteUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    service_name: Optional[str] = Field(None, max_length=100)
    test_type: Optional[Literal["functional", "contract", "performance", "reliability"]] = None
    endpoints: Optional[List[str]] = None
    configuration: Optional[dict[str, Any]] = None
    status: Optional[Literal["active", "disabled", "draft"]] = None

class TestSuiteResponse(TestSuiteBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    current_coverage: Optional[float] = 0.0
    last_execution_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Test Execution Schemas
class TestExecutionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    test_suite_id: str
    environment: Literal["dev", "staging", "production"]
    triggered_by: Optional[str] = Field(None, max_length=100)
    execution_parameters: Optional[dict[str, Any]] = None

class TestExecutionRequest(TestExecutionBase):
    pass

class TestExecutionStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status: Literal["running", "passed", "failed", "cancelled"]
    result_summary: Optional[dict[str, Any]] = None

class TestExecutionResponse(TestExecutionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    test_suite_name: Optional[str] = None
    service_name: Optional[str] = None
    status: Literal["running", "passed", "failed", "cancelled"]
    result_summary: Optional[dict[str, Any]] = None
    duration_seconds: Optional[int] = None
    tests_total: Optional[int] = None
    tests_passed: Optional[int] = None
    tests_failed: Optional[int] = None
    started_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Framework Config Schemas
class FrameworkConfigBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    name: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    config_type: Literal["timeout", "retry", "threshold", "integration"]
    environment: Literal["dev", "staging", "production"]
    config_value: dict[str, Any]
    is_active: bool = True

class FrameworkConfigRequest(FrameworkConfigBase):
    pass

class FrameworkConfigResponse(FrameworkConfigBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# Pagination Schemas
class TestSuiteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int

class TestExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    items: List[TestExecutionResponse]
    total: int
    page: int
    page_size: int

# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    total_test_suites: int
    active_test_suites: int
    total_executions: int
    success_rate: float
    avg_execution_time: float
    coverage_percentage: float
    recent_executions: List[TestExecutionResponse]