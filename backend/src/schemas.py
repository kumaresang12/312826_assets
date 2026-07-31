"""Pydantic schemas for Daily Expense Tracker API."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


# ============================================================
# Enums
# ============================================================

class SplitType(str, Enum):
    NONE = "none"
    EQUAL = "equal"
    EXACT = "exact"
    PERCENTAGE = "percentage"


class GroupRole(str, Enum):
    ADMIN = "admin"
    MEMBER = "member"


# ============================================================
# User Schemas
# ============================================================

class UserPublic(BaseModel):
    id: str
    email: str
    name: str
    avatar_url: Optional[str] = None
    email_verified: bool = False
    created_at: datetime


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


# ============================================================
# Auth Schemas
# ============================================================

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)
    name: str = Field(min_length=2, max_length=50)

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least 1 uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least 1 number")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    success: bool
    access_token: str
    refresh_token: str
    user: UserPublic


class TokenRefresh(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    success: bool
    access_token: str


class MessageResponse(BaseModel):
    success: bool
    message: str


# ============================================================
# Category Schemas
# ============================================================

class Category(BaseModel):
    id: str
    name: str
    icon: Optional[str] = None
    color: Optional[str] = None
    user_id: Optional[str] = None
    is_default: bool = False
    created_at: datetime


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    icon: Optional[str] = Field(default=None, max_length=50)
    color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    icon: Optional[str] = Field(default=None, max_length=50)
    color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


# ============================================================
# Expense Split Schemas
# ============================================================

class ExpenseSplitCreate(BaseModel):
    user_id: str
    amount: Optional[Decimal] = Field(default=None, gt=0)
    percentage: Optional[Decimal] = Field(default=None, ge=0, le=100)


class ExpenseSplit(BaseModel):
    id: str
    expense_id: str
    user_id: str
    amount: Decimal
    percentage: Optional[Decimal] = None
    is_settled: bool = False
    created_at: datetime


# ============================================================
# Expense Schemas
# ============================================================

class ExpenseCreate(BaseModel):
    amount: Decimal = Field(gt=0, le=Decimal("999999999.99"))
    description: Optional[str] = Field(default=None, max_length=500)
    expense_date: date
    category_id: str
    group_id: Optional[str] = None
    split_type: SplitType = SplitType.NONE
    splits: list[ExpenseSplitCreate] = []

    @field_validator("expense_date")
    @classmethod
    def date_not_too_far_future(cls, v: date) -> date:
        from datetime import timedelta
        max_future = date.today() + timedelta(days=365)
        if v > max_future:
            raise ValueError("Date cannot be more than 1 year in future")
        return v


class ExpenseUpdate(BaseModel):
    amount: Optional[Decimal] = Field(default=None, gt=0, le=Decimal("999999999.99"))
    description: Optional[str] = Field(default=None, max_length=500)
    expense_date: Optional[date] = None
    category_id: Optional[str] = None


class Expense(BaseModel):
    id: str
    user_id: str
    category_id: Optional[str] = None
    group_id: Optional[str] = None
    amount: Decimal
    description: Optional[str] = None
    expense_date: date
    split_type: SplitType = SplitType.NONE
    created_at: datetime
    updated_at: datetime
    splits: list[ExpenseSplit] = []
    category: Optional[Category] = None
    payer: Optional[UserPublic] = None


# ============================================================
# Group Schemas
# ============================================================

class GroupCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class GroupUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class GroupMember(BaseModel):
    user_id: str
    role: GroupRole
    joined_at: datetime
    user: Optional[UserPublic] = None


class Group(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    invite_code: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    members: list[GroupMember] = []


class GroupJoin(BaseModel):
    invite_code: str


class GroupInvite(BaseModel):
    email: EmailStr


# ============================================================
# Settlement Schemas
# ============================================================

class SettlementCreate(BaseModel):
    to_user_id: str
    amount: Decimal = Field(gt=0)
    note: Optional[str] = Field(default=None, max_length=255)


class Settlement(BaseModel):
    id: str
    group_id: str
    from_user_id: str
    to_user_id: str
    amount: Decimal
    note: Optional[str] = None
    created_at: datetime
    from_user: Optional[UserPublic] = None
    to_user: Optional[UserPublic] = None


# ============================================================
# Balance Schemas
# ============================================================

class Balance(BaseModel):
    from_user_id: str
    to_user_id: str
    amount: Decimal
    from_user: Optional[UserPublic] = None
    to_user: Optional[UserPublic] = None


# ============================================================
# Response Schemas
# ============================================================

class PaginationMeta(BaseModel):
    page: int
    per_page: int
    total: int
    next_cursor: Optional[str] = None


class ExpenseListResponse(BaseModel):
    success: bool
    data: list[Expense]
    meta: PaginationMeta


class CategoryListResponse(BaseModel):
    success: bool
    data: list[Category]


class GroupListResponse(BaseModel):
    success: bool
    data: list[Group]


class BalancesResponse(BaseModel):
    success: bool
    data: list[Balance]


class SettlementListResponse(BaseModel):
    success: bool
    data: list[Settlement]


class ExpenseResponse(BaseModel):
    success: bool
    data: Expense


class CategoryResponse(BaseModel):
    success: bool
    data: Category


class GroupResponse(BaseModel):
    success: bool
    data: Group


class UserResponse(BaseModel):
    success: bool
    data: UserPublic


class SettlementResponse(BaseModel):
    success: bool
    data: Settlement
