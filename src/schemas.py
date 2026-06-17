from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    task_type: Literal["NEW_PRESCRIPTION", "RENEWAL_REQUEST", "DOSAGE_ADJUSTMENT", "DISCONTINUATION", "PRIOR_AUTHORIZATION", "MEDICATION_REVIEW"]
    priority: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"] = "MEDIUM"
    patient_id: str
    medication_id: Optional[str] = None
    assigned_user_id: Optional[str] = None
    due_date: datetime
    notes: Optional[str] = Field(default=None, max_length=5000)


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]] = None
    due_date: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=5000)


class TaskAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assigned_user_id: str
    reason: Optional[str] = Field(default=None, max_length=500)


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["NEW", "IN_PROGRESS", "PENDING_REVIEW", "COMPLETED", "ON_HOLD", "CANCELLED"]
    reason: Optional[str] = Field(default=None, max_length=500)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    task_type: Literal["NEW_PRESCRIPTION", "RENEWAL_REQUEST", "DOSAGE_ADJUSTMENT", "DISCONTINUATION", "PRIOR_AUTHORIZATION", "MEDICATION_REVIEW"]
    status: Literal["NEW", "IN_PROGRESS", "PENDING_REVIEW", "COMPLETED", "ON_HOLD", "CANCELLED", "OVERDUE"]
    priority: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
    patient_id: str
    patient_name: str
    patient_mrn: str
    medication_id: Optional[str] = None
    medication_name: Optional[str] = None
    assigned_user_id: Optional[str] = None
    assigned_user_name: Optional[str] = None
    due_date: datetime
    is_overdue: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Patient Schemas
class PatientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    mrn: str = Field(max_length=50)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    allergies: Optional[str] = Field(default=None, max_length=2000)
    active_conditions: Optional[str] = Field(default=None, max_length=2000)


class PatientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    allergies: Optional[str] = Field(default=None, max_length=2000)
    active_conditions: Optional[str] = Field(default=None, max_length=2000)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    full_name: str
    date_of_birth: date
    mrn: str
    phone: Optional[str] = None
    email: Optional[str] = None
    allergies: Optional[str] = None
    active_conditions: Optional[str] = None
    active_medication_count: int
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Medication Schemas
class MedicationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    drug_name: str = Field(max_length=255)
    dosage: str = Field(max_length=100)
    frequency: str = Field(max_length=100)
    route: Literal["ORAL", "IV", "IM", "SC", "TOPICAL", "INHALATION", "RECTAL", "OTHER"]
    start_date: date
    end_date: Optional[date] = None
    indication: Optional[str] = Field(default=None, max_length=500)
    prescriber_name: Optional[str] = Field(default=None, max_length=200)
    pharmacy_notes: Optional[str] = Field(default=None, max_length=1000)


class MedicationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dosage: Optional[str] = Field(default=None, max_length=100)
    frequency: Optional[str] = Field(default=None, max_length=100)
    route: Optional[Literal["ORAL", "IV", "IM", "SC", "TOPICAL", "INHALATION", "RECTAL", "OTHER"]] = None
    end_date: Optional[date] = None
    indication: Optional[str] = Field(default=None, max_length=500)
    pharmacy_notes: Optional[str] = Field(default=None, max_length=1000)


class MedicationReviewRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    action: Literal["APPROVE", "FLAG_DISCONTINUE", "ADJUST_DOSE", "REQUEST_INFO", "ESCALATE"]
    justification: str = Field(max_length=2000)
    new_dosage: Optional[str] = Field(default=None, max_length=100)
    new_frequency: Optional[str] = Field(default=None, max_length=100)


class MedicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    drug_name: str
    dosage: str
    frequency: str
    route: Literal["ORAL", "IV", "IM", "SC", "TOPICAL", "INHALATION", "RECTAL", "OTHER"]
    start_date: date
    end_date: Optional[date] = None
    is_active: bool
    indication: Optional[str] = None
    prescriber_name: Optional[str] = None
    pharmacy_notes: Optional[str] = None
    review_status: Literal["PENDING", "APPROVED", "FLAGGED", "ADJUSTED"]
    last_reviewed_at: Optional[datetime] = None
    last_reviewed_by: Optional[str] = None
    has_interaction_alert: bool
    created_at: datetime
    updated_at: datetime


class MedicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicationResponse]


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    role: Literal["PHYSICIAN", "NURSE", "CARE_COORDINATOR", "PHARMACIST", "ADMIN"]
    is_available: bool
    current_task_count: int
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class WorkloadSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    total_tasks: int
    new_tasks: int
    in_progress_tasks: int
    overdue_tasks: int
    completed_today: int
    avg_completion_time_hours: Optional[float] = None


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    new_tasks: int
    in_progress_tasks: int
    pending_review_tasks: int
    completed_tasks: int
    overdue_tasks: int
    critical_priority_tasks: int
    high_priority_tasks: int
    tasks_due_today: int
    tasks_due_this_week: int