from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other", "prefer_not_to_say"]
    email: Optional[str] = Field(default=None, max_length=255)
    phone: str = Field(max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    insurance_status: Optional[Literal["verified", "pending", "expired", "none"]] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive", "deceased"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other", "prefer_not_to_say"]
    email: Optional[str] = None
    phone: str
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    insurance_status: Literal["verified", "pending", "expired", "none"]
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    status: Literal["active", "inactive", "deceased"]
    created_at: datetime
    updated_at: datetime


# Provider Schemas
class ProviderBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    npi: str = Field(max_length=10)
    specialty: str = Field(max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    license_state: Optional[str] = Field(default=None, max_length=2)


class ProviderCreate(ProviderBase):
    pass


class ProviderUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    specialty: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    license_state: Optional[str] = Field(default=None, max_length=2)
    status: Optional[Literal["active", "inactive", "on_leave"]] = None


class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    npi: str
    specialty: str
    email: Optional[str] = None
    phone: Optional[str] = None
    license_number: Optional[str] = None
    license_state: Optional[str] = None
    status: Literal["active", "inactive", "on_leave"]
    created_at: datetime
    updated_at: datetime


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    provider_id: str
    scheduled_at: datetime
    duration_minutes: int = Field(ge=15, le=480)
    appointment_type: Literal["in_person", "telehealth"]
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    appointment_type: Optional[Literal["in_person", "telehealth"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentStatusUpdate(BaseModel):
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    cancellation_reason: Optional[str] = Field(default=None, max_length=500)


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int
    appointment_type: Literal["in_person", "telehealth"]
    status: Literal["scheduled", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    reason: Optional[str] = None
    notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Medical Record Schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    provider_id: str
    appointment_id: Optional[str] = None
    record_type: Literal["clinical_note", "lab_result", "prescription", "diagnosis"]
    record_date: date
    title: str = Field(max_length=255)
    content: Optional[str] = None
    diagnosis_codes: Optional[str] = Field(default=None, max_length=500)
    medications: Optional[str] = Field(default=None, max_length=1000)


class MedicalRecordCreate(MedicalRecordBase):
    pass


class MedicalRecordUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    content: Optional[str] = None
    diagnosis_codes: Optional[str] = Field(default=None, max_length=500)
    medications: Optional[str] = Field(default=None, max_length=1000)


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    provider_id: str
    provider_name: Optional[str] = None
    appointment_id: Optional[str] = None
    record_type: Literal["clinical_note", "lab_result", "prescription", "diagnosis"]
    record_date: date
    title: str
    content: Optional[str] = None
    diagnosis_codes: Optional[str] = None
    medications: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Invoice Schemas
class InvoiceLineItemCreate(BaseModel):
    description: str = Field(max_length=255)
    cpt_code: Optional[str] = Field(default=None, max_length=10)
    quantity: int = Field(ge=1)
    unit_price: float = Field(ge=0)


class InvoiceLineItemResponse(BaseModel):
    description: str
    cpt_code: Optional[str] = None
    quantity: int
    unit_price: float
    total: float


class InvoiceCreate(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    invoice_date: date
    due_date: date
    line_items: List[InvoiceLineItemCreate]
    notes: Optional[str] = Field(default=None, max_length=1000)


class InvoiceUpdate(BaseModel):
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["draft", "pending", "paid", "partially_paid", "overdue", "cancelled"]] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    invoice_number: str
    patient_id: str
    patient_name: Optional[str] = None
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


class PaymentCreate(BaseModel):
    amount: float = Field(ge=0.01)
    payment_method: Literal["cash", "credit_card", "debit_card", "insurance", "check"]
    reference_number: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


# Pagination Schemas
class PaginatedPatients(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedProviders(BaseModel):
    items: List[ProviderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAppointments(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMedicalRecords(BaseModel):
    items: List[MedicalRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedInvoices(BaseModel):
    items: List[InvoiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    total_providers: int
    appointments_today: int
    appointments_this_week: int
    pending_invoices: int
    overdue_invoices: int
    total_revenue_this_month: float