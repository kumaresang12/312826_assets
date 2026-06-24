from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Student Schemas
class StudentBase(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    cohort_id: Optional[str] = None
    status: Literal["PENDING", "ACTIVE", "SUSPENDED", "GRADUATED"] = "PENDING"


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    cohort_id: Optional[str] = None
    status: Optional[Literal["PENDING", "ACTIVE", "SUSPENDED", "GRADUATED"]] = None
    canvas_user_id: Optional[str] = Field(default=None, max_length=100)
    orientation_completed: Optional[bool] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_number: str
    full_name: str
    email: str
    phone: Optional[str] = None
    cohort_id: Optional[str] = None
    cohort_name: Optional[str] = None
    status: Literal["PENDING", "ACTIVE", "SUSPENDED", "GRADUATED"]
    canvas_user_id: Optional[str] = None
    orientation_completed: bool = False
    total_fees_due: float = 0.0
    total_paid: float = 0.0
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: list[StudentResponse]
    total: int
    page: int
    page_size: int


# Cohort Schemas
class CohortBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: date
    end_date: date
    capacity: Optional[int] = Field(default=None, ge=1, le=500)
    canvas_course_id: Optional[str] = Field(default=None, max_length=100)


class CohortCreate(CohortBase):
    pass


class CohortUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    capacity: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["UPCOMING", "ACTIVE", "COMPLETED"]] = None
    canvas_course_id: Optional[str] = Field(default=None, max_length=100)


class CohortResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    capacity: Optional[int] = None
    enrolled_count: int = 0
    status: Literal["UPCOMING", "ACTIVE", "COMPLETED"]
    canvas_course_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class CohortListResponse(BaseModel):
    items: list[CohortResponse]
    total: int
    page: int
    page_size: int


# Fee Schemas
class FeeBase(BaseModel):
    student_id: str
    fee_type: Literal["ONE_TIME", "RECURRING", "COURSE_SPECIFIC", "COHORT_BASED", "LATE_PAYMENT"]
    description: Optional[str] = Field(default=None, max_length=500)
    amount: float = Field(..., gt=0)
    tax_amount: float = Field(default=0, ge=0)
    due_date: date
    discount_code: Optional[str] = Field(default=None, max_length=50)
    waiver_percentage: Optional[float] = Field(default=None, ge=0, le=100)


class FeeCreate(FeeBase):
    pass


class FeeUpdate(BaseModel):
    fee_type: Optional[Literal["ONE_TIME", "RECURRING", "COURSE_SPECIFIC", "COHORT_BASED", "LATE_PAYMENT"]] = None
    description: Optional[str] = Field(default=None, max_length=500)
    amount: Optional[float] = Field(default=None, gt=0)
    tax_amount: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    status: Optional[Literal["PENDING", "ACTIVE", "PARTIALLY_PAID", "PAID", "OVERDUE", "REFUNDED"]] = None
    discount_code: Optional[str] = Field(default=None, max_length=50)
    waiver_percentage: Optional[float] = Field(default=None, ge=0, le=100)


class FeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    fee_number: str
    student_id: str
    student_name: Optional[str] = None
    fee_type: Literal["ONE_TIME", "RECURRING", "COURSE_SPECIFIC", "COHORT_BASED", "LATE_PAYMENT"]
    description: Optional[str] = None
    amount: float
    tax_amount: float
    total_amount: float
    amount_paid: float = 0.0
    balance_due: float
    due_date: date
    status: Literal["PENDING", "ACTIVE", "PARTIALLY_PAID", "PAID", "OVERDUE", "REFUNDED"]
    discount_code: Optional[str] = None
    waiver_percentage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class FeeListResponse(BaseModel):
    items: list[FeeResponse]
    total: int
    page: int
    page_size: int


# Payment Schemas
class PaymentBase(BaseModel):
    fee_id: str
    amount: float = Field(..., gt=0)
    payment_method: Literal["CREDIT_CARD", "DEBIT_CARD", "BANK_TRANSFER", "CHECK", "CASH"]
    transaction_reference: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class PaymentCreate(PaymentBase):
    pass


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    payment_number: str
    fee_id: str
    student_id: str
    student_name: Optional[str] = None
    amount: float
    payment_method: Literal["CREDIT_CARD", "DEBIT_CARD", "BANK_TRANSFER", "CHECK", "CASH"]
    status: Literal["PENDING", "COMPLETED", "FAILED", "REFUNDED"]
    transaction_reference: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    items: list[PaymentResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    pending_students: int
    total_cohorts: int
    active_cohorts: int
    total_fees_outstanding: float
    total_payments_collected: float
    overdue_fees_count: int
    orientation_completion_rate: float