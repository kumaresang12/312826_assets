"""API routes for the Feedback Form Application."""

import csv
import io
from datetime import datetime, timezone
from typing import Optional, List

from fastapi import APIRouter, HTTPException, Query, Response

from src.schemas import (
    FeedbackCreate,
    Feedback,
    FeedbackWithMessage,
    FeedbackListResponse,
    PaginationInfo,
    AnalyticsSummary,
    RecentActivity,
    RatingDistributionItem,
    RatingDistributionResponse,
    TrendDataPoint,
    TrendsResponse,
    HealthResponse,
    ReadyResponse,
)
from src.services.core import (
    create_feedback,
    get_feedback_by_id,
    delete_feedback,
    list_feedback,
    get_analytics_summary,
    get_rating_distribution,
    get_trends,
    get_all_feedback_for_export,
)

router = APIRouter()


# ============ Health Check Endpoints ============

@router.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check() -> HealthResponse:
    """Kubernetes liveness probe."""
    return HealthResponse(status="healthy", service="feedback-api")


@router.get("/ready", response_model=ReadyResponse, tags=["Health"])
async def readiness_check() -> ReadyResponse:
    """Kubernetes readiness probe."""
    return ReadyResponse(status="ready", database="connected")


@router.get("/api/health", response_model=HealthResponse, tags=["Health"])
async def api_health_check() -> HealthResponse:
    """API health check."""
    return HealthResponse(status="healthy", service="feedback-api")


# ============ Feedback Endpoints ============

@router.post(
    "/api/v1/feedback",
    response_model=FeedbackWithMessage,
    status_code=201,
    tags=["Feedback"]
)
async def submit_feedback(data: FeedbackCreate) -> FeedbackWithMessage:
    """Submit new feedback."""
    feedback = create_feedback(rating=data.rating, comment=data.comment)
    
    return FeedbackWithMessage(
        id=feedback["id"],
        rating=feedback["rating"],
        comment=feedback["comment"],
        createdAt=feedback["created_at"],
        message="Feedback submitted successfully"
    )


@router.get(
    "/api/v1/feedback",
    response_model=FeedbackListResponse,
    tags=["Feedback"]
)
async def get_feedback_list(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=50, description="Items per page"),
    startDate: Optional[str] = Query(None, description="Start date (ISO 8601)"),
    endDate: Optional[str] = Query(None, description="End date (ISO 8601)"),
    rating: Optional[str] = Query(None, description="Rating filter (comma-separated, e.g. '4,5')"),
) -> FeedbackListResponse:
    """Get paginated list of all feedback."""
    # Parse dates
    start_dt = None
    end_dt = None
    
    if startDate:
        try:
            start_dt = datetime.fromisoformat(startDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid startDate format")
    
    if endDate:
        try:
            end_dt = datetime.fromisoformat(endDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid endDate format")
    
    # Parse ratings filter
    ratings_list = None
    if rating:
        try:
            ratings_list = [int(r.strip()) for r in rating.split(",")]
            # Validate ratings are 1-5
            for r in ratings_list:
                if r < 1 or r > 5:
                    raise ValueError()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid rating filter")
    
    result = list_feedback(
        page=page,
        limit=limit,
        start_date=start_dt,
        end_date=end_dt,
        ratings=ratings_list,
    )
    
    feedback_items = [
        Feedback(
            id=f["id"],
            rating=f["rating"],
            comment=f["comment"],
            createdAt=f["created_at"]
        )
        for f in result["data"]
    ]
    
    pagination = PaginationInfo(
        currentPage=result["pagination"]["current_page"],
        totalPages=result["pagination"]["total_pages"],
        totalItems=result["pagination"]["total_items"],
        itemsPerPage=result["pagination"]["items_per_page"]
    )
    
    return FeedbackListResponse(data=feedback_items, pagination=pagination)


@router.get(
    "/api/v1/feedback/{feedback_id}",
    response_model=Feedback,
    tags=["Feedback"]
)
async def get_single_feedback(feedback_id: str) -> Feedback:
    """Get a single feedback entry by ID."""
    feedback = get_feedback_by_id(feedback_id)
    
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not found")
    
    return Feedback(
        id=feedback["id"],
        rating=feedback["rating"],
        comment=feedback["comment"],
        createdAt=feedback["created_at"]
    )


@router.delete(
    "/api/v1/feedback/{feedback_id}",
    status_code=204,
    tags=["Feedback"]
)
async def remove_feedback(feedback_id: str) -> None:
    """Delete a feedback entry."""
    deleted = delete_feedback(feedback_id)
    
    if not deleted:
        raise HTTPException(status_code=404, detail="Feedback not found")


# ============ Analytics Endpoints ============

@router.get(
    "/api/v1/analytics/summary",
    response_model=AnalyticsSummary,
    tags=["Analytics"]
)
async def get_summary(
    startDate: Optional[str] = Query(None, description="Start date (ISO 8601)"),
    endDate: Optional[str] = Query(None, description="End date (ISO 8601)"),
) -> AnalyticsSummary:
    """Get aggregate analytics metrics."""
    start_dt = None
    end_dt = None
    
    if startDate:
        try:
            start_dt = datetime.fromisoformat(startDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid startDate format")
    
    if endDate:
        try:
            end_dt = datetime.fromisoformat(endDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid endDate format")
    
    summary = get_analytics_summary(start_date=start_dt, end_date=end_dt)
    
    return AnalyticsSummary(
        totalSubmissions=summary["total_submissions"],
        averageRating=summary["average_rating"],
        ratingBreakdown=summary["rating_breakdown"],
        recentActivity=RecentActivity(
            last24Hours=summary["recent_activity"]["last_24_hours"],
            last7Days=summary["recent_activity"]["last_7_days"]
        )
    )


@router.get(
    "/api/v1/analytics/distribution",
    response_model=RatingDistributionResponse,
    tags=["Analytics"]
)
async def get_distribution(
    startDate: Optional[str] = Query(None, description="Start date (ISO 8601)"),
    endDate: Optional[str] = Query(None, description="End date (ISO 8601)"),
) -> RatingDistributionResponse:
    """Get rating distribution with counts and percentages."""
    start_dt = None
    end_dt = None
    
    if startDate:
        try:
            start_dt = datetime.fromisoformat(startDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid startDate format")
    
    if endDate:
        try:
            end_dt = datetime.fromisoformat(endDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid endDate format")
    
    distribution = get_rating_distribution(start_date=start_dt, end_date=end_dt)
    
    items = [
        RatingDistributionItem(
            rating=d["rating"],
            count=d["count"],
            percentage=d["percentage"]
        )
        for d in distribution
    ]
    
    return RatingDistributionResponse(distribution=items)


@router.get(
    "/api/v1/analytics/trends",
    response_model=TrendsResponse,
    tags=["Analytics"]
)
async def get_trend_data(
    period: str = Query("day", description="Grouping period: day, week, month"),
    startDate: Optional[str] = Query(None, description="Start date (ISO 8601)"),
    endDate: Optional[str] = Query(None, description="End date (ISO 8601)"),
) -> TrendsResponse:
    """Get time-series trends for ratings and submissions."""
    if period not in ["day", "week", "month"]:
        raise HTTPException(status_code=400, detail="Invalid period. Use day, week, or month")
    
    start_dt = None
    end_dt = None
    
    if startDate:
        try:
            start_dt = datetime.fromisoformat(startDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid startDate format")
    
    if endDate:
        try:
            end_dt = datetime.fromisoformat(endDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid endDate format")
    
    trends = get_trends(period=period, start_date=start_dt, end_date=end_dt)
    
    data_points = [
        TrendDataPoint(
            date=d["date"],
            averageRating=d["average_rating"],
            count=d["count"]
        )
        for d in trends["data"]
    ]
    
    return TrendsResponse(period=trends["period"], data=data_points)


# ============ Export Endpoint ============

@router.get(
    "/api/v1/export/csv",
    tags=["Export"]
)
async def export_csv(
    startDate: Optional[str] = Query(None, description="Start date (ISO 8601)"),
    endDate: Optional[str] = Query(None, description="End date (ISO 8601)"),
    rating: Optional[str] = Query(None, description="Rating filter (comma-separated)"),
) -> Response:
    """Export feedback data as CSV file."""
    start_dt = None
    end_dt = None
    
    if startDate:
        try:
            start_dt = datetime.fromisoformat(startDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid startDate format")
    
    if endDate:
        try:
            end_dt = datetime.fromisoformat(endDate.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid endDate format")
    
    ratings_list = None
    if rating:
        try:
            ratings_list = [int(r.strip()) for r in rating.split(",")]
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid rating filter")
    
    feedback_data = get_all_feedback_for_export(
        start_date=start_dt,
        end_date=end_dt,
        ratings=ratings_list,
    )
    
    # Generate CSV
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header row
    writer.writerow(["ID", "Rating", "Comment", "Timestamp"])
    
    # Data rows
    for f in feedback_data:
        writer.writerow([
            f["id"],
            f["rating"],
            f["comment"] or "",
            f["created_at"].isoformat()
        ])
    
    csv_content = output.getvalue()
    output.close()
    
    # Generate filename with current date
    filename = f"feedback_export_{datetime.now(timezone.utc).strftime('%Y%m%d')}.csv"
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
