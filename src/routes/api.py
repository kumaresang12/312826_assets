from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date, datetime

from src.database import get_store
from src.services import core
from src.schemas import (
    LoginRequest, RefreshTokenRequest, AuthTokenResponse, MfaSetupResponse, MfaVerifyRequest,
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    DepartmentCreateRequest, DepartmentUpdateRequest, DepartmentResponse, DepartmentListResponse,
    StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
    TermCreateRequest, TermUpdateRequest, TermResponse, TermListResponse,
    CourseCreateRequest, CourseUpdateRequest, CourseResponse, CourseListResponse, CourseRosterResponse,
    ClassSessionCreateRequest, ClassSessionUpdateRequest, ClassSessionResponse, ClassSessionListResponse,
    EnrollmentCreateRequest, EnrollmentUpdateRequest, EnrollmentResponse, EnrollmentListResponse,
    BulkEnrollmentRequest, BulkOperationResponse,
    AttendanceMarkRequest, AttendanceUpdateRequest, AttendanceUndoRequest,
    AttendanceRecordResponse, AttendanceRecordListResponse, SessionAttendanceResponse,
    BulkAttendanceRequest, AttendanceSubmitRequest, AttendanceSubmitResponse,
    OfflineSyncRequest, OfflineSyncResponse, OfflineSyncListResponse,
    SisIntegrationCreateRequest, SisIntegrationUpdateRequest, SisIntegrationResponse, SisIntegrationListResponse,
    SisSyncTriggerRequest, SisSyncJobResponse, SisSyncJobListResponse, SisConnectionTestResponse,
    ReportGenerateRequest, ReportResponse, ReportListResponse, ReportDownloadResponse,
    ReportScheduleCreateRequest, ReportScheduleUpdateRequest, ReportScheduleResponse, ReportScheduleListResponse,
    DashboardOverviewResponse, AttendanceTrendResponse, AtRiskStudentListResponse, CourseAttendanceSummaryListResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadResponse,
    AlertRuleCreateRequest, AlertRuleUpdateRequest, AlertRuleResponse, AlertRuleListResponse,
    AuditLogResponse, AuditLogListResponse,
    SystemSettingsResponse, SystemSettingsUpdateRequest, UserPreferencesResponse, UserPreferencesUpdateRequest,
)

router = APIRouter()


# Auth Endpoints
@router.post("/auth/login", response_model=AuthTokenResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    core.logout(store)
    return None


@router.post("/auth/refresh", response_model=AuthTokenResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.refresh_token(store, body.refresh_token)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return result


@router.post("/auth/mfa/setup", response_model=MfaSetupResponse)
def setup_mfa(store: dict[str, Any] = Depends(get_store)):
    return core.setup_mfa(store)


@router.post("/auth/mfa/verify", response_model=AuthTokenResponse)
def verify_mfa(body: MfaVerifyRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_mfa(store, body.code)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid MFA code")
    return result


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, status=status, department_id=department_id,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Department Endpoints
@router.get("/departments", response_model=DepartmentListResponse)
def get_departments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_departments(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: DepartmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_department(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/departments/{department_id}", response_model=DepartmentResponse)
def get_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_department(store, department_id)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{department_id}", response_model=DepartmentResponse)
def update_department(department_id: str, body: DepartmentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_department(store, department_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.delete("/departments/{department_id}", status_code=204)
def delete_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_department(store, department_id):
        raise HTTPException(status_code=404, detail="Department not found")
    return None


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(default=None),
    student_id_number: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    enrollment_year: Optional[int] = Query(default=None),
    at_risk: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(store, search=search, student_id_number=student_id_number, status=status,
                             grade_level=grade_level, department_id=department_id, enrollment_year=enrollment_year,
                             at_risk=at_risk, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/students/{student_id}/attendance", response_model=AttendanceRecordListResponse)
def get_student_attendance_history(
    student_id: str,
    course_id: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_attendance_history(store, student_id, course_id=course_id, start_date=start_date,
                                               end_date=end_date, status=status, page=page, page_size=page_size)


# Term Endpoints
@router.get("/terms", response_model=TermListResponse)
def get_terms(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_terms(store, search=search, status=status, academic_year=academic_year,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/terms", response_model=TermResponse, status_code=201)
def create_term(body: TermCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_term(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/terms/{term_id}", response_model=TermResponse)
def get_term(term_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_term(store, term_id)
    if not result:
        raise HTTPException(status_code=404, detail="Term not found")
    return result


@router.put("/terms/{term_id}", response_model=TermResponse)
def update_term(term_id: str, body: TermUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_term(store, term_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Term not found")
    return result


@router.delete("/terms/{term_id}", status_code=204)
def delete_term(term_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_term(store, term_id):
        raise HTTPException(status_code=404, detail="Term not found")
    return None


# Course Endpoints
@router.get("/courses", response_model=CourseListResponse)
def get_courses(
    search: Optional[str] = Query(default=None),
    course_code: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    term_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="course_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(store, search=search, course_code=course_code, department_id=department_id,
                            instructor_id=instructor_id, term_id=term_id, status=status,
                            sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_course(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_course(store, course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: str, body: CourseUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_course(store, course_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_course(store, course_id):
        raise HTTPException(status_code=404, detail="Course not found")
    return None


@router.get("/courses/{course_id}/roster", response_model=CourseRosterResponse)
def get_course_roster(
    course_id: str,
    search: Optional[str] = Query(default=None),
    enrollment_status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_course_roster(store, course_id, search=search, enrollment_status=enrollment_status)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.get("/courses/{course_id}/sessions", response_model=ClassSessionListResponse)
def get_course_sessions(
    course_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_course(store, course_id):
        raise HTTPException(status_code=404, detail="Course not found")
    return core.get_course_sessions(store, course_id, start_date=start_date, end_date=end_date, page=page, page_size=page_size)


@router.post("/courses/{course_id}/sessions", response_model=ClassSessionResponse, status_code=201)
def create_class_session(course_id: str, body: ClassSessionCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_course(store, course_id):
        raise HTTPException(status_code=404, detail="Course not found")
    result = core.create_class_session(store, course_id, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Class Session Endpoints
@router.get("/class-sessions/{session_id}", response_model=ClassSessionResponse)
def get_class_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Class session not found")
    return result


@router.put("/class-sessions/{session_id}", response_model=ClassSessionResponse)
def update_class_session(session_id: str, body: ClassSessionUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_class_session(store, session_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Class session not found")
    return result


@router.delete("/class-sessions/{session_id}", status_code=204)
def delete_class_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_class_session(store, session_id):
        raise HTTPException(status_code=404, detail="Class session not found")
    return None


@router.get("/class-sessions/{session_id}/attendance", response_model=SessionAttendanceResponse)
def get_session_attendance(
    session_id: str,
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_session_attendance(store, session_id, status=status)
    if not result:
        raise HTTPException(status_code=404, detail="Class session not found")
    return result


# Enrollment Endpoints
@router.get("/enrollments", response_model=EnrollmentListResponse)
def get_enrollments(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    term_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="enrolled_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollments(store, student_id=student_id, course_id=course_id, term_id=term_id,
                                status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_enrollment(store, enrollment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, enrollment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_enrollment(store, enrollment_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


@router.post("/enrollments/bulk", response_model=BulkOperationResponse, status_code=201)
def bulk_enroll_students(body: BulkEnrollmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_enroll_students(store, body)


# Attendance Endpoints
@router.get("/attendance", response_model=AttendanceRecordListResponse)
def get_attendance_records(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    session_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    marked_by: Optional[str] = Query(default=None),
    sort_by: str = Query(default="marked_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(store, student_id=student_id, course_id=course_id, session_id=session_id,
                                       status=status, start_date=start_date, end_date=end_date, marked_by=marked_by,
                                       sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/attendance", response_model=AttendanceRecordResponse, status_code=201)
def mark_attendance(body: AttendanceMarkRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_attendance(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceRecordResponse)
def update_attendance(attendance_id: str, body: AttendanceUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.post("/attendance/{attendance_id}/undo", response_model=AttendanceRecordResponse)
def undo_attendance(attendance_id: str, body: AttendanceUndoRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.undo_attendance(store, attendance_id, body.reason)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkOperationResponse, status_code=201)
def bulk_mark_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_mark_attendance(store, body)


@router.post("/attendance/submit", response_model=AttendanceSubmitResponse)
def submit_attendance(body: AttendanceSubmitRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_attendance(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Offline Sync Endpoints
@router.get("/offline-sync", response_model=OfflineSyncListResponse)
def get_pending_sync_items(
    device_id: str = Query(...),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pending_sync_items(store, device_id=device_id, status=status, page=page, page_size=page_size)


@router.post("/offline-sync", response_model=OfflineSyncResponse)
def sync_offline_data(body: OfflineSyncRequest, store: dict[str, Any] = Depends(get_store)):
    return core.sync_offline_data(store, body)


# SIS Integration Endpoints
@router.get("/sis-integrations", response_model=SisIntegrationListResponse)
def get_sis_integrations(
    status: Optional[str] = Query(default=None),
    provider: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sis_integrations(store, status=status, provider=provider, page=page, page_size=page_size)


@router.post("/sis-integrations", response_model=SisIntegrationResponse, status_code=201)
def create_sis_integration(body: SisIntegrationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_sis_integration(store, body)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/sis-integrations/{integration_id}", response_model=SisIntegrationResponse)
def get_sis_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_sis_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return result


@router.put("/sis-integrations/{integration_id}", response_model=SisIntegrationResponse)
def update_sis_integration(integration_id: str, body: SisIntegrationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_sis_integration(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return result


@router.delete("/sis-integrations/{integration_id}", status_code=204)
def delete_sis_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_sis_integration(store, integration_id):
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return None


@router.post("/sis-integrations/{integration_id}/sync", response_model=SisSyncJobResponse, status_code=202)
def trigger_sis_sync(integration_id: str, body: SisSyncTriggerRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.trigger_sis_sync(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return result


@router.post("/sis-integrations/{integration_id}/test", response_model=SisConnectionTestResponse)
def test_sis_connection(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_sis_connection(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="SIS integration not found")
    return result


# SIS Sync Job Endpoints
@router.get("/sis-sync-jobs", response_model=SisSyncJobListResponse)
def get_sis_sync_jobs(
    integration_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sync_type: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sis_sync_jobs(store, integration_id=integration_id, status=status, sync_type=sync_type,
                                  start_date=start_date, end_date=end_date, sort_by=sort_by, order=order,
                                  page=page, page_size=page_size)


@router.get("/sis-sync-jobs/{job_id}", response_model=SisSyncJobResponse)
def get_sis_sync_job(job_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_sis_sync_job(store, job_id)
    if not result:
        raise HTTPException(status_code=404, detail="Sync job not found")
    return result


@router.post("/sis-sync-jobs/{job_id}/cancel", response_model=SisSyncJobResponse)
def cancel_sis_sync_job(job_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_sis_sync_job(store, job_id)
    if not result:
        raise HTTPException(status_code=404, detail="Sync job not found")
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Report Endpoints
@router.get("/reports", response_model=ReportListResponse)
def get_reports(
    report_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reports(store, report_type=report_type, status=status, start_date=start_date,
                            end_date=end_date, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/reports", response_model=ReportResponse, status_code=202)
def generate_report(body: ReportGenerateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_report(store, body)


@router.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.delete("/reports/{report_id}", status_code=204)
def delete_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_report(store, report_id):
        raise HTTPException(status_code=404, detail="Report not found")
    return None


@router.get("/reports/{report_id}/download", response_model=ReportDownloadResponse)
def download_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.download_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


# Report Schedule Endpoints
@router.get("/report-schedules", response_model=ReportScheduleListResponse)
def get_report_schedules(
    report_type: Optional[str] = Query(default=None),
    frequency: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_report_schedules(store, report_type=report_type, frequency=frequency,
                                     is_active=is_active, page=page, page_size=page_size)


@router.post("/report-schedules", response_model=ReportScheduleResponse, status_code=201)
def create_report_schedule(body: ReportScheduleCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_report_schedule(store, body)


@router.get("/report-schedules/{schedule_id}", response_model=ReportScheduleResponse)
def get_report_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report_schedule(store, schedule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return result


@router.put("/report-schedules/{schedule_id}", response_model=ReportScheduleResponse)
def update_report_schedule(schedule_id: str, body: ReportScheduleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_report_schedule(store, schedule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return result


@router.delete("/report-schedules/{schedule_id}", status_code=204)
def delete_report_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_report_schedule(store, schedule_id):
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(
    term_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    date_range: str = Query(default="this_week"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_overview(store, term_id=term_id, department_id=department_id,
                                       date_range=date_range, start_date=start_date, end_date=end_date)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrendResponse)
def get_attendance_trends(
    start_date: date = Query(...),
    end_date: date = Query(...),
    term_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    granularity: str = Query(default="daily"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_trends(store, term_id=term_id, department_id=department_id,
                                      course_id=course_id, granularity=granularity,
                                      start_date=start_date, end_date=end_date)


@router.get("/dashboard/at-risk-students", response_model=AtRiskStudentListResponse)
def get_at_risk_students(
    term_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    threshold: float = Query(default=80.0),
    sort_by: str = Query(default="attendance_rate"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_at_risk_students(store, term_id=term_id, department_id=department_id,
                                     threshold=threshold, sort_by=sort_by, order=order,
                                     page=page, page_size=page_size)


@router.get("/dashboard/course-summary", response_model=CourseAttendanceSummaryListResponse)
def get_course_attendance_summary(
    term_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="attendance_rate"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_course_attendance_summary(store, term_id=term_id, department_id=department_id,
                                              instructor_id=instructor_id, sort_by=sort_by, order=order,
                                              page=page, page_size=page_size)


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    type: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_read: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, notification_type=type, category=category, is_read=is_read,
                                  sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.delete("/notifications/{notification_id}", status_code=204)
def delete_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_notification(store, notification_id):
        raise HTTPException(status_code=404, detail="Notification not found")
    return None


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)


# Alert Rule Endpoints
@router.get("/alert-rules", response_model=AlertRuleListResponse)
def get_alert_rules(
    type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_alert_rules(store, rule_type=type, is_active=is_active, page=page, page_size=page_size)


@router.post("/alert-rules", response_model=AlertRuleResponse, status_code=201)
def create_alert_rule(body: AlertRuleCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_alert_rule(store, body)


@router.get("/alert-rules/{rule_id}", response_model=AlertRuleResponse)
def get_alert_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_alert_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return result


@router.put("/alert-rules/{rule_id}", response_model=AlertRuleResponse)
def update_alert_rule(rule_id: str, body: AlertRuleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_alert_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return result


@router.delete("/alert-rules/{rule_id}", status_code=204)
def delete_alert_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_alert_rule(store, rule_id):
        raise HTTPException(status_code=404, detail="Alert rule not found")
    return None


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    user_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(store, user_id=user_id, action=action, entity_type=entity_type,
                               entity_id=entity_id, result=result, start_date=start_date, end_date=end_date,
                               sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/audit-logs/{log_id}", response_model=AuditLogResponse)
def get_audit_log(log_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_audit_log(store, log_id)
    if not result:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result


# Settings Endpoints
@router.get("/settings/system", response_model=SystemSettingsResponse)
def get_system_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_system_settings(store)


@router.put("/settings/system", response_model=SystemSettingsResponse)
def update_system_settings(body: SystemSettingsUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_system_settings(store, body)


@router.get("/settings/user", response_model=UserPreferencesResponse)
def get_user_preferences(store: dict[str, Any] = Depends(get_store)):
    return core.get_user_preferences(store)


@router.put("/settings/user", response_model=UserPreferencesResponse)
def update_user_preferences(body: UserPreferencesUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_user_preferences(store, body)