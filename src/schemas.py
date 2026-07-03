from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User schemas
class UserBase(BaseModel):
    email: str
    first_name: str
    last_name: str
    role: Literal["student", "company", "coordinator"]

class UserCreate(UserBase):
    password: str
    company_name: Optional[str] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_active: bool
    is_verified: bool
    created_at: datetime
    updated_at: datetime

# Student schemas
class StudentBase(BaseModel):
    phone: Optional[str] = None
    university: Optional[str] = None
    degree: Optional[str] = None
    graduation_year: Optional[int] = None
    gpa: Optional[float] = None
    skills: Optional[List[str]] = None
    experience_level: Optional[Literal["entry", "mid", "senior"]] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    profile_visibility: Literal["public", "private", "coordinator_only"] = "public"

class StudentRequest(StudentBase):
    pass

class StudentResponse(UserResponse, StudentBase):
    profile_completion: int
    resume_url: Optional[str] = None

# Company schemas
class CompanyBase(BaseModel):
    company_name: Optional[str] = None
    description: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    location: Optional[str] = None
    size: Optional[Literal["startup", "small", "medium", "large", "enterprise"]] = None
    logo_url: Optional[str] = None
    cover_image_url: Optional[str] = None

class CompanyRequest(CompanyBase):
    pass

class CompanyResponse(UserResponse, CompanyBase):
    verification_status: Literal["pending", "verified", "rejected"] = "pending"
    job_count: int
    application_count: int

# Job schemas
class JobBase(BaseModel):
    title: str
    description: str
    job_type: Literal["full_time", "part_time", "internship", "contract"]
    location: str
    required_skills: Optional[List[str]] = None
    preferred_skills: Optional[List[str]] = None
    experience_required: Optional[Literal["entry", "mid", "senior"]] = None
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    application_deadline: Optional[date] = None
    status: Literal["draft", "published", "closed", "archived"] = "draft"

class JobRequest(JobBase):
    pass

class JobResponse(JobBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    company_id: str
    company_name: str
    application_count: int
    created_at: datetime
    updated_at: datetime

# Application schemas
class ApplicationBase(BaseModel):
    job_id: str
    cover_letter: str
    custom_answers: Optional[dict[str, str]] = None

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationStatusUpdate(BaseModel):
    status: Literal["submitted", "reviewed", "shortlisted", "interview", "accepted", "rejected", "withdrawn"]
    notes: Optional[str] = None

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    job_title: str
    company_name: str
    status: Literal["submitted", "reviewed", "shortlisted", "interview", "accepted", "rejected", "withdrawn"] = "submitted"
    notes: Optional[str] = None
    applied_at: datetime
    updated_at: datetime

# Company verification
class CompanyVerification(BaseModel):
    verification_status: Literal["verified", "rejected"]
    notes: Optional[str] = None

# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["application_status", "new_job", "profile_update", "system"]
    is_read: bool
    created_at: datetime

# Login schema
class LoginRequest(BaseModel):
    email: str
    password: str

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

# Paginated responses
class StudentListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class JobListResponse(BaseModel):
    jobs: List[JobResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class ApplicationListResponse(BaseModel):
    applications: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class CompanyListResponse(BaseModel):
    companies: List[CompanyResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class NotificationListResponse(BaseModel):
    notifications: List[NotificationResponse]
    total: int
    unread_count: int

class DashboardAnalytics(BaseModel):
    total_students: int
    total_companies: int
    total_jobs: int
    total_applications: int
    applications_by_status: dict[str, int]
    recent_applications: List[ApplicationResponse]
    top_companies: List[CompanyResponse]
    placement_rate: float