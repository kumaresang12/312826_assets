from datetime import datetime, date
from typing import Optional, List, Literal, Any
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
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    phone: Optional[str] = Field(default=None, max_length=20)
    specialization: str = Field(..., max_length=100)
    qualification: Optional[str] = Field(default=None, max_length=200)
    experience_years: Optional[int] = Field(default=None, ge=0)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    status: Literal["active", "on_leave", "inactive"] = "active"


class DoctorCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    phone: Optional[str] = Field(default=None, max_length=20)
    specialization: str = Field(..., max_length=100)
    qualification: Optional[str] = Field(default=None, max_length=200)
    experience_years: Optional[int] = Field(default=None, ge=0)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    status: Literal["active", "on_leave", "inactive"] = "active"


class DoctorUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=20)
    specialization: Optional[str] = Field(default=None, max_length=100)
    qualification: Optional[str] = Field(default=None, max_length=200)
    experience_years: Optional[int] = Field(default=None, ge=0)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["active", "on_leave", "inactive"]] = None


class DoctorResponse(DoctorBase):
    id: str
    employee_id: str
    created_at: datetime
    updated_at: datetime


class DoctorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DoctorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Patient Schemas
class PatientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    address: Optional[str] = Field(default=None, max_length=300)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None


class PatientCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    address: Optional[str] = Field(default=None, max_length=300)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None


class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    address: Optional[str] = Field(default=None, max_length=300)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None


class PatientResponse(PatientBase):
    id: str
    patient_number: str
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    doctor_id: str
    appointment_date: date
    appointment_time: str = Field(..., max_length=10)
    duration_minutes: int = Field(default=30, ge=15, le=120)
    reason: str = Field(..., max_length=500)
    status: Literal["scheduled", "confirmed", "completed", "cancelled", "no_show"] = "scheduled"
    notes: Optional[str] = Field(default=None, max_length=1000)


class AppointmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    doctor_id: str
    appointment_date: date
    appointment_time: str = Field(..., max_length=10)
    duration_minutes: int = Field(default=30, ge=15, le=120)
    reason: str = Field(..., max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class AppointmentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(default=None, max_length=10)
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=120)
    reason: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["scheduled", "confirmed", "completed", "cancelled", "no_show"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class AppointmentStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["scheduled", "confirmed", "completed", "cancelled", "no_show"]


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    patient_id: str
    doctor_id: str
    patient_name: str
    doctor_name: str
    appointment_date: date
    appointment_time: str
    duration_minutes: int
    reason: str
    status: Literal["scheduled", "confirmed", "completed", "cancelled", "no_show"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_doctors: int
    active_doctors: int
    total_patients: int
    total_appointments: int
    appointments_today: int
    appointments_this_week: int
    pending_appointments: int
    completed_appointments: int


class TodayAppointmentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AppointmentResponse]