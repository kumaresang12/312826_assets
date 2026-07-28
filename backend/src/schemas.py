from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class FeedbackCategory(str, Enum):
    CUSTOMER_FEEDBACK = "customer_feedback"
    EMPLOYEE_SATISFACTION = "employee_satisfaction"


class FeedbackTag(str, Enum):
    PRODUCT = "product"
    SUPPORT = "support"
    WORKPLACE = "workplace"
    MANAGEMENT = "management"
    COMPENSATION = "compensation"
    GENERAL = "general"


class FeedbackCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5, description="Rating from 1 to 5")
    comment: str = Field(..., min_length=10, max_length=1000, description="Feedback comment")
    category: FeedbackCategory
    tags: list[FeedbackTag] = Field(default_factory=list)

    @field_validator("comment")
    @classmethod
    def validate_comment_not_whitespace(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Comment cannot be empty or whitespace only")
        return v.strip()


class Feedback(BaseModel):
    id: str
    rating: int
    comment: str
    category: FeedbackCategory
    tags: list[FeedbackTag]
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True, "by_alias": True}


class FeedbackResponse(BaseModel):
    success: bool = True
    data: Feedback


class FeedbackListItem(BaseModel):
    id: str
    rating: int
    comment: str
    category: FeedbackCategory
    tags: list[FeedbackTag]
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True, "by_alias": True}


class PaginationInfo(BaseModel):
    current_page: int = Field(alias="currentPage")
    total_pages: int = Field(alias="totalPages")
    total_items: int = Field(alias="totalItems")
    items_per_page: int = Field(alias="itemsPerPage")

    model_config = {"populate_by_name": True, "by_alias": True}


class FeedbackListData(BaseModel):
    feedback: list[FeedbackListItem]
    pagination: PaginationInfo


class FeedbackListResponse(BaseModel):
    success: bool = True
    data: FeedbackListData


class AuthVerifyRequest(BaseModel):
    password: str


class AuthVerifyResponse(BaseModel):
    success: bool = True
    token: str
    expires_in: int = Field(alias="expiresIn")

    model_config = {"populate_by_name": True, "by_alias": True}


class ErrorDetail(BaseModel):
    code: str
    message: str
    attempts_remaining: Optional[int] = Field(default=None, alias="attemptsRemaining")

    model_config = {"populate_by_name": True, "by_alias": True}


class ErrorResponse(BaseModel):
    success: bool = False
    error: ErrorDetail
