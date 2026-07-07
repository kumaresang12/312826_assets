from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Base Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Employee Schemas
class EmployeeBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    hire_date: date
    department: str = Field(..., max_length=100)
    job_title: str = Field(..., max_length=100)
    manager_id: Optional[str] = None
    employee_id: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    bank_account_number: Optional[str] = Field(None, max_length=50)
    bank_routing_number: Optional[str] = Field(None, max_length=20)

class EmployeeRequest(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    hire_date: Optional[date] = None
    department: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[str] = None
    employee_id: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    bank_account_number: Optional[str] = Field(None, max_length=50)
    bank_routing_number: Optional[str] = Field(None, max_length=20)

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    onboarding_status: Literal['PENDING', 'IN_PROGRESS', 'COMPLETED']
    profile_completion_percentage: int = Field(..., ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentBase(BaseModel):
    employee_id: str
    document_type: Literal['IDENTITY', 'EDUCATION', 'EMPLOYMENT', 'PAYROLL', 'BANKING', 'SIGNED']
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)

class DocumentRequest(DocumentBase):
    pass

class DocumentStatusUpdate(BaseModel):
    status: Literal['UNDER_REVIEW', 'APPROVED', 'REJECTED']
    review_notes: Optional[str] = Field(None, max_length=1000)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    file_name: Optional[str] = Field(None, max_length=255)
    file_size: Optional[int] = None
    file_type: Optional[str] = Field(None, max_length=50)
    status: Literal['NOT_SUBMITTED', 'RECEIVED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED']
    review_notes: Optional[str] = Field(None, max_length=1000)
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    version: int
    employee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Task Schemas
class TaskBase(BaseModel):
    employee_id: str
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    assignee_type: Literal['HR', 'MANAGER', 'IT', 'EMPLOYEE']
    priority: Literal['HIGH', 'MEDIUM', 'LOW']
    due_date: Optional[datetime] = None
    depends_on_task_id: Optional[str] = None

class TaskRequest(TaskBase):
    pass

class TaskUpdate(BaseModel):
    employee_id: Optional[str] = None
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    assignee_type: Optional[Literal['HR', 'MANAGER', 'IT', 'EMPLOYEE']] = None
    priority: Optional[Literal['HIGH', 'MEDIUM', 'LOW']] = None
    due_date: Optional[datetime] = None
    depends_on_task_id: Optional[str] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE']
    completed_at: Optional[datetime] = None
    employee_name: Optional[str] = None
    is_overdue: bool
    days_until_due: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Training Module Schemas
class TrainingModuleBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    module_type: Literal['MANDATORY', 'ROLE_SPECIFIC', 'DEPARTMENT']
    department: Optional[str] = Field(None, max_length=100)
    estimated_hours: Optional[float] = Field(None, ge=0.1)
    materials_url: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = True

class TrainingModuleRequest(TrainingModuleBase):
    pass

class TrainingModuleUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    module_type: Optional[Literal['MANDATORY', 'ROLE_SPECIFIC', 'DEPARTMENT']] = None
    department: Optional[str] = Field(None, max_length=100)
    estimated_hours: Optional[float] = Field(None, ge=0.1)
    materials_url: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None

class TrainingModuleResponse(TrainingModuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    total_assignments: int
    completed_assignments: int
    created_at: datetime
    updated_at: datetime

# Training Assignment Schemas
class TrainingAssignmentBase(BaseModel):
    employee_id: str
    module_id: str
    due_date: Optional[datetime] = None

class TrainingAssignmentRequest(TrainingAssignmentBase):
    pass

class TrainingProgressUpdate(BaseModel):
    progress_percentage: int = Field(..., ge=0, le=100)
    status: Optional[Literal['IN_PROGRESS', 'COMPLETED']] = None

class TrainingAssignmentResponse(TrainingAssignmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']
    progress_percentage: int = Field(..., ge=0, le=100)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    employee_name: Optional[str] = None
    module_title: Optional[str] = None
    module_estimated_hours: Optional[float] = None
    created_at: datetime
    updated_at: datetime

# Pagination Response
class EmployeeListResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int

class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int

class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int

class TrainingModuleListResponse(BaseModel):
    items: List[TrainingModuleResponse]
    total: int
    page: int
    page_size: int

class TrainingAssignmentListResponse(BaseModel):
    items: List[TrainingAssignmentResponse]
    total: int
    page: int
    page_size: int