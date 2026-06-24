from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class MemberRegistrationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class MemberUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)


class MemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    address: Optional[str] = None
    member_number: str
    membership_status: Literal["active", "suspended", "expired"]
    created_at: datetime
    updated_at: datetime


class AuthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    member: MemberResponse
    token: str


class BorrowingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_id: str
    book_title: str
    book_author: str
    book_isbn: str
    borrowed_at: datetime
    due_date: str
    returned_at: Optional[datetime] = None
    status: Literal["active", "returned", "overdue"]
    renewal_count: int
    created_at: datetime
    updated_at: datetime


class BorrowingListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BorrowingResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_id: str
    title: str
    message: str
    notification_type: Literal["due_reminder", "overdue_alert", "system", "renewal_success"]
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    unread_count: int


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


class UpdatedCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int