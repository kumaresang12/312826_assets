"""Pydantic models for the STU Student Attendance System."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# Enums
class TeacherStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"


class StudentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    TRANSFERRED = "TRANSFERRED"


class AttendanceRecordStatus(str, Enum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"


class AttendanceEntryStatus(str, Enum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    UNMARKED = "UNMARKED"


# Teacher models
class Teacher(BaseModel):
    id: str
    email: str
    firstName: str
    lastName: str
    status: TeacherStatus
    createdAt: datetime
    updatedAt: datetime


class TeacherLogin(BaseModel):
    email: str
    password: str


class TeacherSession(BaseModel):
    id: str
    teacherId: str
    token: str
    expiresAt: datetime
    createdAt: datetime


class LoginResponse(BaseModel):
    success: bool
    token: str
    teacher: Teacher


class SessionResponse(BaseModel):
    success: bool
    teacher: Teacher


# Student models
class Student(BaseModel):
    id: str
    studentCode: str
    firstName: str
    lastName: str
    dateOfBirth: Optional[date] = None
    status: StudentStatus
    createdAt: datetime
    updatedAt: datetime


class StudentListItem(BaseModel):
    id: str
    studentCode: str
    firstName: str
    lastName: str


# Classroom models
class Classroom(BaseModel):
    id: str
    name: str
    gradeLevel: str
    academicYear: str
    createdAt: datetime


class ClassroomWithStatus(BaseModel):
    id: str
    name: str
    gradeLevel: str
    academicYear: str
    studentCount: int
    attendanceStatus: str  # "COMPLETE", "PENDING", "DRAFT"
    createdAt: datetime


class ClassroomDetail(BaseModel):
    id: str
    name: str
    gradeLevel: str
    academicYear: str
    studentCount: int
    createdAt: datetime


# Attendance models
class AttendanceEntryInput(BaseModel):
    studentId: str
    status: AttendanceEntryStatus


class CreateAttendanceRequest(BaseModel):
    date: date
    records: list[AttendanceEntryInput]


class AttendanceEntry(BaseModel):
    id: str
    attendanceRecordId: str
    studentId: str
    status: AttendanceEntryStatus
    markedAt: Optional[datetime] = None
    createdAt: datetime


class AttendanceEntryWithStudent(BaseModel):
    id: str
    studentId: str
    studentCode: str
    firstName: str
    lastName: str
    status: AttendanceEntryStatus
    markedAt: Optional[datetime] = None


class AttendanceRecord(BaseModel):
    id: str
    classroomId: str
    date: date
    status: AttendanceRecordStatus
    submittedBy: Optional[str] = None
    submittedAt: Optional[datetime] = None
    updatedAt: datetime
    createdAt: datetime


class AttendanceRecordDetail(BaseModel):
    attendanceId: str
    classroomId: str
    date: date
    submittedAt: Optional[datetime] = None
    submittedBy: Optional[str] = None
    submittedByName: Optional[str] = None
    totalStudents: int
    presentCount: int
    absentCount: int
    unmarkedCount: int
    status: AttendanceRecordStatus
    entries: list[AttendanceEntryWithStudent]


class AttendanceSubmitResponse(BaseModel):
    success: bool
    data: dict


class AttendanceHistoryItem(BaseModel):
    attendanceId: str
    date: date
    submittedAt: Optional[datetime] = None
    submittedByName: Optional[str] = None
    totalStudents: int
    presentCount: int
    absentCount: int
    status: AttendanceRecordStatus


class AttendanceHistoryResponse(BaseModel):
    success: bool
    data: list[AttendanceHistoryItem]


# Audit Log models
class AttendanceAuditLog(BaseModel):
    id: str
    attendanceEntryId: str
    previousStatus: AttendanceEntryStatus
    newStatus: AttendanceEntryStatus
    changedBy: str
    changedAt: datetime
    reason: Optional[str] = None


# Generic response models
class SuccessResponse(BaseModel):
    success: bool
    message: Optional[str] = None


class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    message: str
