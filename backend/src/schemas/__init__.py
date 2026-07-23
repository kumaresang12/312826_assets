# Schemas package
from .common import PaginatedResponse, SearchResult
from .auth import LoginRequest, LoginResponse, PasswordResetRequest, PasswordChangeRequest
from .user import UserRole, UserCreate, UserUpdate, UserResponse
from .student import (
    Gender, StudentStatus, StudentCreate, StudentUpdate, StudentResponse,
    StudentTransferRequest, BulkPromoteRequest
)
from .teacher import TeacherStatus, TeacherCreate, TeacherUpdate, TeacherResponse
from .class_ import ClassStatus, ClassCreate, ClassUpdate, ClassResponse
from .section import SectionCreate, SectionUpdate, SectionResponse
from .subject import SubjectCreate, SubjectUpdate, SubjectResponse, TeacherAssignment
from .attendance import (
    AttendanceStatus, AttendanceRecordCreate, AttendanceSubmit,
    AttendanceUpdate, AttendanceResponse, AttendanceAuditResponse, AttendanceDraft
)
from .timetable import DayOfWeek, TimetableEntryCreate, TimetableEntryUpdate, TimetableEntryResponse
from .leave import (
    ApplicantType, LeaveType, LeaveStatus, LeaveCreate, LeaveUpdate,
    LeaveApproveRequest, LeaveRejectRequest, LeaveResponse
)
from .holiday import HolidayType, HolidayCreate, HolidayUpdate, HolidayResponse
from .calendar import EventType, CalendarEventCreate, CalendarEventUpdate, CalendarEventResponse
from .notification import NotificationType, NotificationCreate, NotificationBroadcast, NotificationResponse
from .settings import SchoolSettings, AttendanceSettings, SettingsResponse
from .dashboard import (
    AdminDashboardResponse, TeacherDashboardResponse,
    StudentDashboardResponse, ParentDashboardResponse
)
from .report import StudentAttendanceReport, ClassAttendanceReport, SchoolReport
