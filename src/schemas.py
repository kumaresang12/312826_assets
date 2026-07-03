from pydantic import BaseModel, ConfigDict, Field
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
    department: str = Field(max_length=100)
    role: str = Field(max_length=100)
    manager_id: str
    hire_date: date
    phone: Optional[str] = Field(None, max_length=20)
    office_location: Optional[str] = Field(None, max_length=100)
    employee_type: Literal["full_time", "part_time", "contract", "intern"]
    status: Optional[Literal["active", "pending", "inactive"]] = "pending"

class EmployeeRequest(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    role: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[str] = None
    hire_date: Optional[date] = None
    phone: Optional[str] = Field(None, max_length=20)
    office_location: Optional[str] = Field(None, max_length=100)
    employee_type: Optional[Literal["full_time", "part_time", "contract", "intern"]] = None
    status: Optional[Literal["active", "pending", "inactive"]] = None

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    manager_name: Optional[str] = None
    onboarding_progress: int = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# OnboardingTask schemas
class OnboardingTaskBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    employee_id: str
    assignee_id: Optional[str] = None
    category: Literal["hr", "it", "facilities", "training", "documentation"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: date
    estimated_hours: Optional[int] = Field(None, ge=0)
    status: Optional[Literal["pending", "in_progress", "completed", "overdue"]] = "pending"
    workflow_id: Optional[str] = None

class OnboardingTaskRequest(OnboardingTaskBase):
    pass

class OnboardingTaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    employee_id: Optional[str] = None
    assignee_id: Optional[str] = None
    category: Optional[Literal["hr", "it", "facilities", "training", "documentation"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    status: Optional[Literal["pending", "in_progress", "completed", "overdue"]] = None
    workflow_id: Optional[str] = None

class OnboardingTaskResponse(OnboardingTaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    employee_name: Optional[str] = None
    assignee_name: Optional[str] = None
    completion_date: Optional[datetime] = None
    completion_notes: Optional[str] = Field(None, max_length=1000)
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

class TaskCompletionRequest(BaseModel):
    completion_notes: Optional[str] = Field(None, max_length=1000)

# Workflow schemas
class WorkflowBase(BaseModel):
    name: str = Field(max_length=200)
    department: str = Field(max_length=100)
    role: Optional[str] = Field(None, max_length=100)
    description: str = Field(max_length=2000)
    template_tasks: Optional[str] = None
    is_active: Optional[bool] = True
    estimated_days: int = Field(ge=1)

class WorkflowRequest(WorkflowBase):
    pass

class WorkflowUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    role: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)
    template_tasks: Optional[str] = None
    is_active: Optional[bool] = None
    estimated_days: Optional[int] = Field(None, ge=1)

class WorkflowResponse(WorkflowBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    usage_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime