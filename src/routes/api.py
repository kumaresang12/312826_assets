from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    UserRequest, UserResponse, UserListResponse,
    SettingRequest, SettingResponse,
    MetricsResponse,
    ReportRequest, ReportResponse, ReportListResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, search=search, role=role, status=status, page=page, page_size=page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)

# Settings endpoints
@router.get("/settings", response_model=List[SettingResponse])
def get_settings(
    category: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_settings(store, category=category)

@router.put("/settings/{key}", response_model=SettingResponse)
def update_setting(key: str, body: SettingRequest, store: dict[str, Any] = Depends(get_store)):
    setting = core.update_setting(store, key, body)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    return setting

# Dashboard metrics endpoint
@router.get("/dashboard/metrics", response_model=MetricsResponse)
def get_dashboard_metrics(
    period: str = Query("30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_metrics(store, period=period)

# Reports endpoints
@router.get("/reports", response_model=ReportListResponse)
def get_reports(
    category: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_reports(store, category=category, page=page, page_size=page_size)

@router.post("/reports", response_model=ReportResponse, status_code=201)
def generate_report(body: ReportRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_report(store, body)

@router.get("/reports/{id}", response_model=ReportResponse)
def get_report(id: str, store: dict[str, Any] = Depends(get_store)):
    report = core.get_report(store, id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

@router.delete("/reports/{id}", status_code=204)
def delete_report(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_report(store, id):
        raise HTTPException(status_code=404, detail="Report not found")
    return Response(status_code=204)

@router.get("/reports/{id}/download")
def download_report(
    id: str,
    format: str = Query("csv"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.download_report(store, id, format)