from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    role: Literal['student', 'guardian', 'admin']
    status: Literal['active', 'inactive', 'pending_verification'] = 'pending_verification'
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=255)
    guardian_id: Optional[str] = None

class CreateUserRequest(UserBase):
    password: str = Field(..., min_length=8, max_length=128)

class UpdateUserRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal['active', 'inactive', 'pending_verification']] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=255)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentBase(BaseModel):
    user_id: str
    document_type: Literal['transcript', 'id_document', 'medical_record', 'guardian_consent']
    file_name: str = Field(..., max_length=255)
    file_size: int = Field(..., ge=0)
    file_url: str = Field(..., max_length=500)
    status: Literal['pending', 'verified', 'rejected', 'expired'] = 'pending'
    verification_notes: Optional[str] = Field(None, max_length=1000)
    expiry_date: Optional[date] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None

class CreateDocumentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    document_type: Literal['transcript', 'id_document', 'medical_record', 'guardian_consent']
    expiry_date: Optional[date] = None

class UpdateDocumentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'verified', 'rejected', 'expired']] = None
    verification_notes: Optional[str] = Field(None, max_length=1000)
    expiry_date: Optional[date] = None

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Course Schemas
class CourseBase(BaseModel):
    code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal['mathematics', 'science', 'language', 'arts', 'elective']
    level: Literal['beginner', 'intermediate', 'advanced']
    credits: int = Field(..., ge=1, le=10)
    fee: Decimal = Field(..., ge=0)
    max_capacity: int = Field(..., ge=1)
    current_enrollment: int = Field(default=0, ge=0)
    start_date: date
    end_date: date
    prerequisites: List[str] = Field(default=[])
    instructor: Optional[str] = Field(None, max_length=200)
    schedule: Optional[str] = Field(None, max_length=500)
    is_active: bool = True

class CreateCourseRequest(CourseBase):
    pass

class UpdateCourseRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    fee: Optional[Decimal] = Field(None, ge=0)
    max_capacity: Optional[int] = Field(None, ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    prerequisites: Optional[List[str]] = None
    instructor: Optional[str] = Field(None, max_length=200)
    schedule: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Enrollment Schemas
class EnrollmentBase(BaseModel):
    user_id: str
    course_id: str
    enrollment_number: str = Field(..., max_length=50)
    status: Literal['pending', 'approved', 'rejected', 'enrolled', 'completed'] = 'pending'
    enrollment_date: date
    completion_date: Optional[date] = None
    grade: Optional[str] = Field(None, max_length=5)
    notes: Optional[str] = Field(None, max_length=1000)
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None

class CreateEnrollmentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    course_id: str
    notes: Optional[str] = Field(None, max_length=1000)

class UpdateEnrollmentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'approved', 'rejected', 'enrolled', 'completed']] = None
    completion_date: Optional[date] = None
    grade: Optional[str] = Field(None, max_length=5)
    notes: Optional[str] = Field(None, max_length=1000)

class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Payment Schemas
class PaymentBase(BaseModel):
    user_id: str
    enrollment_id: Optional[str] = None
    payment_number: str = Field(..., max_length=50)
    payment_type: Literal['tuition', 'application_fee', 'material_fee', 'late_fee']
    amount: Decimal = Field(..., gt=0)
    currency: str = Field(default="USD", max_length=3)
    status: Literal['pending', 'completed', 'failed', 'refunded'] = 'pending'
    payment_method: Literal['credit_card', 'debit_card', 'bank_transfer', 'paypal']
    stripe_payment_intent_id: Optional[str] = Field(None, max_length=255)
    transaction_fee: Optional[Decimal] = Field(None, ge=0)
    due_date: date
    paid_at: Optional[datetime] = None
    failure_reason: Optional[str] = Field(None, max_length=500)
    refund_amount: Optional[Decimal] = Field(None, ge=0)
    refunded_at: Optional[datetime] = None

class CreatePaymentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    enrollment_id: Optional[str] = None
    payment_type: Literal['tuition', 'application_fee', 'material_fee', 'late_fee']
    amount: Decimal = Field(..., gt=0)
    currency: str = Field(default="USD", max_length=3)
    payment_method: Literal['credit_card', 'debit_card', 'bank_transfer', 'paypal']
    due_date: date

class UpdatePaymentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'completed', 'failed', 'refunded']] = None
    stripe_payment_intent_id: Optional[str] = Field(None, max_length=255)
    transaction_fee: Optional[Decimal] = Field(None, ge=0)
    paid_at: Optional[datetime] = None
    failure_reason: Optional[str] = Field(None, max_length=500)
    refund_amount: Optional[Decimal] = Field(None, ge=0)

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime