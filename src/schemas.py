from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None


class PatientCreate(PatientBase):
    pass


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
    status: Optional[Literal["active", "inactive"]] = None
    notes: Optional[str] = None


class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_number: str
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    appointment_date: date
    appointment_time: str = Field(..., pattern=r"^([01]\d|2[0-3]):([0-5]\d)$")
    duration_minutes: int = Field(default=30, ge=15, le=120)
    appointment_type: Literal["in_person", "telemedicine"]
    reason: str = Field(..., max_length=500)
    notes: Optional[str] = None


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(default=None, pattern=r"^([01]\d|2[0-3]):([0-5]\d)$")
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=120)
    appointment_type: Optional[Literal["in_person", "telemedicine"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["scheduled", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None
    notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    patient_id: str
    patient_name: str
    appointment_date: date
    appointment_time: str
    duration_minutes: int
    appointment_type: Literal["in_person", "telemedicine"]
    reason: str
    status: Literal["scheduled", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AppointmentStatusUpdate(BaseModel):
    status: Literal["scheduled", "checked_in", "in_progress", "completed", "cancelled", "no_show"]


# Invoice Item Schemas
class InvoiceItemBase(BaseModel):
    description: str = Field(..., max_length=255)
    quantity: int = Field(..., ge=1)
    unit_price: float = Field(..., ge=0)


class InvoiceItemResponse(InvoiceItemBase):
    amount: float


class InvoiceItemCreate(BaseModel):
    description: str = Field(..., max_length=255)
    quantity: int = Field(..., ge=1)
    unit_price: float = Field(..., ge=0)


# Invoice Schemas
class InvoiceBase(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    invoice_date: date
    due_date: date
    tax_amount: float = Field(default=0, ge=0)
    discount_amount: float = Field(default=0, ge=0)
    notes: Optional[str] = None


class InvoiceCreate(InvoiceBase):
    items: List[InvoiceItemCreate] = Field(..., min_length=1)


class InvoiceUpdate(BaseModel):
    due_date: Optional[date] = None
    items: Optional[List[InvoiceItemCreate]] = Field(default=None, min_length=1)
    tax_amount: Optional[float] = Field(default=None, ge=0)
    discount_amount: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]] = None
    notes: Optional[str] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    patient_id: str
    patient_name: str
    appointment_id: Optional[str] = None
    invoice_date: date
    due_date: date
    items: List[InvoiceItemResponse]
    subtotal: float
    tax_amount: float
    discount_amount: float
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
    payment_date: date
    amount: float = Field(..., gt=0)
    payment_method: Literal["cash", "credit_card", "debit_card", "insurance", "check"]
    reference_number: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_id: str
    payment_date: date
    amount: float
    payment_method: Literal["cash", "credit_card", "debit_card", "insurance", "check"]
    reference_number: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    todays_appointments: int
    pending_appointments: int
    completed_today: int
    pending_invoices: int
    total_revenue_this_month: float
    outstanding_balance: float


class TodayAppointmentsResponse(BaseModel):
    items: List[AppointmentResponse]


class RecentPatientsResponse(BaseModel):
    items: List[PatientResponse]