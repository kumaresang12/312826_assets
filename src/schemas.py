from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    allergies: Optional[str] = None
    status: Literal["active", "inactive", "deceased"] = "active"

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    allergies: Optional[str] = None
    status: Optional[Literal["active", "inactive", "deceased"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str = Field(max_length=20)
    created_at: datetime
    updated_at: datetime

class AppointmentBase(BaseModel):
    patient_id: str
    provider_id: str
    appointment_date: date
    appointment_time: str = Field(pattern="^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    appointment_type: Literal["consultation", "follow_up", "procedure", "emergency"]
    duration_minutes: int = Field(30, ge=15, le=480)
    notes: Optional[str] = None
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"] = "scheduled"

class AppointmentCreate(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(None, pattern="^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "emergency"]] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=480)
    notes: Optional[str] = None
    status: Optional[Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: Optional[str] = None
    provider_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class MedicalRecordBase(BaseModel):
    patient_id: str
    record_type: Literal["soap_note", "vital_signs", "lab_result", "medication", "procedure"]
    content: dict[str, Any]
    notes: Optional[str] = None
    provider_id: Optional[str] = None

class MedicalRecordCreate(MedicalRecordBase):
    pass

class MedicalRecordUpdate(BaseModel):
    content: Optional[dict[str, Any]] = None
    notes: Optional[str] = None

class MedicalRecordResponse(MedicalRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: Optional[str] = None
    provider_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    specialty: str = Field(max_length=100)
    license_number: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime