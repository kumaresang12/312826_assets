import os
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Query, Request
from pydantic import ValidationError

from src.schemas import (
    AuthVerifyRequest,
    AuthVerifyResponse,
    ErrorDetail,
    ErrorResponse,
    Feedback,
    FeedbackCategory,
    FeedbackCreate,
    FeedbackListData,
    FeedbackListItem,
    FeedbackListResponse,
    FeedbackResponse,
    PaginationInfo,
)
from src.services.core import (
    check_auth_lockout,
    check_rate_limit,
    create_feedback,
    create_session_token,
    get_feedback_list,
    hash_ip,
    record_auth_attempt,
    validate_session_token,
    verify_password,
)

router = APIRouter()


def get_client_ip(request: Request) -> str:
    """Get client IP from request."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.get("/api/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "healthy"}


@router.post("/api/feedback", status_code=201)
async def submit_feedback(data: FeedbackCreate, request: Request) -> FeedbackResponse | ErrorResponse:
    """Submit new feedback."""
    ip = get_client_ip(request)
    ip_hash = hash_ip(ip)
    
    # Check rate limit
    max_requests = int(os.getenv("RATE_LIMIT_MAX_REQUESTS", "10"))
    window_ms = int(os.getenv("RATE_LIMIT_WINDOW_MS", "60000"))
    
    if not check_rate_limit(ip_hash, max_requests, window_ms):
        raise HTTPException(
            status_code=429,
            detail={
                "success": False,
                "error": {
                    "code": "RATE_LIMITED",
                    "message": "Too many submissions. Please wait and try again.",
                },
            },
        )
    
    # Create feedback
    feedback = create_feedback(data, ip)
    
    return FeedbackResponse(
        data=Feedback(
            id=feedback["id"],
            rating=feedback["rating"],
            comment=feedback["comment"],
            category=FeedbackCategory(feedback["category"]),
            tags=feedback["tags"],
            createdAt=feedback["created_at"],
        )
    )


@router.post("/api/auth/verify")
async def verify_auth(data: AuthVerifyRequest, request: Request) -> AuthVerifyResponse | ErrorResponse:
    """Verify admin password."""
    ip = get_client_ip(request)
    ip_hash = hash_ip(ip)
    
    # Check lockout
    is_locked, attempts_remaining = check_auth_lockout(ip_hash)
    
    if is_locked:
        raise HTTPException(
            status_code=429,
            detail={
                "success": False,
                "error": {
                    "code": "LOCKED_OUT",
                    "message": "Too many attempts. Try again in 5 minutes.",
                    "attemptsRemaining": 0,
                },
            },
        )
    
    # Verify password
    if verify_password(data.password):
        record_auth_attempt(ip_hash, success=True)
        token, expires_in = create_session_token()
        return AuthVerifyResponse(token=token, expiresIn=expires_in)
    
    # Failed attempt
    attempts_remaining = record_auth_attempt(ip_hash, success=False)
    
    raise HTTPException(
        status_code=401,
        detail={
            "success": False,
            "error": {
                "code": "INVALID_PASSWORD",
                "message": "Incorrect password",
                "attemptsRemaining": attempts_remaining,
            },
        },
    )


@router.get("/api/feedback")
async def list_feedback(
    request: Request,
    authorization: Optional[str] = Header(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
    category: Optional[str] = Query(default=None),
    min_rating: Optional[int] = Query(default=None, alias="minRating", ge=1, le=5),
    max_rating: Optional[int] = Query(default=None, alias="maxRating", ge=1, le=5),
    start_date: Optional[str] = Query(default=None, alias="startDate"),
    end_date: Optional[str] = Query(default=None, alias="endDate"),
) -> FeedbackListResponse:
    """Get paginated feedback list (protected)."""
    # Validate authorization
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail={
                "success": False,
                "error": {
                    "code": "UNAUTHORIZED",
                    "message": "Authorization token required",
                },
            },
        )
    
    token = authorization[7:]  # Remove "Bearer " prefix
    
    if not validate_session_token(token):
        raise HTTPException(
            status_code=401,
            detail={
                "success": False,
                "error": {
                    "code": "INVALID_TOKEN",
                    "message": "Invalid or expired session token",
                },
            },
        )
    
    # Parse dates if provided
    parsed_start_date = None
    parsed_end_date = None
    
    if start_date:
        try:
            parsed_start_date = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail={
                    "success": False,
                    "error": {
                        "code": "INVALID_DATE",
                        "message": "Invalid startDate format. Use ISO format.",
                    },
                },
            )
    
    if end_date:
        try:
            parsed_end_date = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail={
                    "success": False,
                    "error": {
                        "code": "INVALID_DATE",
                        "message": "Invalid endDate format. Use ISO format.",
                    },
                },
            )
    
    # Get feedback
    feedback_items, total_items = get_feedback_list(
        page=page,
        limit=limit,
        category=category,
        min_rating=min_rating,
        max_rating=max_rating,
        start_date=parsed_start_date,
        end_date=parsed_end_date,
    )
    
    # Calculate pagination
    total_pages = (total_items + limit - 1) // limit if total_items > 0 else 1
    
    return FeedbackListResponse(
        data=FeedbackListData(
            feedback=[
                FeedbackListItem(
                    id=fb["id"],
                    rating=fb["rating"],
                    comment=fb["comment"],
                    category=FeedbackCategory(fb["category"]),
                    tags=fb["tags"],
                    createdAt=fb["created_at"],
                )
                for fb in feedback_items
            ],
            pagination=PaginationInfo(
                currentPage=page,
                totalPages=total_pages,
                totalItems=total_items,
                itemsPerPage=limit,
            ),
        )
    )
