from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Doctor Schemas
class DoctorBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    specialty: Literal['general_practice', 'cardiology', 'dermatology', 'neurology', 'orthopedics', 'pediatrics', 'psychiatry']
    status: Literal['active', 'inactive', 'on_leave'] = 'active'
    consultation_duration_minutes: int = Field(default=30, ge=15, le=120)
    working_hours_start: str = Field(default='09:00')
    working_hours_end: str = Field(default='17:00')


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    specialty: Optional[Literal['general_practice', 'cardiology', 'dermatology', 'neurology', 'orthopedics', 'pediatrics', 'psychiatry']] = None
    status: Optional[Literal['active', 'inactive', 'on_leave']] = None
    consultation_duration_minutes: Optional[int] = Field(default=None, ge=15, le=120)
    working_hours_start: Optional[str] = None
    working_hours_end: Optional[str] = None


class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Patient Schemas
class PatientBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    gender: Optional[Literal['male', 'female', 'other']] = None
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_notes: Optional[str] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other']] = None
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_notes: Optional[str] = None


class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_datetime: datetime
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None


class AppointmentCreate(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_datetime: datetime
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None


class AppointmentUpdate(BaseModel):
    appointment_datetime: Optional[datetime] = None
    status: Optional[Literal['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show']] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    doctor_specialty: str
    appointment_datetime: datetime
    end_datetime: datetime
    status: Literal['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show']
    reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Pagination Schemas
class PaginatedDoctorsResponse(BaseModel):
    items: List[DoctorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPatientsResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAppointmentsResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Availability Schemas
class TimeSlot(BaseModel):
    date: date
    start_time: str
    end_time: str
    is_available: bool


class DoctorAvailabilityResponse(BaseModel):
    doctor_id: str
    slots: List[TimeSlot]


# Dashboard Schemas
class AppointmentsByStatus(BaseModel):
    scheduled: int = 0
    confirmed: int = 0
    completed: int = 0
    cancelled: int = 0
    no_show: int = 0


class DashboardStatsResponse(BaseModel):
    total_doctors: int
    total_patients: int
    total_appointments_today: int
    total_appointments_week: int
    appointments_by_status: AppointmentsByStatus