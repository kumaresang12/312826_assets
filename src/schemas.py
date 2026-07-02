from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int


class RefreshTokenRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    refresh_token: str


class TeacherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    created_at: datetime
    updated_at: datetime


class TeacherUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)


class ClassCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    subject: Optional[str] = Field(default=None, max_length=100)
    room: Optional[str] = Field(default=None, max_length=50)


class ClassUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    subject: Optional[str] = Field(default=None, max_length=100)
    room: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["active", "archived"]] = None


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_id: str
    name: str
    description: Optional[str] = None
    subject: Optional[str] = None
    room: Optional[str] = None
    status: Literal["active", "archived"]
    student_count: int
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StudentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    student_number: Optional[str] = Field(default=None, max_length=50)
    email: Optional[str] = Field(default=None, max_length=255)


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    student_number: Optional[str] = Field(default=None, max_length=50)
    email: Optional[str] = Field(default=None, max_length=255)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    first_name: str
    last_name: str
    student_number: Optional[str] = None
    email: Optional[str] = None
    attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int


class ImportError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    row: int
    message: str


class ImportResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    imported_count: int
    failed_count: int
    errors: List[ImportError]


class AttendanceRecordInput(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    status: Literal["present", "absent"]
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceBulkRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    records: List[AttendanceRecordInput]


class AttendanceBulkMarkRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    status: Literal["present", "absent"]


class AttendanceBulkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    records_created: int
    records_updated: int


class AttendanceUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["present", "absent"]
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent"]
    notes: Optional[str] = None
    student_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int


class StudentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: str
    days_present: int
    days_absent: int
    attendance_rate: float


class AttendanceSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    total_students: int
    total_days: int
    overall_attendance_rate: float
    student_summaries: List[StudentSummary]


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_classes: int
    total_students: int
    active_classes: int
    today_attendance_rate: Optional[float] = None
    classes_needing_attendance: Optional[int] = None