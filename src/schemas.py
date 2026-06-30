from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Utility Schemas
class UtilityBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    source_path: str = Field(..., min_length=1, max_length=255)
    commands: Optional[List[str]] = Field(default=[])
    flags: Optional[List[str]] = Field(default=[])
    exit_codes: Optional[List[int]] = Field(default=[])
    risk_level: Literal['low', 'medium', 'high']
    priority: int = Field(default=5, ge=1, le=10)
    dependencies: Optional[List[str]] = Field(default=[])


class UtilityCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    source_path: str = Field(..., min_length=1, max_length=255)
    commands: Optional[List[str]] = Field(default=[])
    flags: Optional[List[str]] = Field(default=[])
    exit_codes: Optional[List[int]] = Field(default=[])
    risk_level: Literal['low', 'medium', 'high']
    priority: int = Field(default=5, ge=1, le=10)
    dependencies: Optional[List[str]] = Field(default=[])


class UtilityUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    source_path: Optional[str] = Field(default=None, max_length=255)
    commands: Optional[List[str]] = None
    flags: Optional[List[str]] = None
    exit_codes: Optional[List[int]] = None
    risk_level: Optional[Literal['low', 'medium', 'high']] = None
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    status: Optional[Literal['pending', 'in_progress', 'migrated', 'validated']] = None
    dependencies: Optional[List[str]] = None


class UtilityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_path: str
    commands: List[str] = []
    flags: List[str] = []
    exit_codes: List[int] = []
    risk_level: Literal['low', 'medium', 'high']
    priority: int
    status: Literal['pending', 'in_progress', 'migrated', 'validated']
    dependencies: List[str] = []
    created_at: datetime
    updated_at: datetime


class UtilityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UtilityResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Job Schemas
class MigrationJobCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    utility_id: str
    notes: Optional[str] = Field(default=None, max_length=1000)
    worker_count: int = Field(default=4, ge=1, le=16)


class MigrationJobUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['queued', 'running', 'completed', 'failed']] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)
    error_message: Optional[str] = Field(default=None, max_length=2000)


class MigrationJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    utility_id: str
    utility_name: Optional[str] = None
    job_number: str
    status: Literal['queued', 'running', 'completed', 'failed']
    progress_percent: int
    worker_count: int
    notes: Optional[str] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class MigrationJobListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationJobResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Test Result Schemas
class TestResultCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    job_id: str
    test_name: str = Field(..., min_length=1, max_length=200)
    test_command: Optional[str] = Field(default=None, max_length=500)
    passed: bool
    cpp_output: Optional[str] = Field(default=None, max_length=10000)
    python_output: Optional[str] = Field(default=None, max_length=10000)
    cpp_exit_code: Optional[int] = Field(default=None, ge=0, le=255)
    python_exit_code: Optional[int] = Field(default=None, ge=0, le=255)
    execution_time_ms: Optional[int] = Field(default=None, ge=0)
    diff_details: Optional[str] = Field(default=None, max_length=5000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    job_id: str
    utility_id: Optional[str] = None
    utility_name: Optional[str] = None
    test_name: str
    test_command: Optional[str] = None
    passed: bool
    cpp_output: Optional[str] = None
    python_output: Optional[str] = None
    cpp_exit_code: Optional[int] = None
    python_exit_code: Optional[int] = None
    execution_time_ms: Optional[int] = None
    diff_details: Optional[str] = None
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class UtilitiesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    validated: int = 0


class UtilitiesByRisk(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    low: int = 0
    medium: int = 0
    high: int = 0


class JobsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    queued: int = 0
    running: int = 0
    completed: int = 0
    failed: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_utilities: int
    utilities_by_status: UtilitiesByStatus
    utilities_by_risk: UtilitiesByRisk
    total_jobs: int
    jobs_by_status: JobsByStatus
    total_tests: int
    tests_passed: int
    tests_failed: int
    overall_pass_rate: float