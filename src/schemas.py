from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class EmployeeBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    employee_number: Optional[str] = Field(None, max_length=50)
    department: str = Field(max_length=100)
    role: str = Field(max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[str] = None
    hire_date: Optional[date] = None
    data_access_level: Literal['PUBLIC', 'CONFIDENTIAL', 'RESTRICTED', 'TOP_SECRET'] = 'PUBLIC'
    status: Literal['ACTIVE', 'INACTIVE', 'TERMINATED']

class EmployeeRequest(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    employee_number: Optional[str] = Field(None, max_length=50)
    department: Optional[str] = Field(None, max_length=100)
    role: Optional[str] = Field(None, max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[str] = None
    hire_date: Optional[date] = None
    data_access_level: Optional[Literal['PUBLIC', 'CONFIDENTIAL', 'RESTRICTED', 'TOP_SECRET']] = None
    status: Optional[Literal['ACTIVE', 'INACTIVE', 'TERMINATED']] = None

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class TrainingCourseBase(BaseModel):
    name: str = Field(max_length=200)
    description: str
    category: str = Field(max_length=100)
    duration_minutes: int = Field(ge=1)
    lms_course_id: Optional[str] = Field(None, max_length=100)
    lms_url: Optional[str] = None
    status: Literal['ACTIVE', 'INACTIVE', 'DRAFT']

class TrainingCourseRequest(TrainingCourseBase):
    pass

class TrainingCourseUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    category: Optional[str] = Field(None, max_length=100)
    duration_minutes: Optional[int] = Field(None, ge=1)
    lms_course_id: Optional[str] = Field(None, max_length=100)
    lms_url: Optional[str] = None
    status: Optional[Literal['ACTIVE', 'INACTIVE', 'DRAFT']] = None

class TrainingCourseResponse(TrainingCourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class AssignmentBase(BaseModel):
    employee_id: str
    course_id: str
    due_date: date
    assigned_by: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = None
    priority: Literal['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] = 'MEDIUM'

class AssignmentRequest(AssignmentBase):
    pass

class AssignmentUpdate(BaseModel):
    employee_id: Optional[str] = None
    course_id: Optional[str] = None
    due_date: Optional[date] = None
    assigned_by: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = None
    priority: Optional[Literal['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']] = None

class AssignmentResponse(AssignmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assignment_number: str = Field(max_length=50)
    status: Literal['ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE']
    completed_at: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

class AssignmentRuleBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = None
    course_id: str
    conditions: dict[str, Any]
    due_date_offset_days: int = Field(ge=1)
    recurrence: Literal['ONCE', 'ANNUAL'] = 'ONCE'
    priority: int = Field(default=50, ge=1, le=100)
    status: Literal['ACTIVE', 'INACTIVE', 'DRAFT']

class AssignmentRuleRequest(AssignmentRuleBase):
    pass

class AssignmentRuleUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    course_id: Optional[str] = None
    conditions: Optional[dict[str, Any]] = None
    due_date_offset_days: Optional[int] = Field(None, ge=1)
    recurrence: Optional[Literal['ONCE', 'ANNUAL']] = None
    priority: Optional[int] = Field(None, ge=1, le=100)
    status: Optional[Literal['ACTIVE', 'INACTIVE', 'DRAFT']] = None

class AssignmentRuleResponse(AssignmentRuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class DashboardOverviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_employees: int = Field(ge=0)
    total_assignments: int = Field(ge=0)
    completed_assignments: int = Field(ge=0)
    overdue_assignments: int = Field(ge=0)
    completion_rate: float = Field(ge=0, le=100)
    on_time_completion_rate: float = Field(ge=0, le=100)
    avg_completion_days: float = Field(ge=0)
    upcoming_due_7_days: int = Field(ge=0)
    active_courses: int = Field(ge=0)
    active_rules: int = Field(ge=0)

class PaginatedEmployeesResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int

class PaginatedTrainingCoursesResponse(BaseModel):
    items: List[TrainingCourseResponse]
    total: int
    page: int
    page_size: int

class PaginatedAssignmentsResponse(BaseModel):
    items: List[AssignmentResponse]
    total: int
    page: int
    page_size: int

class PaginatedAssignmentRulesResponse(BaseModel):
    items: List[AssignmentRuleResponse]
    total: int
    page: int
    page_size: int