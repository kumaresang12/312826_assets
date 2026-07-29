from datetime import date, time, datetime
from enum import Enum
from typing import Optional, List
from pydantic import BaseModel, Field
import uuid


# ==================== ENUMS ====================

class Gender(str, Enum):
    MALE = "M"
    FEMALE = "F"
    OTHER = "O"


class EHRSyncStatus(str, Enum):
    SYNCED = "SYNCED"
    PENDING = "PENDING"
    FAILED = "FAILED"


class VisitType(str, Enum):
    NEW = "NEW"
    FOLLOW_UP = "FOLLOW_UP"
    EMERGENCY = "EMERGENCY"
    PROCEDURE = "PROCEDURE"


class AppointmentStatus(str, Enum):
    SCHEDULED = "SCHEDULED"
    CONFIRMED = "CONFIRMED"
    CHECKED_IN = "CHECKED_IN"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"
    NO_SHOW = "NO_SHOW"


class AppointmentSource(str, Enum):
    STAFF = "STAFF"
    ONLINE = "ONLINE"
    PHONE = "PHONE"
    KIOSK = "KIOSK"


class QueuePriority(str, Enum):
    EMERGENCY = "EMERGENCY"
    SCHEDULED = "SCHEDULED"
    WALK_IN = "WALK_IN"


class QueueEntryStatus(str, Enum):
    WAITING = "WAITING"
    CALLED = "CALLED"
    IN_VITALS = "IN_VITALS"
    WITH_DOCTOR = "WITH_DOCTOR"
    ON_HOLD = "ON_HOLD"
    COMPLETED = "COMPLETED"
    SKIPPED = "SKIPPED"
    NO_SHOW = "NO_SHOW"


class QueueType(str, Enum):
    DOCTOR = "DOCTOR"
    DEPARTMENT = "DEPARTMENT"
    SERVICE = "SERVICE"


class UserRole(str, Enum):
    FRONT_DESK = "FRONT_DESK"
    NURSE = "NURSE"
    ADMIN = "ADMIN"
    SUPER_ADMIN = "SUPER_ADMIN"


# ==================== PATIENT SCHEMAS ====================

class PatientBase(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Gender
    phone_primary: str
    phone_secondary: Optional[str] = None
    email: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    preferred_language: str = "en"


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone_primary: Optional[str] = None
    phone_secondary: Optional[str] = None
    email: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None


class Patient(PatientBase):
    id: str
    mrn: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    ehr_sync_status: EHRSyncStatus = EHRSyncStatus.PENDING


# ==================== DOCTOR SCHEMAS ====================

class DoctorBase(BaseModel):
    first_name: str
    last_name: str
    specialization: Optional[str] = None
    department_id: str
    email: Optional[str] = None
    phone: Optional[str] = None
    consultation_duration_minutes: int = 15
    max_daily_appointments: Optional[int] = None
    is_active: bool = True


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    specialization: Optional[str] = None
    department_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    consultation_duration_minutes: Optional[int] = None
    max_daily_appointments: Optional[int] = None
    is_active: Optional[bool] = None


class Doctor(DoctorBase):
    id: str
    employee_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None


# ==================== DEPARTMENT SCHEMAS ====================

class DepartmentBase(BaseModel):
    code: str
    name: str
    description: Optional[str] = None
    floor: Optional[str] = None
    building: Optional[str] = None
    phone: Optional[str] = None
    is_active: bool = True
    operating_hours_start: Optional[str] = None
    operating_hours_end: Optional[str] = None


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    floor: Optional[str] = None
    building: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None
    operating_hours_start: Optional[str] = None
    operating_hours_end: Optional[str] = None


class Department(DepartmentBase):
    id: str
    created_at: datetime


# ==================== APPOINTMENT SCHEMAS ====================

class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    department_id: str
    appointment_date: date
    start_time: str
    end_time: str
    visit_type: VisitType
    reason_for_visit: Optional[str] = None
    special_requirements: Optional[str] = None
    is_walk_in: bool = False
    source: AppointmentSource = AppointmentSource.STAFF


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    visit_type: Optional[VisitType] = None
    reason_for_visit: Optional[str] = None
    special_requirements: Optional[str] = None
    status: Optional[AppointmentStatus] = None
    cancellation_reason: Optional[str] = None


class Appointment(AppointmentBase):
    id: str
    reference_number: str
    status: AppointmentStatus = AppointmentStatus.SCHEDULED
    cancellation_reason: Optional[str] = None
    cancelled_at: Optional[datetime] = None
    cancelled_by: Optional[str] = None
    confirmed_at: Optional[datetime] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class AppointmentWithDetails(Appointment):
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None
    department_name: Optional[str] = None


# ==================== QUEUE SCHEMAS ====================

class QueueBase(BaseModel):
    name: str
    department_id: str
    doctor_id: Optional[str] = None
    queue_type: QueueType = QueueType.DOCTOR
    is_active: bool = True
    current_token_prefix: str = "A"
    max_capacity: Optional[int] = None
    avg_service_time_minutes: int = 15


class QueueCreate(QueueBase):
    pass


class Queue(QueueBase):
    id: str
    current_token_number: int = 0
    created_at: datetime


# ==================== QUEUE ENTRY SCHEMAS ====================

class QueueEntryBase(BaseModel):
    appointment_id: str
    patient_id: str
    queue_id: str
    priority: QueuePriority = QueuePriority.SCHEDULED
    notes: Optional[str] = None


class QueueEntryCreate(QueueEntryBase):
    pass


class QueueEntryUpdate(BaseModel):
    status: Optional[QueueEntryStatus] = None
    priority: Optional[QueuePriority] = None
    notes: Optional[str] = None


class QueueEntry(QueueEntryBase):
    id: str
    token_number: str
    position: int
    status: QueueEntryStatus = QueueEntryStatus.WAITING
    check_in_time: datetime
    called_time: Optional[datetime] = None
    vitals_start_time: Optional[datetime] = None
    consultation_start_time: Optional[datetime] = None
    completed_time: Optional[datetime] = None
    estimated_wait_minutes: Optional[int] = None
    actual_wait_minutes: Optional[int] = None
    called_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class QueueEntryWithDetails(QueueEntry):
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None
    appointment_time: Optional[str] = None


# ==================== USER SCHEMAS ====================

class UserBase(BaseModel):
    username: str
    email: str
    first_name: str
    last_name: str
    role: UserRole
    department_id: Optional[str] = None
    is_active: bool = True


class UserCreate(UserBase):
    password: str


class User(UserBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    last_login: Optional[datetime] = None


# ==================== DOCTOR SCHEDULE SCHEMAS ====================

class DoctorScheduleBase(BaseModel):
    doctor_id: str
    day_of_week: int  # 0-6 (Sunday-Saturday)
    start_time: str
    end_time: str
    slot_duration_minutes: int = 15
    is_available: bool = True
    effective_from: date
    effective_until: Optional[date] = None
    break_start: Optional[str] = None
    break_end: Optional[str] = None
    location: Optional[str] = None


class DoctorScheduleCreate(DoctorScheduleBase):
    pass


class DoctorSchedule(DoctorScheduleBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime] = None


# ==================== AVAILABILITY SLOT SCHEMA ====================

class AvailabilitySlot(BaseModel):
    date: date
    start_time: str
    end_time: str
    doctor_id: str
    doctor_name: str
    department_id: str
    department_name: str
    is_available: bool = True


# ==================== STATS SCHEMAS ====================

class DashboardStats(BaseModel):
    total_appointments_today: int
    checked_in_count: int
    waiting_count: int
    in_progress_count: int
    completed_count: int
    no_show_count: int
    average_wait_time_minutes: Optional[float] = None
    total_patients: int
    total_doctors: int
    active_queues: int


class QueueStats(BaseModel):
    queue_id: str
    queue_name: str
    total_waiting: int
    total_in_progress: int
    total_completed: int
    average_wait_time_minutes: Optional[float] = None


# ==================== CHECK-IN SCHEMAS ====================

class CheckInRequest(BaseModel):
    appointment_id: str
    priority: QueuePriority = QueuePriority.SCHEDULED
    notes: Optional[str] = None


class CheckInResponse(BaseModel):
    queue_entry: QueueEntry
    token_number: str
    position: int
    estimated_wait_minutes: Optional[int] = None
