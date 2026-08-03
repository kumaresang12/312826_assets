from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Auth schemas
class LoginRequest(BaseModel):
    email: str = Field(..., description="User email")
    password: str = Field(..., description="User password")

class LoginResponse(BaseModel):
    user: dict[str, Any]
    access_token: str
    role: Literal["PATIENT", "DOCTOR", "ADMIN"]

# User schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    role: Literal["PATIENT", "DOCTOR", "ADMIN"]
    is_active: bool = True

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Patient schemas
class PatientBase(BaseModel):
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)

class PatientCreate(PatientBase):
    pass

class PatientUpdateRequest(BaseModel):
    phone: Optional[str] = Field(None, max_length=20)
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    first_name: str
    last_name: str
    email: str
    created_at: datetime
    updated_at: datetime

# Doctor schemas
class DoctorBase(BaseModel):
    specialization: str = Field(..., max_length=100)
    license_number: str = Field(..., max_length=50)
    phone: str = Field(..., max_length=20)
    office_address: Optional[str] = None
    bio: Optional[str] = None
    availability_status: Literal["AVAILABLE", "UNAVAILABLE", "BUSY"] = "AVAILABLE"

class DoctorCreate(DoctorBase):
    pass

class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    first_name: str
    last_name: str
    email: str
    created_at: datetime
    updated_at: datetime

class DoctorListResponse(BaseModel):
    data: List[DoctorResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

# Availability slot schemas
class AvailabilitySlotBase(BaseModel):
    date: date
    start_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    is_available: bool = True
    slot_type: Literal["REGULAR", "EMERGENCY", "BLOCKED"] = "REGULAR"

class AvailabilitySlotCreateRequest(BaseModel):
    date: date
    start_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    slot_type: Literal["REGULAR", "EMERGENCY", "BLOCKED"] = "REGULAR"

class AvailabilitySlotUpdateRequest(BaseModel):
    start_time: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    is_available: Optional[bool] = None
    slot_type: Optional[Literal["REGULAR", "EMERGENCY", "BLOCKED"]] = None

class AvailabilitySlotResponse(AvailabilitySlotBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    doctor_id: str
    created_at: datetime
    updated_at: datetime

class AvailabilitySlotListResponse(BaseModel):
    data: List[AvailabilitySlotResponse]
    total: int = Field(..., ge=0)

# Appointment schemas
class AppointmentBase(BaseModel):
    appointment_date: date
    start_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    status: Literal["PENDING_APPROVAL", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]
    appointment_type: Literal["CONSULTATION", "CHECKUP", "FOLLOW_UP", "PROCEDURE"] = "CONSULTATION"
    notes: Optional[str] = None
    rejection_reason: Optional[str] = None

class AppointmentCreateRequest(BaseModel):
    doctor_id: str
    appointment_date: date
    start_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    appointment_type: Literal["CONSULTATION", "CHECKUP", "FOLLOW_UP", "PROCEDURE"] = "CONSULTATION"
    notes: Optional[str] = Field(None, max_length=1000)

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    doctor_id: str
    patient: Optional[PatientResponse] = None
    doctor: Optional[DoctorResponse] = None
    created_at: datetime
    updated_at: datetime

class AppointmentListResponse(BaseModel):
    data: List[AppointmentResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

# Admin schemas
class UserListResponse(BaseModel):
    data: List[dict[str, Any]]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

class AuditLogListResponse(BaseModel):
    data: List[dict[str, Any]]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

class RejectAppointmentRequest(BaseModel):
    reason: Optional[str] = Field(None, max_length=500)

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None