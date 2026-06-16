from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from datetime import date
import io

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentDetailResponse,
    EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactResponse,
    AddressCreate, AddressUpdate, AddressResponse,
    AuditLogResponse, ImportJobCreate, ImportJobResponse,
    DashboardStatsResponse, DuplicateCheckRequest, DuplicateCheckResponse,
    PaginatedStudentsResponse, PaginatedAuditLogsResponse, PaginatedImportJobsResponse
)
from src.services import core

router = APIRouter()


# Student endpoints
@router.get("/students", response_model=PaginatedStudentsResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    gender: Optional[str] = Query(default=None),
    ethnicity: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    primary_language: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, gender=gender, ethnicity=ethnicity,
        grade_level=grade_level, status=status, primary_language=primary_language,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)


@router.get("/students/export")
def export_students(
    status: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_students(store, status=status, grade_level=grade_level)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=students_export.csv"}
    )


@router.post("/students/check-duplicate", response_model=DuplicateCheckResponse)
def check_duplicate_student(body: DuplicateCheckRequest, store: dict[str, Any] = Depends(get_store)):
    return core.check_duplicate_student(store, body)


@router.get("/students/{student_id}", response_model=StudentDetailResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)


# Emergency Contact endpoints
@router.get("/students/{student_id}/emergency-contacts", response_model=List[EmergencyContactResponse])
def list_student_emergency_contacts(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_student_emergency_contacts(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.post("/students/{student_id}/emergency-contacts", response_model=EmergencyContactResponse, status_code=201)
def create_emergency_contact(student_id: str, body: EmergencyContactCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_emergency_contact(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/emergency-contacts/{contact_id}", response_model=EmergencyContactResponse)
def update_emergency_contact(contact_id: str, body: EmergencyContactUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_emergency_contact(store, contact_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return result


@router.delete("/emergency-contacts/{contact_id}", status_code=204)
def delete_emergency_contact(contact_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_emergency_contact(store, contact_id)
    if not success:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return Response(status_code=204)


# Address endpoints
@router.get("/students/{student_id}/addresses", response_model=List[AddressResponse])
def list_student_addresses(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_student_addresses(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.post("/students/{student_id}/addresses", response_model=AddressResponse, status_code=201)
def create_address(student_id: str, body: AddressCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_address(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/addresses/{address_id}", response_model=AddressResponse)
def update_address(address_id: str, body: AddressUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_address(store, address_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Address not found")
    return result


@router.delete("/addresses/{address_id}", status_code=204)
def delete_address(address_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_address(store, address_id)
    if not success:
        raise HTTPException(status_code=404, detail="Address not found")
    return Response(status_code=204)


# Audit Log endpoints
@router.get("/audit-logs", response_model=PaginatedAuditLogsResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    performed_by: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_audit_logs(
        store, entity_type=entity_type, entity_id=entity_id, action=action,
        performed_by=performed_by, date_from=date_from, date_to=date_to,
        page=page, page_size=page_size
    )


# Import Job endpoints
@router.get("/import-jobs", response_model=PaginatedImportJobsResponse)
def list_import_jobs(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_import_jobs(store, status=status, page=page, page_size=page_size)


@router.post("/import-jobs", response_model=ImportJobResponse, status_code=201)
def create_import_job(body: ImportJobCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_import_job(store, body)


@router.get("/import-jobs/{job_id}", response_model=ImportJobResponse)
def get_import_job(job_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_import_job(store, job_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Import job not found")
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)