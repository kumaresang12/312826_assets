from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    address: Optional[str] = Field(default=None, max_length=500)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    address: Optional[str] = None
    blood_type: Optional[str] = None
    allergies: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    status: Literal["active", "inactive", "suspended"]
    no_show_count: int
    created_at: datetime
    updated_at: datetime


# Doctor Schemas
class DoctorBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    specialization: str = Field(..., max_length=200)
    license_number: str = Field(..., max_length=50)
    qualifications: Optional[str] = Field(default=None, max_length=1000)
    consultation_fee: Optional[float] = Field(default=0.0, ge=0)
    working_hours_start: Optional[str] = Field(default="09:00")
    working_hours_end: Optional[str] = Field(default="17:00")
    working_days: Optional[List[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]]] = None


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    specialization: Optional[str] = Field(default=None, max_length=200)
    qualifications: Optional[str] = Field(default=None, max_length=1000)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    working_hours_start: Optional[str] = None
    working_hours_end: Optional[str] = None
    working_days: Optional[List[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]]] = None
    status: Optional[Literal["active", "inactive", "on_leave"]] = None


class DoctorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    specialization: str
    license_number: str
    qualifications: Optional[str] = None
    consultation_fee: float
    working_hours_start: str
    working_hours_end: str
    working_days: List[str]
    rating: float
    total_reviews: int
    status: Literal["active", "inactive", "on_leave"]
    created_at: datetime
    updated_at: datetime


class DoctorAvailabilitySlot(BaseModel):
    start_time: str
    end_time: str
    available: bool


class DoctorAvailabilityResponse(BaseModel):
    doctor_id: str
    date: date
    slots: List[DoctorAvailabilitySlot]


# Appointment Schemas
class AppointmentCreate(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_datetime: datetime
    appointment_type: Literal["in_person", "telehealth", "home_visit"]
    duration_minutes: Optional[int] = Field(default=30, ge=15, le=120)
    reason_for_visit: Optional[str] = Field(default=None, max_length=1000)
    symptoms: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentUpdate(BaseModel):
    appointment_datetime: Optional[datetime] = None
    appointment_type: Optional[Literal["in_person", "telehealth", "home_visit"]] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=120)
    reason_for_visit: Optional[str] = Field(default=None, max_length=1000)
    symptoms: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    doctor_specialization: str
    appointment_datetime: datetime
    appointment_type: Literal["in_person", "telehealth", "home_visit"]
    duration_minutes: int
    reason_for_visit: Optional[str] = None
    symptoms: Optional[str] = None
    notes: Optional[str] = None
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    cancellation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Invoice Item Schemas
class InvoiceItemCreate(BaseModel):
    description: str = Field(..., max_length=500)
    quantity: int = Field(..., ge=1)
    unit_price: float = Field(..., ge=0)


class InvoiceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    description: str
    quantity: int
    unit_price: float
    total_price: float


# Invoice Schemas
class InvoiceCreate(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    items: List[InvoiceItemCreate] = Field(..., min_length=1)


class InvoiceUpdate(BaseModel):
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    patient_id: str
    patient_name: str
    appointment_id: Optional[str] = None
    due_date: date
    subtotal: float
    tax_amount: float
    total_amount: float
    paid_amount: float
    balance_due: float
    status: Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]
    notes: Optional[str] = None
    items: List[InvoiceItemResponse]
    created_at: datetime
    updated_at: datetime


# Payment Schemas
class PaymentCreate(BaseModel):
    amount: float = Field(..., gt=0)
    payment_method: Literal["credit_card", "debit_card", "bank_transfer", "cash", "insurance"]
    transaction_reference: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_id: str
    amount: float
    payment_method: Literal["credit_card", "debit_card", "bank_transfer", "cash", "insurance"]
    transaction_reference: Optional[str] = None
    status: Literal["pending", "completed", "failed", "refunded"]
    notes: Optional[str] = None
    created_at: datetime


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_patients: int
    total_doctors: int
    appointments_today: int
    appointments_this_week: int
    pending_invoices: int
    revenue_this_month: float
    no_show_rate: float
    recent_appointments: List[AppointmentResponse]


# Paginated Responses
class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


class DoctorListResponse(BaseModel):
    items: List[DoctorResponse]
    total: int
    page: int
    page_size: int


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int


class InvoiceListResponse(BaseModel):
    items: List[InvoiceResponse]
    total: int
    page: int
    page_size: int