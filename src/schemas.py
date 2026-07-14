from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    current_phase: Literal["application", "financial", "orientation", "provisioning", "completed"] = "application"
    status: Literal["pending", "in_progress", "on_hold", "completed", "withdrawn"] = "pending"
    admission_decision: Optional[Literal["pending", "accepted", "rejected", "deferred"]] = None
    enrollment_deposit_paid: bool = False
    enrollment_deposit_amount: Optional[Decimal] = None

class CreateStudentRequest(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None

class UpdateStudentRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    admission_decision: Optional[Literal["pending", "accepted", "rejected", "deferred"]] = None
    enrollment_deposit_amount: Optional[Decimal] = Field(None, ge=0)

class Student(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    created_at: datetime
    updated_at: datetime

class HoldBase(BaseModel):
    student_id: str
    hold_type: Literal["financial", "academic", "administrative"]
    reason: str = Field(max_length=500)
    status: Literal["active", "resolved", "escalated"] = "active"
    priority: int = Field(ge=1, le=3)
    resolution_notes: Optional[str] = Field(None, max_length=1000)
    resolved_by: Optional[str] = Field(None, max_length=100)
    resolved_at: Optional[datetime] = None

class CreateHoldRequest(BaseModel):
    student_id: str
    hold_type: Literal["financial", "academic", "administrative"]
    reason: str = Field(max_length=500)

class Hold(HoldBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class PaymentBase(BaseModel):
    student_id: str
    amount: Decimal = Field(ge=0)
    payment_type: Literal["enrollment_deposit", "tuition", "fees", "housing"]
    status: Literal["pending", "processing", "completed", "failed", "refunded"] = "pending"
    payment_method: Optional[str] = Field(None, max_length=50)
    stripe_payment_id: Optional[str] = Field(None, max_length=100)
    processed_at: Optional[datetime] = None

class CreatePaymentRequest(BaseModel):
    student_id: str
    amount: Decimal = Field(ge=0)
    payment_type: Literal["enrollment_deposit", "tuition", "fees", "housing"]
    payment_method: Optional[str] = Field(None, max_length=50)

class Payment(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    created_at: datetime
    updated_at: datetime

class DocumentBase(BaseModel):
    student_id: str
    document_type: Literal["transcript", "fafsa", "id_verification", "medical_records", "enrollment_agreement"]
    filename: str = Field(max_length=255)
    file_size: int = Field(ge=0)
    mime_type: str = Field(max_length=100)
    s3_key: str = Field(max_length=500)
    status: Literal["pending", "verified", "rejected", "expired"] = "pending"
    description: Optional[str] = Field(None, max_length=500)
    verification_notes: Optional[str] = Field(None, max_length=1000)
    verified_by: Optional[str] = Field(None, max_length=100)
    verified_at: Optional[datetime] = None

class Document(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class AuditLog(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["student", "hold", "payment", "document"]
    entity_id: str
    action: str = Field(max_length=100)
    user_id: str = Field(max_length=100)
    changes: Optional[dict] = None
    timestamp: datetime

class PaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int

class StudentListResponse(PaginatedResponse):
    items: List[Student]

class HoldListResponse(PaginatedResponse):
    items: List[Hold]

class PaymentListResponse(PaginatedResponse):
    items: List[Payment]

class DocumentListResponse(PaginatedResponse):
    items: List[Document]

class AuditLogListResponse(PaginatedResponse):
    items: List[AuditLog]

class AdvancePhaseRequest(BaseModel):
    target_phase: Literal["financial", "orientation", "provisioning", "completed"]
    notes: Optional[str] = Field(None, max_length=1000)

class UpdateHoldStatusRequest(BaseModel):
    status: Literal["active", "resolved", "escalated"]
    resolution_notes: Optional[str] = Field(None, max_length=1000)

class UpdateDocumentStatusRequest(BaseModel):
    status: Literal["pending", "verified", "rejected", "expired"]
    verification_notes: Optional[str] = Field(None, max_length=1000)