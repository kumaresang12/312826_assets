from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    phone: str = Field(..., max_length=20)
    email: str = Field(..., max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    medical_notes: Optional[str] = Field(None, max_length=2000)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    medical_notes: Optional[str] = Field(None, max_length=2000)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_number: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    phone: str
    email: str
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    medical_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Doctor Schemas
class DoctorBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    specialty: Literal["general_practice", "cardiology", "dermatology", "neurology", "orthopedics", "pediatrics"]
    phone: str = Field(..., max_length=20)
    email: str = Field(..., max_length=255)
    license_number: Optional[str] = Field(None, max_length=50)
    consultation_fee: Optional[float] = Field(None, ge=0)
    status: Literal["active", "on_leave", "inactive"] = "active"


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    specialty: Optional[Literal["general_practice", "cardiology", "dermatology", "neurology", "orthopedics", "pediatrics"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    license_number: Optional[str] = Field(None, max_length=50)
    consultation_fee: Optional[float] = Field(None, ge=0)
    status: Optional[Literal["active", "on_leave", "inactive"]] = None


class DoctorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    first_name: str
    last_name: str
    specialty: Literal["general_practice", "cardiology", "dermatology", "neurology", "orthopedics", "pediatrics"]
    phone: str
    email: str
    license_number: Optional[str] = None
    consultation_fee: Optional[float] = None
    status: Literal["active", "on_leave", "inactive"]
    created_at: datetime
    updated_at: datetime


class DoctorListResponse(BaseModel):
    items: List[DoctorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_date: date
    appointment_time: str = Field(..., pattern=r"^([01]\d|2[0-3]):([0-5]\d)$")
    duration_minutes: int = Field(default=30, ge=15, le=180)
    reason: str = Field(..., max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)
    status: Literal["scheduled", "completed", "cancelled", "no_show"] = "scheduled"


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(None, pattern=r"^([01]\d|2[0-3]):([0-5]\d)$")
    duration_minutes: Optional[int] = Field(None, ge=15, le=180)
    reason: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["scheduled", "completed", "cancelled", "no_show"]] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    appointment_date: date
    appointment_time: str
    duration_minutes: int
    reason: str
    notes: Optional[str] = None
    status: Literal["scheduled", "completed", "cancelled", "no_show"]
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Invoice Schemas
class InvoiceItem(BaseModel):
    description: str = Field(..., max_length=200)
    quantity: int = Field(..., ge=1)
    unit_price: float = Field(..., ge=0)


class InvoiceItemResponse(BaseModel):
    description: str
    quantity: int
    unit_price: float
    line_total: float


class InvoiceCreate(BaseModel):
    patient_id: str
    appointment_id: Optional[str] = None
    issue_date: date
    due_date: date
    items: List[InvoiceItem] = Field(..., min_length=1)
    notes: Optional[str] = Field(None, max_length=500)
    status: Literal["pending", "paid", "overdue", "cancelled"] = "pending"

    @field_validator("due_date")
    @classmethod
    def due_date_after_issue(cls, v, info):
        if info.data.get("issue_date") and v < info.data["issue_date"]:
            raise ValueError("due_date must be >= issue_date")
        return v


class InvoiceUpdate(BaseModel):
    issue_date: Optional[date] = None
    due_date: Optional[date] = None
    items: Optional[List[InvoiceItem]] = Field(None, min_length=1)
    notes: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["pending", "paid", "overdue", "cancelled"]] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    invoice_number: str
    patient_id: str
    patient_name: str
    appointment_id: Optional[str] = None
    issue_date: date
    due_date: date
    items: List[InvoiceItemResponse]
    subtotal: float
    tax_amount: float
    total_amount: float
    notes: Optional[str] = None
    status: Literal["pending", "paid", "overdue", "cancelled"]
    created_at: datetime
    updated_at: datetime


class InvoiceListResponse(BaseModel):
    items: List[InvoiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int