from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from datetime import date
import io

from src.database import get_store
from src.services import core
from src.schemas import (
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    LoginRequest, LoginResponse,
    RequestCreate, RequestUpdate, RequestResponse, RequestListResponse,
    RequestDetailResponse, RequestSummary, BulkUpdateRequest,
    CommentCreate, CommentResponse, CommentsListResponse,
    ActivityLogResponse, ActivityListResponse,
    CategoryCreate, CategoryUpdate, CategoryResponse, CategoriesListResponse,
    DashboardMetrics, RecentRequestsResponse,
    ReportsSummary, AgentPerformance, AgentPerformanceResponse,
    SettingsUpdate, SettingsResponse,
)

router = APIRouter()


# Health Check
@router.get("/health")
def get_health(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Auth Endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout")
def logout(store: dict[str, Any] = Depends(get_store)):
    return {"message": "Logged out successfully"}


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, role=role, status=status, search=search, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if not result:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/metrics", response_model=DashboardMetrics)
def get_dashboard_metrics(
    user_id: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_metrics(store, user_id=user_id, role=role)


@router.get("/dashboard/recent-requests", response_model=RecentRequestsResponse)
def get_recent_requests(
    user_id: Optional[str] = Query(default=None),
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_requests(store, user_id=user_id, limit=limit)


# Request Endpoints
@router.get("/requests", response_model=RequestListResponse)
def get_requests(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    requester_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_requests(
        store, search=search, status=status, priority=priority, category=category,
        assignee_id=assignee_id, requester_id=requester_id,
        date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/requests", response_model=RequestResponse, status_code=201)
def create_request(body: RequestCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_request(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=400, detail=result)
    return result


@router.put("/requests/bulk")
def bulk_update_requests(body: BulkUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    count = core.bulk_update_requests(store, body)
    return {"updated_count": count, "message": f"Updated {count} requests"}


@router.get("/requests/export")
def export_requests(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    csv_content = core.export_requests(
        store, status=status, priority=priority, category=category,
        date_from=date_from, date_to=date_to
    )
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=requests.csv"}
    )


@router.get("/requests/{request_id}", response_model=RequestDetailResponse)
def get_request(request_id: str, store: dict[str, Any] = Depends(get_store)):
    request = core.get_request_detail(store, request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.put("/requests/{request_id}", response_model=RequestResponse)
def update_request(request_id: str, body: RequestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_request(store, request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Request not found")
    if isinstance(result, str):
        raise HTTPException(status_code=400, detail=result)
    return result


@router.delete("/requests/{request_id}", status_code=204)
def delete_request(request_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_request(store, request_id):
        raise HTTPException(status_code=404, detail="Request not found")
    return None


# Comments Endpoints
@router.get("/requests/{request_id}/comments", response_model=CommentsListResponse)
def get_request_comments(
    request_id: str,
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_request_comments(store, request_id, comment_type=type)
    if result is None:
        raise HTTPException(status_code=404, detail="Request not found")
    return result


@router.post("/requests/{request_id}/comments", response_model=CommentResponse, status_code=201)
def create_comment(request_id: str, body: CommentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_comment(store, request_id, body)
    if isinstance(result, str):
        raise HTTPException(status_code=404, detail=result)
    return result


# Activity Log Endpoint
@router.get("/requests/{request_id}/activity", response_model=ActivityListResponse)
def get_request_activity(request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_request_activity(store, request_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Request not found")
    return result


# Category Endpoints
@router.get("/categories", response_model=CategoriesListResponse)
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_category(store, body)
    if not result:
        raise HTTPException(status_code=400, detail="Category slug already exists")
    return result


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(category_id: str, body: CategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_category(store, category_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_category(store, category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return None


# Reports Endpoints
@router.get("/reports/summary", response_model=ReportsSummary)
def get_reports_summary(
    date_range: str = Query(default="30d"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reports_summary(store, date_range=date_range, date_from=date_from, date_to=date_to, agent_id=agent_id)


@router.get("/reports/agent-performance", response_model=AgentPerformanceResponse)
def get_agent_performance(
    date_range: str = Query(default="30d"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agent_performance(store, date_range=date_range, date_from=date_from, date_to=date_to)


@router.get("/reports/export")
def export_reports(
    date_range: str = Query(default="30d"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    csv_content = core.export_reports(store, date_range=date_range, date_from=date_from, date_to=date_to)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=reports.csv"}
    )


# Settings Endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)