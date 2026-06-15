from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student
class StudentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    gender: Literal["male", "female", "other", "prefer_not_to_say"]
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=50)
    program_id: Optional[str] = None
    department_id: Optional[str] = None


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    status: Optional[Literal["active", "inactive", "graduated", "suspended", "withdrawn"]] = None
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=50)
    program_id: Optional[str] = None
    department_id: Optional[str] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    gender: Literal["male", "female", "other", "prefer_not_to_say"]
    status: Literal["active", "inactive", "graduated", "suspended", "withdrawn"]
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    program_id: Optional[str] = None
    program_name: Optional[str] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    meta: PaginationMeta


class ImportError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    row: int
    field: str
    message: str


class ImportResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_rows: int
    successful: int
    failed: int
    errors: List[ImportError]


class StudentHistoryChange(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    version: int
    changes: dict[str, Any]
    changed_by: str
    changed_at: datetime


class StudentHistoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentHistoryChange]
    meta: PaginationMeta


# Department
class DepartmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    code: str = Field(max_length=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    head_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    is_active: bool = True


class DepartmentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    code: Optional[str] = Field(default=None, max_length=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    head_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = None


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    head_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    is_active: bool
    student_count: int
    instructor_count: int
    course_count: int
    created_at: datetime
    updated_at: datetime


class DepartmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DepartmentResponse]
    meta: PaginationMeta


# Program
class ProgramCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    code: str = Field(max_length=20)
    department_id: str
    degree_type: Literal["certificate", "associate", "bachelor", "master", "doctorate"]
    description: Optional[str] = Field(default=None, max_length=2000)
    total_credits: int = Field(ge=1, le=300)
    duration_years: Optional[float] = Field(default=None, ge=0.5, le=10)
    is_active: bool = True


class ProgramUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    code: Optional[str] = Field(default=None, max_length=20)
    department_id: Optional[str] = None
    degree_type: Optional[Literal["certificate", "associate", "bachelor", "master", "doctorate"]] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    total_credits: Optional[int] = Field(default=None, ge=1, le=300)
    duration_years: Optional[float] = Field(default=None, ge=0.5, le=10)
    is_active: Optional[bool] = None


class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    department_id: str
    department_name: str
    degree_type: Literal["certificate", "associate", "bachelor", "master", "doctorate"]
    description: Optional[str] = None
    total_credits: int
    duration_years: Optional[float] = None
    is_active: bool
    enrolled_count: int
    created_at: datetime
    updated_at: datetime


class ProgramListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProgramResponse]
    meta: PaginationMeta


# Course
class CoursePrerequisite(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    title: str


class CourseCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(max_length=20)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    department_id: str
    credit_hours: int = Field(ge=0, le=12)
    level: Optional[Literal["100", "200", "300", "400", "500", "600", "700", "800"]] = None
    lecture_hours: Optional[float] = Field(default=None, ge=0)
    lab_hours: Optional[float] = Field(default=None, ge=0)
    prerequisite_ids: Optional[List[str]] = None
    corequisite_ids: Optional[List[str]] = None
    is_active: bool = True


class CourseUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: Optional[str] = Field(default=None, max_length=20)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    department_id: Optional[str] = None
    credit_hours: Optional[int] = Field(default=None, ge=0, le=12)
    level: Optional[Literal["100", "200", "300", "400", "500", "600", "700", "800"]] = None
    lecture_hours: Optional[float] = Field(default=None, ge=0)
    lab_hours: Optional[float] = Field(default=None, ge=0)
    prerequisite_ids: Optional[List[str]] = None
    corequisite_ids: Optional[List[str]] = None
    is_active: Optional[bool] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    title: str
    description: Optional[str] = None
    department_id: str
    department_name: str
    credit_hours: int
    level: Optional[str] = None
    lecture_hours: Optional[float] = None
    lab_hours: Optional[float] = None
    prerequisites: List[CoursePrerequisite]
    corequisites: List[CoursePrerequisite]
    is_active: bool
    section_count: int
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseResponse]
    meta: PaginationMeta


# Term
class TermCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    academic_year: str = Field(max_length=9)
    term_type: Literal["fall", "spring", "summer", "winter"]
    start_date: date
    end_date: date
    registration_start: Optional[datetime] = None
    registration_end: Optional[datetime] = None
    late_registration_end: Optional[datetime] = None
    drop_deadline: Optional[date] = None
    withdrawal_deadline: Optional[date] = None
    is_active: bool = False


class TermUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    academic_year: Optional[str] = Field(default=None, max_length=9)
    term_type: Optional[Literal["fall", "spring", "summer", "winter"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    registration_start: Optional[datetime] = None
    registration_end: Optional[datetime] = None
    late_registration_end: Optional[datetime] = None
    drop_deadline: Optional[date] = None
    withdrawal_deadline: Optional[date] = None
    is_active: Optional[bool] = None


class TermResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    academic_year: str
    term_type: Literal["fall", "spring", "summer", "winter"]
    start_date: date
    end_date: date
    registration_start: Optional[datetime] = None
    registration_end: Optional[datetime] = None
    late_registration_end: Optional[datetime] = None
    drop_deadline: Optional[date] = None
    withdrawal_deadline: Optional[date] = None
    is_active: bool
    registration_phase: Literal["closed", "early", "open", "late"]
    section_count: int
    enrollment_count: int
    created_at: datetime
    updated_at: datetime


class TermListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TermResponse]
    meta: PaginationMeta


# Course Section
class ScheduleItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    day_of_week: Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    start_time: str
    end_time: str


class CourseSectionCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_id: str
    term_id: str
    section_number: str = Field(max_length=10)
    instructor_id: Optional[str] = None
    capacity: int = Field(ge=1, le=500)
    waitlist_capacity: int = Field(default=0, ge=0, le=100)
    location: Optional[str] = Field(default=None, max_length=100)
    room_number: Optional[str] = Field(default=None, max_length=20)
    schedule: Optional[List[ScheduleItem]] = None
    delivery_mode: Literal["in_person", "online", "hybrid"] = "in_person"
    status: Literal["scheduled", "open", "closed", "cancelled"] = "scheduled"


class CourseSectionUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    section_number: Optional[str] = Field(default=None, max_length=10)
    instructor_id: Optional[str] = None
    capacity: Optional[int] = Field(default=None, ge=1, le=500)
    waitlist_capacity: Optional[int] = Field(default=None, ge=0, le=100)
    location: Optional[str] = Field(default=None, max_length=100)
    room_number: Optional[str] = Field(default=None, max_length=20)
    schedule: Optional[List[ScheduleItem]] = None
    delivery_mode: Optional[Literal["in_person", "online", "hybrid"]] = None
    status: Optional[Literal["scheduled", "open", "closed", "cancelled"]] = None


class CourseSectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_id: str
    course_code: str
    course_title: str
    term_id: str
    term_name: str
    section_number: str
    instructor_id: Optional[str] = None
    instructor_name: Optional[str] = None
    capacity: int
    enrolled_count: int
    waitlist_capacity: int
    waitlist_count: int
    available_seats: int
    location: Optional[str] = None
    room_number: Optional[str] = None
    schedule: List[ScheduleItem]
    delivery_mode: Literal["in_person", "online", "hybrid"]
    status: Literal["scheduled", "open", "closed", "cancelled"]
    credit_hours: int
    created_at: datetime
    updated_at: datetime


class CourseSectionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseSectionResponse]
    meta: PaginationMeta


class RosterStudent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    registration_id: str
    student_id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    status: Literal["enrolled", "waitlisted", "dropped"]
    registration_date: datetime
    waitlist_position: Optional[int] = None


class SectionRosterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    section_id: str
    course_code: str
    course_title: str
    section_number: str
    students: List[RosterStudent]
    meta: PaginationMeta


# Enrollment
class EnrollmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    program_id: str
    term_id: str
    enrollment_type: Literal["full_time", "part_time", "audit"]
    expected_graduation: Optional[date] = None
    advisor_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class EnrollmentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    enrollment_type: Optional[Literal["full_time", "part_time", "audit"]] = None
    expected_graduation: Optional[date] = None
    advisor_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class EnrollmentStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["application_review", "admitted", "confirmed", "registered", "active", "on_leave", "withdrawn", "graduated"]
    reason: Optional[str] = Field(default=None, max_length=500)


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    program_id: str
    program_name: str
    term_id: str
    term_name: str
    status: Literal["application_review", "admitted", "confirmed", "registered", "active", "on_leave", "withdrawn", "graduated"]
    enrollment_type: Literal["full_time", "part_time", "audit"]
    enrollment_date: date
    expected_graduation: Optional[date] = None
    actual_graduation: Optional[date] = None
    advisor_id: Optional[str] = None
    advisor_name: Optional[str] = None
    gpa: Optional[float] = None
    credits_completed: int
    credits_in_progress: int
    has_active_holds: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnrollmentResponse]
    meta: PaginationMeta


class BulkEnrollmentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    enrollments: List[EnrollmentCreateRequest] = Field(min_length=1, max_length=100)


class BulkEnrollmentResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    index: int
    success: bool
    enrollment_id: Optional[str] = None
    error: Optional[str] = None


class BulkEnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total: int
    successful: int
    failed: int
    results: List[BulkEnrollmentResult]


# Hold
class HoldCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    hold_type: Literal["financial", "academic", "administrative", "disciplinary"]
    reason: str = Field(max_length=500)
    description: Optional[str] = Field(default=None, max_length=2000)
    blocks_registration: bool = True
    blocks_grades: bool = False
    blocks_transcript: bool = False
    expiry_date: Optional[date] = None


class HoldUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: Optional[str] = Field(default=None, max_length=500)
    description: Optional[str] = Field(default=None, max_length=2000)
    blocks_registration: Optional[bool] = None
    blocks_grades: Optional[bool] = None
    blocks_transcript: Optional[bool] = None
    expiry_date: Optional[date] = None


class HoldReleaseRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    release_reason: str = Field(max_length=500)


class HoldResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    hold_type: Literal["financial", "academic", "administrative", "disciplinary"]
    status: Literal["active", "released", "expired"]
    reason: str
    description: Optional[str] = None
    blocks_registration: bool
    blocks_grades: bool
    blocks_transcript: bool
    expiry_date: Optional[date] = None
    release_date: Optional[datetime] = None
    release_reason: Optional[str] = None
    released_by: Optional[str] = None
    created_by: str
    created_at: datetime
    updated_at: datetime


class HoldListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[HoldResponse]
    meta: PaginationMeta


# Registration
class RegistrationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    section_id: str
    registration_type: Literal["credit", "audit"] = "credit"
    override_prerequisites: bool = False
    override_capacity: bool = False
    override_reason: Optional[str] = Field(default=None, max_length=500)


class RegistrationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    registration_type: Optional[Literal["credit", "audit"]] = None
    grade: Optional[str] = Field(default=None, max_length=2)
    grade_points: Optional[float] = Field(default=None, ge=0, le=4)


class RegistrationValidateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    section_id: str


class ValidationIssue(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str
    message: str


class ScheduleConflict(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    conflicting_section_id: str
    course_code: str
    day: str
    time_range: str


class MissingPrerequisite(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_id: str
    course_code: str
    course_title: str


class RegistrationValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_valid: bool
    can_register: bool
    can_waitlist: bool
    warnings: List[ValidationIssue]
    errors: List[ValidationIssue]
    schedule_conflicts: List[ScheduleConflict]
    missing_prerequisites: List[MissingPrerequisite]


class DropRegistrationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(max_length=500)


class RegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    section_id: str
    course_code: str
    course_title: str
    section_number: str
    term_id: str
    term_name: str
    status: Literal["enrolled", "waitlisted", "dropped", "withdrawn", "completed"]
    registration_type: Literal["credit", "audit"]
    registration_date: datetime
    waitlist_position: Optional[int] = None
    credit_hours: int
    grade: Optional[str] = None
    grade_points: Optional[float] = None
    drop_date: Optional[datetime] = None
    drop_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RegistrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RegistrationResponse]
    meta: PaginationMeta


# Shopping Cart
class CartItemCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    section_id: str
    term_id: str


class CartItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    section_id: str
    course_code: str
    course_title: str
    section_number: str
    credit_hours: int
    schedule: List[ScheduleItem]
    instructor_name: Optional[str] = None
    available_seats: int
    validation_status: Literal["valid", "warning", "error"]
    validation_messages: List[str]
    created_at: datetime


class ShoppingCartResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    term_id: str
    term_name: str
    items: List[CartItemResponse]
    total_credits: int
    has_conflicts: bool
    can_checkout: bool


class CartCheckoutRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    term_id: str


class FailedRegistration(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    section_id: str
    course_code: str
    error: str


class CartCheckoutResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    successful_registrations: List[RegistrationResponse]
    failed_registrations: List[FailedRegistration]
    total_credits_registered: int


# Attendance Session
class AttendanceSessionCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    section_id: str
    session_date: date
    start_time: str
    end_time: str
    session_type: Literal["lecture", "lab", "discussion", "exam", "other"] = "lecture"
    notes: Optional[str] = Field(default=None, max_length=1000)


class AttendanceSessionUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    session_type: Optional[Literal["lecture", "lab", "discussion", "exam", "other"]] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class AttendanceSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    section_id: str
    course_code: str
    course_title: str
    section_number: str
    session_date: date
    start_time: str
    end_time: str
    session_type: Literal["lecture", "lab", "discussion", "exam", "other"]
    status: Literal["scheduled", "in_progress", "completed", "cancelled"]
    notes: Optional[str] = None
    total_enrolled: int
    present_count: int
    absent_count: int
    excused_count: int
    late_count: int
    attendance_rate: float
    created_at: datetime
    updated_at: datetime


class AttendanceSessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceSessionResponse]
    meta: PaginationMeta


# Attendance Record
class AttendanceRecordCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    student_id: str
    status: Literal["present", "absent", "excused", "late", "early_departure"]
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    minutes_late: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecordUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["present", "absent", "excused", "late", "early_departure"]] = None
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    minutes_late: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceRecordItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    status: Literal["present", "absent", "excused", "late", "early_departure"]
    check_in_time: Optional[datetime] = None
    minutes_late: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceRecordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    records: List[BulkAttendanceRecordItem] = Field(min_length=1, max_length=200)


class BulkAttendanceResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    success: bool
    record_id: Optional[str] = None
    error: Optional[str] = None


class BulkAttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    total: int
    successful: int
    failed: int
    results: List[BulkAttendanceResult]


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    student_id: str
    student_name: str
    student_number: str
    status: Literal["present", "absent", "excused", "late", "early_departure"]
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    minutes_late: Optional[int] = None
    notes: Optional[str] = None
    recorded_by: str
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class AttendanceRecordListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceRecordResponse]
    meta: PaginationMeta


# Instructor
class InstructorCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: Optional[str] = Field(default=None, max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department_id: str
    title: Optional[str] = Field(default=None, max_length=100)
    office_location: Optional[str] = Field(default=None, max_length=100)
    office_hours: Optional[str] = Field(default=None, max_length=500)
    bio: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "inactive", "on_leave"] = "active"


class InstructorUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=100)
    office_location: Optional[str] = Field(default=None, max_length=100)
    office_hours: Optional[str] = Field(default=None, max_length=500)
    bio: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "inactive", "on_leave"]] = None


class InstructorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    phone: Optional[str] = None
    department_id: str
    department_name: str
    title: Optional[str] = None
    office_location: Optional[str] = None
    office_hours: Optional[str] = None
    bio: Optional[str] = None
    status: Literal["active", "inactive", "on_leave"]
    section_count: int
    created_at: datetime
    updated_at: datetime


class InstructorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[InstructorResponse]
    meta: PaginationMeta


# User
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["system_admin", "department_admin", "faculty", "student"]
    department_id: Optional[str] = None
    student_id: Optional[str] = None
    instructor_id: Optional[str] = None


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["system_admin", "department_admin", "faculty", "student"]] = None
    status: Optional[Literal["active", "inactive", "locked"]] = None
    department_id: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    role: Literal["system_admin", "department_admin", "faculty", "student"]
    status: Literal["active", "inactive", "locked"]
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    student_id: Optional[str] = None
    instructor_id: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    meta: PaginationMeta


# Dashboard
class StatusCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    count: int


class DateCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    count: int


class DayAttendance(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    day: str
    present: int
    absent: int
    rate: float


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    active_students: int
    total_enrollments: int
    active_enrollments: int
    total_courses: int
    active_sections: int
    total_registrations: int
    attendance_rate: float
    students_with_holds: int
    pending_enrollments: int
    enrollment_by_status: List[StatusCount]
    registration_trend: List[DateCount]
    attendance_by_day: List[DayAttendance]


# Reports
class ReportPeriod(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    from_date: Optional[date] = Field(alias="from", default=None)
    to_date: Optional[date] = Field(alias="to", default=None)


class AttendanceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_sessions: int
    total_records: int
    present_count: int
    absent_count: int
    excused_count: int
    late_count: int
    overall_rate: float


class AttendanceDataItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    group_key: str
    group_name: str
    sessions: int
    present: int
    absent: int
    excused: int
    late: int
    rate: float


class AttendanceSummaryReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: dict[str, Any]
    summary: AttendanceSummary
    data: List[AttendanceDataItem]


class EnrollmentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_enrollments: int
    active_enrollments: int
    graduated: int
    withdrawn: int


class EnrollmentDataItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    group_key: str
    group_name: str
    total: int
    active: int
    on_leave: int
    withdrawn: int
    graduated: int


class EnrollmentSummaryReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    summary: EnrollmentSummary
    data: List[EnrollmentDataItem]


class RegistrationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_registrations: int
    enrolled: int
    waitlisted: int
    dropped: int
    completed: int
    total_credits: int


class RegistrationDataItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    group_key: str
    group_name: str
    total: int
    enrolled: int
    waitlisted: int
    dropped: int
    capacity: int
    fill_rate: float


class RegistrationSummaryReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    summary: RegistrationSummary
    data: List[RegistrationDataItem]


class ReportExportRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    report_type: Literal["attendance_summary", "enrollment_summary", "registration_summary", "student_list", "section_roster"]
    format: Literal["csv", "xlsx", "pdf"]
    filters: Optional[dict[str, Any]] = None


class ReportExportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    export_id: str
    status: Literal["pending", "processing", "completed", "failed"]
    download_url: Optional[str] = None
    expires_at: Optional[datetime] = None


# Audit Log
class AuditLogItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action: Literal["create", "update", "delete", "status_change"]
    user_id: str
    user_name: str
    changes: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogItem]
    meta: PaginationMeta


# LMS Sync
class SyncEntityStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    last_sync: Optional[datetime] = None
    synced_count: int
    error_count: int


class SyncStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    courses: SyncEntityStatus
    enrollments: SyncEntityStatus
    students: SyncEntityStatus


class LmsSyncStatusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_connected: bool
    last_sync: Optional[datetime] = None
    next_scheduled_sync: Optional[datetime] = None
    sync_status: SyncStatus


class LmsSyncTriggerRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    sync_type: Literal["courses", "enrollments", "students", "full"]
    force_full_sync: bool = False


class LmsSyncJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sync_type: Literal["courses", "enrollments", "students", "full"]
    status: Literal["pending", "in_progress", "completed", "failed"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    records_processed: int
    records_synced: int
    records_failed: int
    error_message: Optional[str] = None
    created_at: datetime


class LmsSyncJobListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LmsSyncJobResponse]
    meta: PaginationMeta


# Health Check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime