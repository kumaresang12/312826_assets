from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other", "unknown"]
    email: Optional[str] = Field(default=None, max_length=255)
    phone: str = Field(..., max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=255)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    insurance_group_number: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "unknown"]] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=255)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    insurance_group_number: Optional[str] = Field(default=None, max_length=100)
    insurance_status: Optional[Literal["verified", "pending", "expired", "none"]] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other", "unknown"]
    email: Optional[str] = None
    phone: str
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    insurance_group_number: Optional[str] = None
    insurance_status: Literal["verified", "pending", "expired", "none"]
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    status: Literal["active", "inactive", "deceased"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Provider Schemas
class ProviderCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    npi: str = Field(..., max_length=10)
    specialty: str = Field(..., max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: Optional[str] = Field(default=None, max_length=100)


class ProviderUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    specialty: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "on_leave"]] = None


class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    npi: str
    specialty: str
    email: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    status: Literal["active", "inactive", "on_leave"]
    created_at: datetime
    updated_at: datetime


class ProviderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProviderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    provider_id: str
    scheduled_at: datetime
    duration_minutes: int = Field(..., ge=15, le=240)
    appointment_type: Literal["in_person", "telehealth", "follow_up", "new_patient"]
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=240)
    appointment_type: Optional[Literal["in_person", "telehealth", "follow_up", "new_patient"]] = None
    status: Optional[Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int
    appointment_type: Literal["in_person", "telehealth", "follow_up", "new_patient"]
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    reason: Optional[str] = None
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


# Medical Record Schemas
class MedicalRecordCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    provider_id: str
    record_type: Literal["observation", "condition", "medication", "procedure", "lab_result", "clinical_note"]
    title: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    recorded_at: Optional[datetime] = None
    icd_code: Optional[str] = Field(default=None, max_length=20)
    cpt_code: Optional[str] = Field(default=None, max_length=20)
    value: Optional[str] = Field(default=None, max_length=255)
    unit: Optional[str] = Field(default=None, max_length=50)


class MedicalRecordUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    icd_code: Optional[str] = Field(default=None, max_length=20)
    cpt_code: Optional[str] = Field(default=None, max_length=20)
    value: Optional[str] = Field(default=None, max_length=255)
    unit: Optional[str] = Field(default=None, max_length=50)


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    record_type: Literal["observation", "condition", "medication", "procedure", "lab_result", "clinical_note"]
    title: str
    description: Optional[str] = None
    recorded_at: datetime
    icd_code: Optional[str] = None
    cpt_code: Optional[str] = None
    value: Optional[str] = None
    unit: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicalRecordListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicalRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_patients: int
    active_patients: int
    total_providers: int
    active_providers: int
    today_appointments: int
    pending_appointments: int
    completed_today: int
    no_shows_today: int


class TodayAppointmentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AppointmentResponse]