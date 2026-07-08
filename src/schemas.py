from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Service Schemas
class ServiceBase(BaseModel):
    name: str
    type: Literal["auth", "order", "inventory", "notification", "reporting"]
    java_endpoints: int
    description: Optional[str] = None
    spring_version: Optional[str] = None
    django_version: Optional[str] = None

class ServiceCreate(ServiceBase):
    pass

class ServiceUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[Literal["pending", "migrating", "completed", "failed"]] = None
    migrated_endpoints: Optional[int] = None
    description: Optional[str] = None
    django_version: Optional[str] = None

class ServiceResponse(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "migrating", "completed", "failed"]
    migrated_endpoints: int
    created_at: datetime
    updated_at: datetime

# Endpoint Schemas
class EndpointBase(BaseModel):
    service_id: str
    method: Literal["GET", "POST", "PUT", "DELETE", "PATCH"]
    path: str
    java_implementation: Optional[str] = None
    auth_required: bool = False
    scope_required: Optional[str] = None

class EndpointCreate(EndpointBase):
    pass

class EndpointUpdate(BaseModel):
    migration_status: Optional[Literal["pending", "migrated", "tested", "failed"]] = None
    django_implementation: Optional[str] = None
    auth_required: Optional[bool] = None
    scope_required: Optional[str] = None

class EndpointResponse(EndpointBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    migration_status: Literal["pending", "migrated", "tested", "failed"]
    django_implementation: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Test Result Schemas
class TestResultBase(BaseModel):
    service_id: str
    endpoint_id: Optional[str] = None
    test_type: Literal["authentication", "authorization", "contract", "regression", "performance", "integration"]
    test_name: Optional[str] = None

class TestResultCreate(TestResultBase):
    pass

class TestResultUpdate(BaseModel):
    status: Optional[Literal["pending", "running", "passed", "failed"]] = None
    error_message: Optional[str] = None
    execution_time_ms: Optional[int] = None
    baseline_time_ms: Optional[int] = None

class TestResultResponse(TestResultBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "running", "passed", "failed"]
    error_message: Optional[str] = None
    execution_time_ms: Optional[int] = None
    baseline_time_ms: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class PaginatedServicesResponse(BaseModel):
    results: List[ServiceResponse]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None

class PaginatedEndpointsResponse(BaseModel):
    results: List[EndpointResponse]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None

class PaginatedTestResultsResponse(BaseModel):
    results: List[TestResultResponse]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None