"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    priority: Literal["low", "medium", "high", "critical"]
    notes: Optional[str] = Field(default=None, max_length=5000)


class ModuleCreate(ModuleBase):
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = Field(default="pending")


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    notes: Optional[str] = Field(default=None, max_length=5000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "migrated", "verified"]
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


# Test Case Schemas
class TestCaseBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    test_type: Literal["regression", "smoke", "integration", "e2e"]
    preconditions: Optional[str] = Field(default=None, max_length=2000)
    steps: str = Field(..., max_length=5000)
    expected_result: Optional[str] = Field(default=None, max_length=2000)


class TestCaseCreate(TestCaseBase):
    status: Optional[Literal["draft", "active", "deprecated"]] = Field(default="draft")


class TestCaseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    test_type: Optional[Literal["regression", "smoke", "integration", "e2e"]] = None
    preconditions: Optional[str] = Field(default=None, max_length=2000)
    steps: Optional[str] = Field(default=None, max_length=5000)
    expected_result: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["draft", "active", "deprecated"]] = None


class TestCaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    module_id: Optional[str] = None
    module_name: Optional[str] = None
    test_type: Literal["regression", "smoke", "integration", "e2e"]
    preconditions: Optional[str] = None
    steps: str
    expected_result: Optional[str] = None
    status: Literal["draft", "active", "deprecated"]
    created_at: datetime
    updated_at: datetime


class TestCaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestCaseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    module_id: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=5000)
    actual_result: Optional[str] = Field(default=None, max_length=2000)
    expected_result: Optional[str] = Field(default=None, max_length=2000)
    assignee: Optional[str] = Field(default=None, max_length=255)


class DefectCreate(DefectBase):
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = Field(default="open")


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    module_id: Optional[str] = None
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=5000)
    actual_result: Optional[str] = Field(default=None, max_length=2000)
    expected_result: Optional[str] = Field(default=None, max_length=2000)
    assignee: Optional[str] = Field(default=None, max_length=255)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    module_id: Optional[str] = None
    module_name: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    steps_to_reproduce: Optional[str] = None
    actual_result: Optional[str] = None
    expected_result: Optional[str] = None
    assignee: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_pending: int
    modules_in_progress: int
    modules_migrated: int
    modules_verified: int
    total_test_cases: int
    active_test_cases: int
    total_defects: int
    open_defects: int
    critical_defects: int