from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UtilityCreate, UtilityUpdate, UtilityResponse, UtilityListResponse,
    MigrationJobCreate, MigrationJobUpdate, MigrationJobResponse, MigrationJobListResponse,
    TestResultCreate, TestResultResponse, TestResultListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Utility Endpoints
@router.get("/utilities", response_model=UtilityListResponse)
def list_utilities(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    risk_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_utilities(
        store,
        search=search,
        status=status,
        risk_level=risk_level,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/utilities", response_model=UtilityResponse, status_code=201)
def create_utility(
    body: UtilityCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_utility(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Utility with this name already exists")
    return result


@router.get("/utilities/{utility_id}", response_model=UtilityResponse)
def get_utility(
    utility_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_utility(store, utility_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Utility not found")
    return result


@router.put("/utilities/{utility_id}", response_model=UtilityResponse)
def update_utility(
    utility_id: str,
    body: UtilityUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_utility(store, utility_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Utility not found")
    if result == "name_conflict":
        raise HTTPException(status_code=400, detail="Utility with this name already exists")
    return result


@router.delete("/utilities/{utility_id}", status_code=204)
def delete_utility(
    utility_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_utility(store, utility_id)
    if not result:
        raise HTTPException(status_code=404, detail="Utility not found")
    return None


# Migration Job Endpoints
@router.get("/migration-jobs", response_model=MigrationJobListResponse)
def list_migration_jobs(
    utility_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migration_jobs(
        store,
        utility_id=utility_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/migration-jobs", response_model=MigrationJobResponse, status_code=201)
def create_migration_job(
    body: MigrationJobCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_migration_job(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Utility not found")
    return result


@router.get("/migration-jobs/{job_id}", response_model=MigrationJobResponse)
def get_migration_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_migration_job(store, job_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration job not found")
    return result


@router.put("/migration-jobs/{job_id}", response_model=MigrationJobResponse)
def update_migration_job(
    job_id: str,
    body: MigrationJobUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_migration_job(store, job_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration job not found")
    return result


@router.delete("/migration-jobs/{job_id}", status_code=204)
def delete_migration_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_migration_job(store, job_id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration job not found")
    return None


# Test Result Endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    job_id: Optional[str] = Query(default=None),
    utility_id: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_results(
        store,
        job_id=job_id,
        utility_id=utility_id,
        passed=passed,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_test_result(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration job not found")
    return result


@router.get("/test-results/{result_id}", response_model=TestResultResponse)
def get_test_result(
    result_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_result(store, result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{result_id}", status_code=204)
def delete_test_result(
    result_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_test_result(store, result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)