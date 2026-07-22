# Schemas package
from src.schemas.common import PaginatedResponse, ErrorResponse
from src.schemas.auth import LoginRequest, LoginResponse, PasswordResetRequest, PasswordReset
from src.schemas.user import UserOut, UserUpdate
from src.schemas.student import StudentCreate, StudentUpdate, StudentOut, StudentTransfer
from src.schemas.teacher import TeacherCreate, TeacherUpdate, TeacherOut
from src.schemas.class_ import ClassCreate, ClassUpdate, ClassOut
from src.schemas.subject import SubjectCreate, SubjectUpdate, SubjectOut
from src.schemas.attendance import AttendanceStatus, AttendanceEntry, AttendanceCreate, AttendanceOut, AttendanceAudit
from src.schemas.timetable import TimetableSlot, TimetableCreate, TimetableOut
from src.schemas.holiday import HolidayCreate, HolidayUpdate, HolidayOut
from src.schemas.leave import LeaveCreate, LeaveOut
from src.schemas.notification import NotificationOut
from src.schemas.settings import SettingsOut, SettingsUpdate
