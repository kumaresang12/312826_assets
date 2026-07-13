from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class DoctorBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    specialization: str = Field(max_length=100)
    years_experience: Optional[int] = Field(default=None, ge=0)
    consultation_fee: Optional[Decimal] = Field(default=None, ge=0)
    status: Literal['active', 'inactive', 'on_leave'] = 'active'

class DoctorCreate(DoctorBase):
    license_number: str = Field(max_length=50)

class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    specialization: Optional[str] = Field(default=None, max_length=100)
    years_experience: Optional[int] = Field(default=None, ge=0)
    consultation_fee: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[Literal['active', 'inactive', 'on_leave']] = None

class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    license_number: str = Field(max_length=50)
    created_at: datetime
    updated_at: datetime

class AppointmentBase(BaseModel):
    patient_name: str = Field(max_length=200)
    patient_phone: str = Field(max_length=20)
    patient_email: Optional[str] = Field(default=None, max_length=255)
    appointment_date: date
    appointment_time: str = Field(pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Literal['scheduled', 'completed', 'cancelled', 'no_show'] = 'scheduled'

class AppointmentCreate(AppointmentBase):
    doctor_id: str

class AppointmentUpdate(BaseModel):
    patient_name: Optional[str] = Field(default=None, max_length=200)
    patient_phone: Optional[str] = Field(default=None, max_length=20)
    patient_email: Optional[str] = Field(default=None, max_length=255)
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(default=None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['scheduled', 'completed', 'cancelled', 'no_show']] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    doctor_id: str
    doctor_name: str
    doctor_specialization: str
    created_at: datetime
    updated_at: datetime

class BillBase(BaseModel):
    patient_name: str = Field(max_length=200)
    patient_phone: Optional[str] = Field(default=None, max_length=20)
    consultation_fee: Decimal = Field(ge=0)
    additional_charges: Decimal = Field(default=Decimal('0'), ge=0)
    discount: Decimal = Field(default=Decimal('0'), ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)
    status: Literal['pending', 'paid', 'overdue', 'cancelled'] = 'pending'

class BillCreate(BillBase):
    appointment_id: str

class BillUpdate(BaseModel):
    patient_name: Optional[str] = Field(default=None, max_length=200)
    patient_phone: Optional[str] = Field(default=None, max_length=20)
    consultation_fee: Optional[Decimal] = Field(default=None, ge=0)
    additional_charges: Optional[Decimal] = Field(default=None, ge=0)
    discount: Optional[Decimal] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['pending', 'paid', 'overdue', 'cancelled']] = None

class BillResponse(BillBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bill_number: str
    appointment_id: str
    appointment_number: str
    total_amount: Decimal
    paid_amount: Decimal
    balance_amount: Decimal
    due_date: date
    paid_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

class PaymentCreate(BaseModel):
    amount: Decimal = Field(ge=0.01)
    payment_method: Literal['cash', 'card', 'bank_transfer', 'insurance']
    reference_number: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)