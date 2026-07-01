from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User schemas
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Literal["admin", "manager", "user"]
    department: Optional[str] = Field(default=None, max_length=100)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Optional[Literal["admin", "manager", "user"]] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None
    department: Optional[str] = Field(default=None, max_length=100)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    role: Literal["admin", "manager", "user"]
    status: Literal["active", "inactive", "suspended"]
    department: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Account schemas
class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    account_number: str
    account_type: Literal["savings", "current", "fixed_deposit"]
    balance: float
    currency: str
    status: Literal["active", "dormant", "closed"]
    user_id: str
    created_at: datetime
    updated_at: datetime


class AccountListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AccountResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Transaction schemas
class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reference_number: str
    account_id: str
    transaction_type: Literal["credit", "debit", "transfer"]
    amount: float
    currency: str
    description: str
    status: Literal["pending", "completed", "failed"]
    transaction_date: datetime
    counterparty_name: Optional[str] = None
    counterparty_account: Optional[str] = None
    created_at: datetime


class TransactionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TransactionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int
    active_users: int
    total_accounts: int
    total_balance: float
    recent_transactions_count: int
    pending_transactions_count: int


# Preferences schemas
class PreferencesUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: Optional[Literal["light", "dark", "system"]] = None
    language: Optional[Literal["en", "hi", "mr"]] = None
    notification_email: Optional[bool] = None
    notification_sms: Optional[bool] = None
    default_currency: Optional[str] = Field(default=None, max_length=3)
    date_format: Optional[Literal["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]] = None


class PreferencesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    theme: Literal["light", "dark", "system"]
    language: Literal["en", "hi", "mr"]
    notification_email: bool
    notification_sms: bool
    default_currency: str
    date_format: Literal["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]
    updated_at: datetime