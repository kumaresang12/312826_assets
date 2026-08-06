from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    ValidationErrorUpdate, ValidationErrorResponse, ValidationErrorListResponse,
    ValidationResultResponse,
    ExportBatchCreate, ExportBatchResponse, ExportBatchListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    intake_channel: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_students(
        store,
        search=search,
        status=status,
        intake_channel=intake_channel,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.post("/students/{student_id}/validate", response_model=ValidationResultResponse)
def validate_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.validate_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


# Validation Error endpoints
@router.get("/validation-errors", response_model=ValidationErrorListResponse)
def list_validation_errors(
    student_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    resolved: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_validation_errors(
        store,
        student_id=student_id,
        severity=severity,
        resolved=resolved,
        page=page,
        page_size=page_size,
    )


@router.get("/validation-errors/{error_id}", response_model=ValidationErrorResponse)
def get_validation_error(
    error_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation_error(store, error_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation error not found")
    return result


@router.put("/validation-errors/{error_id}", response_model=ValidationErrorResponse)
def update_validation_error(
    error_id: str,
    body: ValidationErrorUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_validation_error(store, error_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation error not found")
    return result


# Export Batch endpoints
@router.get("/export-batches", response_model=ExportBatchListResponse)
def list_export_batches(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_export_batches(
        store,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/export-batches", response_model=ExportBatchResponse, status_code=201)
def create_export_batch(
    body: Optional[ExportBatchCreate] = None,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_export_batch(store, body)


@router.get("/export-batches/{batch_id}", response_model=ExportBatchResponse)
def get_export_batch(
    batch_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_export_batch(store, batch_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Export batch not found")
    return result


@router.post("/export-batches/{batch_id}/retry", response_model=ExportBatchResponse)
def retry_export_batch(
    batch_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.retry_export_batch(store, batch_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Export batch not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)