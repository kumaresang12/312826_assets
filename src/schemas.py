from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Program Schemas
class ProgramBase(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    level: Literal["UNDERGRADUATE", "GRADUATE", "DOCTORAL", "CERTIFICATE"]
    duration_months: int = Field(ge=1, le=120)
    tuition_fee: Optional[float] = Field(default=None, ge=0)
    is_active: bool = True


class ProgramCreate(ProgramBase):
    pass


class ProgramUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    level: Optional[Literal["UNDERGRADUATE", "GRADUATE", "DOCTORAL", "CERTIFICATE"]] = None
    duration_months: Optional[int] = Field(default=None, ge=1, le=120)
    tuition_fee: Optional[float] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class ProgramResponse(ProgramBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Application Schemas
class ApplicationBase(BaseModel):
    first_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    alternate_phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    gender: Literal["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]
    nationality: str = Field(max_length=100)
    national_id: Optional[str] = Field(default=None, max_length=50)
    current_address: Optional[str] = Field(default=None, max_length=500)
    permanent_address: Optional[str] = Field(default=None, max_length=500)
    program_id: str
    intake_term: str = Field(max_length=50)
    is_transfer_student: bool = False
    previous_institution: Optional[str] = Field(default=None, max_length=255)
    highest_qualification: Optional[Literal["HIGH_SCHOOL", "ASSOCIATE", "BACHELOR", "MASTER", "DOCTORAL"]] = None
    guardian_name: Optional[str] = Field(default=None, max_length=200)
    guardian_relationship: Optional[Literal["PARENT", "GUARDIAN", "SPOUSE", "SIBLING", "OTHER"]] = None
    guardian_phone: Optional[str] = Field(default=None, max_length=20)
    guardian_email: Optional[str] = Field(default=None, max_length=255)
    payment_method: Optional[Literal["SELF_PAY", "SPONSOR", "SCHOLARSHIP", "LOAN"]] = None
    sponsor_name: Optional[str] = Field(default=None, max_length=255)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    alternate_phone: Optional[str] = Field(default=None, max_length=20)
    current_address: Optional[str] = Field(default=None, max_length=500)
    permanent_address: Optional[str] = Field(default=None, max_length=500)
    program_id: Optional[str] = None
    intake_term: Optional[str] = Field(default=None, max_length=50)
    is_transfer_student: Optional[bool] = None
    previous_institution: Optional[str] = Field(default=None, max_length=255)
    highest_qualification: Optional[Literal["HIGH_SCHOOL", "ASSOCIATE", "BACHELOR", "MASTER", "DOCTORAL"]] = None
    guardian_name: Optional[str] = Field(default=None, max_length=200)
    guardian_relationship: Optional[Literal["PARENT", "GUARDIAN", "SPOUSE", "SIBLING", "OTHER"]] = None
    guardian_phone: Optional[str] = Field(default=None, max_length=20)
    guardian_email: Optional[str] = Field(default=None, max_length=255)
    payment_method: Optional[Literal["SELF_PAY", "SPONSOR", "SCHOLARSHIP", "LOAN"]] = None
    sponsor_name: Optional[str] = Field(default=None, max_length=255)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    status: Literal["DRAFT", "SUBMITTED", "VALIDATING", "PENDING_REVIEW", "IN_REVIEW", "APPROVED", "REJECTED", "COMPLETED"]
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    email: str
    phone: str
    alternate_phone: Optional[str] = None
    date_of_birth: date
    gender: Literal["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]
    nationality: str
    national_id: Optional[str] = None
    current_address: Optional[str] = None
    permanent_address: Optional[str] = None
    program_id: str
    program_name: str
    intake_term: str
    is_transfer_student: bool
    previous_institution: Optional[str] = None
    highest_qualification: Optional[Literal["HIGH_SCHOOL", "ASSOCIATE", "BACHELOR", "MASTER", "DOCTORAL"]] = None
    guardian_name: Optional[str] = None
    guardian_relationship: Optional[Literal["PARENT", "GUARDIAN", "SPOUSE", "SIBLING", "OTHER"]] = None
    guardian_phone: Optional[str] = None
    guardian_email: Optional[str] = None
    payment_method: Optional[Literal["SELF_PAY", "SPONSOR", "SCHOLARSHIP", "LOAN"]] = None
    sponsor_name: Optional[str] = None
    review_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    status: Literal["DRAFT", "SUBMITTED", "VALIDATING", "PENDING_REVIEW", "IN_REVIEW", "APPROVED", "REJECTED", "COMPLETED"]
    first_name: str
    last_name: str
    email: str
    program_name: str
    intake_term: str
    created_at: datetime


class ReviewActionRequest(BaseModel):
    action: Literal["APPROVE", "REJECT", "REQUEST_CHANGES"]
    notes: Optional[str] = Field(default=None, max_length=1000)


# Document Schemas
class DocumentCreate(BaseModel):
    application_id: str
    document_type: Literal["TRANSCRIPT", "PASSPORT", "NATIONAL_ID", "FINANCIAL", "OTHER"]
    file_name: str = Field(max_length=255)
    file_content_base64: str
    description: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["TRANSCRIPT", "PASSPORT", "NATIONAL_ID", "FINANCIAL", "OTHER"]
    file_name: str
    file_size_bytes: int
    mime_type: str
    scan_status: Literal["PENDING", "CLEAN", "INFECTED", "ERROR"]
    description: Optional[str] = None
    uploaded_at: datetime


# Pagination Schemas
class PaginatedApplications(BaseModel):
    items: List[ApplicationListResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPrograms(BaseModel):
    items: List[ProgramResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDocuments(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    total_applications: int
    draft_count: int
    submitted_count: int
    pending_review_count: int
    approved_count: int
    rejected_count: int
    applications_this_week: int
    applications_this_month: int


# Health Check
class HealthResponse(BaseModel):
    status: str