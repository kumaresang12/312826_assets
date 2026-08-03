from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    TestRunCreate, TestRunUpdate, TestRunResponse, TestRunListResponse,
    DashboardSummary, ErrorResponse
)
from src.services import core

router = APIRouter()


# Application Endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=4),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        search=search,
        wave=wave,
        status=status,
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
    result = core.create_application(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_application(store, application_id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return Response(status_code=204)


# Defect Endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None),
    application_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store,
        search=search,
        application_id=application_id,
        priority=priority,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_defect(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_defect(store, defect_id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect not found")
    return Response(status_code=204)


# TestRun Endpoints
@router.get("/test-runs", response_model=TestRunListResponse)
def list_test_runs(
    application_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="run_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_runs(
        store,
        application_id=application_id,
        test_type=test_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-runs", response_model=TestRunResponse, status_code=201)
def create_test_run(
    body: TestRunCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_test_run(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/test-runs/{test_run_id}", response_model=TestRunResponse)
def get_test_run(
    test_run_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_run(store, test_run_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test run not found")
    return result


@router.put("/test-runs/{test_run_id}", response_model=TestRunResponse)
def update_test_run(
    test_run_id: str,
    body: TestRunUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_test_run(store, test_run_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test run not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/test-runs/{test_run_id}", status_code=204)
def delete_test_run(
    test_run_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_test_run(store, test_run_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test run not found")
    return Response(status_code=204)


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)