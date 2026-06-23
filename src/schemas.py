from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pipeline schemas
class PipelineBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    source_module: str = Field(max_length=100)
    data_sensitivity: Literal["restricted", "confidential", "internal"]
    pipeline_type: Literal["automated", "manual", "hybrid"]
    priority_score: Optional[int] = Field(default=50, ge=0, le=100)
    compliance_requirements: Optional[List[Literal["GDPR", "HIPAA", "PCI-DSS", "SOC2"]]] = None
    transformation_rules: Optional[str] = Field(default=None, max_length=10000)
    rollback_enabled: Optional[bool] = True


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    data_sensitivity: Optional[Literal["restricted", "confidential", "internal"]] = None
    pipeline_type: Optional[Literal["automated", "manual", "hybrid"]] = None
    priority_score: Optional[int] = Field(default=None, ge=0, le=100)
    compliance_requirements: Optional[List[Literal["GDPR", "HIPAA", "PCI-DSS", "SOC2"]]] = None
    transformation_rules: Optional[str] = Field(default=None, max_length=10000)
    rollback_enabled: Optional[bool] = None
    status: Optional[Literal["draft", "pending_approval", "approved", "running", "paused", "completed", "failed", "rolled_back"]] = None


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_number: str
    name: str
    description: Optional[str] = None
    source_module: str
    data_sensitivity: Literal["restricted", "confidential", "internal"]
    pipeline_type: Literal["automated", "manual", "hybrid"]
    status: Literal["draft", "pending_approval", "approved", "running", "paused", "completed", "failed", "rolled_back"]
    priority_score: int
    compliance_requirements: Optional[List[str]] = None
    transformation_rules: Optional[str] = None
    rollback_enabled: bool
    total_records: int
    processed_records: int
    failed_records: int
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Job schemas
class MigrationJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    job_number: str
    pipeline_id: str
    pipeline_name: str
    status: Literal["queued", "running", "paused", "completed", "failed", "rolled_back"]
    total_records: int
    processed_records: int
    failed_records: int
    progress_percentage: float
    error_log: Optional[str] = None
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


class RollbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(max_length=1000)
    rollback_to_checkpoint_id: Optional[str] = None


# Checkpoint schemas
class CheckpointResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    checkpoint_number: str
    job_id: str
    job_number: str
    checkpoint_type: Literal["data_classification", "compliance_validation", "crb_approval", "reconciliation"]
    status: Literal["pending", "in_review", "approved", "rejected", "auto_passed"]
    validation_results: Optional[str] = None
    reviewer_notes: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class CheckpointListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CheckpointResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CheckpointReview(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    decision: Literal["approved", "rejected"]
    reviewer_name: str = Field(max_length=200)
    reviewer_notes: Optional[str] = Field(default=None, max_length=2000)


# Dashboard schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pipelines: int
    active_pipelines: int
    completed_pipelines: int
    failed_pipelines: int
    pending_checkpoints: int
    running_jobs: int
    total_records_processed: int
    compliance_pass_rate: float