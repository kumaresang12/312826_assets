from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date

class PatientBase(BaseModel):
    name: str = Field(max_length=100)
    species: Literal["cat", "dog", "bird", "rabbit", "other"]
    breed: str = Field(max_length=100)
    date_of_birth: date
    gender: Optional[Literal["male", "female", "unknown"]] = None
    color: Optional[str] = Field(default=None, max_length=50)
    weight: Optional[float] = Field(default=None, ge=0)
    microchip_id: Optional[str] = Field(default=None, max_length=50)
    owner_name: str = Field(max_length=100)
    owner_phone: str = Field(max_length=20)
    owner_email: Optional[str] = Field(default=None, max_length=100)
    owner_address: Optional[str] = Field(default=None, max_length=200)
    emergency_contact: Optional[str] = Field(default=None, max_length=100)
    emergency_phone: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive"] = "active"
    notes: Optional[str] = Field(default=None, max_length=1000)

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    species: Optional[Literal["cat", "dog", "bird", "rabbit", "other"]] = None
    breed: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "unknown"]] = None
    color: Optional[str] = Field(default=None, max_length=50)
    weight: Optional[float] = Field(default=None, ge=0)
    microchip_id: Optional[str] = Field(default=None, max_length=50)
    owner_name: Optional[str] = Field(default=None, max_length=100)
    owner_phone: Optional[str] = Field(default=None, max_length=20)
    owner_email: Optional[str] = Field(default=None, max_length=100)
    owner_address: Optional[str] = Field(default=None, max_length=200)
    emergency_contact: Optional[str] = Field(default=None, max_length=100)
    emergency_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class DoctorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    specialization: str
    phone: Optional[str] = None
    email: Optional[str] = None
    status: Literal["active", "inactive"]

class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_date: date
    appointment_time: str = Field(pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    appointment_type: Literal["consultation", "follow_up", "surgery", "vaccination", "emergency"]
    duration_minutes: int = Field(default=30, ge=15, le=480)
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"] = "scheduled"
    notes: Optional[str] = Field(default=None, max_length=500)
    reason: Optional[str] = Field(default=None, max_length=200)

class AppointmentRequest(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    doctor_id: Optional[str] = None
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(default=None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    appointment_type: Optional[Literal["consultation", "follow_up", "surgery", "vaccination", "emergency"]] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    status: Optional[Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    reason: Optional[str] = Field(default=None, max_length=200)

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime
    patient_name: str
    doctor_name: str

class MedicalRecordBase(BaseModel):
    patient_id: str
    doctor_id: str
    record_type: Literal["examination", "surgery", "vaccination", "lab_result"]
    record_date: date
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    examination_notes: Optional[str] = Field(default=None, max_length=2000)
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    treatment: Optional[str] = Field(default=None, max_length=1000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    follow_up_required: bool = False
    follow_up_date: Optional[date] = None
    weight: Optional[float] = Field(default=None, ge=0)
    temperature: Optional[float] = Field(default=None, ge=0)
    heart_rate: Optional[int] = Field(default=None, ge=0)
    respiratory_rate: Optional[int] = Field(default=None, ge=0)

class MedicalRecordRequest(MedicalRecordBase):
    pass

class MedicalRecordUpdate(BaseModel):
    patient_id: Optional[str] = None
    doctor_id: Optional[str] = None
    record_type: Optional[Literal["examination", "surgery", "vaccination", "lab_result"]] = None
    record_date: Optional[date] = None
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    examination_notes: Optional[str] = Field(default=None, max_length=2000)
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    treatment: Optional[str] = Field(default=None, max_length=1000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    follow_up_required: Optional[bool] = None
    follow_up_date: Optional[date] = None
    weight: Optional[float] = Field(default=None, ge=0)
    temperature: Optional[float] = Field(default=None, ge=0)
    heart_rate: Optional[int] = Field(default=None, ge=0)
    respiratory_rate: Optional[int] = Field(default=None, ge=0)

class MedicalRecordResponse(MedicalRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime
    patient_name: str
    doctor_name: str