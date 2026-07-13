from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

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
    gender: Literal["male", "female", "other"]
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_number: Optional[str] = Field(None, max_length=50)

class PatientCreate(PatientBase):
    status: Literal["active", "inactive"] = "active"

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_number: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["active", "inactive"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str = Field(max_length=20)
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime

# Doctor schemas
class DoctorBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    npi: str = Field(max_length=10)
    department: Literal["cardiology", "orthopedics", "general_medicine", "neurology", "pediatrics"]
    specialization: str = Field(max_length=200)
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    office_address: Optional[str] = Field(None, max_length=500)

class DoctorCreate(DoctorBase):
    pass

class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    department: Optional[Literal["cardiology", "orthopedics", "general_medicine", "neurology", "pediatrics"]] = None
    specialization: Optional[str] = Field(None, max_length=200)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    office_address: Optional[str] = Field(None, max_length=500)

class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_date: date
    appointment_time: str = Field(pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    consultation_type: Literal["general", "follow_up", "emergency", "telehealth"]
    reason: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)

class AppointmentCreate(AppointmentBase):
    duration_minutes: int = Field(default=30, ge=15, le=180)
    status: Literal["scheduled", "confirmed", "checked_in", "completed", "cancelled"] = "scheduled"

class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    doctor_id: Optional[str] = None
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    consultation_type: Optional[Literal["general", "follow_up", "emergency", "telehealth"]] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=180)
    reason: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["scheduled", "confirmed", "checked_in", "completed", "cancelled"]] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str = Field(max_length=20)
    duration_minutes: int
    status: Literal["scheduled", "confirmed", "checked_in", "completed", "cancelled"]
    patient_name: str
    doctor_name: str
    created_at: datetime
    updated_at: datetime

# Bill schemas
class BillBase(BaseModel):
    patient_id: str
    appointment_id: str
    service_description: str = Field(max_length=500)
    amount: Decimal = Field(ge=0)
    due_date: date
    notes: Optional[str] = Field(None, max_length=1000)

class BillCreate(BillBase):
    insurance_amount: Decimal = Field(default=Decimal("0"), ge=0)
    patient_amount: Decimal = Field(default=Decimal("0"), ge=0)
    status: Literal["pending", "paid", "overdue", "cancelled"] = "pending"

class BillUpdate(BaseModel):
    patient_id: Optional[str] = None
    appointment_id: Optional[str] = None
    service_description: Optional[str] = Field(None, max_length=500)
    amount: Optional[Decimal] = Field(None, ge=0)
    insurance_amount: Optional[Decimal] = Field(None, ge=0)
    patient_amount: Optional[Decimal] = Field(None, ge=0)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["pending", "paid", "overdue", "cancelled"]] = None

class BillResponse(BillBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bill_number: str = Field(max_length=20)
    insurance_amount: Decimal
    patient_amount: Decimal
    status: Literal["pending", "paid", "overdue", "cancelled"]
    patient_name: str
    is_overdue: bool
    created_at: datetime
    updated_at: datetime