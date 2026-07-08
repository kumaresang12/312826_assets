from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class PackageBase(BaseModel):
    name: str = Field(..., max_length=100)
    path: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=500)
    framework: Optional[Literal['playwright', 'jest', 'vitest']] = None
    priority: Literal['low', 'medium', 'high'] = 'medium'

class PackageRequest(PackageBase):
    pass

class PackageResponse(PackageBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'in_progress', 'completed', 'failed']
    test_file_count: int = Field(..., ge=0)
    migrated_count: int = Field(..., ge=0)
    success_rate: Optional[float] = None
    last_migration: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class TestFileRequest(BaseModel):
    status: Optional[Literal['js', 'ts', 'migrating', 'failed']] = None
    migration_errors: Optional[str] = Field(None, max_length=2000)

class TestFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    package_id: str
    package_name: Optional[str] = None
    filename: str = Field(..., max_length=255)
    filepath: str = Field(..., max_length=500)
    status: Literal['js', 'ts', 'migrating', 'failed']
    framework: Literal['playwright', 'jest', 'vitest']
    line_count: Optional[int] = Field(None, ge=0)
    migration_errors: Optional[str] = Field(None, max_length=2000)
    migrated_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class MigrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    package_id: str
    package_name: Optional[str] = None
    status: Literal['running', 'completed', 'failed']
    files_total: int = Field(..., ge=0)
    files_completed: int = Field(..., ge=0)
    files_failed: int = Field(..., ge=0)
    progress_percent: float = Field(..., ge=0, le=100)
    error_message: Optional[str] = Field(None, max_length=1000)
    started_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime

class PaginatedPackageResponse(BaseModel):
    items: List[PackageResponse]
    total: int
    page: int
    page_size: int

class PaginatedTestFileResponse(BaseModel):
    items: List[TestFileResponse]
    total: int
    page: int
    page_size: int

class PaginatedMigrationResponse(BaseModel):
    items: List[MigrationResponse]
    total: int
    page: int
    page_size: int

class DashboardStats(BaseModel):
    total_packages: int
    completed_packages: int
    total_test_files: int
    migrated_files: int
    success_rate: float
    by_status: Optional[dict[str, int]] = None