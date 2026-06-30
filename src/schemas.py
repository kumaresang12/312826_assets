from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class InitiateRegistrationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    captcha_token: str = Field(..., max_length=2000)


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    token: Optional[str] = Field(default=None, max_length=255)
    code: Optional[str] = Field(default=None, min_length=6, max_length=6)


class PersonalInfoRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., min_length=1, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    preferred_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "non_binary", "prefer_not_to_say"]
    phone: str = Field(..., max_length=20)
    alternative_phone: Optional[str] = Field(default=None, max_length=20)
    street_address: str = Field(..., min_length=1, max_length=255)
    city: str = Field(..., min_length=1, max_length=100)
    state_province: str = Field(..., min_length=1, max_length=100)
    postal_code: str = Field(..., min_length=1, max_length=20)
    country: str = Field(..., min_length=2, max_length=2)


class EducationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    school_name: str = Field(..., min_length=1, max_length=255)
    grade_level: Literal["grade_9", "grade_10", "grade_11", "grade_12", "undergraduate", "graduate", "other"]
    expected_graduation_year: int = Field(..., ge=2024, le=2040)
    country_of_education: str = Field(..., min_length=2, max_length=2)
    board_curriculum: Optional[str] = Field(default=None, max_length=100)
    gpa: Optional[str] = Field(default=None, max_length=20)


class ProgramInterestRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    program_ids: List[str] = Field(..., min_length=1, max_length=3)
    intended_start_semester: Optional[Literal["fall", "spring", "summer"]] = None
    intended_start_year: Optional[int] = Field(default=None, ge=2024, le=2030)


class RegistrationSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    email_verified: bool
    current_step: int
    personal_info: Optional[PersonalInfoRequest] = None
    education: Optional[EducationRequest] = None
    program_interest: Optional[ProgramInterestRequest] = None
    expires_at: datetime
    created_at: datetime


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    registration_number: str
    email: str
    full_name: str
    registration_status: Literal["pending_verification", "in_progress", "submitted", "pushed_to_admissions", "failed"]
    created_at: datetime


class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    department: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class StudentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    registration_number: str
    email: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    preferred_name: Optional[str] = None
    date_of_birth: date
    gender: Literal["male", "female", "non_binary", "prefer_not_to_say"]
    phone: str
    alternative_phone: Optional[str] = None
    street_address: str
    city: str
    state_province: str
    postal_code: str
    country: str
    school_name: str
    grade_level: str
    expected_graduation_year: int
    country_of_education: str
    board_curriculum: Optional[str] = None
    gpa: Optional[str] = None
    program_interests: List[ProgramResponse]
    intended_start_semester: Optional[str] = None
    intended_start_year: Optional[int] = None
    registration_status: Literal["pending_verification", "in_progress", "submitted", "pushed_to_admissions", "failed"]
    admissions_push_status: Optional[Literal["pending", "success", "failed"]] = None
    admissions_push_attempts: Optional[int] = None
    last_push_error: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ProgramCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    code: str = Field(..., min_length=2, max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    department: str = Field(..., min_length=1, max_length=100)
    is_active: bool = True


class ProgramUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    code: Optional[str] = Field(default=None, min_length=2, max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    department: Optional[str] = Field(default=None, min_length=1, max_length=100)
    is_active: Optional[bool] = None


class ProgramStatItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    program_id: str
    program_name: str
    count: int


class CountryStatItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    country: str
    count: int


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_registrations: int
    registrations_today: int
    registrations_this_week: int
    registrations_this_month: int
    pending_verification_count: int
    email_verification_rate: float
    submission_success_rate: float
    admissions_push_success_rate: float
    failed_submissions_count: int
    registrations_by_program: List[ProgramStatItem]
    registrations_by_country: List[CountryStatItem]


class AdmissionsPushResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    push_status: Literal["pending", "success", "failed"]
    attempt_count: int
    message: str


class FailedSubmissionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    registration_number: str
    email: str
    full_name: str
    attempt_count: int
    last_error: Optional[str] = None
    last_attempt_at: Optional[datetime] = None


class FailedSubmissionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FailedSubmissionItem]
    total: int
    page: int
    page_size: int