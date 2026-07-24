"""Pydantic models for the Training & Course Management System."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# Enums
class UserRole(str, Enum):
    EMPLOYEE = "employee"
    MANAGER = "manager"
    HR_ADMIN = "hr_admin"


class UserStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"


class CourseDifficulty(str, Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class CourseStatus(str, Enum):
    ACTIVE = "active"
    ARCHIVED = "archived"


class EnrollmentStatus(str, Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


class AssignmentStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


class LessonType(str, Enum):
    VIDEO = "video"
    DOCUMENT = "document"
    QUIZ = "quiz"


class CertificationStatus(str, Enum):
    VALID = "valid"
    EXPIRING_SOON = "expiring_soon"
    EXPIRED = "expired"


class TargetType(str, Enum):
    ROLE = "role"
    DEPARTMENT = "department"


class OverdueFrequency(str, Enum):
    DAILY = "daily"
    EVERY_3_DAYS = "every_3_days"
    WEEKLY = "weekly"


class InstructorStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"


# Base Models
class Department(BaseModel):
    id: str
    name: str


class DepartmentCreate(BaseModel):
    name: str


# User Models
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: UserRole
    department_id: str
    avatar_url: Optional[str] = None
    status: UserStatus = UserStatus.ACTIVE


class User(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime


class UserCreate(UserBase):
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: UserRole


class UserResponse(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    role: UserRole
    department_id: str
    department_name: str
    avatar_url: Optional[str] = None
    status: UserStatus


class AuthToken(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# Category Models
class CategoryBase(BaseModel):
    name: str
    color: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")


class Category(CategoryBase):
    id: str
    created_at: datetime


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None


class CategoryWithCount(Category):
    course_count: int


# Instructor Models
class InstructorBase(BaseModel):
    name: str
    email: EmailStr
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    status: InstructorStatus = InstructorStatus.ACTIVE


class Instructor(InstructorBase):
    id: str


class InstructorCreate(InstructorBase):
    pass


class InstructorUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    status: Optional[InstructorStatus] = None


class InstructorWithCourseCount(Instructor):
    course_count: int


# Lesson Models
class LessonBase(BaseModel):
    title: str
    type: LessonType
    duration_minutes: int
    content_url: Optional[str] = None
    order_index: int


class Lesson(LessonBase):
    id: str
    module_id: str
    created_at: datetime


class LessonCreate(LessonBase):
    pass


class LessonWithProgress(Lesson):
    is_completed: bool = False
    completed_at: Optional[datetime] = None


# Module Models
class ModuleBase(BaseModel):
    title: str
    order_index: int


class Module(ModuleBase):
    id: str
    course_id: str
    created_at: datetime


class ModuleCreate(ModuleBase):
    lessons: list[LessonCreate] = []


class ModuleWithLessons(Module):
    lessons: list[Lesson]


class ModuleWithProgress(Module):
    lessons: list[LessonWithProgress]
    completed_count: int
    total_count: int


# Course Models
class CourseBase(BaseModel):
    title: str
    description: str
    category_id: str
    instructor_id: str
    duration_minutes: int
    difficulty: CourseDifficulty
    thumbnail_url: Optional[str] = None
    banner_url: Optional[str] = None
    status: CourseStatus = CourseStatus.ACTIVE


class Course(CourseBase):
    id: str
    created_at: datetime
    updated_at: datetime


class CourseCreate(CourseBase):
    modules: list[ModuleCreate] = []


class CourseSummary(BaseModel):
    id: str
    title: str
    description: str
    category_id: str
    category_name: str
    category_color: str
    instructor_id: str
    instructor_name: str
    duration_minutes: int
    difficulty: CourseDifficulty
    thumbnail_url: Optional[str] = None
    status: CourseStatus
    enrolled_count: int
    is_enrolled: bool = False


class CourseDetail(CourseSummary):
    banner_url: Optional[str] = None
    learning_objectives: list[str] = []
    prerequisites: list[str] = []
    target_audience: list[str] = []
    created_at: datetime
    updated_at: datetime


class CourseWithCurriculum(CourseDetail):
    modules: list[ModuleWithLessons]


class CourseWithProgress(CourseDetail):
    modules: list[ModuleWithProgress]
    progress_percent: float
    completed_lessons: int
    total_lessons: int


class CourseStatusUpdate(BaseModel):
    status: CourseStatus


# Enrollment Models
class EnrollmentBase(BaseModel):
    course_id: str
    due_date: Optional[date] = None


class Enrollment(EnrollmentBase):
    id: str
    user_id: str
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    status: EnrollmentStatus
    progress_percent: float


class EnrollmentCreate(EnrollmentBase):
    pass


class EnrollmentWithCourse(Enrollment):
    course_title: str
    course_thumbnail: Optional[str]
    course_category: str
    course_category_color: str
    course_duration: int
    total_lessons: int
    completed_lessons: int


class EnrolleeInfo(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_email: str
    department_name: str
    enrolled_at: datetime
    progress_percent: float
    status: EnrollmentStatus


# Lesson Progress Models
class LessonProgress(BaseModel):
    id: str
    enrollment_id: str
    lesson_id: str
    is_completed: bool
    completed_at: Optional[datetime] = None


class LessonProgressCreate(BaseModel):
    lesson_id: str


class LessonCompleteResponse(BaseModel):
    lesson_id: str
    is_completed: bool
    completed_at: datetime
    course_progress_percent: float


# Assignment Models
class AssignmentBase(BaseModel):
    course_id: str
    due_date: date
    note: Optional[str] = Field(None, max_length=500)


class Assignment(AssignmentBase):
    id: str
    user_id: str
    assigned_by_id: str
    status: AssignmentStatus
    assigned_at: datetime


class AssignmentCreate(BaseModel):
    employee_ids: list[str]
    course_id: str
    due_date: date
    note: Optional[str] = Field(None, max_length=500)


class AssignmentResponse(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_email: str
    department_name: str
    course_id: str
    course_title: str
    assigned_by_id: str
    assigned_by_name: str
    due_date: date
    note: Optional[str]
    status: AssignmentStatus
    assigned_at: datetime


class AssignmentBulkResponse(BaseModel):
    created_count: int
    assignment_ids: list[str]


# Certification Models
class CertificationBase(BaseModel):
    course_id: str
    enrollment_id: str


class Certification(CertificationBase):
    id: str
    user_id: str
    certificate_number: str
    issued_at: datetime
    expires_at: Optional[date] = None
    pdf_url: Optional[str] = None


class CertificationResponse(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_email: str
    department_name: str
    course_id: str
    course_title: str
    certificate_number: str
    issued_at: datetime
    expires_at: Optional[date]
    status: CertificationStatus
    pdf_url: Optional[str]


# Activity Models
class ActivityLog(BaseModel):
    id: str
    user_id: str
    user_name: str
    action: str
    course_id: Optional[str] = None
    course_title: Optional[str] = None
    timestamp: datetime


# Dashboard Models
class KPIMetrics(BaseModel):
    total_courses: int
    enrolled_employees: int
    completed_this_month: int
    overdue_trainings: int


class PendingCourse(BaseModel):
    id: str
    course_id: str
    course_title: str
    due_date: date
    days_remaining: int
    progress_percent: float


class DepartmentCompletion(BaseModel):
    department_id: str
    department_name: str
    completion_rate: float
    total_enrollments: int
    completed_enrollments: int


class UpcomingDeadline(BaseModel):
    id: str
    user_id: str
    user_name: str
    course_id: str
    course_title: str
    due_date: date
    status: EnrollmentStatus


# Mandatory Course Models
class MandatoryCourse(BaseModel):
    id: str
    course_id: str
    course_title: str
    target_type: TargetType
    target_id: str
    target_name: str
    auto_assign: bool


class MandatoryCourseCreate(BaseModel):
    course_id: str
    target_type: TargetType
    target_id: str
    auto_assign: bool = False


class MandatoryCoursesConfig(BaseModel):
    by_role: dict[str, list[MandatoryCourse]]
    by_department: dict[str, list[MandatoryCourse]]


# Reminder Settings Models
class ReminderSettings(BaseModel):
    id: str
    enabled: bool
    first_reminder_days: int
    second_reminder_days: int
    final_reminder_days: int
    overdue_frequency: OverdueFrequency


class ReminderSettingsUpdate(BaseModel):
    enabled: Optional[bool] = None
    first_reminder_days: Optional[int] = None
    second_reminder_days: Optional[int] = None
    final_reminder_days: Optional[int] = None
    overdue_frequency: Optional[OverdueFrequency] = None


# Employee Selection Models
class EmployeeForSelection(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    department_id: str
    department_name: str
    role: UserRole


# Standard API Response Models
class PaginationMeta(BaseModel):
    page: int
    per_page: int
    total: int
    total_pages: int


class ApiResponse(BaseModel):
    success: bool
    data: Optional[dict | list] = None
    meta: Optional[PaginationMeta] = None
    errors: Optional[list[dict]] = None


# Filter Models
class CourseFilters(BaseModel):
    search: Optional[str] = None
    category_id: Optional[str] = None
    duration_range: Optional[str] = None  # "<1", "1-3", "3-5", ">5"
    difficulty: Optional[list[CourseDifficulty]] = None
    status: Optional[CourseStatus] = None
    page: int = 1
    per_page: int = 12


class CertificationFilters(BaseModel):
    course_id: Optional[str] = None
    department_id: Optional[str] = None
    status: Optional[CertificationStatus] = None
    date_from: Optional[date] = None
    date_to: Optional[date] = None
    page: int = 1
    per_page: int = 12


class AssignmentFilters(BaseModel):
    search: Optional[str] = None
    course_id: Optional[str] = None
    status: Optional[AssignmentStatus] = None
    page: int = 1
    per_page: int = 12


class MyLearningFilters(BaseModel):
    status: Optional[str] = None  # "all", "in_progress", "completed", "not_started", "overdue"
    page: int = 1
    per_page: int = 12
