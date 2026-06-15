"""API route handlers."""
from datetime import date
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse

from src.database import get_store
from src.schemas import (
    AcademicYearCreateRequest,
    AcademicYearListResponse,
    AcademicYearResponse,
    AcademicYearUpdateRequest,
    AddStudentToClassRequest,
    AttendanceCreateRequest,
    AttendanceListResponse,
    AttendanceResponse,
    AttendanceTrendsResponse,
    AttendanceUpdateRequest,
    AuditLogListResponse,
    AuditLogResponse,
    AuditTrailListResponse,
    BulkAttendanceRequest,
    BulkAttendanceResponse,
    BulkImportResponse,
    ChronicAbsenteeismResponse,
    ClassCreateRequest,
    ClassEnrollmentResponse,
    ClassListResponse,
    ClassResponse,
    ClassUpdateRequest,
    DashboardStatsResponse,
    DashboardWidgetsResponse,
    DashboardWidgetsUpdateRequest,
    DuplicateStudentListResponse,
    EmergencyContactCreateRequest,
    EmergencyContactListResponse,
    EmergencyContactResponse,
    EmergencyContactUpdateRequest,
    MergeStudentsRequest,
    NotificationCreateRequest,
    NotificationListResponse,
    NotificationResponse,
    NotificationUpdateRequest,
    ReportGenerateRequest,
    ReportListResponse,
    ReportResponse,
    ReportScheduleCreateRequest,
    ReportScheduleListResponse,
    ReportScheduleResponse,
    ReportScheduleUpdateRequest,
    SettingsResponse,
    SettingsUpdateRequest,
    StudentCreateRequest,
    StudentListResponse,
    StudentResponse,
    StudentUpdateRequest,
    UserCreateRequest,
    UserListResponse,
    UserResponse,
    UserUpdateRequest,
)
from src.services import core

router = APIRouter()


# Student Routes
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    chronic_absenteeism: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all students with filtering and pagination."""
    return core.get_students(
        store,
        search=search,
        grade_level=grade_level,
        section=section,
        status=status,
        chronic_absenteeism=chronic_absenteeism,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new student record."""
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/students/bulk-import", response_model=BulkImportResponse, status_code=201)
async def bulk_import_students(
    file: UploadFile = File(...),
    skip_duplicates: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store),
):
    """Bulk import students from CSV/Excel."""
    content = await file.read()
    return core.bulk_import_students(store, content, file.filename or "", skip_duplicates)


@router.get("/students/duplicates", response_model=DuplicateStudentListResponse)
def list_duplicate_students(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List potential duplicate student records."""
    return core.list_duplicate_students(store, page=page, page_size=page_size)


@router.post("/students/merge", response_model=StudentResponse)
def merge_students(
    body: MergeStudentsRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Merge duplicate student records."""
    result = core.merge_students(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/export")
def export_students(
    format: str = Query(...),
    include_emergency_contacts: bool = Query(default=True),
    grade_level: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Export student directory."""
    result = core.export_students(
        store,
        format=format,
        include_emergency_contacts=include_emergency_contacts,
        grade_level=grade_level,
        section=section,
    )
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return StreamingResponse(
        iter([result["content"]]),
        media_type=result["media_type"],
        headers={"Content-Disposition": f"attachment; filename={result['filename']}"},
    )


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get student by ID."""
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update student record."""
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete student record."""
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/students/{student_id}/audit-trail", response_model=AuditTrailListResponse)
def get_student_audit_trail(
    student_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get audit trail for student record."""
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_entity_audit_trail(store, "student", student_id, page=page, page_size=page_size)


@router.get("/students/{student_id}/attendance", response_model=AttendanceListResponse)
def get_student_attendance(
    student_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get attendance records for a student."""
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_attendance_records(
        store,
        student_id=student_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


# Emergency Contact Routes
@router.get("/emergency-contacts", response_model=EmergencyContactListResponse)
def list_emergency_contacts(
    student_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all emergency contacts."""
    return core.get_emergency_contacts(store, student_id=student_id, page=page, page_size=page_size)


@router.post("/emergency-contacts", response_model=EmergencyContactResponse, status_code=201)
def create_emergency_contact(
    body: EmergencyContactCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create emergency contact for a student."""
    result = core.create_emergency_contact(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/emergency-contacts/{contact_id}", response_model=EmergencyContactResponse)
def get_emergency_contact(
    contact_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get emergency contact by ID."""
    result = core.get_emergency_contact(store, contact_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return result


@router.put("/emergency-contacts/{contact_id}", response_model=EmergencyContactResponse)
def update_emergency_contact(
    contact_id: str,
    body: EmergencyContactUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update emergency contact."""
    result = core.update_emergency_contact(store, contact_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return result


@router.delete("/emergency-contacts/{contact_id}", status_code=204)
def delete_emergency_contact(
    contact_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete emergency contact."""
    if not core.delete_emergency_contact(store, contact_id):
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return None


# Class Routes
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    search: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    teacher_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all classes."""
    return core.get_classes(
        store,
        search=search,
        grade_level=grade_level,
        academic_year=academic_year,
        teacher_id=teacher_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new class."""
    result = core.create_class(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get class by ID."""
    result = core.get_class(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: str,
    body: ClassUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update class."""
    result = core.update_class(store, class_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete class."""
    if not core.delete_class(store, class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{class_id}/students", response_model=StudentListResponse)
def list_class_students(
    class_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List students in a class."""
    cls = core.get_class(store, class_id)
    if cls is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_class_students(store, class_id, page=page, page_size=page_size)


@router.post("/classes/{class_id}/students", response_model=ClassEnrollmentResponse, status_code=201)
def add_student_to_class(
    class_id: str,
    body: AddStudentToClassRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Add student to class."""
    result = core.add_student_to_class(store, class_id, body.student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class or student not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/classes/{class_id}/students/{student_id}", status_code=204)
def remove_student_from_class(
    class_id: str,
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove student from class."""
    if not core.remove_student_from_class(store, class_id, student_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Attendance Routes
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List attendance records with filtering."""
    return core.get_attendance_records(
        store,
        class_id=class_id,
        student_id=student_id,
        date_filter=date,
        start_date=start_date,
        end_date=end_date,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def mark_attendance(
    body: AttendanceCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Mark attendance for a single student."""
    result = core.mark_attendance(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student or class not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_mark_attendance(
    body: BulkAttendanceRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Bulk mark attendance for a class."""
    result = core.bulk_mark_attendance(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get attendance record by ID."""
    result = core.get_attendance(store, attendance_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: str,
    body: AttendanceUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update/correct attendance record."""
    result = core.update_attendance(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete attendance record."""
    if not core.delete_attendance(store, attendance_id):
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


@router.get("/attendance/{attendance_id}/audit-trail", response_model=AuditTrailListResponse)
def get_attendance_audit_trail(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get audit trail for attendance correction."""
    attendance = core.get_attendance(store, attendance_id)
    if attendance is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return core.get_entity_audit_trail(store, "attendance", attendance_id, page=1, page_size=100)


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store, date_filter=date)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrendsResponse)
def get_attendance_trends(
    period: str = Query(default="month"),
    class_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Get attendance trends over time."""
    return core.get_attendance_trends(store, period=period, class_id=class_id, grade_level=grade_level)


@router.get("/dashboard/chronic-absenteeism", response_model=ChronicAbsenteeismResponse)
def get_chronic_absenteeism_alerts(
    grade_level: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get students with chronic absenteeism (>15%)."""
    return core.get_chronic_absenteeism_alerts(
        store, grade_level=grade_level, class_id=class_id, page=page, page_size=page_size
    )


@router.get("/dashboard/widgets", response_model=DashboardWidgetsResponse)
def get_dashboard_widgets(
    store: dict[str, Any] = Depends(get_store),
):
    """Get user's dashboard widget configuration."""
    return core.get_dashboard_widgets(store)


@router.put("/dashboard/widgets", response_model=DashboardWidgetsResponse)
def update_dashboard_widgets(
    body: DashboardWidgetsUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update dashboard widget configuration."""
    return core.update_dashboard_widgets(store, body)


# Notification Routes
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List notifications."""
    return core.get_notifications(
        store,
        type_filter=type,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(
    body: NotificationCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a manual notification."""
    result = core.create_notification(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Recipient not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get notification by ID."""
    result = core.get_notification(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.put("/notifications/{notification_id}", response_model=NotificationResponse)
def update_notification(
    notification_id: str,
    body: NotificationUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update notification status."""
    result = core.update_notification(store, notification_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.delete("/notifications/{notification_id}", status_code=204)
def delete_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete notification."""
    if not core.delete_notification(store, notification_id):
        raise HTTPException(status_code=404, detail="Notification not found")
    return None


@router.post("/notifications/{notification_id}/resend", response_model=NotificationResponse)
def resend_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Resend a failed notification."""
    result = core.resend_notification(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Report Routes
@router.get("/reports", response_model=ReportListResponse)
def list_reports(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List generated reports."""
    return core.get_reports(
        store,
        type_filter=type,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.post("/reports", response_model=ReportResponse, status_code=201)
def generate_report(
    body: ReportGenerateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Generate a new report."""
    result = core.generate_report(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(
    report_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get report by ID."""
    result = core.get_report(store, report_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.delete("/reports/{report_id}", status_code=204)
def delete_report(
    report_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete report."""
    if not core.delete_report(store, report_id):
        raise HTTPException(status_code=404, detail="Report not found")
    return None


@router.get("/reports/{report_id}/download")
def download_report(
    report_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Download generated report file."""
    result = core.download_report(store, report_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Report not found or not completed")
    return StreamingResponse(
        iter([result["content"]]),
        media_type=result["media_type"],
        headers={"Content-Disposition": f"attachment; filename={result['filename']}"},
    )


# Report Schedule Routes
@router.get("/report-schedules", response_model=ReportScheduleListResponse)
def list_report_schedules(
    type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List scheduled reports."""
    return core.get_report_schedules(
        store, type_filter=type, is_active=is_active, page=page, page_size=page_size
    )


@router.post("/report-schedules", response_model=ReportScheduleResponse, status_code=201)
def create_report_schedule(
    body: ReportScheduleCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a scheduled report."""
    result = core.create_report_schedule(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/report-schedules/{schedule_id}", response_model=ReportScheduleResponse)
def get_report_schedule(
    schedule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get report schedule by ID."""
    result = core.get_report_schedule(store, schedule_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return result


@router.put("/report-schedules/{schedule_id}", response_model=ReportScheduleResponse)
def update_report_schedule(
    schedule_id: str,
    body: ReportScheduleUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update report schedule."""
    result = core.update_report_schedule(store, schedule_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return result


@router.delete("/report-schedules/{schedule_id}", status_code=204)
def delete_report_schedule(
    schedule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete report schedule."""
    if not core.delete_report_schedule(store, schedule_id):
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return None


# User Routes
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List system users."""
    return core.get_users(
        store,
        search=search,
        role=role,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new user."""
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get user by ID."""
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update user."""
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete user."""
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Audit Log Routes
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List system audit logs."""
    return core.get_audit_logs(
        store,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.get("/audit-logs/{log_id}", response_model=AuditLogResponse)
def get_audit_log(
    log_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get audit log by ID."""
    result = core.get_audit_log(store, log_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result


# Settings Routes
@router.get("/settings", response_model=SettingsResponse)
def get_settings(
    store: dict[str, Any] = Depends(get_store),
):
    """Get system settings."""
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(
    body: SettingsUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update system settings."""
    return core.update_settings(store, body)


# Academic Year Routes
@router.get("/academic-years", response_model=AcademicYearListResponse)
def list_academic_years(
    is_current: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List academic years."""
    return core.get_academic_years(store, is_current=is_current, page=page, page_size=page_size)


@router.post("/academic-years", response_model=AcademicYearResponse, status_code=201)
def create_academic_year(
    body: AcademicYearCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create academic year."""
    result = core.create_academic_year(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/academic-years/{year_id}", response_model=AcademicYearResponse)
def get_academic_year(
    year_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get academic year by ID."""
    result = core.get_academic_year(store, year_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Academic year not found")
    return result


@router.put("/academic-years/{year_id}", response_model=AcademicYearResponse)
def update_academic_year(
    year_id: str,
    body: AcademicYearUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update academic year."""
    result = core.update_academic_year(store, year_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Academic year not found")
    return result


@router.delete("/academic-years/{year_id}", status_code=204)
def delete_academic_year(
    year_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete academic year."""
    if not core.delete_academic_year(store, year_id):
        raise HTTPException(status_code=404, detail="Academic year not found")
    return None