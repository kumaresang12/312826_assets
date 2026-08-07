from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import re


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Learner Schemas
PopulationType = Literal[
    "new_hire",
    "people_manager",
    "finance_accounting",
    "it_security",
    "sales_customer_facing",
    "healthcare_clinical",
    "general_employee",
    "contractor_vendor",
]

LearnerStatusType = Literal["active", "inactive", "on_leave"]


class LearnerBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str = Field(max_length=50)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: str = Field(max_length=100)
    job_title: str = Field(max_length=150)
    manager_id: Optional[str] = None
    population: PopulationType
    status: LearnerStatusType = "active"
    hire_date: date
    timezone: str = Field(default="UTC", max_length=50)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v


class LearnerCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str = Field(max_length=50)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: str = Field(max_length=100)
    job_title: str = Field(max_length=150)
    manager_id: Optional[str] = None
    population: PopulationType
    status: LearnerStatusType = "active"
    hire_date: date
    timezone: str = Field(default="UTC", max_length=50)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v


class LearnerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: Optional[str] = Field(default=None, max_length=100)
    job_title: Optional[str] = Field(default=None, max_length=150)
    manager_id: Optional[str] = None
    population: Optional[PopulationType] = None
    status: Optional[LearnerStatusType] = None
    timezone: Optional[str] = Field(default=None, max_length=50)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v


class LearnerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    department: str
    job_title: str
    manager_id: Optional[str] = None
    population: PopulationType
    status: LearnerStatusType
    hire_date: date
    timezone: str
    created_at: datetime
    updated_at: datetime


class LearnerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LearnerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Course Schemas
CourseCategoryType = Literal[
    "security", "privacy", "ethics", "safety", "regulatory", "hr_policy"
]


class CourseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: CourseCategoryType
    duration_minutes: int = Field(ge=1)
    recurrence_days: Optional[int] = Field(default=None, ge=0)
    is_mandatory: bool
    is_active: bool = True
    target_populations: List[PopulationType]


class CourseCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: CourseCategoryType
    duration_minutes: int = Field(ge=1)
    recurrence_days: Optional[int] = Field(default=None, ge=0)
    is_mandatory: bool
    is_active: bool = True
    target_populations: List[PopulationType]

    @field_validator("target_populations")
    @classmethod
    def validate_populations(cls, v: List[PopulationType]) -> List[PopulationType]:
        if not v:
            raise ValueError("target_populations must not be empty")
        return v


class CourseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[CourseCategoryType] = None
    duration_minutes: Optional[int] = Field(default=None, ge=1)
    recurrence_days: Optional[int] = Field(default=None, ge=0)
    is_mandatory: Optional[bool] = None
    is_active: Optional[bool] = None
    target_populations: Optional[List[PopulationType]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    category: CourseCategoryType
    duration_minutes: int
    recurrence_days: Optional[int] = None
    is_mandatory: bool
    is_active: bool
    target_populations: List[PopulationType]
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Assignment Schemas
AssignmentStatusType = Literal[
    "pending", "in_progress", "completed", "overdue", "exempted"
]
TriggerType = Literal[
    "manual", "new_hire", "role_change", "annual_recert", "policy_update", "manager_promotion"
]


class AssignmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    learner_id: str
    course_id: str
    due_date: date
    trigger_type: TriggerType


class AssignmentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[AssignmentStatusType] = None
    due_date: Optional[date] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    reminder_stage: Optional[int] = Field(default=None, ge=0, le=7)


class AssignmentComplete(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    score: float = Field(ge=0, le=100)


class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    learner_id: str
    course_id: str
    learner_name: str
    course_name: str
    status: AssignmentStatusType
    assigned_at: datetime
    due_date: date
    completed_at: Optional[datetime] = None
    score: Optional[float] = None
    progress_percent: int
    trigger_type: TriggerType
    reminder_stage: int
    days_overdue: int
    created_at: datetime
    updated_at: datetime


class AssignmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AssignmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Exemption Schemas
ExemptionType = Literal["medical", "role_based", "technical", "extended_leave"]
ExemptionStatusType = Literal["pending", "approved", "rejected", "expired"]


class ExemptionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    learner_id: str
    course_id: str
    exemption_type: ExemptionType
    reason: str = Field(max_length=1000)
    expiry_date: Optional[date] = None


class ExemptionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[ExemptionStatusType] = None
    reviewed_by: Optional[str] = Field(default=None, max_length=200)
    expiry_date: Optional[date] = None
    review_notes: Optional[str] = Field(default=None, max_length=1000)


class ExemptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    learner_id: str
    course_id: str
    learner_name: str
    course_name: str
    exemption_type: ExemptionType
    reason: str
    status: ExemptionStatusType
    requested_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None
    expiry_date: Optional[date] = None
    review_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExemptionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExemptionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Notification Schemas
ChannelType = Literal["email", "sms", "in_app", "portal"]
TemplateType = Literal[
    "initial_assignment",
    "first_reminder",
    "second_reminder",
    "manager_notification",
    "hr_intervention",
    "access_warning",
    "completion_confirmation",
]
NotificationStatusType = Literal["pending", "sent", "delivered", "failed", "suppressed"]


class NotificationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    learner_id: str
    assignment_id: Optional[str] = None
    channel: ChannelType
    template_type: TemplateType
    subject: str = Field(max_length=255)
    content: str = Field(max_length=5000)


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    learner_id: str
    assignment_id: Optional[str] = None
    learner_name: str
    channel: ChannelType
    template_type: TemplateType
    subject: str
    content: str
    status: NotificationStatusType
    sent_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    failure_reason: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_learners: int
    active_learners: int
    total_assignments: int
    pending_assignments: int
    in_progress_assignments: int
    completed_assignments: int
    overdue_assignments: int
    completion_rate: float
    on_time_completion_rate: float
    average_days_to_complete: float
    pending_exemptions: int
    notifications_sent_today: int