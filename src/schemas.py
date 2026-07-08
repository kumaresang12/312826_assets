from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class ServiceBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    technology: Literal["java", "go"]
    status: Literal["development", "testing", "parallel_run", "production", "deprecated"]
    repository_url: Optional[str] = Field(default=None, max_length=200)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)

class ServiceCreate(ServiceBase):
    pass

class ServiceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    technology: Optional[Literal["java", "go"]] = None
    status: Optional[Literal["development", "testing", "parallel_run", "production", "deprecated"]] = None
    repository_url: Optional[str] = Field(default=None, max_length=200)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)

class ServiceResponse(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class ParallelRunBase(BaseModel):
    service_id: str
    name: Optional[str] = Field(default=None, max_length=100)
    java_endpoint: str = Field(max_length=200)
    go_endpoint: str = Field(max_length=200)
    test_data_size: int = Field(default=1000, ge=1)
    timeout_seconds: int = Field(default=300, ge=30, le=3600)

class ParallelRunCreate(ParallelRunBase):
    pass

class ParallelRunUpdate(BaseModel):
    service_id: Optional[str] = None
    name: Optional[str] = Field(default=None, max_length=100)
    java_endpoint: Optional[str] = Field(default=None, max_length=200)
    go_endpoint: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["pending", "running", "completed", "failed"]] = None
    test_data_size: Optional[int] = Field(default=None, ge=1)
    timeout_seconds: Optional[int] = Field(default=None, ge=30, le=3600)
    success_rate: Optional[float] = Field(default=None, ge=0, le=100)
    avg_latency_ms: Optional[int] = Field(default=None, ge=0)
    data_consistency_score: Optional[float] = Field(default=None, ge=0, le=100)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class ParallelRunResponse(ParallelRunBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "running", "completed", "failed"]
    success_rate: Optional[float] = Field(default=None, ge=0, le=100)
    avg_latency_ms: Optional[int] = Field(default=None, ge=0)
    data_consistency_score: Optional[float] = Field(default=None, ge=0, le=100)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class ComplianceCheckBase(BaseModel):
    service_id: str
    check_type: Literal["security", "performance", "code_review", "functional_test", "operational_readiness", "business_signoff"]
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

class ComplianceCheckCreate(ComplianceCheckBase):
    pass

class ComplianceCheckUpdate(BaseModel):
    service_id: Optional[str] = None
    check_type: Optional[Literal["security", "performance", "code_review", "functional_test", "operational_readiness", "business_signoff"]] = None
    status: Optional[Literal["pending", "in_progress", "passed", "failed", "waived"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    completed_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    evidence_url: Optional[str] = Field(default=None, max_length=200)

class ComplianceCheckResponse(ComplianceCheckBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "in_progress", "passed", "failed", "waived"]
    completed_date: Optional[date] = None
    evidence_url: Optional[str] = Field(default=None, max_length=200)
    created_at: datetime
    updated_at: datetime