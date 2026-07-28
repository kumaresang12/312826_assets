from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Incident Schemas
class IncidentBase(BaseModel):
    incident_number: str
    short_description: str
    description: Optional[str] = None
    resolution_notes: Optional[str] = None
    close_code: Optional[str] = None
    priority: Literal['P1', 'P2', 'P3', 'P4']
    status: Literal['new', 'in_progress', 'resolved', 'closed']
    occurrence_count: int = Field(ge=1)
    category: Optional[str] = None
    affected_component: Optional[str] = None

class IncidentCreate(IncidentBase):
    pass

class IncidentUpdate(BaseModel):
    incident_number: Optional[str] = None
    short_description: Optional[str] = None
    description: Optional[str] = None
    resolution_notes: Optional[str] = None
    close_code: Optional[str] = None
    priority: Optional[Literal['P1', 'P2', 'P3', 'P4']] = None
    status: Optional[Literal['new', 'in_progress', 'resolved', 'closed']] = None
    occurrence_count: Optional[int] = Field(None, ge=1)
    category: Optional[str] = None
    affected_component: Optional[str] = None

class IncidentResponse(IncidentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# KB Draft Schemas
class KbDraftCreateRequest(BaseModel):
    incident_id: str

class KbDraftUpdateRequest(BaseModel):
    status: Optional[Literal['pending', 'manual_review', 'approved', 'rejected']] = None
    problem_headline: Optional[str] = Field(None, max_length=255)
    problem_description: Optional[str] = None
    problem_symptoms: Optional[str] = None
    cause_root_cause: Optional[str] = None
    cause_contributing_factors: Optional[str] = None
    cause_affected_components: Optional[str] = None
    resolution_steps: Optional[str] = None
    resolution_prerequisites: Optional[str] = None
    resolution_rollback: Optional[str] = None
    validation_steps: Optional[str] = None
    validation_success_criteria: Optional[str] = None
    reviewer_notes: Optional[str] = None

class KbDraftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_id: str
    incident_number: str
    status: Literal['pending', 'manual_review', 'approved', 'rejected']
    accuracy_score: int = Field(ge=0, le=100)
    similarity_score: float = Field(ge=0, le=1)
    content_deviation: float = Field(ge=0, le=100)
    template_compliant: bool
    problem_headline: str = Field(max_length=255)
    problem_description: str
    problem_symptoms: str
    cause_root_cause: str
    cause_contributing_factors: str
    cause_affected_components: str
    resolution_steps: str
    resolution_prerequisites: str
    resolution_rollback: str
    validation_steps: str
    validation_success_criteria: str
    reviewer_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class IncidentListResponse(BaseModel):
    incidents: List[IncidentResponse]
    total: int
    page: int
    page_size: int

class KbDraftListResponse(BaseModel):
    drafts: List[KbDraftResponse]
    total: int
    page: int
    page_size: int

# Metrics Response Schema
class CategoryMetric(BaseModel):
    name: str
    draft_count: int = Field(ge=0)
    coverage_percentage: float = Field(ge=0, le=100)

class MetricsResponse(BaseModel):
    generation_success_rate: float = Field(ge=0, le=100)
    average_accuracy: float = Field(ge=0, le=100)
    review_queue_count: int = Field(ge=0)
    approved_count: int = Field(ge=0)
    rejected_count: int = Field(ge=0)
    categories: List[CategoryMetric]