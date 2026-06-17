from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Schemas
class MigrationBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_database: str = Field(..., max_length=100)
    target_database: str = Field(..., max_length=100)
    target_go_live: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)


class MigrationCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_database: str = Field(..., max_length=100)
    target_database: str = Field(..., max_length=100)
    target_go_live: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)


class MigrationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['planning', 'in_progress', 'testing', 'completed', 'failed']] = None
    target_go_live: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)


class MigrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    source_database: str
    target_database: str
    status: Literal['planning', 'in_progress', 'testing', 'completed', 'failed']
    target_go_live: Optional[date] = None
    owner: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationListResponse(BaseModel):
    items: List[MigrationResponse]
    total: int
    page: int
    page_size: int


# Test Execution Schemas
class TestExecutionCreate(BaseModel):
    migration_id: str
    test_type: Literal['unit', 'functional', 'technology', 'acceptance', 'performance']
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    test_script: Optional[str] = None
    expected_result: Optional[str] = Field(default=None, max_length=500)


class TestExecutionUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['pending', 'running', 'passed', 'failed', 'blocked']] = None
    test_script: Optional[str] = None
    expected_result: Optional[str] = Field(default=None, max_length=500)
    actual_result: Optional[str] = Field(default=None, max_length=500)
    error_message: Optional[str] = Field(default=None, max_length=1000)
    executed_at: Optional[datetime] = None


class TestExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    migration_id: str
    test_type: Literal['unit', 'functional', 'technology', 'acceptance', 'performance']
    name: str
    description: Optional[str] = None
    status: Literal['pending', 'running', 'passed', 'failed', 'blocked']
    test_script: Optional[str] = None
    expected_result: Optional[str] = None
    actual_result: Optional[str] = None
    error_message: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TestExecutionListResponse(BaseModel):
    items: List[TestExecutionResponse]
    total: int
    page: int
    page_size: int


# Validation Schemas
class ValidationCreate(BaseModel):
    migration_id: str
    validation_type: Literal['row_count', 'checksum', 'null_audit', 'fk_integrity', 'pk_integrity', 'performance']
    table_name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    source_value: Optional[str] = Field(default=None, max_length=500)
    threshold_percentage: Optional[float] = Field(default=None, ge=0, le=100)


class ValidationUpdate(BaseModel):
    validation_type: Optional[Literal['row_count', 'checksum', 'null_audit', 'fk_integrity', 'pk_integrity', 'performance']] = None
    table_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['pending', 'running', 'passed', 'failed']] = None
    source_value: Optional[str] = Field(default=None, max_length=500)
    target_value: Optional[str] = Field(default=None, max_length=500)
    threshold_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    variance_percentage: Optional[float] = None
    error_message: Optional[str] = Field(default=None, max_length=1000)


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    migration_id: str
    validation_type: Literal['row_count', 'checksum', 'null_audit', 'fk_integrity', 'pk_integrity', 'performance']
    table_name: str
    description: Optional[str] = None
    status: Literal['pending', 'running', 'passed', 'failed']
    source_value: Optional[str] = None
    target_value: Optional[str] = None
    threshold_percentage: Optional[float] = None
    variance_percentage: Optional[float] = None
    error_message: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ValidationListResponse(BaseModel):
    items: List[ValidationResponse]
    total: int
    page: int
    page_size: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    total_migrations: int = 0
    active_migrations: int = 0
    completed_migrations: int = 0
    total_tests: int = 0
    tests_passed: int = 0
    tests_failed: int = 0
    total_validations: int = 0
    validations_passed: int = 0
    validations_failed: int = 0