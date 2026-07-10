from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Pagination Response Schema
class PaginationResponse(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int

# Program Schemas
class ProgramBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal['undergraduate', 'graduate', 'certificate']
    duration_months: int = Field(ge=1)
    tuition_amount: float = Field(ge=0)
    requirements: List[str] = Field(default_factory=list)
    is_active: bool = True

class ProgramCreate(ProgramBase):
    pass

class ProgramUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal['undergraduate', 'graduate', 'certificate']] = None
    duration_months: Optional[int] = Field(None, ge=1)
    tuition_amount: Optional[float] = Field(None, ge=0)
    requirements: Optional[List[str]] = None
    is_active: Optional[bool] = None

class ProgramResponse(ProgramBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Registration Schemas
class RegistrationBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(pattern=r'^[^@]+@[^@]+\.[^@]+$')
    phone: str = Field(max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=50)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, max_length=50)
    education_level: Optional[Literal['high_school', 'bachelors', 'masters', 'doctorate']] = None
    previous_institution: Optional[str] = Field(None, max_length=100)
    gpa: Optional[float] = Field(None, ge=0, le=4)
    program_id: Optional[str] = None
    interests: List[str] = Field(default_factory=list)
    career_goals: Optional[str] = Field(None, max_length=500)
    work_experience: Optional[str] = None

class RegistrationCreate(RegistrationBase):
    pass

class RegistrationUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=50)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, max_length=50)
    education_level: Optional[Literal['high_school', 'bachelors', 'masters', 'doctorate']] = None
    previous_institution: Optional[str] = Field(None, max_length=100)
    gpa: Optional[float] = Field(None, ge=0, le=4)
    program_id: Optional[str] = None
    interests: Optional[List[str]] = None
    career_goals: Optional[str] = Field(None, max_length=500)
    work_experience: Optional[str] = None
    status: Optional[Literal['draft', 'pending', 'approved', 'rejected']] = None

class RegistrationResponse(RegistrationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    registration_number: str
    status: Literal['draft', 'pending', 'approved', 'rejected']
    email_verified: bool
    program: Optional[ProgramResponse] = None
    documents: List['DocumentResponse'] = Field(default_factory=list)
    admin_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    registration_id: str
    document_type: Literal['transcript', 'id_document', 'resume', 'personal_statement']
    filename: str
    file_size: int
    mime_type: str
    upload_url: str
    is_verified: bool
    created_at: datetime

# Request Schemas
class ApprovalRequest(BaseModel):
    notes: Optional[str] = Field(None, max_length=500)

class RejectionRequest(BaseModel):
    reason: str = Field(max_length=500)
    notes: Optional[str] = Field(None, max_length=500)

class DuplicateCheckRequest(BaseModel):
    email: str = Field(pattern=r'^[^@]+@[^@]+\.[^@]+$')
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)

class RecommendationRequest(BaseModel):
    interests: List[str]
    education_level: Literal['high_school', 'bachelors', 'masters']
    experience_years: Optional[int] = Field(None, ge=0)
    career_goals: Optional[str] = Field(None, max_length=200)

# Response Schemas
class DuplicateCheckResponse(BaseModel):
    is_duplicate: bool
    existing_registration: Optional[RegistrationResponse] = None

class ProgramRecommendation(BaseModel):
    program: ProgramResponse
    match_score: float = Field(ge=0, le=100)
    match_reasons: List[str]

class RecommendationResponse(BaseModel):
    recommendations: List[ProgramRecommendation]

class PopularProgram(BaseModel):
    program: ProgramResponse
    registration_count: int

class AdminDashboardResponse(BaseModel):
    total_registrations: int
    pending_registrations: int
    approved_registrations: int
    rejected_registrations: int
    completion_rate: float
    avg_processing_time_hours: float
    recent_registrations: List[RegistrationResponse]
    popular_programs: List[PopularProgram]