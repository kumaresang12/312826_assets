"""Pydantic schemas for Feedback API."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class FeedbackCreate(BaseModel):
    """Schema for creating new feedback."""
    name: str = Field(..., min_length=2, max_length=100, description="Customer name")
    email: EmailStr = Field(..., description="Customer email")
    rating: int = Field(..., ge=1, le=5, description="Rating from 1-5")
    comment: str = Field(..., min_length=10, max_length=2000, description="Feedback comment")

    @field_validator("name", "comment", mode="before")
    @classmethod
    def strip_whitespace(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip()
        return v

    @field_validator("email", mode="before")
    @classmethod
    def lowercase_email(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip().lower()
        return v


class Feedback(BaseModel):
    """Schema for feedback response."""
    id: UUID
    name: str
    email: str
    rating: int
    comment: str
    createdAt: datetime

    model_config = ConfigDict(from_attributes=True)


class FeedbackResponse(BaseModel):
    """Response wrapper for single feedback."""
    success: bool
    data: Feedback
    message: str


class Pagination(BaseModel):
    """Pagination metadata."""
    currentPage: int
    totalPages: int
    totalItems: int
    itemsPerPage: int


class FeedbackListResponse(BaseModel):
    """Response wrapper for feedback list with pagination."""
    success: bool
    data: list[Feedback]
    pagination: Pagination


class ValidationError(BaseModel):
    """Field validation error."""
    field: str
    message: str


class ErrorResponse(BaseModel):
    """Error response wrapper."""
    success: bool = False
    errors: list[ValidationError]


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    timestamp: datetime
    services: dict[str, str]
