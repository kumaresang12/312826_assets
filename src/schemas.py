from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_number: str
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
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    specialty: Literal["general_practice", "cardiology", "dermatology", "neurology", "orthopedics", "pediatrics", "psychiatry", "radiology"]
    license_number: str = Field(max_length=50)
    license_expiry: date
    consultation_fee: float = Field(ge=0)
    bio: Optional[str] = Field(default=None, max_length=2000)


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    specialty: Optional[Literal["general_practice", "cardiology", "dermatology", "neurology", "orthopedics", "pediatrics", "psychiatry", "radiology"]] = None
    license_number: Optional[str] = Field(default=None, max_length=50)
    license_expiry: Optional[date] = None
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    bio: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "on_leave", "inactive"]] = None


class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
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
    scheduled_at: datetime
    duration_minutes: int = Field(ge=15, le=240, default=30)
    appointment_type: Literal["consultation", "follow_up", "emergency", "routine_checkup", "procedure"]
    reason: str = Field(max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    doctor_id: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=240)
    appointment_type: Optional[Literal["consultation", "follow_up", "emergency", "routine_checkup", "procedure"]] = None
    status: Optional[Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentStatusUpdate(BaseModel):
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    patient_id: str
    doctor_id: str
    patient_name: str
    doctor_name: str
    scheduled_at: datetime
    duration_minutes: int
    appointment_type: Literal["consultation", "follow_up", "emergency", "routine_checkup", "procedure"]
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]
    reason: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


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


class UpcomingAppointmentsResponse(BaseModel):
    items: List[AppointmentResponse]