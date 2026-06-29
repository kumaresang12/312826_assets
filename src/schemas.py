from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientCreate(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str = Field(..., max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    allergies: Optional[str] = None
    medical_history: Optional[str] = None
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    allergies: Optional[str] = None
    medical_history: Optional[str] = None
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    allergies: Optional[str] = None
    medical_history: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    status: Literal["active", "inactive", "deceased"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentCreate(BaseModel):
    patient_id: str
    doctor_name: str = Field(..., max_length=200)
    department: Literal["general_medicine", "cardiology", "orthopedics", "pediatrics", "dermatology", "neurology", "gynecology"]
    appointment_datetime: datetime
    duration_minutes: int = Field(default=30, ge=15, le=120)
    appointment_type: Literal["consultation", "follow_up", "procedure", "lab_work", "imaging"]
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None


class AppointmentUpdate(BaseModel):
    doctor_name: Optional[str] = Field(default=None, max_length=200)
    department: Optional[Literal["general_medicine", "cardiology", "orthopedics", "pediatrics", "dermatology", "neurology", "gynecology"]] = None
    appointment_datetime: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=120)
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "lab_work", "imaging"]] = None
    status: Optional[Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_id: str
    patient_name: str
    patient_mrn: str
    doctor_name: str
    department: Literal["general_medicine", "cardiology", "orthopedics", "pediatrics", "dermatology", "neurology", "gynecology"]
    appointment_datetime: datetime
    duration_minutes: int
    appointment_type: Literal["consultation", "follow_up", "procedure", "lab_work", "imaging"]
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]
    reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Invoice Line Item Schemas
class InvoiceLineItemCreate(BaseModel):
    description: str = Field(..., max_length=500)
    cpt_code: Optional[str] = Field(default=None, max_length=20)
    quantity: int = Field(..., ge=1)
    unit_price: float = Field(..., ge=0)


class InvoiceLineItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    description: str
    cpt_code: Optional[str] = None
    quantity: int
    unit_price: float
    total: float


# Invoice Schemas
class InvoiceCreate(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    line_items: List[InvoiceLineItemCreate] = Field(..., min_length=1)
    notes: Optional[str] = None
    due_date: date


class InvoiceUpdate(BaseModel):
    status: Optional[Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]] = None
    notes: Optional[str] = None
    due_date: Optional[date] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    invoice_number: str
    patient_id: str
    patient_name: str
    patient_mrn: str
    appointment_id: Optional[str] = None
    invoice_date: date
    due_date: date
    line_items: List[InvoiceLineItemResponse]
    subtotal: float
    tax_amount: float
    total_amount: float
    amount_paid: float
    balance_due: float
    status: Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class InvoiceListResponse(BaseModel):
    items: List[InvoiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Payment Schemas
class PaymentCreate(BaseModel):
    amount: float = Field(..., gt=0)
    payment_method: Literal["cash", "credit_card", "debit_card", "insurance", "bank_transfer"]
    reference_number: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None


# Dashboard Stats
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    todays_appointments: int
    pending_appointments: int
    total_invoices: int
    pending_invoices: int
    overdue_invoices: int
    total_revenue: float
    outstanding_balance: float