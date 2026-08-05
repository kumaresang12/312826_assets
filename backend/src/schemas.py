"""Pydantic models for Library Management System."""

from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# === Enums ===

class UserRole(str, Enum):
    ADMIN = "ADMIN"
    LIBRARIAN = "LIBRARIAN"
    MEMBER = "MEMBER"
    GUEST = "GUEST"


class UserStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    LOCKED = "LOCKED"


class BookStatus(str, Enum):
    ACTIVE = "ACTIVE"
    REMOVED = "REMOVED"


class MemberStatus(str, Enum):
    ACTIVE = "ACTIVE"
    SUSPENDED = "SUSPENDED"
    EXPIRED = "EXPIRED"


class LendingStatus(str, Enum):
    ISSUED = "ISSUED"
    RETURNED = "RETURNED"
    OVERDUE = "OVERDUE"
    LOST = "LOST"


# === User Models ===

class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role: UserRole
    employee_id: Optional[str] = None
    phone: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    employee_id: Optional[str] = None
    status: Optional[UserStatus] = None


class UserRoleUpdate(BaseModel):
    role: UserRole


class User(UserBase):
    id: str
    status: UserStatus = UserStatus.ACTIVE
    failed_login_attempts: int = 0
    locked_until: Optional[datetime] = None
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    first_name: str
    last_name: str
    role: UserRole
    status: UserStatus
    employee_id: Optional[str] = None
    phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# === Book Models ===

class BookBase(BaseModel):
    isbn: str = Field(..., min_length=10, max_length=13)
    title: str = Field(..., min_length=1, max_length=500)
    author: str = Field(..., min_length=1, max_length=255)
    publisher: Optional[str] = None
    publication_year: Optional[int] = None
    category: Optional[str] = None
    description: Optional[str] = None
    total_copies: int = Field(default=1, ge=1)
    shelf_location: Optional[str] = None
    cover_image_url: Optional[str] = None


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    publisher: Optional[str] = None
    publication_year: Optional[int] = None
    category: Optional[str] = None
    description: Optional[str] = None
    total_copies: Optional[int] = None
    shelf_location: Optional[str] = None
    cover_image_url: Optional[str] = None
    status: Optional[BookStatus] = None


class Book(BookBase):
    id: str
    available_copies: int
    status: BookStatus = BookStatus.ACTIVE
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# === Member Models ===

class MemberBase(BaseModel):
    phone: str = Field(..., min_length=1, max_length=20)
    address: str = Field(..., min_length=1)
    id_proof_type: str = Field(..., min_length=1, max_length=50)
    id_proof_number: str = Field(..., min_length=1, max_length=100)


class MemberCreate(MemberBase):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=8)


class MemberUpdate(BaseModel):
    phone: Optional[str] = None
    address: Optional[str] = None
    borrowing_limit: Optional[int] = None
    status: Optional[MemberStatus] = None


class Member(MemberBase):
    id: str
    user_id: str
    member_code: str
    borrowing_limit: int = 5
    outstanding_fines: Decimal = Decimal("0.00")
    status: MemberStatus = MemberStatus.ACTIVE
    membership_expiry: Optional[date] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MemberResponse(Member):
    user: Optional[UserResponse] = None


# === Lending Transaction Models ===

class LendingIssue(BaseModel):
    member_id: str
    book_id: str
    due_days: int = Field(default=14, ge=1, le=90)
    notes: Optional[str] = None


class LendingReturn(BaseModel):
    transaction_id: str
    notes: Optional[str] = None


class LendingRenew(BaseModel):
    transaction_id: str
    additional_days: int = Field(default=14, ge=1, le=30)


class LendingTransaction(BaseModel):
    id: str
    book_id: str
    member_id: str
    issued_by: str
    returned_to: Optional[str] = None
    issue_date: datetime
    due_date: datetime
    return_date: Optional[datetime] = None
    renewal_count: int = 0
    status: LendingStatus = LendingStatus.ISSUED
    fine_amount: Decimal = Decimal("0.00")
    fine_paid: bool = False
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class LendingTransactionResponse(LendingTransaction):
    book_title: Optional[str] = None
    book_isbn: Optional[str] = None
    member_name: Optional[str] = None
    member_code: Optional[str] = None
    issued_by_name: Optional[str] = None
    returned_to_name: Optional[str] = None


# === Staff Activity Metrics Models ===

class StaffActivityMetric(BaseModel):
    id: str
    user_id: str
    activity_date: date
    books_issued_count: int = 0
    books_returned_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class StaffActivityMetricResponse(StaffActivityMetric):
    user_name: Optional[str] = None
    user_email: Optional[str] = None


# === Audit Log Models ===

class AuditLog(BaseModel):
    id: str
    user_id: Optional[str] = None
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    old_values: Optional[dict] = None
    new_values: Optional[dict] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# === Authentication Models ===

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class TokenPayload(BaseModel):
    user_id: str
    role: UserRole
    exp: datetime


# === Dashboard & Report Models ===

class DateRangeFilter(BaseModel):
    start_date: date
    end_date: date


class StaffMetricsSummary(BaseModel):
    total_issued_today: int = 0
    total_returned_today: int = 0
    total_issued_week: int = 0
    total_returned_week: int = 0
    total_issued_month: int = 0
    total_returned_month: int = 0
    issued_trend_percent: float = 0.0
    returned_trend_percent: float = 0.0


class LibrarianMetrics(BaseModel):
    user_id: str
    user_name: str
    books_issued: int = 0
    books_returned: int = 0
    total_transactions: int = 0


class ActivityTimeSlot(BaseModel):
    hour: int
    count: int


class OperationalMetrics(BaseModel):
    total_active_members: int = 0
    total_books: int = 0
    books_on_loan: int = 0
    books_on_loan_percent: float = 0.0
    overdue_books: int = 0
    average_loan_duration_days: float = 0.0


class ReportConfig(BaseModel):
    start_date: date
    end_date: date
    librarian_id: Optional[str] = None
    metric_type: str = "both"  # issues, returns, both
    grouping: str = "daily"  # daily, weekly, monthly


class ReportRow(BaseModel):
    date: str
    librarian_name: Optional[str] = None
    books_issued: int = 0
    books_returned: int = 0
    total: int = 0


class ReportSummary(BaseModel):
    total_issued: int = 0
    total_returned: int = 0
    total_transactions: int = 0
    avg_daily_issued: float = 0.0
    avg_daily_returned: float = 0.0
    period_days: int = 0


class ReportResponse(BaseModel):
    config: ReportConfig
    summary: ReportSummary
    rows: list[ReportRow]
    generated_at: datetime


# === Search & Filter Models ===

class BookSearchParams(BaseModel):
    query: Optional[str] = None
    category: Optional[str] = None
    available_only: bool = False
    publication_year_from: Optional[int] = None
    publication_year_to: Optional[int] = None


class PaginationParams(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
