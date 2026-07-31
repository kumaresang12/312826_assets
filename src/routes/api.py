from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestCaseListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Application Routes
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None, max_length=100),
    wave: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store,
        search=search,
        wave=wave,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_application(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Defect Routes
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None, max_length=100),
    application_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_defects(
        store,
        search=search,
        application_id=application_id,
        severity=severity,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_defect(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Test Case Routes
@router.get("/test-cases", response_model=TestCaseListResponse)
def list_test_cases(
    search: Optional[str] = Query(default=None, max_length=100),
    application_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_cases(
        store,
        search=search,
        application_id=application_id,
        test_type=test_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(
    body: TestCaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_test_case(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def get_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_case(store, test_case_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.put("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def update_test_case(
    test_case_id: str,
    body: TestCaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_case(store, test_case_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.delete("/test-cases/{test_case_id}", status_code=204)
def delete_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_test_case(store, test_case_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)