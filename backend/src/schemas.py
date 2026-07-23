"""Pydantic v2 schemas for the Student Attendance Tracking System."""

from datetime import date, datetime, time
from enum import Enum
from typing import Any, Literal

from pydantic import BaseModel, EmailStr, Field


# ============== Enums ==============

class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    HALF_DAY = "half_day"
    LEAVE = "leave"
    HOLIDAY = "holiday"


class LeaveType(str, Enum):
    SICK = "sick"
    PERSONAL = "personal"
    FAMILY = "family"
    OTHER = "other"


class HolidayType(str, Enum):
    NATIONAL = "national"
    REGIONAL = "regional"
    SCHOOL = "school"


class UserRole(str, Enum):
    ADMIN = "admin"
    TEACHER = "teacher"
    STUDENT = "student"
    PARENT = "parent"


class UserStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"


class StudentStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    GRADUATED = "graduated"


class LeaveStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class PeriodType(str, Enum):
    CLASS = "class"
    BREAK = "break"
    LUNCH = "lunch"


class DayOfWeek(str, Enum):
    MONDAY = "monday"
    TUESDAY = "tuesday"
    WEDNESDAY = "wednesday"
    THURSDAY = "thursday"
    FRIDAY = "friday"
    SATURDAY = "saturday"


class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


# ============== Auth Schemas ==============

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    user_id: str
    role: UserRole
    token: str
    expires_at: datetime
    name: str


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str = Field(min_length=8)


class MessageResponse(BaseModel):
    message: str


# ============== User Schemas ==============

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: UserRole
    status: UserStatus = UserStatus.ACTIVE


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    email: EmailStr | None = None
    name: str | None = None
    status: UserStatus | None = None


class UserResponse(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime


# ============== Student Schemas ==============

class StudentBase(BaseModel):
    admission_number: str
    roll_number: str | None = None
    name: str
    class_id: str
    section_id: str
    gender: Gender | None = None
    dob: date | None = None
    parent_name: str | None = None
    parent_contact: str | None = None
    email: EmailStr | None = None
    address: str | None = None
    photograph_url: str | None = None


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    admission_number: str | None = None
    roll_number: str | None = None
    name: str | None = None
    class_id: str | None = None
    section_id: str | None = None
    gender: Gender | None = None
    dob: date | None = None
    parent_name: str | None = None
    parent_contact: str | None = None
    email: EmailStr | None = None
    address: str | None = None
    photograph_url: str | None = None
    status: StudentStatus | None = None


class StudentResponse(StudentBase):
    id: str
    user_id: str
    status: StudentStatus
    attendance_percentage: float | None = None
    created_at: datetime
    class_name: str | None = None
    section_name: str | None = None


class StudentTransferRequest(BaseModel):
    new_class_id: str
    new_section_id: str
    effective_date: date


class BulkImportResponse(BaseModel):
    success_count: int
    failed_count: int
    errors: list[dict[str, str]]


class StudentPromoteRequest(BaseModel):
    from_class_id: str
    to_class_id: str
    student_ids: list[str] | None = None  # None = all students in class


# ============== Teacher Schemas ==============

class TeacherBase(BaseModel):
    name: str
    email: EmailStr
    phone: str | None = None
    department: str | None = None


class TeacherCreate(TeacherBase):
    initial_password: str = Field(min_length=8)


class TeacherUpdate(BaseModel):
    name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    department: str | None = None
    status: UserStatus | None = None


class TeacherResponse(TeacherBase):
    id: str
    user_id: str
    assigned_classes: list[str]
    assigned_subjects: list[str]
    submission_percentage: float | None = None
    status: UserStatus


# ============== Parent Schemas ==============

class ParentBase(BaseModel):
    name: str
    email: EmailStr
    phone: str | None = None
    relationship: str | None = None


class ParentCreate(ParentBase):
    password: str = Field(min_length=8)
    children_ids: list[str] | None = None


class ParentUpdate(BaseModel):
    name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    relationship: str | None = None


class ParentResponse(ParentBase):
    id: str
    user_id: str
    children: list[dict[str, str]]
    status: UserStatus


# ============== Class & Section Schemas ==============

class SectionBase(BaseModel):
    name: str
    capacity: int | None = None
    class_teacher_id: str | None = None


class SectionCreate(SectionBase):
    pass


class SectionUpdate(BaseModel):
    name: str | None = None
    capacity: int | None = None
    class_teacher_id: str | None = None


class SectionResponse(SectionBase):
    id: str
    class_id: str
    student_count: int
    class_teacher_name: str | None = None


class ClassBase(BaseModel):
    name: str
    academic_year: str
    status: UserStatus = UserStatus.ACTIVE


class ClassCreate(ClassBase):
    sections: list[SectionBase] | None = None


class ClassUpdate(BaseModel):
    name: str | None = None
    academic_year: str | None = None
    status: UserStatus | None = None


class ClassResponse(ClassBase):
    id: str
    sections: list[SectionResponse]
    total_students: int


# ============== Subject Schemas ==============

class SubjectBase(BaseModel):
    name: str
    code: str
    description: str | None = None
    weekly_periods: int | None = None


class SubjectCreate(SubjectBase):
    pass


class SubjectUpdate(BaseModel):
    name: str | None = None
    code: str | None = None
    description: str | None = None
    weekly_periods: int | None = None


class SubjectResponse(SubjectBase):
    id: str
    assigned_classes: list[str]
    assigned_teachers: list[dict[str, str]]  # {class_id, teacher_id, teacher_name}


class AssignTeacherRequest(BaseModel):
    class_id: str
    section_id: str
    teacher_id: str


# ============== Attendance Schemas ==============

class AttendanceRecordBase(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: str | None = None  # For late arrivals (time as string HH:MM)
    remarks: str | None = None


class AttendanceRecordResponse(AttendanceRecordBase):
    id: str
    student_name: str
    roll_number: str | None = None


class AttendanceCreate(BaseModel):
    class_id: str
    section_id: str
    subject_id: str
    date: date
    records: list[AttendanceRecordBase]
    is_draft: bool = False


class AttendanceUpdate(BaseModel):
    records: list[AttendanceRecordBase] | None = None
    is_draft: bool | None = None


class AttendanceResponse(BaseModel):
    id: str
    class_id: str
    section_id: str
    subject_id: str
    date: date
    records: list[AttendanceRecordResponse]
    submitted_by: str
    submitted_at: datetime
    is_locked: bool
    is_draft: bool
    class_name: str | None = None
    section_name: str | None = None
    subject_name: str | None = None
    teacher_name: str | None = None


class AttendanceBulkCreate(BaseModel):
    entries: list[AttendanceCreate]


class AttendanceUnlockRequest(BaseModel):
    reason: str = Field(min_length=10)


class StudentAttendanceRecord(BaseModel):
    date: date
    subject_id: str
    subject_name: str
    status: AttendanceStatus
    arrival_time: str | None = None
    remarks: str | None = None


class StudentAttendanceSummary(BaseModel):
    student_id: str
    student_name: str
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    leave_days: int
    half_days: int
    attendance_percentage: float
    records: list[StudentAttendanceRecord]


# ============== Leave Schemas ==============

class LeaveBase(BaseModel):
    leave_type: LeaveType
    start_date: date
    end_date: date
    reason: str
    supporting_document_url: str | None = None


class LeaveCreate(LeaveBase):
    student_id: str | None = None  # For parent/admin applying on behalf


class LeaveUpdate(BaseModel):
    leave_type: LeaveType | None = None
    start_date: date | None = None
    end_date: date | None = None
    reason: str | None = None


class LeaveResponse(LeaveBase):
    id: str
    student_id: str
    student_name: str
    applicant_id: str
    status: LeaveStatus
    reviewed_by: str | None = None
    reviewed_at: datetime | None = None
    rejection_reason: str | None = None
    created_at: datetime


class LeaveApprovalRequest(BaseModel):
    pass  # Empty body for approval


class LeaveRejectionRequest(BaseModel):
    reason: str


# ============== Holiday Schemas ==============

class HolidayBase(BaseModel):
    name: str
    holiday_type: HolidayType
    start_date: date
    end_date: date
    description: str | None = None
    affects_classes: list[str] | None = None  # None = all classes


class HolidayCreate(HolidayBase):
    pass


class HolidayUpdate(BaseModel):
    name: str | None = None
    holiday_type: HolidayType | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None
    affects_classes: list[str] | None = None


class HolidayResponse(HolidayBase):
    id: str


# ============== Timetable Schemas ==============

class PeriodConfig(BaseModel):
    period_number: int
    start_time: str  # HH:MM format
    end_time: str
    period_type: PeriodType


class PeriodConfigResponse(PeriodConfig):
    id: str


class TimetableEntryBase(BaseModel):
    class_id: str
    section_id: str
    subject_id: str
    teacher_id: str
    day_of_week: DayOfWeek
    period_number: int


class TimetableEntryCreate(TimetableEntryBase):
    pass


class TimetableEntryUpdate(BaseModel):
    subject_id: str | None = None
    teacher_id: str | None = None


class TimetableEntryResponse(TimetableEntryBase):
    id: str
    subject_name: str
    teacher_name: str
    class_name: str | None = None
    section_name: str | None = None
    start_time: str | None = None
    end_time: str | None = None


# ============== Dashboard Schemas ==============

class DailyTrend(BaseModel):
    date: str
    attendance_percentage: float
    present: int
    absent: int


class ClassWiseAttendance(BaseModel):
    class_id: str
    class_name: str
    attendance_percentage: float
    present: int
    absent: int
    total: int


class RecentActivity(BaseModel):
    id: str
    type: str
    description: str
    timestamp: datetime
    user_name: str | None = None


class AdminDashboard(BaseModel):
    total_students: int
    total_teachers: int
    total_classes: int
    today_attendance_percentage: float
    present_today: int
    absent_today: int
    late_arrivals: int
    pending_leave_requests: int
    attendance_not_submitted: int
    average_monthly_attendance: float
    total_working_days: int
    holidays_this_month: int
    daily_trend: list[DailyTrend]
    class_wise_attendance: list[ClassWiseAttendance]
    recent_activity: list[RecentActivity]


class TodayClass(BaseModel):
    class_id: str
    class_name: str
    section_id: str
    section_name: str
    subject_id: str
    subject_name: str
    period_number: int
    start_time: str
    end_time: str
    attendance_submitted: bool


class TeacherDashboard(BaseModel):
    assigned_classes_count: int
    today_classes: list[TodayClass]
    attendance_pending: int
    attendance_completed: int
    today_timetable: list[TimetableEntryResponse]


class MonthlyBreakdown(BaseModel):
    month: str
    present_days: int
    absent_days: int
    late_days: int
    leave_days: int
    attendance_percentage: float


class SubjectWiseAttendance(BaseModel):
    subject_id: str
    subject_name: str
    total_classes: int
    attended: int
    attendance_percentage: float


class UpcomingHoliday(BaseModel):
    id: str
    name: str
    start_date: date
    end_date: date
    holiday_type: HolidayType


class StudentDashboard(BaseModel):
    overall_attendance_percentage: float
    today_status: AttendanceStatus | None
    monthly_breakdown: list[MonthlyBreakdown]
    subject_wise_attendance: list[SubjectWiseAttendance]
    pending_leave_requests: int
    upcoming_holidays: list[UpcomingHoliday]


class ChildInfo(BaseModel):
    id: str
    name: str
    class_name: str
    section_name: str
    attendance_percentage: float
    today_status: AttendanceStatus | None


class ParentDashboard(BaseModel):
    children: list[ChildInfo]
    selected_child_id: str | None
    child_attendance_percentage: float | None
    today_attendance: AttendanceStatus | None
    monthly_trend: list[MonthlyBreakdown]
    low_attendance_alert: bool


# ============== Report Schemas ==============

class ReportFilters(BaseModel):
    start_date: date
    end_date: date
    class_id: str | None = None
    section_id: str | None = None
    student_id: str | None = None
    subject_id: str | None = None


class DailyRecord(BaseModel):
    date: date
    status: AttendanceStatus
    subject: str | None = None


class SubjectBreakdown(BaseModel):
    subject_id: str
    subject_name: str
    total_classes: int
    present: int
    absent: int
    late: int
    attendance_percentage: float


class StudentAttendanceReport(BaseModel):
    student: dict[str, Any]
    date_range: dict[str, str]
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    leave_days: int
    attendance_percentage: float
    daily_records: list[DailyRecord]
    subject_breakdown: list[SubjectBreakdown] | None


class StudentRanking(BaseModel):
    rank: int
    student_id: str
    student_name: str
    roll_number: str | None
    attendance_percentage: float
    present_days: int
    absent_days: int


class DailySummary(BaseModel):
    date: date
    present: int
    absent: int
    late: int
    leave: int
    total: int
    attendance_percentage: float


class MonthlyTrend(BaseModel):
    month: str
    attendance_percentage: float


class ClassAttendanceReport(BaseModel):
    class_info: dict[str, Any]
    date_range: dict[str, str]
    average_attendance: float
    student_rankings: list[StudentRanking]
    daily_summary: list[DailySummary]
    monthly_trend: list[MonthlyTrend]


class ConsecutiveAbsenceStudent(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section_name: str
    consecutive_days: int
    start_date: date
    end_date: date
    parent_contact: str | None


class ConsecutiveAbsenceReport(BaseModel):
    threshold_days: int
    students: list[ConsecutiveAbsenceStudent]


class TeacherSubmission(BaseModel):
    teacher_id: str
    teacher_name: str
    total_expected: int
    total_submitted: int
    submission_rate: float
    pending_count: int
    average_submission_time: str | None


class TeacherSubmissionReport(BaseModel):
    date_range: dict[str, str]
    teachers: list[TeacherSubmission]


class ExportRequest(BaseModel):
    report_type: str
    format: Literal["pdf", "xlsx", "csv"]
    filters: ReportFilters


# ============== Pagination ==============

class PaginatedResponse(BaseModel):
    items: list[Any]
    total: int
    page: int
    page_size: int
    total_pages: int
