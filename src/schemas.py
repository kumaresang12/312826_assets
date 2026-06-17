from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    date_of_birth: date
    grade_level: int = Field(..., ge=9, le=12)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    date_of_birth: Optional[date] = None
    grade_level: Optional[int] = Field(default=None, ge=9, le=12)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "completed", "rejected"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    date_of_birth: date
    grade_level: int
    phone_number: Optional[str] = None
    address: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "rejected"]
    onboarding_progress: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Guardian Schemas
class GuardianBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    relationship: Literal["mother", "father", "guardian", "grandparent", "other"]
    email: str = Field(..., max_length=255)
    phone_number: str = Field(..., max_length=20)
    is_primary: bool = False
    is_emergency_contact: bool = False


class GuardianCreate(GuardianBase):
    student_id: str


class GuardianUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    relationship: Optional[Literal["mother", "father", "guardian", "grandparent", "other"]] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    is_primary: Optional[bool] = None
    is_emergency_contact: Optional[bool] = None


class GuardianResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    relationship: Literal["mother", "father", "guardian", "grandparent", "other"]
    email: str
    phone_number: str
    is_primary: bool
    is_emergency_contact: bool
    created_at: datetime
    updated_at: datetime


class GuardianListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[GuardianResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentBase(BaseModel):
    document_type: Literal["birth_certificate", "immunization_record", "proof_of_residence", "transcript", "photo_id"]
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size_bytes: int = Field(..., ge=0)


class DocumentCreate(DocumentBase):
    student_id: str


class DocumentUpdate(BaseModel):
    verification_status: Optional[Literal["pending", "verified", "rejected"]] = None
    rejection_reason: Optional[str] = Field(default=None, max_length=500)
    verified_by: Optional[str] = Field(default=None, max_length=100)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    document_type: Literal["birth_certificate", "immunization_record", "proof_of_residence", "transcript", "photo_id"]
    file_name: str
    file_url: str
    file_size_bytes: int
    verification_status: Literal["pending", "verified", "rejected"]
    rejection_reason: Optional[str] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ChecklistItem Schemas
class ChecklistItemBase(BaseModel):
    task_name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    due_date: Optional[date] = None
    sort_order: int = Field(default=0, ge=0)


class ChecklistItemCreate(ChecklistItemBase):
    student_id: str


class ChecklistItemUpdate(BaseModel):
    task_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    due_date: Optional[date] = None
    sort_order: Optional[int] = Field(default=None, ge=0)


class ChecklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    task_name: str
    description: Optional[str] = None
    status: Literal["not_started", "in_progress", "completed"]
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    sort_order: int
    created_at: datetime
    updated_at: datetime


class ChecklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChecklistItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    pending_students: int
    in_progress_students: int
    completed_students: int
    pending_documents: int
    documents_awaiting_verification: int
    average_completion_rate: float