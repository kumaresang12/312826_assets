from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: date
    gender: Optional[Literal['male', 'female', 'other', 'prefer_not_to_say']] = None
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)
    insurance_carrier: Optional[str] = Field(None, max_length=100)
    insurance_policy_number: Optional[str] = Field(None, max_length=50)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other', 'prefer_not_to_say']] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)
    insurance_carrier: Optional[str] = Field(None, max_length=100)
    insurance_policy_number: Optional[str] = Field(None, max_length=50)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    created_at: datetime
    updated_at: datetime

# Provider schemas
class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    title: str = Field(max_length=50)
    specialty: Literal['family_medicine', 'internal_medicine', 'cardiology', 'dermatology', 'orthopedics', 'pediatrics', 'psychiatry', 'radiology']
    license_number: str = Field(max_length=50)
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    status: Literal['active', 'inactive', 'on_leave']
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    patient_id: str
    provider_id: str
    appointment_date: date
    appointment_time: str = Field(pattern="^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    duration_minutes: int = Field(ge=15, le=240)
    appointment_type: Literal['routine', 'follow_up', 'urgent', 'consultation']
    reason: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)

class AppointmentRequest(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    provider_id: Optional[str] = None
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(None, pattern="^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    duration_minutes: Optional[int] = Field(None, ge=15, le=240)
    appointment_type: Optional[Literal['routine', 'follow_up', 'urgent', 'consultation']] = None
    reason: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    provider_name: str
    status: Literal['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show']
    created_at: datetime
    updated_at: datetime

# Medical Record schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    provider_id: str
    visit_date: date
    visit_type: Literal['routine', 'follow_up', 'urgent', 'emergency']
    chief_complaint: Optional[str] = Field(None, max_length=500)
    history_present_illness: Optional[str] = Field(None, max_length=2000)
    physical_examination: Optional[str] = Field(None, max_length=2000)
    assessment: Optional[str] = Field(None, max_length=1000)
    plan: Optional[str] = Field(None, max_length=1000)
    vital_signs: Optional[dict[str, Any]] = None
    medications: Optional[List[str]] = None
    allergies: Optional[List[str]] = None
    diagnosis_codes: Optional[List[str]] = None

class MedicalRecordRequest(MedicalRecordBase):
    pass

class MedicalRecordUpdate(BaseModel):
    visit_date: Optional[date] = None
    visit_type: Optional[Literal['routine', 'follow_up', 'urgent', 'emergency']] = None
    chief_complaint: Optional[str] = Field(None, max_length=500)
    history_present_illness: Optional[str] = Field(None, max_length=2000)
    physical_examination: Optional[str] = Field(None, max_length=2000)
    assessment: Optional[str] = Field(None, max_length=1000)
    plan: Optional[str] = Field(None, max_length=1000)
    vital_signs: Optional[dict[str, Any]] = None
    medications: Optional[List[str]] = None
    allergies: Optional[List[str]] = None
    diagnosis_codes: Optional[List[str]] = None

class MedicalRecordResponse(MedicalRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    provider_name: str
    created_at: datetime
    updated_at: datetime