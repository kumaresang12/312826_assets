from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: int = Field(..., ge=1, le=4)
    complexity: Literal["low", "medium", "high"]
    lines_of_code: int = Field(..., ge=1)
    dependencies: Optional[List[str]] = Field(default_factory=list)


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "migrated", "validated"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    smart_pointer_adoption: Optional[float] = Field(default=None, ge=0, le=100)
    stl_adoption: Optional[float] = Field(default=None, ge=0, le=100)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    complexity: Literal["low", "medium", "high"]
    lines_of_code: int
    status: Literal["pending", "in_progress", "migrated", "validated"]
    progress: int
    smart_pointer_adoption: float
    stl_adoption: float
    test_coverage: float
    dependencies: List[str]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# QualityCheck Schemas
class QualityCheckBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    check_type: Literal["compilation", "test_coverage", "memory_leak", "smart_pointer", "regression"]
    passed: bool
    metric_value: Optional[float] = None
    threshold: Optional[float] = None
    details: Optional[str] = Field(default=None, max_length=2000)


class QualityCheckCreate(QualityCheckBase):
    pass


class QualityCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    check_type: Literal["compilation", "test_coverage", "memory_leak", "smart_pointer", "regression"]
    passed: bool
    metric_value: Optional[float] = None
    threshold: Optional[float] = None
    details: Optional[str] = None
    executed_at: datetime
    created_at: datetime


class QualityCheckListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityCheckResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Issue Schemas
class IssueBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    severity: Literal["critical", "major", "minor"]
    issue_type: Literal["regression", "wrapper_issue", "memory_leak", "compilation", "other"] = "other"


class IssueCreate(IssueBase):
    pass


class IssueUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    severity: Optional[Literal["critical", "major", "minor"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "wont_fix"]] = None
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    module_id: str
    module_name: str
    title: str
    description: Optional[str] = None
    severity: Literal["critical", "major", "minor"]
    issue_type: Literal["regression", "wrapper_issue", "memory_leak", "compilation", "other"]
    status: Literal["open", "in_progress", "resolved", "wont_fix"]
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_pending: int
    modules_in_progress: int
    modules_migrated: int
    modules_validated: int
    overall_progress: float
    avg_smart_pointer_adoption: float
    avg_stl_adoption: float
    avg_test_coverage: float
    open_issues: int
    critical_issues: int
    recent_quality_checks_passed: int
    recent_quality_checks_failed: int