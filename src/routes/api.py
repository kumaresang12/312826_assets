from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    CourseCreate, CourseUpdate, CourseResponse, CourseListResponse,
    DashboardMetrics, AtRiskListResponse, ReportRequest, ReportResponse,
    BulkAttendanceRequest, BulkAttendanceResponse, ImportResponse,
    StudentStatus, AttendanceStatus, ReportFormat
)
from src.services import core

router = APIRouter()

# ============================================================
# STUDENT ENDPOINTS
# ============================================================

@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[StudentStatus] = Query(default=None),
    program: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, status=status.value if status else None,
        program=program, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")

@router.get("/students/export")
def export_students(
    format: ReportFormat = Query(...),
    status: Optional[StudentStatus] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    file_stream, filename, media_type = core.export_students(
        store, format=format.value, status=status.value if status else None
    )
    return StreamingResponse(
        file_stream,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.post("/students/import", response_model=ImportResponse, status_code=201)
def import_students(file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    return core.import_students(store, file)

# ============================================================
# ATTENDANCE ENDPOINTS
# ============================================================

@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[AttendanceStatus] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, student_id=student_id, course_id=course_id,
        date_from=date_from, date_to=date_to, status=status.value if status else None,
        page=page, page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def record_attendance(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.record_attendance(store, body)

@router.get("/attendance/{id}", response_model=AttendanceResponse)
def get_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance(id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.delete("/attendance/{id}", status_code=204)
def delete_attendance(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_attendance(store, id):
        raise HTTPException(status_code=404, detail="Attendance record not found")

@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_record_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_record_attendance(store, body.records)

# ============================================================
# COURSE ENDPOINTS
# ============================================================

@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(store, search=search, department=department, page=page, page_size=page_size)

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_course(store, body)

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{id}", response_model=CourseResponse)
def update_course(id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    course = core.update_course(store, id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.delete("/courses/{id}", status_code=204)
def delete_course(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_course(store, id):
        raise HTTPException(status_code=404, detail="Course not found")

@router.get("/courses/{id}/roster", response_model=List[StudentResponse])
def get_course_roster(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_course(store, id):
        raise HTTPException(status_code=404, detail="Course not found")
    return core.get_course_roster(store, id)

# ============================================================
# ANALYTICS ENDPOINTS
# ============================================================

@router.get("/analytics/dashboard", response_model=DashboardMetrics)
def get_dashboard_metrics(
    role: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_metrics(store, role=role)

@router.get("/analytics/at-risk-students", response_model=AtRiskListResponse)
def get_at_risk_students(
    threshold: float = Query(default=75, ge=0, le=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_at_risk_students(store, threshold=threshold, page=page, page_size=page_size)

@router.post("/analytics/reports", response_model=ReportResponse, status_code=201)
def generate_report(body: ReportRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_report(store, body)

@router.get("/analytics/reports/{id}", response_model=ReportResponse)
def get_report(id: str, store: dict[str, Any] = Depends(get_store)):
    report = core.get_report(store, id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

@router.get("/analytics/reports/{id}/download")
def download_report(id: str, store: dict[str, Any] = Depends(get_store)):
    file_stream, filename, media_type = core.download_report(store, id)
    if not file_stream:
        raise HTTPException(status_code=404, detail="Report not found or not completed")
    return StreamingResponse(
        file_stream,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )