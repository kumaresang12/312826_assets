from datetime import date, datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr, field_validator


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
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)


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
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str
    email: str
    address_street: Optional[str] = None
    address_city: Optional[str] = None
    address_state: Optional[str] = None
    address_zip: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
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
    phone: str = Field(..., max_length=20)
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


class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    first_name: str
    last_name: str
    specialty: str
    email: str
    phone: str
    license_number: Optional[str] = None
    npi_number: Optional[str] = None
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
    duration_minutes: int = Field(..., ge=15, le=240)
    appointment_type: Literal["consultation", "follow_up", "procedure", "annual_checkup", "urgent"]
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    provider_id: Optional[str] = None
    appointment_datetime: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=240)
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "annual_checkup", "urgent"]] = None
    status: Optional[Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    appointment_datetime: datetime
    duration_minutes: int
    appointment_type: Literal["consultation", "follow_up", "procedure", "annual_checkup", "urgent"]
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Medical Record Schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    provider_id: str
    record_type: Literal["clinical_note", "lab_result", "prescription", "imaging"]
    record_date: date
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    diagnosis_code: Optional[str] = Field(default=None, max_length=20)
    treatment_plan: Optional[str] = Field(default=None, max_length=2000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    allergies: Optional[str] = Field(default=None, max_length=500)
    vital_signs: Optional[str] = Field(default=None, max_length=500)
    lab_results: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MedicalRecordCreate(MedicalRecordBase):
    pass


class MedicalRecordUpdate(BaseModel):
    record_type: Optional[Literal["clinical_note", "lab_result", "prescription", "imaging"]] = None
    record_date: Optional[date] = None
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    diagnosis_code: Optional[str] = Field(default=None, max_length=20)
    treatment_plan: Optional[str] = Field(default=None, max_length=2000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    allergies: Optional[str] = Field(default=None, max_length=500)
    vital_signs: Optional[str] = Field(default=None, max_length=500)
    lab_results: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    record_type: Literal["clinical_note", "lab_result", "prescription", "imaging"]
    record_date: date
    chief_complaint: Optional[str] = None
    diagnosis: Optional[str] = None
    diagnosis_code: Optional[str] = None
    treatment_plan: Optional[str] = None
    medications: Optional[str] = None
    allergies: Optional[str] = None
    vital_signs: Optional[str] = None
    lab_results: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicalRecordListResponse(BaseModel):
    items: List[MedicalRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int