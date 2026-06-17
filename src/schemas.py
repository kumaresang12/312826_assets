from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Schemas
class MigrationBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_database: str = Field(..., max_length=255)
    target_database: str = Field(..., max_length=255)
    schema_conversion_rate: Optional[float] = Field(default=None, ge=0, le=100)
    performance_variance_target: Optional[float] = Field(default=10, ge=0, le=100)


class MigrationCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_database: str = Field(..., max_length=255)
    target_database: str = Field(..., max_length=255)
    schema_conversion_rate: Optional[float] = Field(default=None, ge=0, le=100)
    performance_variance_target: Optional[float] = Field(default=10, ge=0, le=100)


class MigrationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['pending', 'in_progress', 'completed', 'failed', 'rolled_back']] = None
    schema_conversion_rate: Optional[float] = Field(default=None, ge=0, le=100)
    performance_variance_target: Optional[float] = Field(default=None, ge=0, le=100)


class MigrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    source_database: str
    target_database: str
    status: Literal['pending', 'in_progress', 'completed', 'failed', 'rolled_back']
    schema_conversion_rate: Optional[float] = None
    performance_variance_target: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class MigrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationResponse]
    total: int
    page: int
    page_size: int


# Validation Schemas
class ValidationCreate(BaseModel):
    migration_id: str
    table_name: str = Field(..., max_length=128)
    test_type: Literal['row_count', 'checksum', 'constraint', 'referential_integrity', 'performance', 'functional']
    oracle_value: Optional[str] = Field(default=None, max_length=500)
    expected_threshold: Optional[float] = Field(default=None, ge=0)


class ValidationUpdate(BaseModel):
    table_name: Optional[str] = Field(default=None, max_length=128)
    test_type: Optional[Literal['row_count', 'checksum', 'constraint', 'referential_integrity', 'performance', 'functional']] = None
    status: Optional[Literal['pending', 'running', 'passed', 'failed']] = None
    oracle_value: Optional[str] = Field(default=None, max_length=500)
    postgres_value: Optional[str] = Field(default=None, max_length=500)
    variance_percent: Optional[float] = None
    expected_threshold: Optional[float] = Field(default=None, ge=0)
    error_message: Optional[str] = Field(default=None, max_length=2000)


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    migration_id: str
    table_name: str
    test_type: Literal['row_count', 'checksum', 'constraint', 'referential_integrity', 'performance', 'functional']
    status: Literal['pending', 'running', 'passed', 'failed']
    oracle_value: Optional[str] = None
    postgres_value: Optional[str] = None
    variance_percent: Optional[float] = None
    expected_threshold: Optional[float] = None
    error_message: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ValidationResponse]
    total: int
    page: int
    page_size: int


# Signoff Schemas
class SignoffCreate(BaseModel):
    migration_id: str
    signoff_type: Literal['technical', 'qa', 'uat', 'go_nogo']
    approver_name: str = Field(..., max_length=200)
    approver_email: Optional[str] = Field(default=None, max_length=255)
    comments: Optional[str] = Field(default=None, max_length=2000)


class SignoffUpdate(BaseModel):
    decision: Optional[Literal['pending', 'approved', 'rejected']] = None
    approver_name: Optional[str] = Field(default=None, max_length=200)
    approver_email: Optional[str] = Field(default=None, max_length=255)
    comments: Optional[str] = Field(default=None, max_length=2000)


class SignoffResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    migration_id: str
    signoff_type: Literal['technical', 'qa', 'uat', 'go_nogo']
    decision: Literal['pending', 'approved', 'rejected']
    approver_name: str
    approver_email: Optional[str] = None
    comments: Optional[str] = None
    signed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class SignoffListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[SignoffResponse]
    total: int
    page: int
    page_size: int


# Migration Summary Schema
class MigrationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    migration_id: str
    migration_name: str
    total_validations: int
    passed_validations: int
    failed_validations: int
    pending_validations: int
    total_signoffs: int
    approved_signoffs: int
    pending_signoffs: int
    rejected_signoffs: int
    is_ready_for_go: bool