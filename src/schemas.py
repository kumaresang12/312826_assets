from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Department schemas
class DepartmentBase(BaseModel):
    name: str = Field(max_length=100)
    description: str = Field(max_length=500)
    active: bool

class Department(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Doctor schemas
class DoctorBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    department_id: str
    specialization: str = Field(max_length=200)
    active: bool

class Doctor(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    department_name: Optional[str] = Field(max_length=100, default=None)
    created_at: datetime
    updated_at: datetime

# Time Slot
class TimeSlot(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    available: bool

# Appointment Request schemas
class CreateAppointmentRequest(BaseModel):
    patient_first_name: str = Field(max_length=50)
    patient_last_name: str = Field(max_length=50)
    patient_phone: str = Field(max_length=20)
    patient_email: str = Field(max_length=100)
    department_id: str
    doctor_id: str
    requested_date: date
    requested_time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    reason_for_visit: str = Field(max_length=1000)
    medications: Optional[str] = Field(max_length=1000, default=None)
    allergies: Optional[str] = Field(max_length=500, default=None)
    insurance_id: Optional[str] = Field(max_length=50, default=None)

class UpdateAppointmentRequest(BaseModel):
    status: Literal["CONFIRMED", "REJECTED"]
    rejection_reason: Optional[str] = Field(max_length=500, default=None)
    alternative_dates: Optional[List[date]] = None
    confirmed_date: Optional[date] = None
    confirmed_time: Optional[str] = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", default=None)
    processed_by: str

class AppointmentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reference_id: str = Field(max_length=20)
    patient_first_name: str = Field(max_length=50)
    patient_last_name: str = Field(max_length=50)
    patient_phone: str = Field(max_length=20)
    patient_email: str = Field(max_length=100)
    department_id: str
    department_name: Optional[str] = Field(max_length=100, default=None)
    doctor_id: str
    doctor_name: Optional[str] = Field(max_length=100, default=None)
    requested_date: date
    requested_time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    reason_for_visit: str = Field(max_length=1000)
    medications: Optional[str] = Field(max_length=1000, default=None)
    allergies: Optional[str] = Field(max_length=500, default=None)
    insurance_id: Optional[str] = Field(max_length=50, default=None)
    status: Literal["PENDING", "CONFIRMED", "REJECTED", "EXPIRED"]
    rejection_reason: Optional[str] = Field(max_length=500, default=None)
    alternative_dates: Optional[List[date]] = None
    confirmed_date: Optional[date] = None
    confirmed_time: Optional[str] = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", default=None)
    processed_by: Optional[str] = None
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class AppointmentRequestList(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AppointmentRequest]
    total_count: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

# Appointment schemas
class Appointment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_request_id: str
    patient_first_name: str = Field(max_length=50)
    patient_last_name: str = Field(max_length=50)
    patient_phone: str = Field(max_length=20)
    patient_email: str = Field(max_length=100)
    department_id: str
    department_name: Optional[str] = Field(max_length=100, default=None)
    doctor_id: str
    doctor_name: Optional[str] = Field(max_length=100, default=None)
    appointment_date: date
    appointment_time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    reason_for_visit: str = Field(max_length=1000)
    medications: Optional[str] = Field(max_length=1000, default=None)
    allergies: Optional[str] = Field(max_length=500, default=None)
    insurance_id: Optional[str] = Field(max_length=50, default=None)
    status: Literal["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"]
    created_at: datetime
    updated_at: datetime

class AppointmentList(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Appointment]
    total_count: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

# Doctor Schedule schemas
class CreateDoctorSchedule(BaseModel):
    doctor_id: str
    day_of_week: int = Field(ge=0, le=6)
    start_time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    slot_duration_minutes: int = Field(ge=15, le=120)
    buffer_minutes: int = Field(ge=0, le=60, default=5)
    max_appointments_per_day: int = Field(ge=1, le=50)

class UpdateDoctorSchedule(BaseModel):
    day_of_week: Optional[int] = Field(ge=0, le=6, default=None)
    start_time: Optional[str] = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", default=None)
    end_time: Optional[str] = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", default=None)
    slot_duration_minutes: Optional[int] = Field(ge=15, le=120, default=None)
    buffer_minutes: Optional[int] = Field(ge=0, le=60, default=None)
    max_appointments_per_day: Optional[int] = Field(ge=1, le=50, default=None)
    active: Optional[bool] = None

class DoctorSchedule(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    doctor_id: str
    doctor_name: Optional[str] = Field(max_length=100, default=None)
    day_of_week: int = Field(ge=0, le=6)
    start_time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: str = Field(pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    slot_duration_minutes: int = Field(ge=15, le=120)
    buffer_minutes: int = Field(ge=0, le=60)
    max_appointments_per_day: int = Field(ge=1, le=50)
    active: bool
    created_at: datetime
    updated_at: datetime

# Analytics schemas
class DepartmentStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    department_name: str
    total_requests: int = Field(ge=0)
    pending_count: int = Field(ge=0)
    confirmed_count: int = Field(ge=0)

class DailyTrend(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    requests_count: int = Field(ge=0)
    confirmations_count: int = Field(ge=0)

class AnalyticsDashboard(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_requests: int = Field(ge=0)
    pending_requests: int = Field(ge=0)
    confirmed_appointments: int = Field(ge=0)
    rejected_requests: int = Field(ge=0)
    completion_rate: float = Field(ge=0, le=1)
    average_processing_hours: Optional[float] = Field(ge=0, default=None)
    department_stats: List[DepartmentStats]
    daily_trends: List[DailyTrend]