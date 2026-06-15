from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from typing import Any, List, Optional
import io

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    DuplicateListResponse, MergeStudentsRequest, BulkImportResponse,
    EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactResponse, EmergencyContactListResponse,
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse,
    AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecordResponse, AttendanceListResponse,
    BulkAttendanceRequest, BulkAttendanceResponse, AttendanceSummary,
    DashboardStats, AttendanceTrendsResponse, ChronicAbsenteeismListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    NotificationCreate, NotificationUpdate, NotificationResponse, NotificationListResponse,
    ReportCreate, ReportResponse, ReportListResponse,
    ScheduledReportCreate, ScheduledReportUpdate, ScheduledReportResponse, ScheduledReportListResponse,
    AuditLogListResponse, AuditLogResponse,
    SettingsUpdate, SettingsResponse,
    AcademicYearCreate, AcademicYearUpdate, AcademicYearResponse, AcademicYearListResponse
)
from src.services import core

router = APIRouter()


# Health check is in main.py

# Student endpoints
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
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, grade_level=grade_level, section=section,
        status=status, chronic_absenteeism=chronic_absenteeism,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    if body.class_id and body.class_id not in store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.create_student(store, body)


@router.post("/students/bulk-import", response_model=BulkImportResponse, status_code=201)
async def bulk_import_students(
    file: UploadFile = File(...),
    skip_duplicates: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store)
):
    content = await file.read()
    return core.bulk_import_students(store, content, file.filename, skip_duplicates)


@router.get("/students/duplicates", response_model=DuplicateListResponse)
def list_duplicate_students(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_duplicate_students(store, page=page, page_size=page_size)


@router.post("/students/merge", response_model=StudentResponse)
def merge_students(body: MergeStudentsRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.merge_students(store, body.primary_student_id, body.merge_student_ids)
    if result is None:
        raise HTTPException(status_code=404, detail="Primary student not found")
    return result


@router.get("/students/export")
def export_students(
    format: str = Query(...),
    grade_level: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    content, content_type, filename = core.export_students(
        store, format=format, grade_level=grade_level, section=section, status=status
    )
    return StreamingResponse(
        io.BytesIO(content),
        media_type=content_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.class_id and body.class_id not in store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.update_student(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/students/{id}/attendance-summary", response_model=AttendanceSummary)
def get_student_attendance_summary(
    id: str,
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student_attendance_summary(store, id, start_date, end_date)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/students/{id}/audit-logs", response_model=AuditLogListResponse)
def get_student_audit_logs(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    if id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_entity_audit_logs(store, "student", id, page, page_size)


# Emergency Contact endpoints
@router.get("/emergency-contacts", response_model=EmergencyContactListResponse)
def list_emergency_contacts(
    student_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_emergency_contacts(store, student_id=student_id, page=page, page_size=page_size)


@router.post("/emergency-contacts", response_model=EmergencyContactResponse, status_code=201)
def create_emergency_contact(body: EmergencyContactCreate, store: dict[str, Any] = Depends(get_store)):
    if body.student_id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    existing = [c for c in store["emergency_contacts"].values() if c["student_id"] == body.student_id]
    if len(existing) >= 5:
        raise HTTPException(status_code=422, detail="Maximum 5 emergency contacts per student")
    return core.create_emergency_contact(store, body)


@router.get("/emergency-contacts/{id}", response_model=EmergencyContactResponse)
def get_emergency_contact(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_emergency_contact(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return result


@router.put("/emergency-contacts/{id}", response_model=EmergencyContactResponse)
def update_emergency_contact(id: str, body: EmergencyContactUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_emergency_contact(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return result


@router.delete("/emergency-contacts/{id}", status_code=204)
def delete_emergency_contact(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_emergency_contact(store, id):
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return None


# Class endpoints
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
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store, search=search, grade_level=grade_level, academic_year=academic_year,
        teacher_id=teacher_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    if body.teacher_id and body.teacher_id not in store["users"]:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return core.create_class(store, body)


@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.teacher_id and body.teacher_id not in store["users"]:
        raise HTTPException(status_code=404, detail="Teacher not found")
    result = core.update_class(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    students_in_class = [s for s in store["students"].values() if s.get("class_id") == id]
    if students_in_class:
        raise HTTPException(status_code=422, detail="Cannot delete class with assigned students")
    if not core.delete_class(store, id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{id}/students", response_model=StudentListResponse)
def list_class_students(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    if id not in store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_class_students(store, id, page=page, page_size=page_size)


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, student_id=student_id, class_id=class_id, date=date,
        start_date=start_date, end_date=end_date, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(body: AttendanceRecordCreate, store: dict[str, Any] = Depends(get_store)):
    if body.student_id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    if body.class_id not in store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    existing = [r for r in store["attendance_records"].values()
                if r["student_id"] == body.student_id and r["class_id"] == body.class_id
                and r["date"] == body.date]
    if existing:
        raise HTTPException(status_code=422, detail="Attendance record already exists for this student/class/date")
    return core.create_attendance_record(store, body)


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_create_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    if body.class_id not in store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    for record in body.records:
        if record.student_id not in store["students"]:
            raise HTTPException(status_code=404, detail=f"Student {record.student_id} not found")
    return core.bulk_create_attendance(store, body)


@router.get("/attendance/export")
def export_attendance(
    format: str = Query(...),
    class_id: Optional[str] = Query(default=None),
    start_date: str = Query(...),
    end_date: str = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    content, content_type, filename = core.export_attendance(
        store, format=format, class_id=class_id, start_date=start_date, end_date=end_date
    )
    return StreamingResponse(
        io.BytesIO(content),
        media_type=content_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/attendance/{id}", response_model=AttendanceRecordResponse)
def get_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{id}", response_model=AttendanceRecordResponse)
def update_attendance_record(id: str, body: AttendanceRecordUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_record(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{id}", status_code=204)
def delete_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_attendance_record(store, id):
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date=date)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrendsResponse)
def get_attendance_trends(
    period: str = Query(...),
    class_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_trends(store, period=period, class_id=class_id, grade_level=grade_level)


@router.get("/dashboard/chronic-absenteeism", response_model=ChronicAbsenteeismListResponse)
def get_chronic_absenteeism_alerts(
    threshold: float = Query(default=15, ge=0, le=100),
    class_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_chronic_absenteeism_alerts(
        store, threshold=threshold, class_id=class_id, page=page, page_size=page_size
    )


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store, search=search, role=role, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    existing = [u for u in store["users"].values() if u["email"] == body.email]
    if existing:
        raise HTTPException(status_code=422, detail="Email already exists")
    return core.create_user(store, body)


@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(
        store, type=type, status=status, student_id=student_id,
        start_date=start_date, end_date=end_date, page=page, page_size=page_size
    )


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(body: NotificationCreate, store: dict[str, Any] = Depends(get_store)):
    if body.student_id and body.student_id not in store["students"]:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_notification(store, body)


@router.get("/notifications/{id}", response_model=NotificationResponse)
def get_notification(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.put("/notifications/{id}", response_model=NotificationResponse)
def update_notification(id: str, body: NotificationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_notification(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/{id}/resend", response_model=NotificationResponse)
def resend_notification(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.resend_notification(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


# Report endpoints
@router.get("/reports", response_model=ReportListResponse)
def list_reports(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_reports(
        store, type=type, status=status, start_date=start_date, end_date=end_date,
        page=page, page_size=page_size
    )


@router.post("/reports", response_model=ReportResponse, status_code=201)
def generate_report(body: ReportCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_report(store, body)


@router.get("/reports/{id}", response_model=ReportResponse)
def get_report(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.delete("/reports/{id}", status_code=204)
def delete_report(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_report(store, id):
        raise HTTPException(status_code=404, detail="Report not found")
    return None


@router.get("/reports/{id}/download")
def download_report(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Report not found")
    if result.get("status") != "completed":
        raise HTTPException(status_code=404, detail="Report not ready for download")
    content = core.get_report_content(store, id)
    return StreamingResponse(
        io.BytesIO(content),
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"attachment; filename={result.get('file_name', 'report')}"}
    )


# Scheduled Report endpoints
@router.get("/scheduled-reports", response_model=ScheduledReportListResponse)
def list_scheduled_reports(
    type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_scheduled_reports(store, type=type, is_active=is_active, page=page, page_size=page_size)


@router.post("/scheduled-reports", response_model=ScheduledReportResponse, status_code=201)
def create_scheduled_report(body: ScheduledReportCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_scheduled_report(store, body)


@router.get("/scheduled-reports/{id}", response_model=ScheduledReportResponse)
def get_scheduled_report(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_scheduled_report(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    return result


@router.put("/scheduled-reports/{id}", response_model=ScheduledReportResponse)
def update_scheduled_report(id: str, body: ScheduledReportUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_scheduled_report(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    return result


@router.delete("/scheduled-reports/{id}", status_code=204)
def delete_scheduled_report(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_scheduled_report(store, id):
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    return None


# Audit Log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store, entity_type=entity_type, entity_id=entity_id, action=action,
        user_id=user_id, start_date=start_date, end_date=end_date,
        page=page, page_size=page_size
    )


# Settings endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)


# Academic Year endpoints
@router.get("/academic-years", response_model=AcademicYearListResponse)
def list_academic_years(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_academic_years(store, page=page, page_size=page_size)


@router.post("/academic-years", response_model=AcademicYearResponse, status_code=201)
def create_academic_year(body: AcademicYearCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_academic_year(store, body)


@router.get("/academic-years/{id}", response_model=AcademicYearResponse)
def get_academic_year(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_academic_year(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Academic year not found")
    return result


@router.put("/academic-years/{id}", response_model=AcademicYearResponse)
def update_academic_year(id: str, body: AcademicYearUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_academic_year(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Academic year not found")
    return result


@router.delete("/academic-years/{id}", status_code=204)
def delete_academic_year(id: str, store: dict[str, Any] = Depends(get_store)):
    classes_in_year = [c for c in store["classes"].values() if c.get("academic_year") == store["academic_years"].get(id, {}).get("name")]
    if classes_in_year:
        raise HTTPException(status_code=422, detail="Cannot delete academic year with existing classes")
    if not core.delete_academic_year(store, id):
        raise HTTPException(status_code=404, detail="Academic year not found")
    return None