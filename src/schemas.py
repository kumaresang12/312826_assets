from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Provider Schemas
class ProviderBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    specialization: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Literal["ACTIVE", "INACTIVE", "ON_LEAVE"] = "ACTIVE"
    consultation_duration_minutes: int = Field(default=30, ge=5, le=120)
    working_hours_start: str = Field(default="09:00")
    working_hours_end: str = Field(default="17:00")


class ProviderCreate(ProviderBase):
    pass


class ProviderUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    specialization: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["ACTIVE", "INACTIVE", "ON_LEAVE"]] = None
    consultation_duration_minutes: Optional[int] = Field(default=None, ge=5, le=120)
    working_hours_start: Optional[str] = None
    working_hours_end: Optional[str] = None


class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    full_name: str
    specialization: str
    email: str
    phone: Optional[str] = None
    license_number: Optional[str] = None
    status: Literal["ACTIVE", "INACTIVE", "ON_LEAVE"]
    consultation_duration_minutes: int
    working_hours_start: str
    working_hours_end: str
    created_at: datetime
    updated_at: datetime


class ProviderListResponse(BaseModel):
    items: List[ProviderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    full_name: str
    date_of_birth: date
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    provider_id: str
    appointment_date: date
    start_time: str
    end_time: str
    appointment_type: Literal["CONSULTATION", "FOLLOW_UP", "PROCEDURE", "EMERGENCY"]
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    appointment_type: Optional[Literal["CONSULTATION", "FOLLOW_UP", "PROCEDURE", "EMERGENCY"]] = None
    status: Optional[Literal["SCHEDULED", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    provider_id: str
    provider_name: str
    appointment_date: date
    start_time: str
    end_time: str
    appointment_type: Literal["CONSULTATION", "FOLLOW_UP", "PROCEDURE", "EMERGENCY"]
    status: Literal["SCHEDULED", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"]
    reason: Optional[str] = None
    notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Availability Schemas
class AvailabilitySlot(BaseModel):
    date: date
    start_time: str
    end_time: str
    is_available: bool


class ProviderAvailabilityResponse(BaseModel):
    provider_id: str
    slots: List[AvailabilitySlot]


# Cancel/Reschedule Schemas
class CancelAppointmentRequest(BaseModel):
    cancellation_reason: str = Field(..., max_length=500)


class RescheduleAppointmentRequest(BaseModel):
    appointment_date: date
    start_time: str
    end_time: str


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_appointments_today: int
    completed_appointments_today: int
    cancelled_appointments_today: int
    no_show_today: int
    total_patients: int
    total_providers: int
    active_providers: int
    upcoming_appointments: int


class TodaysAppointmentsResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int