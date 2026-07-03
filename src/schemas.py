from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Student schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    population: Literal["domestic", "international", "transfer", "graduate"]
    advisor_id: Optional[str] = None

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal["admitted", "enrolled", "completed", "withdrawn"]] = None
    advisor_id: Optional[str] = None
    admission_offer_accepted: Optional[bool] = None
    deposit_paid: Optional[bool] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    status: Literal["admitted", "enrolled", "completed", "withdrawn"]
    admission_offer_accepted: bool
    deposit_paid: bool
    created_at: datetime
    updated_at: datetime

# Document schemas
class DocumentBase(BaseModel):
    student_id: str
    document_type: Literal["transcript", "immunization", "visa", "photo_id", "other"]
    filename: str = Field(max_length=255)
    file_size: int = Field(ge=1)
    file_url: str = Field(max_length=500)

class DocumentCreate(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    status: Optional[Literal["pending", "submitted", "approved", "rejected"]] = None
    review_notes: Optional[str] = Field(None, max_length=1000)
    reviewed_by: Optional[str] = None

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "submitted", "approved", "rejected"]
    review_notes: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Housing Application schemas
class HousingApplicationBase(BaseModel):
    student_id: str
    housing_preference: Literal["dormitory", "apartment", "shared", "single"]
    meal_plan: Optional[Literal["full", "partial", "none"]] = None
    roommate_preference: Optional[str] = Field(None, max_length=500)
    special_requirements: Optional[str] = Field(None, max_length=1000)

class HousingApplicationCreate(HousingApplicationBase):
    pass

class HousingApplicationUpdate(BaseModel):
    housing_preference: Optional[Literal["dormitory", "apartment", "shared", "single"]] = None
    meal_plan: Optional[Literal["full", "partial", "none"]] = None
    roommate_preference: Optional[str] = Field(None, max_length=500)
    special_requirements: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["pending", "submitted", "approved", "denied"]] = None
    assigned_housing: Optional[str] = Field(None, max_length=100)

class HousingApplicationResponse(HousingApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "submitted", "approved", "denied"]
    assigned_housing: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Appointment schemas
class AppointmentBase(BaseModel):
    student_id: str
    advisor_id: str
    scheduled_date: date
    scheduled_time: str = Field(pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    duration_minutes: int = Field(default=30, ge=15, le=180)
    meeting_type: Literal["in_person", "video", "phone"] = "in_person"
    meeting_location: Optional[str] = Field(None, max_length=200)
    agenda: Optional[str] = Field(None, max_length=1000)

class AppointmentCreate(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    scheduled_date: Optional[date] = None
    scheduled_time: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    duration_minutes: Optional[int] = Field(None, ge=15, le=180)
    meeting_type: Optional[Literal["in_person", "video", "phone"]] = None
    meeting_location: Optional[str] = Field(None, max_length=200)
    agenda: Optional[str] = Field(None, max_length=1000)
    notes: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["scheduled", "completed", "cancelled", "no_show"]] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    notes: Optional[str] = None
    status: Literal["scheduled", "completed", "cancelled", "no_show"]
    created_at: datetime
    updated_at: datetime

# Advisor schemas
class AdvisorBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    department: str = Field(max_length=100)
    title: Optional[str] = Field(None, max_length=100)
    office_location: Optional[str] = Field(None, max_length=100)
    max_advisees: int = Field(default=25, ge=1)
    is_available: bool = True

class AdvisorResponse(AdvisorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    current_advisees: int
    created_at: datetime
    updated_at: datetime

# Payment schemas
class PaymentBase(BaseModel):
    student_id: str
    amount: float = Field(ge=0)
    payment_type: Literal["enrollment_deposit", "housing_deposit", "tuition", "fees"]
    payment_method: Literal["credit_card", "debit_card", "bank_transfer", "check"]

class PaymentCreate(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transaction_id: Optional[str] = None
    status: Literal["pending", "processing", "completed", "failed", "refunded"]
    failure_reason: Optional[str] = None
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Pagination responses
class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    pages: int

class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    pages: int

class HousingApplicationListResponse(BaseModel):
    items: List[HousingApplicationResponse]
    total: int
    page: int
    page_size: int
    pages: int

class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    pages: int

class AdvisorListResponse(BaseModel):
    items: List[AdvisorResponse]
    total: int
    page: int
    page_size: int
    pages: int

class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    pages: int

# Student progress schema
class StudentProgressTask(BaseModel):
    task_name: str
    status: Literal["pending", "in_progress", "completed", "blocked"]
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None

class StudentProgressResponse(BaseModel):
    student_id: str
    completion_percentage: int = Field(ge=0, le=100)
    tasks: List[StudentProgressTask]

# Dashboard stats schema
class DashboardStatsResponse(BaseModel):
    total_students: int = Field(ge=0)
    enrolled_students: int = Field(ge=0)
    pending_documents: int = Field(ge=0)
    completed_onboarding: int = Field(ge=0)
    average_completion_time: float
    completion_rate: float = Field(ge=0, le=100)