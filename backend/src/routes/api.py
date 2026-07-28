"""API routes for feedback endpoints."""
import math
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse
from pydantic import ValidationError as PydanticValidationError

from src.schemas import (
    FeedbackCreate,
    FeedbackResponse,
    FeedbackListResponse,
    Pagination,
    HealthResponse,
    ErrorResponse,
    ValidationError,
)
from src.services.core import create_feedback, get_all_feedback, get_feedback_by_id


router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(
        status="healthy",
        timestamp=datetime.now(timezone.utc),
        services={
            "database": "connected",
            "api": "running",
        },
    )


@router.post("/api/feedback", response_model=FeedbackResponse, status_code=201)
async def submit_feedback(data: FeedbackCreate) -> FeedbackResponse:
    """Submit new feedback."""
    feedback = create_feedback(data)
    return FeedbackResponse(
        success=True,
        data=feedback,
        message="Feedback submitted successfully",
    )


@router.get("/api/feedback", response_model=FeedbackListResponse)
async def list_feedback(
    page: int = Query(default=1, ge=1, description="Page number"),
    limit: int = Query(default=20, ge=1, le=100, description="Items per page"),
    sort: str = Query(default="createdAt", description="Sort field"),
    order: str = Query(default="desc", pattern="^(asc|desc)$", description="Sort order"),
) -> FeedbackListResponse:
    """Get all feedback with pagination."""
    feedback_list, total = get_all_feedback(
        page=page,
        limit=limit,
        sort=sort,
        order=order,
        mask_emails=True,
    )
    
    total_pages = math.ceil(total / limit) if total > 0 else 1
    
    return FeedbackListResponse(
        success=True,
        data=feedback_list,
        pagination=Pagination(
            currentPage=page,
            totalPages=total_pages,
            totalItems=total,
            itemsPerPage=limit,
        ),
    )


@router.get("/api/feedback/{feedback_id}")
async def get_feedback(feedback_id: str):
    """Get single feedback by ID."""
    feedback = get_feedback_by_id(feedback_id)
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not found")
    return {
        "success": True,
        "data": feedback,
    }
