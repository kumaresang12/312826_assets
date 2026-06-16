from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(max_length=100)
    suffix: Optional[str] = Field(default=None, max_length=20)
    preferred_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "non_binary", "other", "prefer_not_to_say"]
    ethnicity: Optional[Literal["hispanic_latino", "american_indian", "asian", "black", "pacific_islander", "white", "two_or_more", "other"]] = None
    primary_language: Optional[str] = Field(default="English", max_length=50)
    secondary_language: Optional[str] = Field(default=None, max_length=50)
    grade_level: Literal["pre_k", "k", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]
    enrollment_date: Optional[date] = None
    status: Optional[Literal["active", "inactive", "transferred", "graduated", "withdrawn"]] = "active"
    photo_url: Optional[str] = Field(default=None, max_length=500)
    special_accommodations: Optional[str] = Field(default=None, max_length=1000)


class StudentCreate(StudentBase):
    ssn_encrypted: Optional[str] = Field(default=None, max_length=255)
    medical_notes_encrypted: Optional[str] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    suffix: Optional[str] = Field(default=None, max_length=20)
    preferred_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    ssn_encrypted: Optional[str] = Field(default=None, max_length=255)
    gender: Optional[Literal["male", "female", "non_binary", "other", "prefer_not_to_say"]] = None
    ethnicity: Optional[Literal["hispanic_latino", "american_indian", "asian", "black", "pacific_islander", "white", "two_or_more", "other"]] = None
    primary_language: Optional[str] = Field(default=None, max_length=50)
    secondary_language: Optional[str] = Field(default=None, max_length=50)
    grade_level: Optional[Literal["pre_k", "k", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]] = None
    enrollment_date: Optional[date] = None
    status: Optional[Literal["active", "inactive", "transferred", "graduated", "withdrawn"]] = None
    photo_url: Optional[str] = Field(default=None, max_length=500)
    medical_notes_encrypted: Optional[str] = None
    special_accommodations: Optional[str] = Field(default=None, max_length=1000)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    suffix: Optional[str] = None
    preferred_name: Optional[str] = None
    date_of_birth: date
    gender: Literal["male", "female", "non_binary", "other", "prefer_not_to_say"]
    ethnicity: Optional[Literal["hispanic_latino", "american_indian", "asian", "black", "pacific_islander", "white", "two_or_more", "other"]] = None
    primary_language: Optional[str] = None
    secondary_language: Optional[str] = None
    grade_level: Literal["pre_k", "k", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]
    enrollment_date: Optional[date] = None
    status: Literal["active", "inactive", "transferred", "graduated", "withdrawn"]
    photo_url: Optional[str] = None
    special_accommodations: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EmergencyContactResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    relationship: Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]
    phone_primary: str
    phone_secondary: Optional[str] = None
    email: Optional[str] = None
    priority: int
    is_authorized_pickup: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AddressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    address_type: Literal["home", "mailing", "temporary"]
    street_line1: str
    street_line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    country: str
    is_current: bool
    effective_date: Optional[date] = None
    end_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class StudentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    suffix: Optional[str] = None
    preferred_name: Optional[str] = None
    date_of_birth: date
    ssn_masked: Optional[str] = None
    gender: Literal["male", "female", "non_binary", "other", "prefer_not_to_say"]
    ethnicity: Optional[Literal["hispanic_latino", "american_indian", "asian", "black", "pacific_islander", "white", "two_or_more", "other"]] = None
    primary_language: Optional[str] = None
    secondary_language: Optional[str] = None
    grade_level: Literal["pre_k", "k", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]
    enrollment_date: Optional[date] = None
    status: Literal["active", "inactive", "transferred", "graduated", "withdrawn"]
    photo_url: Optional[str] = None
    special_accommodations: Optional[str] = None
    emergency_contacts: List[EmergencyContactResponse] = []
    addresses: List[AddressResponse] = []
    created_at: datetime
    updated_at: datetime


# Emergency Contact schemas
class EmergencyContactCreate(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    relationship: Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]
    phone_primary: str = Field(max_length=20)
    phone_secondary: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    priority: int = Field(ge=1, le=10)
    is_authorized_pickup: bool = False
    notes: Optional[str] = Field(default=None, max_length=500)


class EmergencyContactUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    relationship: Optional[Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]] = None
    phone_primary: Optional[str] = Field(default=None, max_length=20)
    phone_secondary: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    is_authorized_pickup: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=500)


# Address schemas
class AddressCreate(BaseModel):
    address_type: Literal["home", "mailing", "temporary"]
    street_line1: str = Field(max_length=255)
    street_line2: Optional[str] = Field(default=None, max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=50)
    postal_code: str = Field(max_length=20)
    country: str = Field(default="USA", max_length=100)
    is_current: bool = True
    effective_date: Optional[date] = None
    end_date: Optional[date] = None

    @field_validator("end_date")
    @classmethod
    def validate_end_date(cls, v, info):
        if v is not None and info.data.get("effective_date") is not None:
            if v < info.data["effective_date"]:
                raise ValueError("end_date must be >= effective_date")
        return v


class AddressUpdate(BaseModel):
    address_type: Optional[Literal["home", "mailing", "temporary"]] = None
    street_line1: Optional[str] = Field(default=None, max_length=255)
    street_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    is_current: Optional[bool] = None
    effective_date: Optional[date] = None
    end_date: Optional[date] = None


# Audit Log schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["student", "emergency_contact", "address", "import_job"]
    entity_id: str
    action: Literal["create", "read", "update", "delete", "import", "export"]
    performed_by: str
    ip_address: Optional[str] = None
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    created_at: datetime


# Import Job schemas
class ImportJobCreate(BaseModel):
    file_name: str = Field(max_length=255)
    file_content_base64: str
    skip_duplicates: bool = True
    update_existing: bool = False


class ImportJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    file_name: str
    status: Literal["pending", "processing", "completed", "failed"]
    total_records: int
    processed_records: int
    successful_records: int
    failed_records: int
    error_details: Optional[List[dict[str, Any]]] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    active_students: int
    students_by_grade: dict[str, int]
    students_by_status: dict[str, int]
    students_by_ethnicity: dict[str, int]
    recent_enrollments: int
    pending_imports: int
    recent_updates: int


# Duplicate check schemas
class DuplicateCheckRequest(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    ssn_last_four: Optional[str] = Field(default=None, min_length=4, max_length=4)


class DuplicateCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    has_potential_duplicates: bool
    potential_duplicates: List[StudentResponse] = []


# Paginated response schemas
class PaginatedStudentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAuditLogsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedImportJobsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ImportJobResponse]
    total: int
    page: int
    page_size: int
    total_pages: int