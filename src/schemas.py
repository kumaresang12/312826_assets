from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Employee schemas
class EmployeeBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["technical", "operational", "support"]
    manager_id: str = Field(description="UUID of manager")
    buddy_id: Optional[str] = Field(None, description="UUID of buddy")
    start_date: date
    status: Literal["active", "completed", "inactive"] = "active"

class EmployeeRequest(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["technical", "operational", "support"]] = None
    manager_id: Optional[str] = None
    buddy_id: Optional[str] = None
    start_date: Optional[date] = None
    status: Optional[Literal["active", "completed", "inactive"]] = None

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    days_since_start: int
    created_at: datetime
    updated_at: datetime

# Training Module schemas
class TrainingModuleBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    role: Literal["technical", "operational", "support"]
    duration_minutes: int = Field(ge=15, le=60)
    content_url: str = Field(max_length=500)
    status: Literal["active", "draft", "archived"] = "draft"

class TrainingModuleRequest(TrainingModuleBase):
    pass

class TrainingModuleUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    role: Optional[Literal["technical", "operational", "support"]] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=60)
    content_url: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["active", "draft", "archived"]] = None

class TrainingModuleResponse(TrainingModuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    completion_count: int
    created_at: datetime
    updated_at: datetime

# Onboarding Progress schemas
class OnboardingProgressBase(BaseModel):
    employee_id: str = Field(description="UUID of employee")
    milestone_day: Literal[30, 60, 90]
    training_completion_rate: Optional[float] = Field(None, ge=0, le=1)
    role_clarity_score: Optional[int] = Field(None, ge=1, le=10)
    engagement_score: Optional[float] = Field(None, ge=0, le=10)
    time_to_first_task_days: Optional[int] = Field(None, ge=0)
    manager_feedback: Optional[str] = Field(None, max_length=1000)
    buddy_feedback: Optional[str] = Field(None, max_length=1000)
    notes: Optional[str] = Field(None, max_length=2000)

class OnboardingProgressRequest(OnboardingProgressBase):
    pass

class OnboardingProgressUpdate(BaseModel):
    employee_id: Optional[str] = None
    milestone_day: Optional[Literal[30, 60, 90]] = None
    training_completion_rate: Optional[float] = Field(None, ge=0, le=1)
    role_clarity_score: Optional[int] = Field(None, ge=1, le=10)
    engagement_score: Optional[float] = Field(None, ge=0, le=10)
    time_to_first_task_days: Optional[int] = Field(None, ge=0)
    manager_feedback: Optional[str] = Field(None, max_length=1000)
    buddy_feedback: Optional[str] = Field(None, max_length=1000)
    notes: Optional[str] = Field(None, max_length=2000)

class OnboardingProgressResponse(OnboardingProgressBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_name: str
    created_at: datetime
    updated_at: datetime