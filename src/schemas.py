from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal
from datetime import datetime, date
from email_validator import validate_email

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
    gender: Optional[Literal['male', 'female', 'other', 'prefer_not_to_say']] = None
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_number: Optional[str] = Field(default=None, max_length=50)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    medical_history: Optional[str] = Field(default=None, max_length=2000)
    status: Literal['active', 'inactive', 'deceased'] = 'active'

    @field_validator('email')
    @classmethod
    def validate_email_format(cls, v):
        validate_email(v)
        return v

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other', 'prefer_not_to_say']] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_number: Optional[str] = Field(default=None, max_length=50)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    medical_history: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal['active', 'inactive', 'deceased']] = None

    @field_validator('email')
    @classmethod
    def validate_email_format(cls, v):
        if v is not None:
            validate_email(v)
        return v

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    patient_id: str
    appointment_datetime: datetime
    appointment_type: Literal['consultation', 'follow_up', 'procedure', 'lab_test', 'imaging', 'emergency']
    provider_name: str = Field(max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Literal['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'] = 'scheduled'

class AppointmentRequest(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    appointment_datetime: Optional[datetime] = None
    appointment_type: Optional[Literal['consultation', 'follow_up', 'procedure', 'lab_test', 'imaging', 'emergency']] = None
    provider_name: Optional[str] = Field(default=None, max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show']] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    created_at: datetime
    updated_at: datetime

# Medical Record schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    record_type: Literal['consultation', 'diagnosis', 'procedure', 'lab_result', 'imaging']
    record_date: date
    provider_name: Optional[str] = Field(default=None, max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)
    description: str = Field(max_length=2000)
    diagnosis_codes: Optional[str] = Field(default=None, max_length=200)
    procedure_codes: Optional[str] = Field(default=None, max_length=200)
    medications: Optional[str] = Field(default=None, max_length=1000)
    lab_values: Optional[str] = Field(default=None, max_length=1000)
    imaging_results: Optional[str] = Field(default=None, max_length=1000)
    follow_up_required: bool = False
    follow_up_date: Optional[date] = None

class MedicalRecordRequest(MedicalRecordBase):
    pass

class MedicalRecordUpdate(BaseModel):
    patient_id: Optional[str] = None
    record_type: Optional[Literal['consultation', 'diagnosis', 'procedure', 'lab_result', 'imaging']] = None
    record_date: Optional[date] = None
    provider_name: Optional[str] = Field(default=None, max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=2000)
    diagnosis_codes: Optional[str] = Field(default=None, max_length=200)
    procedure_codes: Optional[str] = Field(default=None, max_length=200)
    medications: Optional[str] = Field(default=None, max_length=1000)
    lab_values: Optional[str] = Field(default=None, max_length=1000)
    imaging_results: Optional[str] = Field(default=None, max_length=1000)
    follow_up_required: Optional[bool] = None
    follow_up_date: Optional[date] = None

class MedicalRecordResponse(MedicalRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    created_at: datetime
    updated_at: datetime