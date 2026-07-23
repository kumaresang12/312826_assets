from datetime import datetime, date
from enum import Enum
from typing import Optional
from pydantic import BaseModel, EmailStr


class UserRole(str, Enum):
    TEACHER = "TEACHER"
    ADMINISTRATOR = "ADMINISTRATOR"


class AttendanceStatus(str, Enum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    LATE = "LATE"
    EXCUSED = "EXCUSED"


class ReasonCode(str, Enum):
    ILLNESS = "ILLNESS"
    FAMILY_EMERGENCY = "FAMILY_EMERGENCY"
    MEDICAL_APPOINTMENT = "MEDICAL_APPOINTMENT"
    SCHOOL_ACTIVITY = "SCHOOL_ACTIVITY"
    OTHER = "OTHER"


class NotificationType(str, Enum):
    ABSENCE = "ABSENCE"
    LATE = "LATE"
    EXCUSED = "EXCUSED"


# ============ User Models ============
class UserBase(BaseModel):
    email: str
    first_name: str
    last_name: str
    role: UserRole


class User(UserBase):
    id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserResponse(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    role: UserRole
    is_active: bool


# ============ Auth Models ============
class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    user: UserResponse
    token: str


class PasswordResetRequest(BaseModel):
    email: str


class PasswordUpdateRequest(BaseModel):
    old_password: str
    new_password: str


# ============ Student Models ============
class StudentBase(BaseModel):
    student_id: str
    first_name: str
    last_name: str
    grade_level: str


class Student(StudentBase):
    id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class StudentResponse(BaseModel):
    id: str
    student_id: str
    first_name: str
    last_name: str
    grade_level: str
    is_active: bool


# ============ Parent Models ============
class ParentBase(BaseModel):
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None


class Parent(ParentBase):
    id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ParentResponse(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    is_active: bool


# ============ StudentParent Junction ============
class StudentParent(BaseModel):
    student_id: str
    parent_id: str
    relationship: str
    is_primary: bool


# ============ Class Models ============
class ClassBase(BaseModel):
    name: str
    grade_level: str
    academic_year: str


class Class(ClassBase):
    id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ClassResponse(BaseModel):
    id: str
    name: str
    grade_level: str
    academic_year: str
    is_active: bool
    student_count: Optional[int] = None


# ============ TeacherAssignment Models ============
class TeacherAssignment(BaseModel):
    id: str
    teacher_id: str
    class_id: str
    is_primary: bool
    created_at: datetime


# ============ Enrollment Models ============
class Enrollment(BaseModel):
    id: str
    student_id: str
    class_id: str
    enrollment_date: date
    withdrawal_date: Optional[date] = None
    is_active: bool


# ============ AttendanceRecord Models ============
class AttendanceRecordBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    reason_code: Optional[ReasonCode] = None
    reason_notes: Optional[str] = None


class AttendanceRecordCreate(BaseModel):
    student_id: str
    status: AttendanceStatus
    reason_code: Optional[ReasonCode] = None
    reason_notes: Optional[str] = None


class AttendanceSubmission(BaseModel):
    class_id: str
    date: date
    records: list[AttendanceRecordCreate]


class AttendanceRecordUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    reason_code: Optional[ReasonCode] = None
    reason_notes: Optional[str] = None


class AttendanceRecord(AttendanceRecordBase):
    id: str
    marked_by: str
    marked_at: datetime
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None


class AttendanceRecordResponse(BaseModel):
    id: str
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    date: date
    status: AttendanceStatus
    reason_code: Optional[ReasonCode] = None
    reason_notes: Optional[str] = None
    marked_by: str
    marked_by_name: str
    marked_at: datetime
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None


class StudentAttendanceEntry(BaseModel):
    student: StudentResponse
    attendance: Optional[AttendanceRecord] = None


class ClassAttendanceResponse(BaseModel):
    class_info: ClassResponse
    date: date
    entries: list[StudentAttendanceEntry]


# ============ Notification Models ============
class NotificationBase(BaseModel):
    parent_id: str
    student_id: str
    attendance_record_id: str
    type: NotificationType
    title: str
    message: str


class NotificationCreate(NotificationBase):
    pass


class Notification(NotificationBase):
    id: str
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime


class NotificationResponse(BaseModel):
    id: str
    parent_id: str
    parent_name: str
    student_id: str
    student_name: str
    attendance_record_id: str
    type: NotificationType
    title: str
    message: str
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime


# ============ Absence Reason Response ============
class AbsenceReasonResponse(BaseModel):
    code: ReasonCode
    display_name: str


# ============ Report Models ============
class AttendanceReportFilters(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    student_id: Optional[str] = None
    status: Optional[AttendanceStatus] = None


class AttendanceStatistics(BaseModel):
    daily_rate: float
    weekly_rate: float
    monthly_rate: float
    total_students: int
    total_present: int
    total_absent: int
    total_late: int
    total_excused: int
    chronic_absence_list: list[StudentResponse]


class ClassSubmissionStatus(BaseModel):
    class_info: ClassResponse
    teacher_name: str
    submitted: bool
    submitted_at: Optional[datetime] = None


class DailySubmissionStatusResponse(BaseModel):
    date: date
    classes: list[ClassSubmissionStatus]
    total_classes: int
    submitted_count: int
    pending_count: int
