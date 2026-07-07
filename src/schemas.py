from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Pagination
class Pagination(BaseModel):
    page: int
    page_size: int
    total: int
    pages: int

# Employee schemas
class EmployeeBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    department: str = Field(max_length=100)
    position: str = Field(max_length=100)
    start_date: date
    manager_email: Optional[str] = Field(None, max_length=255)

class CreateEmployeeRequest(EmployeeBase):
    pass

class UpdateEmployeeRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    department: Optional[str] = Field(None, max_length=100)
    position: Optional[str] = Field(None, max_length=100)
    start_date: Optional[date] = None
    manager_email: Optional[str] = Field(None, max_length=255)
    status: Optional[Literal['pending', 'in_progress', 'completed', 'archived']] = None

class Employee(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    status: Literal['pending', 'in_progress', 'completed', 'archived']
    progress_percentage: int
    created_at: datetime
    updated_at: datetime

# Document schemas
class DocumentBase(BaseModel):
    employee_id: str
    document_type: Literal['i9', 'w4', 'direct_deposit', 'id_verification', 'other']
    file_name: str = Field(max_length=255)
    file_size: int = Field(ge=0)
    verification_notes: Optional[str] = Field(None, max_length=1000)
    expires_at: Optional[date] = None

class CreateDocumentRequest(BaseModel):
    employee_id: str
    document_type: Literal['i9', 'w4', 'direct_deposit', 'id_verification', 'other']
    file_name: str = Field(max_length=255)
    file_size: int = Field(ge=0)
    expires_at: Optional[date] = None

class UpdateDocumentRequest(BaseModel):
    status: Optional[Literal['pending', 'verified', 'rejected', 'expired']] = None
    verification_notes: Optional[str] = Field(None, max_length=1000)
    expires_at: Optional[date] = None
    verified_by: Optional[str] = None

class Document(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    file_url: str
    status: Literal['pending', 'verified', 'rejected', 'expired']
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Task schemas
class TaskBase(BaseModel):
    employee_id: str
    title: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal['hr', 'it', 'facilities', 'security', 'training']
    priority: Literal['low', 'medium', 'high', 'critical']
    due_date: date
    completion_notes: Optional[str] = Field(None, max_length=1000)

class CreateTaskRequest(BaseModel):
    employee_id: str
    title: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal['hr', 'it', 'facilities', 'security', 'training']
    priority: Literal['low', 'medium', 'high', 'critical']
    assigned_to: Optional[str] = None
    due_date: date

class UpdateTaskRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal['hr', 'it', 'facilities', 'security', 'training']] = None
    priority: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    status: Optional[Literal['pending', 'in_progress', 'completed', 'overdue']] = None
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    completion_notes: Optional[str] = Field(None, max_length=1000)

class Task(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'in_progress', 'completed', 'overdue']
    assigned_to: Optional[str] = None
    completed_at: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

# Dashboard Stats
class DashboardStats(BaseModel):
    total_employees: int
    pending_employees: int
    in_progress_employees: int
    completed_employees: int
    total_tasks: int
    overdue_tasks: int
    pending_documents: int
    average_completion_days: float