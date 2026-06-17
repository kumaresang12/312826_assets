from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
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
    email: str = Field(..., max_length=255)
    address_street: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=50)
    address_zip: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=50)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address_street: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=50)
    address_zip: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=50)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)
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


# Provider Schemas
class ProviderBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    specialty: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    npi_number: Optional[str] = Field(default=None, max_length=20)


class ProviderCreate(ProviderBase):
    pass


class ProviderUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    specialty: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    npi_number: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive", "on_leave"]] = None


class ProviderResponse(ProviderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive", "on_leave"]
    created_at: datetime
    updated_at: datetime


class ProviderListResponse(BaseModel):
    items: List[ProviderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    provider_id: str
    appointment_datetime: datetime
    appointment_type: Literal["initial_visit", "follow_up", "annual_physical", "urgent", "telehealth"]
    duration_minutes: int = Field(..., ge=15, le=240)
    reason_for_visit: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    provider_id: Optional[str] = None
    appointment_datetime: Optional[datetime] = None
    appointment_type: Optional[Literal["initial_visit", "follow_up", "annual_physical", "urgent", "telehealth"]] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=240)
    reason_for_visit: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    appointment_datetime: datetime
    appointment_type: Literal["initial_visit", "follow_up", "annual_physical", "urgent", "telehealth"]
    duration_minutes: int
    reason_for_visit: Optional[str] = None
    notes: Optional[str] = None
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AppointmentStatusUpdate(BaseModel):
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]


# Medical Record Schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    provider_id: str
    appointment_id: Optional[str] = None
    encounter_date: date
    record_type: Literal["office_visit", "follow_up", "initial_evaluation", "procedure", "consultation"]
    chief_complaint: str = Field(..., max_length=500)
    subjective_notes: Optional[str] = Field(default=None, max_length=5000)
    objective_notes: Optional[str] = Field(default=None, max_length=5000)
    assessment: Optional[str] = Field(default=None, max_length=5000)
    plan: Optional[str] = Field(default=None, max_length=5000)
    diagnosis_codes: Optional[str] = Field(default=None, max_length=500)
    vitals_bp: Optional[str] = Field(default=None, max_length=20)
    vitals_pulse: Optional[int] = Field(default=None, ge=0, le=300)
    vitals_temp: Optional[float] = None
    vitals_weight: Optional[float] = None
    vitals_height: Optional[float] = None


class MedicalRecordCreate(MedicalRecordBase):
    pass


class MedicalRecordUpdate(BaseModel):
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    subjective_notes: Optional[str] = Field(default=None, max_length=5000)
    objective_notes: Optional[str] = Field(default=None, max_length=5000)
    assessment: Optional[str] = Field(default=None, max_length=5000)
    plan: Optional[str] = Field(default=None, max_length=5000)
    diagnosis_codes: Optional[str] = Field(default=None, max_length=500)
    vitals_bp: Optional[str] = Field(default=None, max_length=20)
    vitals_pulse: Optional[int] = Field(default=None, ge=0, le=300)
    vitals_temp: Optional[float] = None
    vitals_weight: Optional[float] = None
    vitals_height: Optional[float] = None


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    appointment_id: Optional[str] = None
    encounter_date: date
    record_type: Literal["office_visit", "follow_up", "initial_evaluation", "procedure", "consultation"]
    chief_complaint: str
    subjective_notes: Optional[str] = None
    objective_notes: Optional[str] = None
    assessment: Optional[str] = None
    plan: Optional[str] = None
    diagnosis_codes: Optional[str] = None
    vitals_bp: Optional[str] = None
    vitals_pulse: Optional[int] = None
    vitals_temp: Optional[float] = None
    vitals_weight: Optional[float] = None
    vitals_height: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class MedicalRecordListResponse(BaseModel):
    items: List[MedicalRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    total_providers: int
    todays_appointments: int
    pending_appointments: int
    completed_today: int
    no_shows_today: int


class TodaysAppointmentsResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int