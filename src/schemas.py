from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict] = None

class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_count: int
    total_pages: int

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal['male', 'female', 'other']
    phone: str = Field(..., max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    insurance_number: Optional[str] = Field(None, max_length=50)

class CreatePatientRequest(PatientBase):
    pass

class UpdatePatientRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other']] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    insurance_number: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal['active', 'inactive']] = None

class Patient(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_number: str
    status: Literal['active', 'inactive']
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    patient_id: str
    appointment_date: datetime
    duration_minutes: int = Field(..., ge=15, le=240)
    purpose: Optional[str] = Field(None, max_length=500)
    doctor_name: str = Field(..., max_length=100)
    notes: Optional[str] = Field(None, max_length=1000)

class CreateAppointmentRequest(AppointmentBase):
    pass

class UpdateAppointmentRequest(BaseModel):
    appointment_date: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=240)
    purpose: Optional[str] = Field(None, max_length=500)
    doctor_name: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal['scheduled', 'completed', 'cancelled', 'no-show']] = None
    notes: Optional[str] = Field(None, max_length=1000)

class Appointment(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    status: Literal['scheduled', 'completed', 'cancelled', 'no-show']
    created_at: datetime
    updated_at: datetime

# Invoice schemas
class InvoiceBase(BaseModel):
    patient_id: str
    due_date: date
    description: str = Field(..., max_length=500)
    subtotal: Decimal = Field(..., ge=0)
    tax_amount: Decimal = Field(..., ge=0)
    insurance_coverage: Optional[Decimal] = Field(default=0, ge=0)

class CreateInvoiceRequest(InvoiceBase):
    pass

class UpdateInvoiceRequest(BaseModel):
    due_date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=500)
    subtotal: Optional[Decimal] = Field(None, ge=0)
    tax_amount: Optional[Decimal] = Field(None, ge=0)
    insurance_coverage: Optional[Decimal] = Field(None, ge=0)
    status: Optional[Literal['draft', 'sent', 'paid', 'overdue', 'cancelled']] = None

class Invoice(InvoiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    patient_name: str
    issue_date: date
    total_amount: Decimal
    patient_balance: Decimal
    status: Literal['draft', 'sent', 'paid', 'overdue', 'cancelled']
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

# Medication schemas
class MedicationBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal['antibiotics', 'analgesics', 'cardiovascular', 'diabetes', 'other']
    unit_price: Decimal = Field(..., ge=0)
    stock_quantity: int = Field(..., ge=0)
    min_stock_level: int = Field(..., ge=0)
    expiry_date: date
    manufacturer: Optional[str] = Field(None, max_length=200)

class CreateMedicationRequest(MedicationBase):
    pass

class UpdateMedicationRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal['antibiotics', 'analgesics', 'cardiovascular', 'diabetes', 'other']] = None
    unit_price: Optional[Decimal] = Field(None, ge=0)
    stock_quantity: Optional[int] = Field(None, ge=0)
    min_stock_level: Optional[int] = Field(None, ge=0)
    expiry_date: Optional[date] = None
    manufacturer: Optional[str] = Field(None, max_length=200)

class Medication(MedicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_low_stock: bool
    created_at: datetime
    updated_at: datetime

# Response wrappers
class PatientsResponse(BaseModel):
    data: list[Patient]
    pagination: PaginationMeta

class AppointmentsResponse(BaseModel):
    data: list[Appointment]
    pagination: PaginationMeta

class InvoicesResponse(BaseModel):
    data: list[Invoice]
    pagination: PaginationMeta

class MedicationsResponse(BaseModel):
    data: list[Medication]
    pagination: PaginationMeta