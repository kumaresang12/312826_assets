from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    TestResultCreate, TestResultResponse, TestResultListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_waves(
        store,
        status=status,
        complexity=complexity,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_wave(store, body)


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    wave = core.get_wave(store, wave_id)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return wave


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    wave = core.update_wave(store, wave_id, body)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return wave


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_wave(store, wave_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Wave not found")
    return Response(status_code=204)


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        wave_id=wave_id,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    wave = core.get_wave(store, body.wave_id)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return core.create_application(store, body)


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    app = core.get_application(store, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    if body.wave_id:
        wave = core.get_wave(store, body.wave_id)
        if not wave:
            raise HTTPException(status_code=404, detail="Wave not found")
    app = core.update_application(store, application_id, body)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_application(store, application_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Application not found")
    return Response(status_code=204)


# TestResult endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    application_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="run_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_results(
        store,
        application_id=application_id,
        test_type=test_type,
        passed=passed,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store),
):
    app = core.get_application(store, body.application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_test_result(store, body)


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_result(store, test_result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_test_result(store, test_result_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Test result not found")
    return Response(status_code=204)


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)