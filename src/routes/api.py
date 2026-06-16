"""API route handlers."""
from datetime import date
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import StreamingResponse

from src.database import get_store
from src.schemas import (
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentListResponse,
    ClassCreate,
    ClassUpdate,
    ClassResponse,
    ClassListResponse,
    ClassRosterResponse,
    EnrollmentCreate,
    EnrollmentResponse,
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceResponse,
    AttendanceListResponse,
    AttendanceBulkCreateRequest,
    AttendanceBulkCreateResponse,
    DashboardAnalyticsResponse,
    AttendanceSummaryResponse,
    AtRiskStudentsResponse,
    ReportGenerateRequest,
    ReportGenerateResponse,
    ReportResponse,
    SyncStudentsRequest,
    SyncAttendanceRequest,
    SyncJobResponse,
    AlertResponse,
    AlertListResponse,
    BulkImportResponse,
)
from src.services import core

router = APIRouter()


# ============================================================================
# STUDENT ENDPOINTS
# ============================================================================
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    program: Optional[str] = Query(None),
    enrollment_year: Optional[int] = Query(None, ge=2000),
    sort_by: str = Query("last_name"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all students with filtering, sorting, and pagination."""
    return core.get_students(
        store,
        search=search,
        status=status,
        program=program,
        enrollment_year=enrollment_year,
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
    """Create a new student."""
    return core.create_student(store, body)


@router.get("/students/{id}", response_model=StudentResponse)
def get_student(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get student by ID."""
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{id}", response_model=StudentResponse)
def update_student(
    id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update student information."""
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{id}", status_code=204)
def delete_student(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Soft delete a student (sets status to inactive)."""
    if not core.delete_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.post("/students/bulk-import", response_model=BulkImportResponse, status_code=201)
async def bulk_import_students(
    file: UploadFile = File(...),
    skip_duplicates: bool = Form(False),
    store: dict[str, Any] = Depends(get_store),
):
    """Bulk import students from CSV or XLSX file."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    content = await file.read()
    return core.bulk_import_students(store, content, file.filename, skip_duplicates)


@router.get("/students/export")
async def export_students(
    format: str = Query(...),
    status: Optional[str] = Query(None),
    program: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store),
):
    """Export students to CSV, XLSX, or PDF format."""
    if format not in ["csv", "xlsx", "pdf"]:
        raise HTTPException(status_code=400, detail="Invalid format")
    
    file_content, filename = core.export_students(store, format, status, program)
    return StreamingResponse(
        iter([file_content]),
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


# ============================================================================
# CLASS ENDPOINTS
# ============================================================================
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    search: Optional[str] = Query(None),
    term: Optional[str] = Query(None),
    instructor_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all classes with filtering and pagination."""
    return core.get_classes(
        store,
        search=search,
        term=term,
        instructor_id=instructor_id,
        page=page,
        page_size=page_size,
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new class."""
    return core.create_class(store, body)


@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get class by ID."""
    cls = core.get_class(store, id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(
    id: str,
    body: ClassUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update class information."""
    cls = core.update_class(store, id, body)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.delete("/classes/{id}", status_code=204)
def delete_class(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete class (cascade deletes enrollments and attendance records)."""
    if not core.delete_class(store, id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{id}/roster", response_model=ClassRosterResponse)
def get_class_roster(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get class roster with attendance statistics."""
    roster = core.get_class_roster(store, id)
    if roster is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return roster


# ============================================================================
# ENROLLMENT ENDPOINTS
# ============================================================================
@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(
    body: EnrollmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Enroll student in class."""
    return core.create_enrollment(store, body)


@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Drop enrollment."""
    if not core.delete_enrollment(store, id):
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# ============================================================================
# ATTENDANCE ENDPOINTS
# ============================================================================
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List attendance records with filtering."""
    return core.get_attendance_records(
        store,
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def record_attendance(
    body: AttendanceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Record attendance for a student."""
    return core.record_attendance(store, body)


@router.post("/attendance/bulk", response_model=AttendanceBulkCreateResponse, status_code=201)
def bulk_record_attendance(
    body: AttendanceBulkCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Bulk record attendance for multiple students."""
    return core.bulk_record_attendance(store, body)


@router.get("/attendance/{id}", response_model=AttendanceResponse)
def get_attendance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get attendance record by ID."""
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance(
    id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update attendance record."""
    record = core.update_attendance(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.delete("/attendance/{id}", status_code=204)
def delete_attendance(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete attendance record."""
    if not core.delete_attendance(store, id):
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


# ============================================================================
# ANALYTICS ENDPOINTS
# ============================================================================
@router.get("/analytics/dashboard", response_model=DashboardAnalyticsResponse)
def get_dashboard_analytics(
    role: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard analytics and metrics."""
    return core.get_dashboard_analytics(store, role, date_from, date_to)


@router.get("/analytics/attendance-summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    group_by: str = Query(...),
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    program: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store),
):
    """Get attendance summary aggregated by class, student, program, or date."""
    if group_by not in ["class", "student", "program", "date"]:
        raise HTTPException(status_code=400, detail="Invalid group_by parameter")
    
    return core.get_attendance_summary(
        store,
        group_by=group_by,
        class_id=class_id,
        student_id=student_id,
        program=program,
        date_from=date_from,
        date_to=date_to,
    )


@router.get("/analytics/at-risk-students", response_model=AtRiskStudentsResponse)
def get_at_risk_students(
    threshold: float = Query(75.0, ge=0, le=100),
    class_id: Optional[str] = Query(None),
    program: Optional[str] = Query(None),
    sort_by: str = Query("risk_score"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get at-risk students with attendance below threshold."""
    return core.get_at_risk_students(
        store,
        threshold=threshold,
        class_id=class_id,
        program=program,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


# ============================================================================
# REPORT ENDPOINTS
# ============================================================================
@router.post("/reports/generate", response_model=ReportGenerateResponse, status_code=201)
def generate_report(
    body: ReportGenerateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Generate custom report."""
    return core.generate_report(store, body)


@router.get("/reports/{id}")
def get_report(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get report status and download."""
    report = core.get_report(store, id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # If completed and format is supported, return file content
    if report["status"] == "completed" and report.get("file_content"):
        return StreamingResponse(
            iter([report["file_content"]]),
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename={report['filename']}"},
        )
    
    # Otherwise return status information
    return ReportResponse(**report)


# ============================================================================
# SYNC ENDPOINTS
# ============================================================================
@router.post("/sync/students", response_model=SyncJobResponse, status_code=201)
def sync_students_from_sis(
    body: SyncStudentsRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Sync students from SIS."""
    return core.sync_students_from_sis(store, body)


@router.post("/sync/attendance", response_model=SyncJobResponse, status_code=201)
def sync_attendance_to_sis(
    body: SyncAttendanceRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Sync attendance to SIS."""
    return core.sync_attendance_to_sis(store, body)


@router.get("/sync/jobs/{id}", response_model=SyncJobResponse)
def get_sync_job_status(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get sync job status."""
    job = core.get_sync_job_status(store, id)
    if not job:
        raise HTTPException(status_code=404, detail="Sync job not found")
    return job


# ============================================================================
# ALERT ENDPOINTS
# ============================================================================
@router.get("/alerts", response_model=AlertListResponse)
def get_alerts(
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List alerts with filtering."""
    return core.get_alerts(
        store,
        type=type,
        status=status,
        student_id=student_id,
        page=page,
        page_size=page_size,
    )


@router.post("/alerts/{id}/acknowledge", response_model=AlertResponse)
def acknowledge_alert(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Acknowledge an alert."""
    alert = core.acknowledge_alert(store, id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert