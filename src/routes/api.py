from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from typing import Any, List, Optional
from datetime import date, datetime
import io

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactResponse,
    MedicalInfoUpdate, MedicalInfoResponse,
    DuplicateListResponse, MergeDuplicatesRequest,
    AttendanceCreate, AttendanceCorrection, AttendanceRecordResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse, ClassAttendanceResponse, StudentAttendanceHistoryResponse,
    DashboardStats, AttendanceTrendsResponse, ChronicAbsenteeListResponse,
    DashboardWidgetUpdate, DashboardWidgetResponse,
    NotificationCreate, NotificationResponse, NotificationListResponse,
    NotificationTemplateCreate, NotificationTemplateUpdate, NotificationTemplateResponse,
    ReportCreate, ReportResponse, ReportListResponse,
    ScheduledReportCreate, ScheduledReportUpdate, ScheduledReportResponse,
    WorkflowCreate, WorkflowUpdate, WorkflowResponse, WorkflowToggle,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    GradeCreate, GradeUpdate, GradeResponse,
    SectionCreate, SectionUpdate, SectionResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    AuditLogListResponse,
    SettingsUpdate, SettingsResponse,
    AcademicYearCreate, AcademicYearUpdate, AcademicYearResponse,
    BulkImportResponse,
)
from src.services import core

router = APIRouter()


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    chronic_absentee: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store, search=search, grade_level=grade_level, section=section,
        status=status, chronic_absentee=chronic_absentee, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.post("/students/bulk-import", response_model=BulkImportResponse, status_code=201)
async def bulk_import_students(
    file: UploadFile = File(...),
    skip_duplicates: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store),
):
    content = await file.read()
    return core.bulk_import_students(store, content, file.filename, skip_duplicates)


@router.get("/students/duplicates", response_model=DuplicateListResponse)
def list_duplicate_students(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_duplicate_students(store, page=page, page_size=page_size)


@router.post("/students/duplicates/merge", response_model=StudentResponse)
def merge_duplicate_students(
    body: MergeDuplicatesRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.merge_duplicate_students(store, body.primary_student_id, body.merge_student_ids)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/students/export")
def export_students(
    format: str = Query(...),
    grade_level: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    content, filename, media_type = core.export_students(store, format, grade_level, section, status)
    return StreamingResponse(
        io.BytesIO(content),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Emergency Contacts
@router.get("/students/{student_id}/emergency-contacts", response_model=List[EmergencyContactResponse])
def list_emergency_contacts(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.list_emergency_contacts(store, student_id)


@router.post("/students/{student_id}/emergency-contacts", response_model=EmergencyContactResponse, status_code=201)
def create_emergency_contact(student_id: str, body: EmergencyContactCreate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    result = core.create_emergency_contact(store, student_id, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.put("/students/{student_id}/emergency-contacts/{contact_id}", response_model=EmergencyContactResponse)
def update_emergency_contact(student_id: str, contact_id: str, body: EmergencyContactUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_emergency_contact(store, student_id, contact_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    return result


@router.delete("/students/{student_id}/emergency-contacts/{contact_id}", status_code=204)
def delete_emergency_contact(student_id: str, contact_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_emergency_contact(store, student_id, contact_id):
        raise HTTPException(status_code=404, detail="Contact not found")
    return None


# Medical Info
@router.get("/students/{student_id}/medical-info", response_model=MedicalInfoResponse)
def get_medical_info(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_medical_info(store, student_id)


@router.put("/students/{student_id}/medical-info", response_model=MedicalInfoResponse)
def update_medical_info(student_id: str, body: MedicalInfoUpdate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.update_medical_info(store, student_id, body)


# Student Attendance History
@router.get("/students/{student_id}/attendance", response_model=StudentAttendanceHistoryResponse)
def get_student_attendance(
    student_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_attendance(store, student_id, start_date, end_date, page, page_size)


# Student Audit Log
@router.get("/students/{student_id}/audit-log", response_model=AuditLogListResponse)
def get_student_audit_log(
    student_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_audit_log(store, student_id, page, page_size)


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    date_param: Optional[date] = Query(default=None, alias="date"),
    grade_level: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_attendance_records(store, date_param, grade_level, section, status, page, page_size)


@router.post("/attendance", response_model=AttendanceRecordResponse, status_code=201)
def mark_attendance(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_attendance(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_mark_attendance(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_mark_attendance(store, body)


@router.get("/attendance/by-class", response_model=ClassAttendanceResponse)
def get_class_attendance(
    date_param: date = Query(..., alias="date"),
    grade_level: str = Query(...),
    section: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_class_attendance(store, date_param, grade_level, section)


@router.get("/attendance/export")
def export_attendance(
    format: str = Query(...),
    report_type: str = Query(...),
    start_date: date = Query(...),
    end_date: date = Query(...),
    grade_level: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    content, filename, media_type = core.export_attendance(store, format, report_type, start_date, end_date, grade_level, section)
    return StreamingResponse(
        io.BytesIO(content),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/attendance/{attendance_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, attendance_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceRecordResponse)
def correct_attendance(attendance_id: str, body: AttendanceCorrection, store: dict[str, Any] = Depends(get_store)):
    result = core.correct_attendance(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_param: Optional[date] = Query(default=None, alias="date"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, date_param)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrendsResponse)
def get_attendance_trends(
    period: str = Query(...),
    grade_level: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_trends(store, period, grade_level)


@router.get("/dashboard/chronic-absentees", response_model=ChronicAbsenteeListResponse)
def get_chronic_absentees(
    threshold: float = Query(default=15),
    grade_level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chronic_absentees(store, threshold, grade_level, page, page_size)


@router.get("/dashboard/widgets", response_model=List[DashboardWidgetResponse])
def list_dashboard_widgets(store: dict[str, Any] = Depends(get_store)):
    return core.list_dashboard_widgets(store)


@router.put("/dashboard/widgets", response_model=List[DashboardWidgetResponse])
def update_dashboard_widgets(body: List[DashboardWidgetUpdate], store: dict[str, Any] = Depends(get_store)):
    return core.update_dashboard_widgets(store, body)


# Notification endpoints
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
    return core.list_notifications(store, type, status, start_date, end_date, page, page_size)


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def send_notification(body: NotificationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_notification(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/{notification_id}/resend", response_model=NotificationResponse)
def resend_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.resend_notification(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


# Notification Template endpoints
@router.get("/notification-templates", response_model=List[NotificationTemplateResponse])
def list_notification_templates(
    type: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    language: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notification_templates(store, type, channel, language)


@router.post("/notification-templates", response_model=NotificationTemplateResponse, status_code=201)
def create_notification_template(body: NotificationTemplateCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_notification_template(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/notification-templates/{template_id}", response_model=NotificationTemplateResponse)
def get_notification_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification_template(store, template_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Template not found")
    return result


@router.put("/notification-templates/{template_id}", response_model=NotificationTemplateResponse)
def update_notification_template(template_id: str, body: NotificationTemplateUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_notification_template(store, template_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Template not found")
    return result


@router.delete("/notification-templates/{template_id}", status_code=204)
def delete_notification_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_notification_template(store, template_id):
        raise HTTPException(status_code=404, detail="Template not found")
    return None


# Report endpoints
@router.get("/reports", response_model=ReportListResponse)
def list_reports(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_reports(store, type, status, page, page_size)


@router.post("/reports", response_model=ReportResponse, status_code=201)
def generate_report(body: ReportCreate, store: dict[str, Any] = Depends(get_store)):
    return core.generate_report(store, body)


@router.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report(store, report_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.delete("/reports/{report_id}", status_code=204)
def delete_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_report(store, report_id):
        raise HTTPException(status_code=404, detail="Report not found")
    return None


@router.get("/reports/{report_id}/download")
def download_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.download_report(store, report_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Report not found")
    content, filename, media_type = result
    return StreamingResponse(
        io.BytesIO(content),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# Scheduled Report endpoints
@router.get("/scheduled-reports", response_model=List[ScheduledReportResponse])
def list_scheduled_reports(store: dict[str, Any] = Depends(get_store)):
    return core.list_scheduled_reports(store)


@router.post("/scheduled-reports", response_model=ScheduledReportResponse, status_code=201)
def create_scheduled_report(body: ScheduledReportCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_scheduled_report(store, body)


@router.get("/scheduled-reports/{scheduled_report_id}", response_model=ScheduledReportResponse)
def get_scheduled_report(scheduled_report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_scheduled_report(store, scheduled_report_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    return result


@router.put("/scheduled-reports/{scheduled_report_id}", response_model=ScheduledReportResponse)
def update_scheduled_report(scheduled_report_id: str, body: ScheduledReportUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_scheduled_report(store, scheduled_report_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    return result


@router.delete("/scheduled-reports/{scheduled_report_id}", status_code=204)
def delete_scheduled_report(scheduled_report_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_scheduled_report(store, scheduled_report_id):
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    return None


# Workflow endpoints
@router.get("/workflows", response_model=List[WorkflowResponse])
def list_workflows(
    type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_workflows(store, type, is_active)


@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(body: WorkflowCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_workflow(store, body)


@router.get("/workflows/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_workflow(store, workflow_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(workflow_id: str, body: WorkflowUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_workflow(store, workflow_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.delete("/workflows/{workflow_id}", status_code=204)
def delete_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_workflow(store, workflow_id):
        raise HTTPException(status_code=404, detail="Workflow not found")
    return None


@router.post("/workflows/{workflow_id}/toggle", response_model=WorkflowResponse)
def toggle_workflow(workflow_id: str, body: WorkflowToggle, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_workflow(store, workflow_id, body.is_active)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tasks(store, status, priority, assigned_to, student_id, page, page_size)


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return None


# Grade endpoints
@router.get("/grades", response_model=List[GradeResponse])
def list_grades(store: dict[str, Any] = Depends(get_store)):
    return core.list_grades(store)


@router.post("/grades", response_model=GradeResponse, status_code=201)
def create_grade(body: GradeCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_grade(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.put("/grades/{grade_id}", response_model=GradeResponse)
def update_grade(grade_id: str, body: GradeUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_grade(store, grade_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Grade not found")
    return result


@router.delete("/grades/{grade_id}", status_code=204)
def delete_grade(grade_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_grade(store, grade_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Grade not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return None


# Section endpoints
@router.get("/sections", response_model=List[SectionResponse])
def list_sections(
    grade_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_sections(store, grade_id)


@router.post("/sections", response_model=SectionResponse, status_code=201)
def create_section(body: SectionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_section(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.put("/sections/{section_id}", response_model=SectionResponse)
def update_section(section_id: str, body: SectionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_section(store, section_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Section not found")
    return result


@router.delete("/sections/{section_id}", status_code=204)
def delete_section(section_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_section(store, section_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Section not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return None


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_users(store, role, is_active, search, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Audit Log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_audit_logs(store, entity_type, action, user_id, start_date, end_date, page, page_size)


# Settings endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)


# Academic Year endpoints
@router.get("/academic-years", response_model=List[AcademicYearResponse])
def list_academic_years(store: dict[str, Any] = Depends(get_store)):
    return core.list_academic_years(store)


@router.post("/academic-years", response_model=AcademicYearResponse, status_code=201)
def create_academic_year(body: AcademicYearCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_academic_year(store, body)


@router.put("/academic-years/{academic_year_id}", response_model=AcademicYearResponse)
def update_academic_year(academic_year_id: str, body: AcademicYearUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_academic_year(store, academic_year_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Academic year not found")
    return result


@router.delete("/academic-years/{academic_year_id}", status_code=204)
def delete_academic_year(academic_year_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_academic_year(store, academic_year_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Academic year not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return None