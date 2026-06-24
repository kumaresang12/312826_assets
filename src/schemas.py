from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientCreate(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    email: Optional[str] = Field(default=None, max_length=255)
    phone: str = Field(max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    email: Optional[str] = None
    phone: str
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    allergies: Optional[str] = None
    notes: Optional[str] = None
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
    appointment_type: Literal["consultation", "follow_up", "procedure", "telehealth"]
    scheduled_time: datetime
    duration_minutes: int = Field(ge=15, le=480)
    reason: str = Field(max_length=500)
    department: Optional[str] = Field(default=None, max_length=100)
    provider_name: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentUpdate(BaseModel):
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "telehealth"]] = None
    scheduled_time: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    reason: Optional[str] = Field(default=None, max_length=500)
    department: Optional[str] = Field(default=None, max_length=100)
    provider_name: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["scheduled", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    appointment_type: Literal["consultation", "follow_up", "procedure", "telehealth"]
    scheduled_time: datetime
    duration_minutes: int
    reason: str
    department: Optional[str] = None
    provider_name: Optional[str] = None
    notes: Optional[str] = None
    status: Literal["scheduled", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Invoice Line Item Schemas
class LineItemCreate(BaseModel):
    description: str = Field(max_length=500)
    cpt_code: Optional[str] = Field(default=None, max_length=10)
    quantity: int = Field(ge=1)
    unit_price: float = Field(ge=0)


class LineItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    description: str
    cpt_code: Optional[str] = None
    quantity: int
    unit_price: float
    total: float


# Payment Schemas
class PaymentCreate(BaseModel):
    amount: float = Field(gt=0)
    payment_method: Literal["cash", "credit_card", "debit_card", "insurance", "check", "bank_transfer"]
    reference_number: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_id: str
    amount: float
    payment_method: Literal["cash", "credit_card", "debit_card", "insurance", "check", "bank_transfer"]
    reference_number: Optional[str] = None
    notes: Optional[str] = None
    payment_date: datetime
    created_at: datetime


# Invoice Schemas
class InvoiceCreate(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    line_items: List[LineItemCreate] = Field(min_length=1)


class InvoiceUpdate(BaseModel):
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]] = None
    line_items: Optional[List[LineItemCreate]] = Field(default=None, min_length=1)


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    patient_id: str
    patient_name: Optional[str] = None
    patient_mrn: Optional[str] = None
    appointment_id: Optional[str] = None
    invoice_date: date
    due_date: date
    subtotal: float
    tax_amount: float
    total_amount: float
    amount_paid: float
    balance_due: float
    status: Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]
    notes: Optional[str] = None
    line_items: List[LineItemResponse]
    payments: List[PaymentResponse]
    created_at: datetime
    updated_at: datetime


class InvoiceListResponse(BaseModel):
    items: List[InvoiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    todays_appointments: int
    pending_appointments: int
    total_revenue: float
    outstanding_balance: float
    overdue_invoices: int
    recent_patients: List[PatientResponse]
    upcoming_appointments: List[AppointmentResponse]