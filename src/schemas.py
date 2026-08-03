from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class UserRegistrationRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["student", "admin"]

class LoginRequest(BaseModel):
    email: str
    password: str

class EmailVerificationRequest(BaseModel):
    token: str

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    role: Literal["student", "admin"]
    is_verified: bool
    created_at: datetime

class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: UserResponse

class StudentProfileRequest(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    phone: str = Field(..., max_length=20)
    address: str = Field(..., max_length=500)
    previous_education_level: Literal["high_school", "undergraduate", "graduate", "postgraduate"]
    previous_institution: Optional[str] = Field(None, max_length=200)
    gpa: Optional[float] = Field(None, ge=0, le=4)
    work_experience_years: Optional[int] = Field(None, ge=0)

class StudentProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    first_name: str
    last_name: str
    date_of_birth: date
    phone: str
    address: str
    previous_education_level: Literal["high_school", "undergraduate", "graduate", "postgraduate"]
    previous_institution: Optional[str] = None
    gpa: Optional[float] = None
    work_experience_years: Optional[int] = None
    created_at: datetime
    updated_at: datetime

class ApplicationRequest(BaseModel):
    primary_program_id: str
    secondary_program_id: Optional[str] = None
    personal_statement: str = Field(..., max_length=2000)
    additional_information: Optional[str] = Field(None, max_length=1000)

class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    primary_program_id: str
    secondary_program_id: Optional[str] = None
    personal_statement: str
    additional_information: Optional[str] = None
    status: Literal["draft", "submitted", "under_review", "approved", "rejected"]
    submitted_at: Optional[datetime] = None
    decision_date: Optional[datetime] = None
    decision_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class AdminApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_email: str
    primary_program_id: str
    primary_program_name: str
    secondary_program_id: Optional[str] = None
    secondary_program_name: Optional[str] = None
    personal_statement: str
    additional_information: Optional[str] = None
    status: Literal["draft", "submitted", "under_review", "approved", "rejected"]
    submitted_at: Optional[datetime] = None
    decision_date: Optional[datetime] = None
    decision_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ApplicationListResponse(BaseModel):
    applications: List[AdminApplicationResponse]
    total: int
    page: int
    page_size: int

class ApplicationDecisionRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    notes: Optional[str] = Field(None, max_length=1000)

class DocumentUploadRequest(BaseModel):
    file: bytes
    document_type: Literal["transcript", "id_document", "certificate", "recommendation_letter"]

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    document_type: Literal["transcript", "id_document", "certificate", "recommendation_letter"]
    filename: str
    file_size: int
    verification_status: Literal["pending", "verified", "rejected"]
    verification_notes: Optional[str] = None
    created_at: datetime

class ProgramRequest(BaseModel):
    name: str = Field(..., max_length=200)
    category: Literal["undergraduate", "graduate", "certificate", "diploma"]
    duration_months: int = Field(..., ge=1, le=60)
    description: str = Field(..., max_length=2000)
    requirements: str = Field(..., max_length=1000)
    tuition_fee: Optional[float] = Field(None, ge=0)
    application_deadline: Optional[date] = None
    is_active: bool

class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["undergraduate", "graduate", "certificate", "diploma"]
    duration_months: int
    description: str
    requirements: str
    tuition_fee: Optional[float] = None
    application_deadline: Optional[date] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

class AnalyticsResponse(BaseModel):
    total_applications: int
    applications_by_status: dict[str, int]
    applications_by_program: List[dict[str, Any]]
    recent_activity: List[dict[str, Any]]