"""Pydantic schemas for the Feedback Form API."""

from datetime import datetime
from typing import Optional, Dict, List

from pydantic import BaseModel, Field, field_validator


# ============ Feedback Schemas ============

class FeedbackCreate(BaseModel):
    """Schema for creating new feedback."""
    rating: int = Field(..., ge=1, le=5, description="Star rating from 1-5")
    comment: Optional[str] = Field(None, max_length=1000, description="Optional feedback comment")

    @field_validator("comment")
    @classmethod
    def sanitize_comment(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        # Trim whitespace
        v = v.strip()
        if not v:
            return None
        # Basic sanitization: remove script tags
        import re
        v = re.sub(r"<script[^>]*>.*?</script>", "", v, flags=re.IGNORECASE | re.DOTALL)
        v = re.sub(r"<[^>]+>", "", v)  # Remove all HTML tags
        return v


class Feedback(BaseModel):
    """Schema for feedback response."""
    id: str
    rating: int
    comment: Optional[str]
    created_at: datetime = Field(alias="createdAt")

    model_config = {"populate_by_name": True}


class FeedbackWithMessage(Feedback):
    """Schema for feedback creation response."""
    message: str = "Feedback submitted successfully"


class PaginationInfo(BaseModel):
    """Schema for pagination metadata."""
    current_page: int = Field(alias="currentPage")
    total_pages: int = Field(alias="totalPages")
    total_items: int = Field(alias="totalItems")
    items_per_page: int = Field(alias="itemsPerPage")

    model_config = {"populate_by_name": True}


class FeedbackListResponse(BaseModel):
    """Schema for paginated feedback list."""
    data: List[Feedback]
    pagination: PaginationInfo


# ============ Analytics Schemas ============

class RatingBreakdown(BaseModel):
    """Rating counts by star level."""
    one: int = Field(alias="1", default=0)
    two: int = Field(alias="2", default=0)
    three: int = Field(alias="3", default=0)
    four: int = Field(alias="4", default=0)
    five: int = Field(alias="5", default=0)

    model_config = {"populate_by_name": True}


class RecentActivity(BaseModel):
    """Recent submission counts."""
    last_24_hours: int = Field(alias="last24Hours")
    last_7_days: int = Field(alias="last7Days")

    model_config = {"populate_by_name": True}


class AnalyticsSummary(BaseModel):
    """Overall analytics summary."""
    total_submissions: int = Field(alias="totalSubmissions")
    average_rating: float = Field(alias="averageRating")
    rating_breakdown: Dict[str, int] = Field(alias="ratingBreakdown")
    recent_activity: RecentActivity = Field(alias="recentActivity")

    model_config = {"populate_by_name": True}


class RatingDistributionItem(BaseModel):
    """Single item in rating distribution."""
    rating: int
    count: int
    percentage: float


class RatingDistributionResponse(BaseModel):
    """Rating distribution response."""
    distribution: List[RatingDistributionItem]


class TrendDataPoint(BaseModel):
    """Single data point for trends."""
    date: str
    average_rating: float = Field(alias="averageRating")
    count: int

    model_config = {"populate_by_name": True}


class TrendsResponse(BaseModel):
    """Time series trends response."""
    period: str
    data: List[TrendDataPoint]


# ============ Health Check Schemas ============

class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "healthy"
    service: str = "feedback-api"


class ReadyResponse(BaseModel):
    """Readiness check response."""
    status: str = "ready"
    database: str = "connected"
