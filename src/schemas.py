from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict[str, Any]] = None

# Employee schemas
class EmployeeBase(BaseModel):
    employee_id: str = Field(max_length=50)
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    manager_email: Optional[str] = Field(None, max_length=255)
    department: str = Field(max_length=100)
    job_role: str = Field(max_length=100)
    employment_status: Literal["active", "inactive", "terminated"]
    start_date: date
    end_date: Optional[date] = None

class EmployeeRequest(EmployeeBase):
    pass

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Course schemas
class CourseBase(BaseModel):
    course_code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    due_days_offset: int = Field(ge=1, le=365)
    is_mandatory: bool = True

class CourseRequest(CourseBase):
    pass

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Enrollment schemas
class EnrollmentBase(BaseModel):
    employee_id: str
    course_id: str
    assigned_date: date
    due_date: date

class EnrollmentRequest(EnrollmentBase):
    pass

class EnrollmentUpdateRequest(BaseModel):
    completion_status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    completion_date: Optional[date] = None
    score: Optional[float] = Field(None, ge=0, le=100)

class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    completion_status: Literal["not_started", "in_progress", "completed", "overdue"]
    completion_date: Optional[date] = None
    score: Optional[float] = Field(None, ge=0, le=100)
    is_overdue: bool
    days_overdue: Optional[int] = None
    employee_name: str
    course_name: str
    course_code: str
    created_at: datetime
    updated_at: datetime

# Escalation schemas
class EscalationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    enrollment_id: str
    escalation_level: int = Field(ge=1, le=4)
    manager_email: str
    escalated_date: date
    status: Literal["pending", "acknowledged", "resolved"]
    notes: Optional[str] = Field(None, max_length=1000)
    employee_name: str
    course_name: str
    course_code: str
    days_overdue: int
    created_at: datetime
    updated_at: datetime

# Batch enrollment request
class BatchEnrollmentRequest(BaseModel):
    enrollments: List[EnrollmentRequest]

class BatchEnrollmentResponse(BaseModel):
    successful: int
    failed: int
    errors: List[dict[str, Any]]

# Dashboard metrics schemas
class CourseMetric(BaseModel):
    course_code: str
    course_name: str
    completion_rate: float
    total: int
    completed: int
    overdue: int

class DepartmentMetric(BaseModel):
    department: str
    completion_rate: float
    total: int
    completed: int
    overdue: int

class DashboardMetrics(BaseModel):
    overall_completion_rate: float
    total_enrollments: int
    completed_enrollments: int
    overdue_enrollments: int
    at_risk_employees: int
    by_course: List[CourseMetric]
    by_department: List[DepartmentMetric]

# Escalation update request
class EscalationUpdateRequest(BaseModel):
    status: Literal["acknowledged", "resolved"]
    notes: Optional[str] = Field(None, max_length=1000)

# Pagination response wrappers
class EmployeesResponse(BaseModel):
    employees: List[EmployeeResponse]
    total: int
    page: int
    page_size: int

class CoursesResponse(BaseModel):
    courses: List[CourseResponse]
    total: int
    page: int
    page_size: int

class EnrollmentsResponse(BaseModel):
    enrollments: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int

class EscalationsResponse(BaseModel):
    escalations: List[EscalationResponse]
    total: int
    page: int
    page_size: int