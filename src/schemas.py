from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)

class CreateStudentRequest(StudentBase):
    password: str = Field(min_length=8, max_length=128)

class UpdateStudentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    learning_preferences: Optional[dict[str, Any]] = None
    accessibility_needs: Optional[dict[str, Any]] = None
    status: Optional[Literal['pending', 'active', 'inactive', 'suspended']] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    status: Literal['pending', 'active', 'inactive', 'suspended']
    email_verified: bool
    profile_completion_percentage: int = Field(ge=0, le=100)
    enrollment_status: Literal['not_enrolled', 'enrolled', 'completed']
    learning_preferences: Optional[dict[str, Any]] = None
    accessibility_needs: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=0)

# Course Schemas
class CourseBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = None
    category: Literal['mathematics', 'science', 'language', 'arts', 'business', 'technology']
    level: Literal['beginner', 'intermediate', 'advanced']
    credits: int = Field(ge=1, le=10)
    max_enrollment: Optional[int] = Field(default=None, ge=1)
    prerequisites: List[str] = Field(default_factory=list)
    schedule: Optional[dict[str, Any]] = None
    instructor: Optional[str] = Field(default=None, max_length=100)

class CreateCourseRequest(CourseBase):
    code: str = Field(max_length=20)

class UpdateCourseRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    category: Optional[Literal['mathematics', 'science', 'language', 'arts', 'business', 'technology']] = None
    level: Optional[Literal['beginner', 'intermediate', 'advanced']] = None
    credits: Optional[int] = Field(default=None, ge=1, le=10)
    max_enrollment: Optional[int] = Field(default=None, ge=1)
    prerequisites: Optional[List[str]] = None
    schedule: Optional[dict[str, Any]] = None
    instructor: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['active', 'inactive', 'archived']] = None

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    current_enrollment: int
    status: Literal['active', 'inactive', 'archived']
    created_at: datetime
    updated_at: datetime

class CourseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=0)

# Enrollment Schemas
class EnrollmentBase(BaseModel):
    semester: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=500)

class CreateEnrollmentRequest(EnrollmentBase):
    student_id: str
    course_id: str

class UpdateEnrollmentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'enrolled', 'waitlisted', 'completed', 'dropped']] = None
    grade: Optional[str] = Field(default=None, max_length=5)
    completion_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=500)

class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    enrollment_number: str
    student_id: str
    course_id: str
    student_name: str
    course_name: str
    course_code: str
    status: Literal['pending', 'enrolled', 'waitlisted', 'completed', 'dropped']
    grade: Optional[str] = None
    completion_date: Optional[date] = None
    enrolled_at: datetime
    created_at: datetime
    updated_at: datetime

class EnrollmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnrollmentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=0)

# Document Schemas
class DocumentBase(BaseModel):
    description: Optional[str] = Field(default=None, max_length=500)

class UploadDocumentRequest(DocumentBase):
    student_id: str
    document_type: Literal['transcript', 'id_document', 'diploma', 'certificate', 'other']
    file: bytes

class UpdateDocumentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'verified', 'rejected', 'expired']] = None
    verification_notes: Optional[str] = Field(default=None, max_length=1000)
    verified_by: Optional[str] = Field(default=None, max_length=100)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    document_type: Literal['transcript', 'id_document', 'diploma', 'certificate', 'other']
    filename: str
    file_size: int
    mime_type: str
    file_url: str
    status: Literal['pending', 'verified', 'rejected', 'expired']
    verification_notes: Optional[str] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    uploaded_at: datetime
    created_at: datetime
    updated_at: datetime

class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=0)