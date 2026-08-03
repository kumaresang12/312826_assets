"""Pydantic models for Daily Expense Tracker API."""
from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


# --- Enums ---
class UserStatus(str, Enum):
    PENDING_VERIFICATION = "pending_verification"
    ACTIVE = "active"
    SUSPENDED = "suspended"


class RecurrenceType(str, Enum):
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"


# --- Auth Schemas ---
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    password_confirmation: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least 1 uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least 1 number")
        return v


class UserResponse(BaseModel):
    id: str
    email: str
    status: UserStatus


class UserRegisterResponse(BaseModel):
    user_id: str
    email: str
    status: UserStatus


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    expires_at: datetime
    user: UserResponse


class MessageResponse(BaseModel):
    message: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str = Field(..., min_length=8)
    password_confirmation: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least 1 uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least 1 number")
        return v


# --- Category Schemas ---
class CategoryResponse(BaseModel):
    id: str
    name: str
    color: str
    is_default: bool
    expense_count_this_month: int = 0


class CategoriesResponse(BaseModel):
    data: list[CategoryResponse]


# --- Expense Schemas ---
class ExpenseCreate(BaseModel):
    amount: Decimal = Field(..., gt=0)
    category_id: str
    date: date
    note: Optional[str] = Field(None, max_length=200)


class ExpenseUpdate(BaseModel):
    amount: Optional[Decimal] = Field(None, gt=0)
    category_id: Optional[str] = None
    date: Optional[date] = None
    note: Optional[str] = Field(None, max_length=200)


class ExpenseResponse(BaseModel):
    id: str
    amount: Decimal
    category_id: str
    category_name: str
    date: date
    note: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime] = None


class PaginationInfo(BaseModel):
    total: int
    page: int
    limit: int
    total_pages: int


class ExpenseListResponse(BaseModel):
    data: list[ExpenseResponse]
    pagination: PaginationInfo


# --- Recurring Expense Schemas ---
class RecurringExpenseCreate(BaseModel):
    name: str = Field(..., max_length=100)
    amount: Decimal = Field(..., gt=0)
    category_id: str
    recurrence_type: RecurrenceType
    day_of_week: Optional[int] = Field(None, ge=0, le=6)
    day_of_month: Optional[int] = Field(None, ge=1, le=28)
    start_date: date
    end_date: Optional[date] = None
    note: Optional[str] = Field(None, max_length=200)


class RecurringExpenseUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    amount: Optional[Decimal] = Field(None, gt=0)
    category_id: Optional[str] = None
    recurrence_type: Optional[RecurrenceType] = None
    day_of_week: Optional[int] = Field(None, ge=0, le=6)
    day_of_month: Optional[int] = Field(None, ge=1, le=28)
    end_date: Optional[date] = None
    note: Optional[str] = Field(None, max_length=200)
    is_active: Optional[bool] = None


class RecurringExpenseResponse(BaseModel):
    id: str
    name: str
    amount: Decimal
    category_id: str
    category_name: str
    recurrence_type: RecurrenceType
    day_of_week: Optional[int]
    day_of_month: Optional[int]
    start_date: date
    end_date: Optional[date]
    next_occurrence_date: date
    note: Optional[str]
    is_active: bool
    upcoming_occurrences: list[date] = []


class RecurringExpenseListResponse(BaseModel):
    data: list[RecurringExpenseResponse]


class MarkPaidRequest(BaseModel):
    occurrence_date: date


class MarkPaidResponse(BaseModel):
    expense: ExpenseResponse
    recurring_expense: RecurringExpenseResponse


class SkipResponse(BaseModel):
    id: str
    next_occurrence_date: date


# --- Reminder Schemas ---
class ReminderResponse(BaseModel):
    recurring_expense_id: str
    name: str
    amount: Decimal
    category_name: str
    due_date: date
    is_overdue: bool
    days_until_due: int


class RemindersListResponse(BaseModel):
    data: list[ReminderResponse]


# --- Analytics Schemas ---
class CategoryBreakdown(BaseModel):
    category_id: str
    category_name: str
    total: Decimal
    percentage: float


class PeriodComparison(BaseModel):
    previous_period_total: Decimal
    change_percentage: float


class AnalyticsSummaryResponse(BaseModel):
    total_spent: Decimal
    expense_count: int
    daily_average: Decimal
    category_breakdown: list[CategoryBreakdown]
    comparison: PeriodComparison


class DailyTotal(BaseModel):
    date: date
    total: Decimal


class AnalyticsTrendsResponse(BaseModel):
    daily_totals: list[DailyTotal]
    weekly_change_percentage: float
    monthly_change_percentage: float
