from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

class PaginationMeta(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal['male', 'female', 'other']
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_number: Optional[str] = Field(None, max_length=50)

class PatientCreateRequest(PatientBase):
    model_config = ConfigDict(from_attributes=True)

class PatientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_number: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal['active', 'inactive']] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_number: str
    status: Literal['active', 'inactive']
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    patient_id: str
    clinician_id: str
    appointment_date: date
    appointment_time: str = Field(pattern=r"^[0-2][0-9]:[0-5][0-9]$")
    duration_minutes: int = Field(default=30, ge=15, le=180)
    reason: str = Field(max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)

class AppointmentCreateRequest(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)

class AppointmentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(None, pattern=r"^[0-2][0-9]:[0-5][0-9]$")
    duration_minutes: Optional[int] = Field(None, ge=15, le=180)
    reason: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal['scheduled', 'in_progress', 'completed', 'cancelled']] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    patient_name: str
    clinician_name: str
    status: Literal['scheduled', 'in_progress', 'completed', 'cancelled']
    created_at: datetime
    updated_at: datetime

# Clinician schemas
class ClinicianBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    specialization: str = Field(max_length=100)
    license_number: str = Field(max_length=50)
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)

class ClinicianCreateRequest(ClinicianBase):
    model_config = ConfigDict(from_attributes=True)

class ClinicianUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    specialization: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    status: Optional[Literal['active', 'inactive']] = None

class ClinicianResponse(ClinicianBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    status: Literal['active', 'inactive']
    created_at: datetime
    updated_at: datetime

# Medical Record schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    clinician_id: Optional[str] = None
    record_type: Literal['allergy', 'medication', 'lab_result', 'clinical_note']
    title: str = Field(max_length=200)
    content: str = Field(max_length=5000)
    severity: Optional[Literal['low', 'moderate', 'high', 'critical']] = None
    date_recorded: date

class MedicalRecordCreateRequest(MedicalRecordBase):
    model_config = ConfigDict(from_attributes=True)

class MedicalRecordUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    content: Optional[str] = Field(None, max_length=5000)
    severity: Optional[Literal['low', 'moderate', 'high', 'critical']] = None
    date_recorded: Optional[date] = None

class MedicalRecordResponse(MedicalRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    clinician_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Dashboard stats schema
class DashboardStatsResponse(BaseModel):
    total_patients: int = Field(ge=0)
    active_patients: int = Field(ge=0)
    total_appointments: int = Field(ge=0)
    todays_appointments: int = Field(ge=0)
    completed_appointments: int = Field(ge=0)
    cancelled_appointments: int = Field(ge=0)
    total_clinicians: int = Field(ge=0)
    active_clinicians: int = Field(ge=0)