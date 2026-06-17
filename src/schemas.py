from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Workflow Schemas
class WorkflowBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    tier: Literal["tier_1", "tier_2", "tier_3"]
    category: Literal["authentication", "dashboard", "transactions", "search", "reporting"]
    priority: int = Field(default=50, ge=1, le=100)
    angular_screens: int = Field(default=0, ge=0)
    assignee: Optional[str] = Field(None, max_length=100)


class WorkflowCreate(WorkflowBase):
    pass


class WorkflowUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    tier: Optional[Literal["tier_1", "tier_2", "tier_3"]] = None
    category: Optional[Literal["authentication", "dashboard", "transactions", "search", "reporting"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    priority: Optional[int] = Field(None, ge=1, le=100)
    progress: Optional[int] = Field(None, ge=0, le=100)
    angular_screens: Optional[int] = Field(None, ge=0)
    react_screens: Optional[int] = Field(None, ge=0)
    assignee: Optional[str] = Field(None, max_length=100)


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    tier: Literal["tier_1", "tier_2", "tier_3"]
    category: Literal["authentication", "dashboard", "transactions", "search", "reporting"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    priority: int
    progress: int
    angular_screens: int
    react_screens: int
    assignee: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class WorkflowListResponse(BaseModel):
    items: list[WorkflowResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    type: Literal["atom", "molecule", "organism", "template"]
    props_schema: Optional[str] = Field(None, max_length=2000)
    usage_example: Optional[str] = Field(None, max_length=2000)
    figma_link: Optional[str] = Field(None, max_length=500)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    type: Optional[Literal["atom", "molecule", "organism", "template"]] = None
    status: Optional[Literal["draft", "development", "review", "published", "deprecated"]] = None
    props_schema: Optional[str] = Field(None, max_length=2000)
    usage_example: Optional[str] = Field(None, max_length=2000)
    figma_link: Optional[str] = Field(None, max_length=500)
    usage_count: Optional[int] = Field(None, ge=0)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["atom", "molecule", "organism", "template"]
    status: Literal["draft", "development", "review", "published", "deprecated"]
    props_schema: Optional[str] = None
    usage_example: Optional[str] = None
    figma_link: Optional[str] = None
    usage_count: int
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    severity: Literal["critical", "high", "medium", "low"]
    workflow_id: Optional[str] = None
    steps_to_reproduce: Optional[str] = Field(None, max_length=2000)
    expected_behavior: Optional[str] = Field(None, max_length=1000)
    actual_behavior: Optional[str] = Field(None, max_length=1000)
    assignee: Optional[str] = Field(None, max_length=100)


class DefectCreate(DefectBase):
    pass


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "verified", "closed"]] = None
    workflow_id: Optional[str] = None
    steps_to_reproduce: Optional[str] = Field(None, max_length=2000)
    expected_behavior: Optional[str] = Field(None, max_length=1000)
    actual_behavior: Optional[str] = Field(None, max_length=1000)
    resolution: Optional[str] = Field(None, max_length=1000)
    assignee: Optional[str] = Field(None, max_length=100)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "verified", "closed"]
    workflow_id: Optional[str] = None
    workflow_name: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    expected_behavior: Optional[str] = None
    actual_behavior: Optional[str] = None
    resolution: Optional[str] = None
    assignee: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    items: list[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    total_workflows: int
    completed_workflows: int
    in_progress_workflows: int
    blocked_workflows: int
    overall_progress: int
    total_components: int
    published_components: int
    open_defects: int
    critical_defects: int
    tier1_progress: int
    tier2_progress: int
    tier3_progress: int