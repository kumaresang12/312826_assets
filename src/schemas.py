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
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_number: Optional[str] = Field(default=None, max_length=50)
    status: Literal["active", "inactive", "deceased"] = "active"

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_number: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["active", "inactive", "deceased"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_datetime: datetime
    duration_minutes: int = Field(ge=15, le=480)
    appointment_type: Literal["consultation", "follow_up", "procedure", "surgery", "emergency"]
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"] = "scheduled"

class AppointmentRequest(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    doctor_id: Optional[str] = None
    appointment_datetime: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "surgery", "emergency"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    doctor_name: str
    created_at: datetime
    updated_at: datetime

# Invoice schemas
class InvoiceBase(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    description: str = Field(max_length=500)
    amount: Decimal = Field(ge=0)
    due_date: date
    status: Literal["draft", "sent", "paid", "overdue", "cancelled"] = "draft"
    notes: Optional[str] = Field(default=None, max_length=1000)

class InvoiceRequest(InvoiceBase):
    pass

class InvoiceUpdate(BaseModel):
    appointment_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=500)
    amount: Optional[Decimal] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    status: Optional[Literal["draft", "sent", "paid", "overdue", "cancelled"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

class InvoiceResponse(InvoiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    paid_date: Optional[date] = None
    patient_name: str
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

# Medication schemas
class MedicationBase(BaseModel):
    name: str = Field(max_length=200)
    category: Literal["antibiotic", "painkiller", "vitamin", "vaccine", "other"]
    manufacturer: str = Field(max_length=100)
    dosage: str = Field(max_length=50)
    unit_price: Decimal = Field(ge=0)
    current_stock: int = Field(ge=0)
    minimum_stock: int = Field(ge=0)
    expiry_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=500)

class MedicationRequest(MedicationBase):
    pass

class MedicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    category: Optional[Literal["antibiotic", "painkiller", "vitamin", "vaccine", "other"]] = None
    manufacturer: Optional[str] = Field(default=None, max_length=100)
    dosage: Optional[str] = Field(default=None, max_length=50)
    unit_price: Optional[Decimal] = Field(default=None, ge=0)
    current_stock: Optional[int] = Field(default=None, ge=0)
    minimum_stock: Optional[int] = Field(default=None, ge=0)
    expiry_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=500)

class MedicationResponse(MedicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_low_stock: bool
    is_expired: bool
    created_at: datetime
    updated_at: datetime

# User schemas
class UserBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Literal["admin", "doctor", "nurse", "pharmacy", "inventory", "billing"]
    department: Optional[str] = Field(default=None, max_length=100)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Literal["active", "inactive", "suspended"] = "active"

class UserRequest(UserBase):
    pass

class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Optional[Literal["admin", "doctor", "nurse", "pharmacy", "inventory", "billing"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["active", "inactive", "suspended"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime