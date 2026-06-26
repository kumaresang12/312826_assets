from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    program_type: Literal["undergraduate", "graduate", "professional", "certificate"]
    credit_hours: int
    duration_terms: int
    active: bool
    created_at: datetime
    updated_at: datetime

class StudentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    sis_id: Optional[str] = None
    email: str
    legal_name: str
    preferred_name: Optional[str] = None
    date_of_birth: date
    gender_identity: Optional[Literal["male", "female", "non_binary", "prefer_not_to_say"]] = None
    phone: Optional[str] = None
    permanent_address: Optional[dict] = None
    current_address: Optional[dict] = None
    emergency_contact: Optional[dict] = None
    accessibility_needs: Optional[str] = None
    program_id: str

class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    preferred_name: Optional[str] = None
    phone: Optional[str] = None
    permanent_address: Optional[dict] = None
    current_address: Optional[dict] = None
    emergency_contact: Optional[dict] = None
    accessibility_needs: Optional[str] = None

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sis_id: Optional[str] = None
    email: str
    legal_name: str
    preferred_name: Optional[str] = None
    date_of_birth: date
    gender_identity: Optional[Literal["male", "female", "non_binary", "prefer_not_to_say"]] = None
    phone: Optional[str] = None
    permanent_address: Optional[dict] = None
    current_address: Optional[dict] = None
    emergency_contact: Optional[dict] = None
    accessibility_needs: Optional[str] = None
    profile_completion_pct: float
    status: Literal["pending", "active", "complete", "hold"]
    program: ProgramResponse
    created_at: datetime
    updated_at: datetime

class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    title: str
    description: Optional[str] = None
    credits: int
    term: str
    instructor: Optional[str] = None
    meeting_times: Optional[str] = None
    location: Optional[str] = None
    capacity: int
    enrolled: int
    waitlist: int
    prerequisites: Optional[str] = None
    available: bool
    created_at: datetime
    updated_at: datetime

class RegistrationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    course_id: str

class RegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    course: CourseResponse
    status: Literal["registered", "waitlisted", "dropped"]
    registered_at: datetime
    created_at: datetime
    updated_at: datetime

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    document_type: Literal["identity", "transcript", "diploma", "immunization", "background_check"]
    file_name: str
    file_size: int
    mime_type: str
    upload_date: datetime
    verification_status: Literal["pending", "approved", "rejected", "resubmit"]
    verification_date: Optional[datetime] = None
    verified_by: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class DocumentVerifyRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["approved", "rejected"]
    rejection_reason: Optional[str] = None