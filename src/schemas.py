from pydantic import BaseModel, ConfigDict
from typing import Optional, Literal
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Component Schemas
class ComponentBase(BaseModel):
    name: str
    angular_path: str
    react_path: Optional[str] = None
    module_id: str
    priority: Literal['P1', 'P2', 'P3']
    complexity: Literal['low', 'medium', 'high']
    status: Literal['pending', 'in_progress', 'completed', 'blocked'] = 'pending'
    memory_leak_issue: bool = False
    has_onpush: bool = False
    notes: Optional[str] = None

class ComponentRequest(ComponentBase):
    pass

class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Module Schemas
class ModuleBase(BaseModel):
    name: str
    angular_module_path: str
    react_module_path: Optional[str] = None
    microfrontend: Literal['Auth', 'Dashboard', 'Policy', 'Claims', 'Admin']
    component_count: int
    status: Literal['not_started', 'in_progress', 'completed'] = 'not_started'
    bundle_size_kb: Optional[int] = None
    target_bundle_kb: Optional[int] = None

class ModuleRequest(ModuleBase):
    pass

class ModuleResponse(ModuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Test Suite Schemas
class TestSuiteBase(BaseModel):
    name: str
    type: Literal['unit', 'integration', 'e2e']
    component_id: str
    status: Literal['not_started', 'in_progress', 'completed', 'failed'] = 'not_started'
    coverage_percent: Optional[int] = None
    test_count: int = 0
    passing_tests: int = 0
    framework: Optional[str] = None

class TestSuiteRequest(TestSuiteBase):
    pass

class TestSuiteResponse(TestSuiteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Dashboard Stats Response
class DashboardStatsResponse(BaseModel):
    total_components: int
    completed_components: int
    total_modules: int
    completed_modules: int
    average_coverage: float
    total_test_suites: int
    bundle_size_reduction: Optional[float] = None