from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal, Any
from datetime import datetime, date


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
    allergies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)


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
    allergies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_number: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    email: Optional[str] = None
    phone: str
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    allergies: Optional[str] = None
    notes: Optional[str] = None
    status: Literal["active", "inactive", "deceased"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: list[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Provider Schemas
class ProviderBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    specialty: str = Field(..., max_length=200)
    license_number: str = Field(..., max_length=50)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    office_location: Optional[str] = Field(default=None, max_length=200)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    bio: Optional[str] = Field(default=None, max_length=2000)


class ProviderCreate(ProviderBase):
    pass


class ProviderUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    specialty: Optional[str] = Field(default=None, max_length=200)
    license_number: Optional[str] = Field(default=None, max_length=50)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    office_location: Optional[str] = Field(default=None, max_length=200)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    bio: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "inactive", "on_leave"]] = None


class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    provider_number: str
    first_name: str
    last_name: str
    specialty: str
    license_number: str
    email: str
    phone: str
    office_location: Optional[str] = None
    consultation_fee: Optional[float] = None
    bio: Optional[str] = None
    status: Literal["active", "inactive", "on_leave"]
    created_at: datetime
    updated_at: datetime


class ProviderListResponse(BaseModel):
    items: list[ProviderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    provider_id: str
    scheduled_at: datetime
    duration_minutes: int = Field(..., ge=15, le=240)
    appointment_type: Literal["consultation", "follow_up", "emergency", "procedure", "checkup"]
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=240)
    appointment_type: Optional[Literal["consultation", "follow_up", "emergency", "procedure", "checkup"]] = None
    status: Optional[Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    patient_id: str
    patient_name: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int
    appointment_type: Literal["consultation", "follow_up", "emergency", "procedure", "checkup"]
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: list[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Medical Record Schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    provider_id: str
    record_type: Literal["consultation", "lab_result", "prescription", "vital_signs", "diagnosis"]
    record_date: date
    appointment_id: Optional[str] = None
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    diagnosis: Optional[str] = Field(default=None, max_length=1000)
    treatment_plan: Optional[str] = Field(default=None, max_length=2000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    vital_signs: Optional[str] = Field(default=None, max_length=500)
    lab_results: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=3000)


class MedicalRecordCreate(MedicalRecordBase):
    pass


class MedicalRecordUpdate(BaseModel):
    record_type: Optional[Literal["consultation", "lab_result", "prescription", "vital_signs", "diagnosis"]] = None
    record_date: Optional[date] = None
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    diagnosis: Optional[str] = Field(default=None, max_length=1000)
    treatment_plan: Optional[str] = Field(default=None, max_length=2000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    vital_signs: Optional[str] = Field(default=None, max_length=500)
    lab_results: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=3000)


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    record_number: str
    patient_id: str
    patient_name: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    appointment_id: Optional[str] = None
    record_type: Literal["consultation", "lab_result", "prescription", "vital_signs", "diagnosis"]
    record_date: date
    chief_complaint: Optional[str] = None
    diagnosis: Optional[str] = None
    treatment_plan: Optional[str] = None
    medications: Optional[str] = None
    vital_signs: Optional[str] = None
    lab_results: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicalRecordListResponse(BaseModel):
    items: list[MedicalRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    total_providers: int
    active_providers: int
    todays_appointments: int
    pending_appointments: int
    completed_appointments_this_week: int
    cancelled_appointments_this_week: int


class UpcomingAppointmentsResponse(BaseModel):
    items: list[AppointmentResponse]