from __future__ import annotations

from datetime import date, datetime
from enum import StrEnum
from typing import Any, Generic, Literal, TypeVar

from pydantic import BaseModel, EmailStr, Field

T = TypeVar("T")


class Role(StrEnum):
    ADMIN = "ADMIN"
    TEACHER = "TEACHER"
    STUDENT = "STUDENT"
    PARENT = "PARENT"


class UserStatus(StrEnum):
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    ACTIVE = "ACTIVE"
    ARCHIVED = "ARCHIVED"
    DISABLED = "DISABLED"


class AttendanceStatus(StrEnum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    LATE = "LATE"
    HALF_DAY = "HALF_DAY"
    LEAVE = "LEAVE"
    HOLIDAY = "HOLIDAY"


class AttendanceSessionStatus(StrEnum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    LOCKED = "LOCKED"
    UNLOCKED = "UNLOCKED"


class LeaveStatus(StrEnum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


class ApiResponse(BaseModel, Generic[T]):
    success: bool = True
    data: T
    message: str = "Operation completed successfully"


class ApiErrorDetail(BaseModel):
    code: str
    message: str
    details: dict[str, Any] = Field(default_factory=dict)


class ApiErrorResponse(BaseModel):
    success: bool = False
    error: ApiErrorDetail


class PageResponse(BaseModel, Generic[T]):
    items: list[T]
    page: int
    pageSize: int
    total: int
    totalPages: int


class UserRead(BaseModel):
    id: str
    role: Role
    status: UserStatus
    fullName: str
    email: EmailStr
    phone: str
    profileImageUrl: str | None = None
    createdAt: datetime
    updatedAt: datetime
    lastLoginAt: datetime | None = None


class RegisterRequest(BaseModel):
    fullName: str
    email: EmailStr
    phone: str
    password: str
    role: Role
    rollNumber: str | None = None
    classId: str | None = None
    sectionId: str | None = None
    admissionNumber: str | None = None
    employeeId: str | None = None
    subjectIds: list[str] = Field(default_factory=list)
    linkedStudentIds: list[str] = Field(default_factory=list)
    adminStaffId: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    token: str
    user: UserRead


class OtpRequest(BaseModel):
    email: EmailStr
    purpose: Literal["ACCOUNT_VERIFICATION", "PASSWORD_RESET"]


class VerifyOtpRequest(BaseModel):
    email: EmailStr
    purpose: str
    code: str


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str
    newPassword: str


class ChangePasswordRequest(BaseModel):
    currentPassword: str
    newPassword: str


class StudentProfileRead(BaseModel):
    id: str
    userId: str
    admissionNumber: str
    rollNumber: str
    classId: str
    sectionId: str
    academicYearId: str
    parentIds: list[str]
    attendanceThreshold: int
    leaveBalance: int
    archived: bool


class StudentCreate(BaseModel):
    fullName: str
    email: EmailStr
    phone: str
    admissionNumber: str
    rollNumber: str
    classId: str
    sectionId: str
    parentIds: list[str] = Field(default_factory=list)


class StudentUpdate(BaseModel):
    fullName: str | None = None
    phone: str | None = None
    rollNumber: str | None = None
    classId: str | None = None
    sectionId: str | None = None
    parentIds: list[str] | None = None
    archived: bool | None = None


class StudentRead(StudentProfileRead):
    user: UserRead


class StudentActionRequest(BaseModel):
    classId: str | None = None
    sectionId: str | None = None
    rollNumber: str | None = None
    reason: str | None = None


class TeacherProfileRead(BaseModel):
    id: str
    userId: str
    employeeId: str
    assignedClassIds: list[str]
    assignedSectionIds: list[str]
    assignedSubjectIds: list[str]
    leaveBalance: int
    archived: bool


class TeacherCreate(BaseModel):
    fullName: str
    email: EmailStr
    phone: str
    employeeId: str
    assignedClassIds: list[str] = Field(default_factory=list)
    assignedSectionIds: list[str] = Field(default_factory=list)
    assignedSubjectIds: list[str] = Field(default_factory=list)


class TeacherUpdate(BaseModel):
    fullName: str | None = None
    phone: str | None = None
    assignedClassIds: list[str] | None = None
    assignedSectionIds: list[str] | None = None
    assignedSubjectIds: list[str] | None = None
    archived: bool | None = None


class TeacherRead(TeacherProfileRead):
    user: UserRead


class ParentProfileRead(BaseModel):
    id: str
    userId: str
    linkedStudentIds: list[str]
    alternatePhone: str | None = None
    relationship: str | None = None


class ParentCreate(BaseModel):
    fullName: str
    email: EmailStr
    phone: str
    linkedStudentIds: list[str] = Field(default_factory=list)
    alternatePhone: str | None = None
    relationship: str | None = None


class ParentUpdate(BaseModel):
    fullName: str | None = None
    phone: str | None = None
    linkedStudentIds: list[str] | None = None
    alternatePhone: str | None = None
    relationship: str | None = None


class ParentRead(ParentProfileRead):
    user: UserRead


class LinkStudentRequest(BaseModel):
    studentId: str


class AcademicYearRead(BaseModel):
    id: str
    name: str
    startDate: date
    endDate: date
    active: bool


class ClassCreate(BaseModel):
    name: str
    academicYearId: str


class ClassUpdate(BaseModel):
    name: str | None = None
    academicYearId: str | None = None


class ClassRead(ClassCreate):
    id: str
    sectionIds: list[str]
    createdAt: datetime


class SectionCreate(BaseModel):
    classId: str
    name: str
    capacity: int
    classTeacherId: str | None = None


class SectionUpdate(BaseModel):
    name: str | None = None
    capacity: int | None = None
    classTeacherId: str | None = None


class SectionRead(SectionCreate):
    id: str
    studentIds: list[str]


class SubjectCreate(BaseModel):
    name: str
    code: str
    classIds: list[str] = Field(default_factory=list)
    teacherIds: list[str] = Field(default_factory=list)


class SubjectUpdate(BaseModel):
    name: str | None = None
    code: str | None = None
    classIds: list[str] | None = None
    teacherIds: list[str] | None = None
    active: bool | None = None


class SubjectRead(SubjectCreate):
    id: str
    active: bool


class AssignSubjectRequest(BaseModel):
    teacherIds: list[str] = Field(default_factory=list)
    classIds: list[str] = Field(default_factory=list)


class TimetableEntryCreate(BaseModel):
    academicYearId: str
    classId: str
    sectionId: str
    subjectId: str | None = None
    teacherId: str | None = None
    room: str | None = None
    dayOfWeek: str
    dateOverride: date | None = None
    startTime: str
    endTime: str
    type: Literal["PERIOD", "BREAK"]


class TimetableEntryUpdate(BaseModel):
    subjectId: str | None = None
    teacherId: str | None = None
    room: str | None = None
    dayOfWeek: str | None = None
    dateOverride: date | None = None
    startTime: str | None = None
    endTime: str | None = None
    type: Literal["PERIOD", "BREAK"] | None = None


class TimetableEntryRead(TimetableEntryCreate):
    id: str


class CalendarEventCreate(BaseModel):
    title: str
    startDate: date
    endDate: date
    type: str = "ACADEMIC"
    description: str | None = None


class CalendarEventRead(CalendarEventCreate):
    id: str


class AttendanceSessionCreate(BaseModel):
    date: date
    classId: str
    sectionId: str
    subjectId: str
    teacherId: str


class AttendanceRecordInput(BaseModel):
    studentId: str
    status: AttendanceStatus
    remarks: str = ""


class SaveDraftRequest(BaseModel):
    records: list[AttendanceRecordInput]


class SubmitAttendanceRequest(BaseModel):
    records: list[AttendanceRecordInput]


class UnlockAttendanceRequest(BaseModel):
    reason: str
    unlockExpiresAt: datetime


class AttendanceRecordRead(BaseModel):
    id: str
    sessionId: str
    studentId: str
    status: AttendanceStatus
    remarks: str
    markedBy: str
    markedAt: datetime
    updatedAt: datetime


class AttendanceSessionRead(BaseModel):
    id: str
    academicYearId: str
    date: date
    classId: str
    sectionId: str
    subjectId: str
    teacherId: str
    status: AttendanceSessionStatus
    submittedAt: datetime | None
    submittedBy: str | None
    lockedAt: datetime | None
    unlockExpiresAt: datetime | None
    records: list[AttendanceRecordRead]


class LeaveCreate(BaseModel):
    type: Literal["STUDENT", "TEACHER"]
    studentId: str | None = None
    teacherId: str | None = None
    startDate: date
    endDate: date
    reason: str


class LeaveReviewRequest(BaseModel):
    comment: str | None = None


class LeaveRead(LeaveCreate):
    id: str
    requesterUserId: str
    status: LeaveStatus
    reviewedBy: str | None
    reviewedAt: datetime | None
    reviewComment: str | None
    createdAt: datetime


class HolidayCreate(BaseModel):
    title: str
    startDate: date
    endDate: date
    description: str | None = None


class HolidayRead(HolidayCreate):
    id: str


class NotificationRead(BaseModel):
    id: str
    recipientUserId: str
    title: str
    message: str
    type: str
    status: Literal["READ", "UNREAD"]
    relatedEntityType: str | None
    relatedEntityId: str | None
    createdAt: datetime


class AnnouncementCreate(BaseModel):
    title: str
    message: str
    audience: Literal["ALL", "ADMIN", "TEACHER", "STUDENT", "PARENT"] = "ALL"


class AnnouncementRead(AnnouncementCreate):
    id: str
    createdBy: str
    createdAt: datetime


class ReportRequest(BaseModel):
    reportType: str
    startDate: date | None = None
    endDate: date | None = None
    academicYearId: str | None = None
    classId: str | None = None
    sectionId: str | None = None
    subjectId: str | None = None
    teacherId: str | None = None
    studentId: str | None = None


class ReportRead(BaseModel):
    reportType: str
    generatedAt: datetime
    summary: dict[str, Any]
    rows: list[dict[str, Any]]


class SchoolSettingsRead(BaseModel):
    schoolName: str
    logoUrl: str | None = None
    address: str
    timezone: str
    activeAcademicYearId: str


class SchoolSettingsUpdate(BaseModel):
    schoolName: str | None = None
    logoUrl: str | None = None
    address: str | None = None
    timezone: str | None = None
    activeAcademicYearId: str | None = None


class AttendanceRulesRead(BaseModel):
    lateThresholdMinutes: int
    halfDayThresholdPeriods: int
    attendanceLockTime: str
    lowAttendanceThreshold: int
    consecutiveAbsenceThreshold: int
    otpExpiryMinutes: int


class AttendanceRulesUpdate(BaseModel):
    lateThresholdMinutes: int | None = None
    halfDayThresholdPeriods: int | None = None
    attendanceLockTime: str | None = None
    lowAttendanceThreshold: int | None = None
    consecutiveAbsenceThreshold: int | None = None
    otpExpiryMinutes: int | None = None


class DashboardRead(BaseModel):
    role: Role
    metrics: dict[str, int | float]
    recentActivity: list[dict[str, Any]]
    alerts: list[str]


class ImportPayload(BaseModel):
    data: dict[str, Any]


class ExportPayload(BaseModel):
    data: dict[str, Any]
