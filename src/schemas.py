from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Service Schemas
class ServiceBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    team: str = Field(max_length=50)
    java_repo_url: str = Field(max_length=200)
    go_repo_url: str = Field(max_length=200)
    status: Literal["planning", "in_progress", "parallel_run", "validated", "failed"] = "planning"
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    performance_improvement: Optional[float] = None

class ServiceCreate(ServiceBase):
    pass

class ServiceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    team: Optional[str] = Field(default=None, max_length=50)
    java_repo_url: Optional[str] = Field(default=None, max_length=200)
    go_repo_url: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["planning", "in_progress", "parallel_run", "validated", "failed"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    performance_improvement: Optional[float] = None

class ServiceResponse(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Parallel Run Schemas
class ParallelRunBase(BaseModel):
    service_id: str
    environment: Literal["staging", "production", "load_test"]
    data_volume: int = Field(ge=1)
    duration_hours: Optional[int] = Field(default=None, ge=1, le=168)
    configuration: Optional[dict[str, Any]] = None

class ParallelRunCreate(ParallelRunBase):
    pass

class ParallelRunUpdate(BaseModel):
    environment: Optional[Literal["staging", "production", "load_test"]] = None
    data_volume: Optional[int] = Field(default=None, ge=1)
    duration_hours: Optional[int] = Field(default=None, ge=1, le=168)
    configuration: Optional[dict[str, Any]] = None
    status: Optional[Literal["scheduled", "running", "completed", "failed"]] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    data_consistency_score: Optional[float] = Field(default=None, ge=0, le=100)

class ParallelRunResponse(ParallelRunBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["scheduled", "running", "completed", "failed"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    data_consistency_score: Optional[float] = Field(default=None, ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Defect Schemas
class DefectBase(BaseModel):
    service_id: str
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Literal["P0", "P1", "P2", "P3"]
    category: Literal["data_consistency", "performance", "security", "functionality", "integration"]
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[str] = None
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=1000)

class DefectCreate(DefectBase):
    pass

class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    category: Optional[Literal["data_consistency", "performance", "security", "functionality", "integration"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[str] = None
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=1000)

class DefectResponse(DefectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    status: Literal["open", "in_progress", "resolved", "closed"]
    is_overdue: bool
    created_at: datetime
    updated_at: datetime