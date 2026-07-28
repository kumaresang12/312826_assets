"""Pydantic schemas for the application."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class ItemStatus(str, Enum):
    """Item status enumeration."""
    active = "active"
    archived = "archived"
    completed = "completed"


# ============== User Schemas ==============

class UserBase(BaseModel):
    """Base user schema with common fields."""
    email: EmailStr
    name: Optional[str] = None


class UserCreate(BaseModel):
    """Schema for user registration."""
    email: EmailStr
    password: str = Field(..., min_length=8)
    name: Optional[str] = None


class UserUpdate(BaseModel):
    """Schema for updating user profile."""
    name: Optional[str] = None
    email: Optional[EmailStr] = None


class UserResponse(BaseModel):
    """Schema for user response (without password)."""
    id: str
    email: str
    name: Optional[str] = None
    email_verified: bool = False
    created_at: datetime
    updated_at: datetime


class UserInDB(BaseModel):
    """Schema for user stored in database."""
    id: str
    email: str
    password_hash: str
    name: Optional[str] = None
    email_verified: bool = False
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime] = None


# ============== Auth Schemas ==============

class LoginRequest(BaseModel):
    """Schema for login request."""
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """Schema for token response."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int = 900  # 15 minutes


class RefreshTokenRequest(BaseModel):
    """Schema for refresh token request."""
    refresh_token: str


class PasswordResetRequest(BaseModel):
    """Schema for password reset request."""
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    """Schema for confirming password reset."""
    token: str
    new_password: str = Field(..., min_length=8)


# ============== Item Schemas ==============

class ItemBase(BaseModel):
    """Base item schema with common fields."""
    title: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: ItemStatus = ItemStatus.active


class ItemCreate(BaseModel):
    """Schema for creating an item."""
    title: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: ItemStatus = ItemStatus.active


class ItemUpdate(BaseModel):
    """Schema for updating an item."""
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[ItemStatus] = None


class ItemResponse(BaseModel):
    """Schema for item response."""
    id: str
    user_id: str
    title: str
    description: Optional[str] = None
    status: ItemStatus
    created_at: datetime
    updated_at: datetime


class ItemInDB(BaseModel):
    """Schema for item stored in database."""
    id: str
    user_id: str
    title: str
    description: Optional[str] = None
    status: ItemStatus
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime] = None


# ============== API Response Schemas ==============

class PaginationMeta(BaseModel):
    """Pagination metadata."""
    page: int
    limit: int
    total: int
    total_pages: int


class SuccessResponse(BaseModel):
    """Generic success response."""
    success: bool = True
    message: Optional[str] = None


class ErrorDetail(BaseModel):
    """Error detail for validation errors."""
    field: str
    message: str


class ErrorResponse(BaseModel):
    """Error response schema."""
    success: bool = False
    error: dict


class ItemListResponse(BaseModel):
    """Response for item list endpoint."""
    success: bool = True
    data: list[ItemResponse]
    meta: PaginationMeta
