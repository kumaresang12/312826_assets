from datetime import datetime
from typing import Optional, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Service Schemas
class ServiceBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_framework: Literal["spring_boot", "spring_framework", "java_ee"]
    java_repository_url: str = Field(..., max_length=500)
    django_repository_url: Optional[str] = Field(default=None, max_length=500)
    source_database: Optional[Literal["mongodb", "cassandra", "teradata", "netezza", "postgresql", "mysql"]] = None
    target_database: Optional[Literal["postgresql", "mongodb"]] = Field(default="postgresql")
    owner_team: Optional[str] = Field(default=None, max_length=100)


class ServiceCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_framework: Literal["spring_boot", "spring_framework", "java_ee"]
    java_repository_url: str = Field(..., max_length=500)
    django_repository_url: Optional[str] = Field(default=None, max_length=500)
    source_database: Optional[Literal["mongodb", "cassandra", "teradata", "netezza", "postgresql", "mysql"]] = None
    target_database: Optional[Literal["postgresql", "mongodb"]] = Field(default="postgresql")
    owner_team: Optional[str] = Field(default=None, max_length=100)


class ServiceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    django_repository_url: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "migrated", "rolled_back"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    owner_team: Optional[str] = Field(default=None, max_length=100)


class ServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_framework: Literal["spring_boot", "spring_framework", "java_ee"]
    java_repository_url: str
    django_repository_url: Optional[str] = None
    source_database: Optional[Literal["mongodb", "cassandra", "teradata", "netezza", "postgresql", "mysql"]] = None
    target_database: Optional[Literal["postgresql", "mongodb"]] = None
    status: Literal["pending", "in_progress", "migrated", "rolled_back"]
    progress_percent: int
    owner_team: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ServiceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ServiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Task Schemas
class MigrationTaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: str
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    task_type: Literal["api_migration", "data_sync", "schema_migration", "contract_test", "traffic_shift"]
    configuration: Optional[dict[str, Any]] = Field(default_factory=dict)
    priority: Optional[int] = Field(default=3, ge=1, le=5)


class MigrationTaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    configuration: Optional[dict[str, Any]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    service_id: str
    service_name: Optional[str] = None
    name: str
    description: Optional[str] = None
    task_type: Literal["api_migration", "data_sync", "schema_migration", "contract_test", "traffic_shift"]
    status: Literal["queued", "running", "completed", "failed", "cancelled"]
    configuration: Optional[dict[str, Any]] = None
    priority: int
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# API Contract Schemas
class ApiContractCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: str
    endpoint_path: str = Field(..., max_length=300)
    http_method: Literal["GET", "POST", "PUT", "PATCH", "DELETE"]
    java_request_schema: Optional[dict[str, Any]] = None
    java_response_schema: Optional[dict[str, Any]] = None
    django_request_schema: Optional[dict[str, Any]] = None
    django_response_schema: Optional[dict[str, Any]] = None


class ApiContractUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    endpoint_path: Optional[str] = Field(default=None, max_length=300)
    http_method: Optional[Literal["GET", "POST", "PUT", "PATCH", "DELETE"]] = None
    java_request_schema: Optional[dict[str, Any]] = None
    java_response_schema: Optional[dict[str, Any]] = None
    django_request_schema: Optional[dict[str, Any]] = None
    django_response_schema: Optional[dict[str, Any]] = None


class ApiContractResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_id: str
    service_name: Optional[str] = None
    endpoint_path: str
    http_method: Literal["GET", "POST", "PUT", "PATCH", "DELETE"]
    java_request_schema: Optional[dict[str, Any]] = None
    java_response_schema: Optional[dict[str, Any]] = None
    django_request_schema: Optional[dict[str, Any]] = None
    django_response_schema: Optional[dict[str, Any]] = None
    parity_status: Literal["verified", "mismatch", "pending"]
    last_verified_at: Optional[datetime] = None
    verification_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApiContractListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApiContractResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schemas
class ServicesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    rolled_back: int = 0


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    queued: int = 0
    running: int = 0
    completed: int = 0
    failed: int = 0
    cancelled: int = 0


class ContractsByParity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    verified: int = 0
    mismatch: int = 0
    pending: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_services: int
    services_by_status: ServicesByStatus
    total_tasks: int
    tasks_by_status: TasksByStatus
    total_contracts: int
    contracts_by_parity: ContractsByParity
    recent_tasks: list[MigrationTaskResponse]