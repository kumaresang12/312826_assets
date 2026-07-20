from datetime import datetime, date
from decimal import Decimal
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class BookBase(BaseModel):
    isbn: str = Field(..., max_length=17, pattern=r"^[0-9\-X]+$")
    title: str = Field(..., max_length=255)
    author: str = Field(..., max_length=255)
    publisher: str = Field(..., max_length=255)
    publication_date: date
    genre: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    cover_image_url: Optional[str] = Field(None, max_length=500)
    pages: Optional[int] = Field(None, ge=1)
    language: str = Field(default="English", max_length=50)

class BookRequest(BookBase):
    pass

class BookUpdate(BaseModel):
    isbn: Optional[str] = Field(None, max_length=17, pattern=r"^[0-9\-X]+$")
    title: Optional[str] = Field(None, max_length=255)
    author: Optional[str] = Field(None, max_length=255)
    publisher: Optional[str] = Field(None, max_length=255)
    publication_date: Optional[date] = None
    genre: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    cover_image_url: Optional[str] = Field(None, max_length=500)
    pages: Optional[int] = Field(None, ge=1)
    language: Optional[str] = Field(None, max_length=50)

class BookResponse(BookBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    available_copies: int = Field(ge=0)
    total_copies: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

class MemberBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    emergency_contact: Optional[str] = Field(None, max_length=255)

class MemberRequest(MemberBase):
    pass

class MemberUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    emergency_contact: Optional[str] = Field(None, max_length=255)

class MemberResponse(MemberBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    membership_id: str = Field(max_length=20)
    status: Literal["active", "suspended", "expired"]
    join_date: date
    active_loans: int = Field(ge=0)
    outstanding_fines: Decimal = Field(ge=0)
    created_at: datetime
    updated_at: datetime

class LoanRequest(BaseModel):
    member_id: str
    book_id: str
    notes: Optional[str] = Field(None, max_length=500)

class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_id: str
    book_id: str
    member_name: str
    book_title: str
    book_author: str
    checkout_date: date
    due_date: date
    return_date: Optional[date] = None
    status: Literal["active", "returned", "overdue"]
    is_overdue: bool
    days_overdue: int = Field(ge=0)
    notes: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

class FineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_id: str
    loan_id: Optional[str] = None
    member_name: str
    book_title: str
    fine_type: Literal["overdue", "damage", "lost", "other"]
    amount: Decimal = Field(ge=0)
    status: Literal["unpaid", "paid", "waived"]
    created_date: date
    due_date: date
    paid_date: Optional[date] = None
    payment_method: Optional[Literal["cash", "card", "check"]] = None
    notes: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

class PayFineRequest(BaseModel):
    payment_method: Literal["cash", "card", "check"]
    amount: Decimal = Field(ge=0.01)
    notes: Optional[str] = Field(None, max_length=500)

class BookListResponse(BaseModel):
    books: List[BookResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class MemberListResponse(BaseModel):
    members: List[MemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class LoanListResponse(BaseModel):
    loans: List[LoanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class FineListResponse(BaseModel):
    fines: List[FineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int