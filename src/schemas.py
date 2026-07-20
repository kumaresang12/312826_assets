from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date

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
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    status: Literal['active', 'inactive', 'discharged'] = 'active'

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other']] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_history: Optional[str] = None
    allergies: Optional[str] = None
    status: Optional[Literal['active', 'inactive', 'discharged']] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_name: str = Field(max_length=200)
    appointment_date: date
    appointment_time: str = Field(pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    type: Literal['consultation', 'follow_up', 'emergency', 'surgery', 'checkup']
    notes: Optional[str] = None
    status: Literal['scheduled', 'completed', 'cancelled', 'no_show'] = 'scheduled'

class AppointmentCreate(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    doctor_name: Optional[str] = Field(default=None, max_length=200)
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(default=None, pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    type: Optional[Literal['consultation', 'follow_up', 'emergency', 'surgery', 'checkup']] = None
    notes: Optional[str] = None
    status: Optional[Literal['scheduled', 'completed', 'cancelled', 'no_show']] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Bill schemas
class BillBase(BaseModel):
    patient_id: str
    amount: float = Field(ge=0)
    description: str = Field(max_length=500)
    service_date: Optional[date] = None
    due_date: Optional[date] = None
    status: Literal['pending', 'paid', 'overdue', 'cancelled'] = 'pending'

class BillCreate(BillBase):
    pass

class BillUpdate(BaseModel):
    patient_id: Optional[str] = None
    amount: Optional[float] = Field(default=None, ge=0)
    description: Optional[str] = Field(default=None, max_length=500)
    service_date: Optional[date] = None
    due_date: Optional[date] = None
    status: Optional[Literal['pending', 'paid', 'overdue', 'cancelled']] = None

class BillResponse(BillBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bill_number: str
    created_at: datetime
    updated_at: datetime

# Medication schemas
class MedicationBase(BaseModel):
    name: str = Field(max_length=200)
    category: Literal['antibiotics', 'painkillers', 'vitamins', 'cardiac', 'diabetes', 'other']
    description: Optional[str] = None
    unit_price: float = Field(ge=0)
    stock_quantity: int = Field(ge=0)
    manufacturer: Optional[str] = Field(default=None, max_length=200)
    expiry_date: Optional[date] = None

class MedicationCreate(MedicationBase):
    pass

class MedicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    category: Optional[Literal['antibiotics', 'painkillers', 'vitamins', 'cardiac', 'diabetes', 'other']] = None
    description: Optional[str] = None
    unit_price: Optional[float] = Field(default=None, ge=0)
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    manufacturer: Optional[str] = Field(default=None, max_length=200)
    expiry_date: Optional[date] = None

class MedicationResponse(MedicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime