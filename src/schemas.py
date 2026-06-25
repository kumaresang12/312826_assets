from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str = Field(..., max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    allergies: Optional[str] = None
    medical_notes: Optional[str] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    allergies: Optional[str] = None
    medical_notes: Optional[str] = None
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    status: Literal["active", "inactive", "deceased"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Doctor Schemas
class DoctorBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    specialty: str = Field(..., max_length=100)
    license_number: Optional[str] = Field(default=None, max_length=50)
    phone: str = Field(..., max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    bio: Optional[str] = None


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    specialty: Optional[str] = Field(default=None, max_length=100)
    license_number: Optional[str] = Field(default=None, max_length=50)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    bio: Optional[str] = None
    status: Optional[Literal["active", "on_leave", "inactive"]] = None


class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "on_leave", "inactive"]
    created_at: datetime
    updated_at: datetime


class DoctorListResponse(BaseModel):
    items: List[DoctorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_datetime: datetime
    duration_minutes: int = Field(default=30, ge=15, le=180)
    appointment_type: Literal["consultation", "follow_up", "procedure", "emergency", "telemedicine"]
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    doctor_id: Optional[str] = None
    appointment_datetime: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=180)
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "emergency", "telemedicine"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None
    status: Optional[Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]] = None


class AppointmentStatusUpdate(BaseModel):
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    appointment_datetime: datetime
    duration_minutes: int
    appointment_type: Literal["consultation", "follow_up", "procedure", "emergency", "telemedicine"]
    reason: Optional[str] = None
    notes: Optional[str] = None
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class UpcomingAppointmentsResponse(BaseModel):
    items: List[AppointmentResponse]


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    total_doctors: int
    active_doctors: int
    todays_appointments: int
    pending_appointments: int
    completed_appointments_today: int
    cancelled_appointments_today: int