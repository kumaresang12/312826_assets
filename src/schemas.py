from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    email: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(None, max_length=200)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_number: Optional[str] = Field(None, max_length=50)
    status: Literal["active", "inactive"] = "active"

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=200)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_number: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["active", "inactive"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Doctor Schemas
class DoctorBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    email: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=20)
    specialization: str = Field(..., max_length=100)
    license_number: str = Field(..., max_length=50)
    years_of_experience: Optional[int] = Field(None, ge=0)
    consultation_fee: Optional[float] = Field(None, ge=0)
    status: Literal["active", "inactive"] = "active"

class DoctorRequest(DoctorBase):
    pass

class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    specialization: Optional[str] = Field(None, max_length=100)
    license_number: Optional[str] = Field(None, max_length=50)
    years_of_experience: Optional[int] = Field(None, ge=0)
    consultation_fee: Optional[float] = Field(None, ge=0)
    status: Optional[Literal["active", "inactive"]] = None

class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_datetime: datetime
    duration_minutes: int = Field(..., ge=15, le=180)
    appointment_type: Literal["consultation", "follow_up", "procedure", "emergency"]
    notes: Optional[str] = Field(None, max_length=500)
    status: Literal["scheduled", "completed", "cancelled", "no_show"] = "scheduled"

class AppointmentRequest(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    doctor_id: Optional[str] = None
    appointment_datetime: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=180)
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "emergency"]] = None
    notes: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["scheduled", "completed", "cancelled", "no_show"]] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    doctor_name: str
    created_at: datetime
    updated_at: datetime

# List Response Schemas
class PatientListResponse(BaseModel):
    patients: list[PatientResponse]
    total: int
    page: int
    page_size: int

class DoctorListResponse(BaseModel):
    doctors: list[DoctorResponse]
    total: int
    page: int
    page_size: int

class AppointmentListResponse(BaseModel):
    appointments: list[AppointmentResponse]
    total: int
    page: int
    page_size: int