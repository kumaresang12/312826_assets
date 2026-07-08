from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Service Schemas
class ServiceBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    complexity: Literal["low", "medium", "high"]
    java_framework: str = Field(..., max_length=50)
    target_framework: str = Field(..., max_length=50)
    repository_url: Optional[str] = Field(None, max_length=200)
    dependencies: Optional[List[str]] = Field(default_factory=list)
    migration_notes: Optional[str] = None

class ServiceCreate(ServiceBase):
    pass

class ServiceUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    java_framework: Optional[str] = Field(None, max_length=50)
    target_framework: Optional[str] = Field(None, max_length=50)
    repository_url: Optional[str] = Field(None, max_length=200)
    dependencies: Optional[List[str]] = None
    migration_notes: Optional[str] = None

class ServiceResponse(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["pending", "in_progress", "completed", "failed"]
    progress_percentage: int = Field(..., ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# ValidationTest Schemas
class ValidationTestBase(BaseModel):
    service_id: str
    test_type: Literal["authentication", "authorization", "api_compatibility", "regression", "security", "performance"]
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    test_configuration: Optional[dict[str, Any]] = Field(default_factory=dict)

class ValidationTestCreate(ValidationTestBase):
    pass

class ValidationTestUpdate(BaseModel):
    service_id: Optional[str] = None
    test_type: Optional[Literal["authentication", "authorization", "api_compatibility", "regression", "security", "performance"]] = None
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    test_configuration: Optional[dict[str, Any]] = None

class ValidationTestResponse(ValidationTestBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["pending", "running", "passed", "failed"]
    test_results: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    execution_time_ms: Optional[int] = Field(None, ge=0)
    created_at: datetime
    updated_at: datetime

# ChecklistItem Schemas
class ChecklistItemBase(BaseModel):
    service_id: str
    category: Literal["monitoring", "security", "deployment", "documentation", "rollback"]
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    priority: Literal["low", "medium", "high"] = "medium"
    assignee: Optional[str] = Field(None, max_length=100)

class ChecklistItemCreate(ChecklistItemBase):
    pass

class ChecklistItemUpdate(BaseModel):
    service_id: Optional[str] = None
    category: Optional[Literal["monitoring", "security", "deployment", "documentation", "rollback"]] = None
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(None, max_length=100)

class ChecklistItemResponse(ChecklistItemBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["pending", "in_progress", "completed"]
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Pagination Response
class PaginatedServiceResponse(BaseModel):
    results: List[ServiceResponse]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None

class PaginatedValidationTestResponse(BaseModel):
    results: List[ValidationTestResponse]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None