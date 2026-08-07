from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, Optional, List

from src.database import get_store
from src.services import core
from src.schemas import (
    UploadBatchResponse,
    UploadBatchListResponse,
    StudentResponse,
    StudentDetailResponse,
    StudentListResponse,
    StudentUpdateRequest,
    ApprovalRequest,
    RejectionRequest,
    ValidationResponse,
    ValidationListResponse,
    ValidationOverrideRequest,
    ProgramResponse,
    ProgramListResponse,
    ProgramCreateRequest,
    ProgramUpdateRequest,
    EnrollmentTermResponse,
    EnrollmentTermListResponse,
    EnrollmentTermCreateRequest,
    EnrollmentTermUpdateRequest,
    DashboardStatsResponse,
    RecentUploadsResponse,
    PendingReviewsResponse,
)

router = APIRouter()


# Upload Batch Endpoints
@router.get("/upload-batches", response_model=UploadBatchListResponse)
def list_upload_batches(
    status: Optional[str] = Query(default=None),
    uploaded_by: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_upload_batches(
        store,
        status=status,
        uploaded_by=uploaded_by,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size,
    )


@router.post("/upload-batches", response_model=UploadBatchResponse, status_code=201)
async def create_upload_batch(
    file: UploadFile = File(...),
    uploaded_by: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = await core.create_upload_batch(store, file, uploaded_by)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/upload-batches/{id}", response_model=UploadBatchResponse)
def get_upload_batch(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    batch = core.get_upload_batch(store, id)
    if not batch:
        raise HTTPException(status_code=404, detail="Upload batch not found")
    return batch


@router.delete("/upload-batches/{id}", status_code=204)
def delete_upload_batch(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_upload_batch(store, id):
        raise HTTPException(status_code=404, detail="Upload batch not found")
    return None


@router.post("/upload-batches/{id}/reprocess", response_model=UploadBatchResponse)
def reprocess_upload_batch(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reprocess_upload_batch(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Upload batch not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    status: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    enrollment_term_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    has_validation_errors: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_students(
        store,
        status=status,
        program_id=program_id,
        enrollment_term_id=enrollment_term_id,
        search=search,
        has_validation_errors=has_validation_errors,
        page=page,
        page_size=page_size,
    )


@router.get("/students/{id}", response_model=StudentDetailResponse)
def get_student(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{id}", response_model=StudentDetailResponse)
def update_student(
    id: str,
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/students/{id}/approve", response_model=StudentDetailResponse)
def approve_student(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_student(store, id, body.approved_by, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/students/{id}/reject", response_model=StudentDetailResponse)
def reject_student(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_student(store, id, body.rejected_by, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/students/{id}/validations", response_model=ValidationListResponse)
def get_student_validations(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student_validations(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.post(
    "/students/{id}/validations/{validation_id}/override",
    response_model=ValidationResponse,
)
def override_validation(
    id: str,
    validation_id: str,
    body: ValidationOverrideRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.override_validation(
        store, id, validation_id, body.overridden_by, body.reason
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Program Endpoints
@router.get("/programs", response_model=ProgramListResponse)
def list_programs(
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_programs(
        store,
        is_active=is_active,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(
    body: ProgramCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_program(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/programs/{id}", response_model=ProgramResponse)
def get_program(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    program = core.get_program(store, id)
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    return program


@router.put("/programs/{id}", response_model=ProgramResponse)
def update_program(
    id: str,
    body: ProgramUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_program(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.delete("/programs/{id}", status_code=204)
def delete_program(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_program(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    if result is False:
        raise HTTPException(
            status_code=422, detail="Cannot delete program with enrolled students"
        )
    return None


# Enrollment Term Endpoints
@router.get("/enrollment-terms", response_model=EnrollmentTermListResponse)
def list_enrollment_terms(
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_enrollment_terms(
        store,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/enrollment-terms", response_model=EnrollmentTermResponse, status_code=201)
def create_enrollment_term(
    body: EnrollmentTermCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_enrollment_term(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/enrollment-terms/{id}", response_model=EnrollmentTermResponse)
def get_enrollment_term(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    term = core.get_enrollment_term(store, id)
    if not term:
        raise HTTPException(status_code=404, detail="Enrollment term not found")
    return term


@router.put("/enrollment-terms/{id}", response_model=EnrollmentTermResponse)
def update_enrollment_term(
    id: str,
    body: EnrollmentTermUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_enrollment_term(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment term not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/enrollment-terms/{id}", status_code=204)
def delete_enrollment_term(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_enrollment_term(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment term not found")
    if result is False:
        raise HTTPException(
            status_code=422, detail="Cannot delete enrollment term with enrolled students"
        )
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-uploads", response_model=RecentUploadsResponse)
def get_recent_uploads(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_uploads(store, limit)


@router.get("/dashboard/pending-reviews", response_model=PendingReviewsResponse)
def get_pending_reviews(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pending_reviews(store, limit)