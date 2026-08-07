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


# Upload Batch Schemas
class UploadBatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    status: Literal["PENDING", "PROCESSING", "COMPLETED", "FAILED"]
    total_records: int = 0
    valid_records: int = 0
    invalid_records: int = 0
    uploaded_by: Optional[str] = None
    error_summary: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class UploadBatchListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UploadBatchResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Schemas
class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    rule_code: Literal[
        "REQ_FIELD_CHECK",
        "EMAIL_FORMAT",
        "DUPLICATE_STUDENT_ID",
        "DUPLICATE_EMAIL",
        "AGE_REQUIREMENT",
        "CITIZENSHIP_RESTRICTION",
        "GPA_THRESHOLD",
        "ENROLLMENT_CAPACITY",
    ]
    checkpoint: Literal["DATA_QUALITY", "ELIGIBILITY"]
    status: Literal["FAILED", "PASSED", "OVERRIDDEN"]
    error_message: Optional[str] = None
    field_name: Optional[str] = None
    expected_value: Optional[str] = None
    actual_value: Optional[str] = None
    is_overridable: bool = False
    overridden_by: Optional[str] = None
    override_reason: Optional[str] = None
    overridden_at: Optional[datetime] = None
    created_at: datetime


class ValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationResponse]
    total_errors: int
    overridable_count: int


class ValidationOverrideRequest(BaseModel):
    overridden_by: str = Field(max_length=100)
    reason: str = Field(max_length=500)


# Student Schemas
class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    date_of_birth: date
    phone: Optional[str] = None
    citizenship_status: str
    status: Literal["PENDING", "APPROVED", "REJECTED", "EXPORTED"]
    program_id: str
    program_name: str
    enrollment_term_id: str
    enrollment_term_name: str
    upload_batch_id: str
    validation_error_count: int = 0
    created_at: datetime
    updated_at: datetime


class StudentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    date_of_birth: date
    phone: Optional[str] = None
    citizenship_status: str
    status: Literal["PENDING", "APPROVED", "REJECTED", "EXPORTED"]
    program_id: str
    program_name: str
    program_code: str
    enrollment_term_id: str
    enrollment_term_name: str
    upload_batch_id: str
    upload_batch_filename: str
    validations: List[ValidationResponse] = []
    approval_notes: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    rejected_by: Optional[str] = None
    rejected_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StudentUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    date_of_birth: Optional[date] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    citizenship_status: Optional[str] = Field(default=None, max_length=50)
    program_id: Optional[str] = None
    enrollment_term_id: Optional[str] = None


class ApprovalRequest(BaseModel):
    approved_by: str = Field(max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class RejectionRequest(BaseModel):
    rejected_by: str = Field(max_length=100)
    reason: str = Field(max_length=500)


# Program Schemas
class ProgramBase(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = None
    min_age: Optional[int] = Field(default=None, ge=0)
    max_age: Optional[int] = Field(default=None, ge=0)
    min_gpa: Optional[float] = None
    capacity: Optional[int] = Field(default=None, ge=0)
    allowed_citizenship_statuses: Optional[str] = None
    is_active: bool = True


class ProgramCreateRequest(ProgramBase):
    pass


class ProgramUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    min_age: Optional[int] = Field(default=None, ge=0)
    max_age: Optional[int] = Field(default=None, ge=0)
    min_gpa: Optional[float] = None
    capacity: Optional[int] = Field(default=None, ge=0)
    allowed_citizenship_statuses: Optional[str] = None
    is_active: Optional[bool] = None


class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    min_gpa: Optional[float] = None
    capacity: Optional[int] = None
    current_enrollment: int = 0
    allowed_citizenship_statuses: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProgramListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProgramResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Term Schemas
class EnrollmentTermBase(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(max_length=100)
    start_date: date
    end_date: date
    registration_deadline: date
    is_active: bool = True


class EnrollmentTermCreateRequest(EnrollmentTermBase):
    pass


class EnrollmentTermUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    registration_deadline: Optional[date] = None
    is_active: Optional[bool] = None


class EnrollmentTermResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    start_date: date
    end_date: date
    registration_deadline: date
    is_active: bool
    created_at: datetime
    updated_at: datetime


class EnrollmentTermListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnrollmentTermResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    pending_review: int
    approved_today: int
    rejected_today: int
    exported_today: int
    uploads_this_week: int
    validation_errors_pending: int


class RecentUploadsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UploadBatchResponse]


class PendingReviewsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]