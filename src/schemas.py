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
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["P0", "P1", "P2"]
    status: Literal["active", "inactive", "archived"] = "active"
    tags: Optional[List[str]] = Field(default=None, max_length=10)


class TestSuiteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["P0", "P1", "P2"]
    status: Literal["active", "inactive", "archived"] = "active"
    tags: Optional[List[str]] = Field(default=None)


class TestSuiteUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[Literal["P0", "P1", "P2"]] = None
    status: Optional[Literal["active", "inactive", "archived"]] = None
    tags: Optional[List[str]] = Field(default=None)


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2"]
    status: Literal["active", "inactive", "archived"]
    tags: List[str]
    test_case_count: int
    created_at: datetime
    updated_at: datetime


# TestCase Schemas
class TestCaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_suite_id: str
    test_type: Literal["smoke", "health_check", "authentication", "schema_validation", "functional"]
    priority: Literal["P0", "P1", "P2"]
    endpoint_url: Optional[str] = Field(default=None, max_length=500)
    http_method: Optional[Literal["GET", "POST", "PUT", "PATCH", "DELETE"]] = None
    expected_status_code: Optional[int] = Field(default=None, ge=100, le=599)
    request_headers: Optional[dict[str, str]] = None
    request_body: Optional[str] = Field(default=None, max_length=10000)
    assertions: Optional[List[str]] = Field(default=None)
    timeout_seconds: int = Field(default=30, ge=1, le=300)
    retry_count: int = Field(default=0, ge=0, le=5)


class TestCaseCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_suite_id: str
    test_type: Literal["smoke", "health_check", "authentication", "schema_validation", "functional"]
    priority: Literal["P0", "P1", "P2"]
    endpoint_url: Optional[str] = Field(default=None, max_length=500)
    http_method: Optional[Literal["GET", "POST", "PUT", "PATCH", "DELETE"]] = None
    expected_status_code: Optional[int] = Field(default=None, ge=100, le=599)
    request_headers: Optional[dict[str, str]] = None
    request_body: Optional[str] = Field(default=None, max_length=10000)
    assertions: Optional[List[str]] = Field(default=None)
    timeout_seconds: int = Field(default=30, ge=1, le=300)
    retry_count: int = Field(default=0, ge=0, le=5)


class TestCaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_type: Optional[Literal["smoke", "health_check", "authentication", "schema_validation", "functional"]] = None
    priority: Optional[Literal["P0", "P1", "P2"]] = None
    endpoint_url: Optional[str] = Field(default=None, max_length=500)
    http_method: Optional[Literal["GET", "POST", "PUT", "PATCH", "DELETE"]] = None
    expected_status_code: Optional[int] = Field(default=None, ge=100, le=599)
    request_headers: Optional[dict[str, str]] = None
    request_body: Optional[str] = Field(default=None, max_length=10000)
    assertions: Optional[List[str]] = Field(default=None)
    timeout_seconds: Optional[int] = Field(default=None, ge=1, le=300)
    retry_count: Optional[int] = Field(default=None, ge=0, le=5)


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    test_suite_id: str
    test_suite_name: str
    test_type: Literal["smoke", "health_check", "authentication", "schema_validation", "functional"]
    priority: Literal["P0", "P1", "P2"]
    endpoint_url: Optional[str] = None
    http_method: Optional[Literal["GET", "POST", "PUT", "PATCH", "DELETE"]] = None
    expected_status_code: Optional[int] = None
    request_headers: Optional[dict[str, str]] = None
    request_body: Optional[str] = None
    assertions: List[str]
    timeout_seconds: int
    retry_count: int
    created_at: datetime
    updated_at: datetime


# Execution Schemas
class ExecutionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_suite_id: str
    environment_id: str
    parallel_threads: int = Field(default=1, ge=1, le=10)
    fail_fast: bool = False


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    test_suite_id: str
    test_suite_name: str
    environment_id: str
    environment_name: str
    status: Literal["pending", "running", "passed", "failed", "aborted"]
    parallel_threads: int
    fail_fast: bool
    total_tests: int
    passed_tests: int
    failed_tests: int
    skipped_tests: int
    duration_seconds: Optional[float] = None
    started_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime


# Environment Schemas
class EnvironmentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    environment_type: Literal["dev", "qa", "staging", "production"]
    base_url: str = Field(..., max_length=500)
    auth_type: Literal["none", "oauth2_client_credentials", "oidc_authorization_code"] = "none"
    auth_config: Optional[dict[str, str]] = None
    default_headers: Optional[dict[str, str]] = None
    is_active: bool = True


class EnvironmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    environment_type: Literal["dev", "qa", "staging", "production"]
    base_url: str = Field(..., max_length=500)
    auth_type: Literal["none", "oauth2_client_credentials", "oidc_authorization_code"] = "none"
    auth_config: Optional[dict[str, str]] = None
    default_headers: Optional[dict[str, str]] = None
    is_active: bool = True


class EnvironmentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    environment_type: Optional[Literal["dev", "qa", "staging", "production"]] = None
    base_url: Optional[str] = Field(default=None, max_length=500)
    auth_type: Optional[Literal["none", "oauth2_client_credentials", "oidc_authorization_code"]] = None
    auth_config: Optional[dict[str, str]] = None
    default_headers: Optional[dict[str, str]] = None
    is_active: Optional[bool] = None


class EnvironmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    environment_type: Literal["dev", "qa", "staging", "production"]
    base_url: str
    auth_type: Literal["none", "oauth2_client_credentials", "oidc_authorization_code"]
    auth_config: Optional[dict[str, str]] = None
    default_headers: Optional[dict[str, str]] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class TestSuiteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TestCaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EnvironmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnvironmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int