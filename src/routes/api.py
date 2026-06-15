from typing import Any, List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    UserCreate, UserUpdate, User, UserListResponse,
    StudentCreate, StudentUpdate, Student, StudentListResponse, AttendanceSummary,
    DepartmentCreate, DepartmentUpdate, Department, DepartmentListResponse, DepartmentAnalytics,
    CourseCreate, CourseUpdate, Course, CourseListResponse, CourseRoster,
    EnrollmentCreate, EnrollmentUpdate, Enrollment, EnrollmentListResponse,
    AttendanceSessionCreate, AttendanceSessionUpdate, AttendanceSession, AttendanceSessionListResponse,
    AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecord, AttendanceRecordListResponse,
    BulkAttendanceCreate, BulkAttendanceUpdate, BulkAttendanceResponse,
    SISIntegrationCreate, SISIntegrationUpdate, SISIntegration, SISIntegrationListResponse,
    SISSyncRequest, SISSyncJob, SISSyncJobListResponse,
    AuditLog, AuditLogListResponse,
    NotificationCreate, Notification, NotificationListResponse, MarkAllReadRequest, MarkAllReadResponse,
    ReportCreate, Report, ReportListResponse, ReportDownloadResponse,
    DashboardStats, AttendanceTrends, AtRiskStudentListResponse,
    AlertRuleCreate, AlertRuleUpdate, AlertRule, AlertRuleListResponse,
    SystemSettings, SystemSettingsUpdate,
    HealthResponse
)

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# Users
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/users", response_model=User, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=User)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=User)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Students
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=255),
    enrollment_status: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None, max_length=50),
    department_id: Optional[str] = Query(default=None),
    is_at_risk: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(store, search=search, enrollment_status=enrollment_status, grade_level=grade_level, 
                            department_id=department_id, is_at_risk=is_at_risk, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/students", response_model=Student, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=Student)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=Student)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/students/{student_id}/attendance-summary", response_model=AttendanceSummary)
def get_student_attendance_summary(
    student_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student_attendance_summary(store, student_id, start_date=start_date, end_date=end_date, course_id=course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


# Departments
@router.get("/departments", response_model=DepartmentListResponse)
def list_departments(
    search: Optional[str] = Query(default=None, max_length=255),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_departments(store, search=search, is_active=is_active, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/departments", response_model=Department, status_code=201)
def create_department(body: DepartmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_department(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/departments/{department_id}", response_model=Department)
def get_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_department(store, department_id)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{department_id}", response_model=Department)
def update_department(department_id: str, body: DepartmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_department(store, department_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.delete("/departments/{department_id}", status_code=204)
def delete_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_department(store, department_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Department not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.get("/departments/{department_id}/analytics", response_model=DepartmentAnalytics)
def get_department_analytics(
    department_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_department_analytics(store, department_id, start_date=start_date, end_date=end_date)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


# Courses
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None, max_length=255),
    department_id: Optional[str] = Query(default=None),
    faculty_id: Optional[str] = Query(default=None),
    term: Optional[str] = Query(default=None, max_length=50),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(store, search=search, department_id=department_id, faculty_id=faculty_id, term=term, 
                           status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/courses", response_model=Course, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_course(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=Course)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_course(store, course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=Course)
def update_course(course_id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_course(store, course_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_course(store, course_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Course not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.get("/courses/{course_id}/roster", response_model=CourseRoster)
def get_course_roster(
    course_id: str,
    include_photos: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_course_roster(store, course_id, include_photos=include_photos)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


# Enrollments
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    term: Optional[str] = Query(default=None, max_length=50),
    sort_by: str = Query(default="enrollment_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollments(store, student_id=student_id, course_id=course_id, status=status, term=term, 
                               sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/enrollments", response_model=Enrollment, status_code=201)
def create_enrollment(body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/enrollments/{enrollment_id}", response_model=Enrollment)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_enrollment(store, enrollment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{enrollment_id}", response_model=Enrollment)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, enrollment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_enrollment(store, enrollment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Attendance Records
@router.get("/attendance-records", response_model=AttendanceRecordListResponse)
def list_attendance_records(
    course_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_param: Optional[date] = Query(default=None, alias="date"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    marked_by_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="attendance_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(store, course_id=course_id, student_id=student_id, status=status, 
                                       date_param=date_param, start_date=start_date, end_date=end_date,
                                       marked_by_id=marked_by_id, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/attendance-records", response_model=AttendanceRecord, status_code=201)
def create_attendance_record(body: AttendanceRecordCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_record(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance-records/{attendance_record_id}", response_model=AttendanceRecord)
def get_attendance_record(attendance_record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, attendance_record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance-records/{attendance_record_id}", response_model=AttendanceRecord)
def update_attendance_record(attendance_record_id: str, body: AttendanceRecordUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_record(store, attendance_record_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/attendance-records/{attendance_record_id}", status_code=204)
def delete_attendance_record(attendance_record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_attendance_record(store, attendance_record_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.post("/attendance-records/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_create_attendance_records(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_create_attendance_records(store, body)


@router.put("/attendance-records/bulk-update", response_model=BulkAttendanceResponse)
def bulk_update_attendance_records(body: BulkAttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_update_attendance_records(store, body)


@router.post("/attendance-records/{attendance_record_id}/undo", response_model=AttendanceRecord)
def undo_attendance_record(attendance_record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.undo_attendance_record(store, attendance_record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Attendance Sessions
@router.get("/attendance-sessions", response_model=AttendanceSessionListResponse)
def list_attendance_sessions(
    course_id: Optional[str] = Query(default=None),
    faculty_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_param: Optional[date] = Query(default=None, alias="date"),
    sort_by: str = Query(default="session_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_sessions(store, course_id=course_id, faculty_id=faculty_id, status=status, 
                                        date_param=date_param, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/attendance-sessions", response_model=AttendanceSession, status_code=201)
def create_attendance_session(body: AttendanceSessionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_session(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance-sessions/{session_id}", response_model=AttendanceSession)
def get_attendance_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    return result


@router.put("/attendance-sessions/{session_id}", response_model=AttendanceSession)
def update_attendance_session(session_id: str, body: AttendanceSessionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_session(store, session_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    return result


@router.post("/attendance-sessions/{session_id}/submit", response_model=AttendanceSession)
def submit_attendance_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_attendance_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# SIS Integrations
@router.get("/sis-integrations", response_model=SISIntegrationListResponse)
def list_sis_integrations(
    status: Optional[str] = Query(default=None),
    provider: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sis_integrations(store, status=status, provider=provider, page=page, page_size=page_size)


@router.post("/sis-integrations", response_model=SISIntegration, status_code=201)
def create_sis_integration(body: SISIntegrationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_sis_integration(store, body)


@router.get("/sis-integrations/{integration_id}", response_model=SISIntegration)
def get_sis_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_sis_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return result


@router.put("/sis-integrations/{integration_id}", response_model=SISIntegration)
def update_sis_integration(integration_id: str, body: SISIntegrationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_sis_integration(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return result


@router.delete("/sis-integrations/{integration_id}", status_code=204)
def delete_sis_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_sis_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return None


@router.post("/sis-integrations/{integration_id}/sync", response_model=SISSyncJob)
def trigger_sis_sync(integration_id: str, body: SISSyncRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.trigger_sis_sync(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# SIS Sync Jobs
@router.get("/sis-sync-jobs", response_model=SISSyncJobListResponse)
def list_sis_sync_jobs(
    integration_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sync_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sis_sync_jobs(store, integration_id=integration_id, status=status, sync_type=sync_type, 
                                  sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/sis-sync-jobs/{job_id}", response_model=SISSyncJob)
def get_sis_sync_job(job_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_sis_sync_job(store, job_id)
    if not result:
        raise HTTPException(status_code=404, detail="SIS sync job not found")
    return result


# Audit Logs
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    user_id: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(store, user_id=user_id, entity_type=entity_type, entity_id=entity_id, 
                               action=action, start_date=start_date, end_date=end_date, 
                               sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/audit-logs/{audit_log_id}", response_model=AuditLog)
def get_audit_log(audit_log_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_audit_log(store, audit_log_id)
    if not result:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    user_id: Optional[str] = Query(default=None),
    type_param: Optional[str] = Query(default=None, alias="type"),
    channel: Optional[str] = Query(default=None),
    is_read: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, user_id=user_id, type_param=type_param, channel=channel, 
                                  is_read=is_read, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/notifications", response_model=Notification, status_code=201)
def create_notification(body: NotificationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_notification(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/notifications/{notification_id}", response_model=Notification)
def get_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.delete("/notifications/{notification_id}", status_code=204)
def delete_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_notification(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return None


@router.post("/notifications/{notification_id}/mark-read", response_model=Notification)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/mark-all-read", response_model=MarkAllReadResponse)
def mark_all_notifications_read(body: MarkAllReadRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store, body.user_id)


# Reports
@router.get("/reports", response_model=ReportListResponse)
def list_reports(
    type_param: Optional[str] = Query(default=None, alias="type"),
    status: Optional[str] = Query(default=None),
    generated_by_id: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reports(store, type_param=type_param, status=status, generated_by_id=generated_by_id, 
                           start_date=start_date, end_date=end_date, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/reports", response_model=Report, status_code=201)
def create_report(body: ReportCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_report(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/reports/{report_id}", response_model=Report)
def get_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.delete("/reports/{report_id}", status_code=204)
def delete_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return None


@router.get("/reports/{report_id}/download", response_model=ReportDownloadResponse)
def download_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.download_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    department_id: Optional[str] = Query(default=None),
    date_param: Optional[date] = Query(default=None, alias="date"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, department_id=department_id, date_param=date_param)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrends)
def get_attendance_trends(
    start_date: date = Query(...),
    end_date: date = Query(...),
    department_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    granularity: str = Query(default="daily"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_trends(store, start_date=start_date, end_date=end_date, department_id=department_id, 
                                      course_id=course_id, granularity=granularity)


@router.get("/dashboard/at-risk-students", response_model=AtRiskStudentListResponse)
def get_at_risk_students(
    department_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    threshold_percentage: float = Query(default=80, ge=0, le=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_at_risk_students(store, department_id=department_id, course_id=course_id, 
                                     threshold_percentage=threshold_percentage, page=page, page_size=page_size)


# Alert Rules
@router.get("/alert-rules", response_model=AlertRuleListResponse)
def list_alert_rules(
    is_active: Optional[bool] = Query(default=None),
    type_param: Optional[str] = Query(default=None, alias="type"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_alert_rules(store, is_active=is_active, type_param=type_param, page=page, page_size=page_size)


@router.post("/alert-rules", response_model=AlertRule, status_code=201)
def create_alert_rule(body: AlertRuleCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_alert_rule(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/alert-rules/{rule_id}", response_model=AlertRule)
def get_alert_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_alert_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return result


@router.put("/alert-rules/{rule_id}", response_model=AlertRule)
def update_alert_rule(rule_id: str, body: AlertRuleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_alert_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return result


@router.delete("/alert-rules/{rule_id}", status_code=204)
def delete_alert_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_alert_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return None


# System Settings
@router.get("/system-settings", response_model=SystemSettings)
def get_system_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_system_settings(store)


@router.put("/system-settings", response_model=SystemSettings)
def update_system_settings(body: SystemSettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_system_settings(store, body)