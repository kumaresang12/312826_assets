from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    university: str = Field(..., max_length=200)
    major: str = Field(..., max_length=100)
    graduation_year: int = Field(..., ge=2020, le=2030)
    gpa: Optional[float] = Field(None, ge=0, le=4)
    skills: List[str] = Field(default_factory=list, max_length=20)
    bio: Optional[str] = Field(None, max_length=1000)
    resume_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    university: Optional[str] = Field(None, max_length=200)
    major: Optional[str] = Field(None, max_length=100)
    graduation_year: Optional[int] = Field(None, ge=2020, le=2030)
    gpa: Optional[float] = Field(None, ge=0, le=4)
    skills: Optional[List[str]] = Field(None, max_length=20)
    bio: Optional[str] = Field(None, max_length=1000)
    resume_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# Company Schemas
class CompanyBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    industry: str = Field(..., max_length=100)
    size: Literal['startup', 'small', 'medium', 'large', 'enterprise']
    location: str = Field(..., max_length=200)
    website: Optional[str] = None
    description: Optional[str] = Field(None, max_length=2000)
    logo_url: Optional[str] = None
    founded_year: Optional[int] = Field(None, ge=1800, le=2024)

class CompanyRequest(CompanyBase):
    pass

class CompanyUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    industry: Optional[str] = Field(None, max_length=100)
    size: Optional[Literal['startup', 'small', 'medium', 'large', 'enterprise']] = None
    location: Optional[str] = Field(None, max_length=200)
    website: Optional[str] = None
    description: Optional[str] = Field(None, max_length=2000)
    logo_url: Optional[str] = None
    founded_year: Optional[int] = Field(None, ge=1800, le=2024)

class CompanyResponse(CompanyBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    created_at: datetime
    updated_at: datetime

# Job Schemas
class JobBase(BaseModel):
    company_id: str
    title: str = Field(..., max_length=200)
    job_type: Literal['full_time', 'part_time', 'internship', 'contract']
    location: str = Field(..., max_length=200)
    description: str = Field(..., max_length=5000)
    requirements: Optional[str] = Field(None, max_length=2000)
    salary_min: Optional[float] = Field(None, ge=0)
    salary_max: Optional[float] = Field(None, ge=0)
    experience_level: Optional[Literal['entry', 'mid', 'senior', 'lead']] = None
    remote_allowed: bool = False
    application_deadline: Optional[date] = None
    status: Literal['active', 'closed', 'draft'] = 'active'

class JobRequest(JobBase):
    pass

class JobUpdate(BaseModel):
    company_id: Optional[str] = None
    title: Optional[str] = Field(None, max_length=200)
    job_type: Optional[Literal['full_time', 'part_time', 'internship', 'contract']] = None
    location: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    requirements: Optional[str] = Field(None, max_length=2000)
    salary_min: Optional[float] = Field(None, ge=0)
    salary_max: Optional[float] = Field(None, ge=0)
    experience_level: Optional[Literal['entry', 'mid', 'senior', 'lead']] = None
    remote_allowed: Optional[bool] = None
    application_deadline: Optional[date] = None
    status: Optional[Literal['active', 'closed', 'draft']] = None

class JobResponse(JobBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    company_name: Optional[str] = None
    applications_count: int = 0
    created_at: datetime
    updated_at: datetime

# Application Schemas
class ApplicationBase(BaseModel):
    student_id: str
    job_id: str
    cover_letter: Optional[str] = Field(None, max_length=2000)
    additional_documents: List[str] = Field(default_factory=list, max_length=5)

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationUpdateRequest(BaseModel):
    status: Literal['pending', 'under_review', 'shortlisted', 'interview_scheduled', 'rejected', 'hired']
    recruiter_notes: Optional[str] = Field(None, max_length=1000)

class ApplicationUpdate(BaseModel):
    status: Optional[Literal['pending', 'under_review', 'shortlisted', 'interview_scheduled', 'rejected', 'hired']] = None
    recruiter_notes: Optional[str] = Field(None, max_length=1000)

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_name: Optional[str] = None
    job_title: Optional[str] = None
    company_name: Optional[str] = None
    status: Literal['pending', 'under_review', 'shortlisted', 'interview_scheduled', 'rejected', 'hired'] = 'pending'
    recruiter_notes: Optional[str] = None
    applied_at: datetime
    updated_at: datetime

# Interview Schemas
class InterviewBase(BaseModel):
    application_id: str
    scheduled_at: datetime
    duration_minutes: int = Field(60, ge=15, le=480)
    interview_type: Literal['phone', 'video', 'in_person', 'technical']
    location: Optional[str] = Field(None, max_length=200)
    meeting_link: Optional[str] = None
    interviewer_name: Optional[str] = Field(None, max_length=200)
    interviewer_email: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=1000)

class InterviewRequest(InterviewBase):
    pass

class InterviewUpdate(BaseModel):
    application_id: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=480)
    interview_type: Optional[Literal['phone', 'video', 'in_person', 'technical']] = None
    location: Optional[str] = Field(None, max_length=200)
    meeting_link: Optional[str] = None
    interviewer_name: Optional[str] = Field(None, max_length=200)
    interviewer_email: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=1000)

class InterviewResponse(InterviewBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_name: Optional[str] = None
    job_title: Optional[str] = None
    company_name: Optional[str] = None
    status: Literal['scheduled', 'completed', 'cancelled', 'rescheduled'] = 'scheduled'
    feedback: Optional[str] = Field(None, max_length=2000)
    created_at: datetime
    updated_at: datetime