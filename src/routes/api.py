import csv
import io
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    ImportResult, AuditLogListResponse, DashboardStats
)
from src.services import core

router = APIRouter()


@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at", enum=["full_name", "student_id", "email", "created_at"]),
    order: str = Query(default="desc", enum=["asc", "desc"]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_students(store, search=search, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/students/export")
def export_students_csv(store: dict[str, Any] = Depends(get_store)):
    csv_content = core.export_students_csv(store)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=students.csv"}
    )


@router.post("/students/import", response_model=ImportResult, status_code=201)
async def import_students_csv(file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a CSV")
    
    content = await file.read()
    try:
        decoded = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 encoded")
    
    result = core.import_students_csv(store, decoded)
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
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
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None, enum=["CREATE", "UPDATE", "DELETE", "IMPORT"]),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_audit_logs(
        store,
        entity_id=entity_id,
        action=action,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )


@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)