from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import (
    TenantCreate, TenantUpdate, TenantResponse,
    UserCreate, UserUpdate, UserResponse,
    StudentCreate, StudentUpdate, StudentResponse,
    DocumentCreate, DocumentResponse,
    ProgramCreate, ProgramUpdate, ProgramResponse,
    CohortCreate, CohortUpdate, CohortResponse,
    CourseCreate, CourseUpdate, CourseResponse,
    SessionCreate, SessionUpdate, SessionResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse,
    LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestResponse,
    BiometricDeviceCreate, BiometricDeviceUpdate, BiometricDeviceResponse,
    LocationCreate, LocationUpdate, LocationResponse,
    DashboardOverview, DashboardWidgetCreate, DashboardWidgetUpdate, DashboardWidgetResponse,
    ReportCreate, ReportResponse,
    ReportScheduleCreate, ReportScheduleUpdate, ReportScheduleResponse,
    AuditLogResponse, NotificationResponse,
    SystemSettingsUpdate, SystemSettingsResponse,
    QRCodeResponse, QRCheckInRequest, BiometricCheckInRequest,
    BulkAttendanceRequest, BulkAttendanceResponse,
    DuplicateCheckRequest, DuplicateCheckResponse,
)
from src.services import core

router = APIRouter()


# ==================== TENANTS ====================
@router.get("/tenants")
def list_tenants(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tenants(store, search=search, status=status, page=page, page_size=page_size)


@router.post("/tenants", response_model=TenantResponse, status_code=201)
def create_tenant(body: TenantCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_tenant(store, body)


@router.get("/tenants/{tenant_id}", response_model=TenantResponse)
def get_tenant(tenant_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_tenant(store, tenant_id)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.put("/tenants/{tenant_id}", response_model=TenantResponse)
def update_tenant(tenant_id: str, body: TenantUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_tenant(store, tenant_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.delete("/tenants/{tenant_id}", status_code=204)
def delete_tenant(tenant_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_tenant(store, tenant_id):
        raise HTTPException(status_code=404, detail="Tenant not found")
    return None


# ==================== USERS ====================
@router.get("/users")
def list_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, status=status, tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# ==================== STUDENTS ====================
@router.get("/students")
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    program_id: Optional[str] = Query(default=None),
    cohort_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    enrollment_year: Optional[int] = Query(default=None, ge=2000, le=2100),
    tenant_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(store, search=search, program_id=program_id, cohort_id=cohort_id,
                              status=status, enrollment_year=enrollment_year, tenant_id=tenant_id,
                              sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.post("/students/check-duplicate", response_model=DuplicateCheckResponse)
def check_student_duplicate(body: DuplicateCheckRequest, store: dict[str, Any] = Depends(get_store)):
    return core.check_student_duplicate(store, body)


# ==================== STUDENT DOCUMENTS ====================
@router.get("/students/{student_id}/documents")
def list_student_documents(
    student_id: str,
    document_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_documents(store, student_id, document_type=document_type, page=page, page_size=page_size)


@router.post("/students/{student_id}/documents", response_model=DocumentResponse, status_code=201)
def upload_student_document(student_id: str, body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.upload_student_document(store, student_id, body)


@router.delete("/students/{student_id}/documents/{document_id}", status_code=204)
def delete_student_document(student_id: str, document_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if not core.delete_student_document(store, student_id, document_id):
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# ==================== PROGRAMS ====================
@router.get("/programs")
def list_programs(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_programs(store, search=search, status=status, tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(body: ProgramCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_program(store, body)


@router.get("/programs/{program_id}", response_model=ProgramResponse)
def get_program(program_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_program(store, program_id)
    if not result:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.put("/programs/{program_id}", response_model=ProgramResponse)
def update_program(program_id: str, body: ProgramUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_program(store, program_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Program not found")
    return result


@router.delete("/programs/{program_id}", status_code=204)
def delete_program(program_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_program(store, program_id):
        raise HTTPException(status_code=404, detail="Program not found")
    return None


# ==================== COHORTS ====================
@router.get("/cohorts")
def list_cohorts(
    search: Optional[str] = Query(default=None, max_length=100),
    program_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_cohorts(store, search=search, program_id=program_id, status=status, tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/cohorts", response_model=CohortResponse, status_code=201)
def create_cohort(body: CohortCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_cohort(store, body)


@router.get("/cohorts/{cohort_id}", response_model=CohortResponse)
def get_cohort(cohort_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_cohort(store, cohort_id)
    if not result:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return result


@router.put("/cohorts/{cohort_id}", response_model=CohortResponse)
def update_cohort(cohort_id: str, body: CohortUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_cohort(store, cohort_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return result


@router.delete("/cohorts/{cohort_id}", status_code=204)
def delete_cohort(cohort_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_cohort(store, cohort_id):
        raise HTTPException(status_code=404, detail="Cohort not found")
    return None


# ==================== COURSES ====================
@router.get("/courses")
def list_courses(
    search: Optional[str] = Query(default=None, max_length=100),
    program_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(store, search=search, program_id=program_id, instructor_id=instructor_id,
                             status=status, tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_course(store, body)


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_course(store, course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_course(store, course_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_course(store, course_id):
        raise HTTPException(status_code=404, detail="Course not found")
    return None


# ==================== SESSIONS ====================
@router.get("/sessions")
def list_sessions(
    course_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sessions(store, course_id=course_id, instructor_id=instructor_id,
                              date_from=date_from, date_to=date_to, status=status,
                              tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(body: SessionCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_session(store, body)


@router.get("/sessions/{session_id}", response_model=SessionResponse)
def get_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return result


@router.put("/sessions/{session_id}", response_model=SessionResponse)
def update_session(session_id: str, body: SessionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_session(store, session_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return result


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_session(store, session_id):
        raise HTTPException(status_code=404, detail="Session not found")
    return None


@router.post("/sessions/{session_id}/qrcode", response_model=QRCodeResponse, status_code=201)
def generate_session_qrcode(
    session_id: str,
    body: dict[str, Any],
    store: dict[str, Any] = Depends(get_store)
):
    session = core.get_session(store, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    expiry_minutes = body.get("expiry_minutes", 5)
    return core.generate_session_qrcode(store, session_id, expiry_minutes)


# ==================== ATTENDANCE ====================
@router.get("/attendance")
def list_attendance_records(
    student_id: Optional[str] = Query(default=None),
    session_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    check_in_method: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(store, student_id=student_id, session_id=session_id,
                                        course_id=course_id, status=status, check_in_method=check_in_method,
                                        date_from=date_from, date_to=date_to, tenant_id=tenant_id,
                                        page=page, page_size=page_size)


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def record_attendance(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.record_attendance(store, body)


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(attendance_id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_attendance(store, attendance_id):
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


@router.post("/attendance/check-in/qr", response_model=AttendanceResponse, status_code=201)
def check_in_qr(body: QRCheckInRequest, store: dict[str, Any] = Depends(get_store)):
    return core.check_in_qr(store, body)


@router.post("/attendance/check-in/biometric", response_model=AttendanceResponse, status_code=201)
def check_in_biometric(body: BiometricCheckInRequest, store: dict[str, Any] = Depends(get_store)):
    return core.check_in_biometric(store, body)


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_record_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_record_attendance(store, body)


# ==================== LEAVE REQUESTS ====================
@router.get("/leave-requests")
def list_leave_requests(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    leave_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_leave_requests(store, student_id=student_id, status=status, leave_type=leave_type,
                                    date_from=date_from, date_to=date_to, tenant_id=tenant_id,
                                    page=page, page_size=page_size)


@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(body: LeaveRequestCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_leave_request(store, body)


@router.get("/leave-requests/{leave_request_id}", response_model=LeaveRequestResponse)
def get_leave_request(leave_request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_leave_request(store, leave_request_id)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result


@router.put("/leave-requests/{leave_request_id}", response_model=LeaveRequestResponse)
def update_leave_request(leave_request_id: str, body: LeaveRequestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_leave_request(store, leave_request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result


@router.delete("/leave-requests/{leave_request_id}", status_code=204)
def delete_leave_request(leave_request_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_leave_request(store, leave_request_id):
        raise HTTPException(status_code=404, detail="Leave request not found")
    return None


@router.post("/leave-requests/{leave_request_id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(leave_request_id: str, body: dict[str, Any], store: dict[str, Any] = Depends(get_store)):
    result = core.approve_leave_request(store, leave_request_id, body.get("approver_notes"))
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result


@router.post("/leave-requests/{leave_request_id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(leave_request_id: str, body: dict[str, Any], store: dict[str, Any] = Depends(get_store)):
    rejection_reason = body.get("rejection_reason")
    if not rejection_reason:
        raise HTTPException(status_code=422, detail="rejection_reason is required")
    result = core.reject_leave_request(store, leave_request_id, rejection_reason)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result


# ==================== BIOMETRIC DEVICES ====================
@router.get("/biometric-devices")
def list_biometric_devices(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    location_id: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_biometric_devices(store, search=search, status=status, location_id=location_id,
                                       tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/biometric-devices", response_model=BiometricDeviceResponse, status_code=201)
def register_biometric_device(body: BiometricDeviceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.register_biometric_device(store, body)


@router.get("/biometric-devices/{device_id}", response_model=BiometricDeviceResponse)
def get_biometric_device(device_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_biometric_device(store, device_id)
    if not result:
        raise HTTPException(status_code=404, detail="Biometric device not found")
    return result


@router.put("/biometric-devices/{device_id}", response_model=BiometricDeviceResponse)
def update_biometric_device(device_id: str, body: BiometricDeviceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_biometric_device(store, device_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Biometric device not found")
    return result


@router.delete("/biometric-devices/{device_id}", status_code=204)
def delete_biometric_device(device_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_biometric_device(store, device_id):
        raise HTTPException(status_code=404, detail="Biometric device not found")
    return None


# ==================== LOCATIONS ====================
@router.get("/locations")
def list_locations(
    search: Optional[str] = Query(default=None, max_length=100),
    location_type: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_locations(store, search=search, location_type=location_type,
                               tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/locations", response_model=LocationResponse, status_code=201)
def create_location(body: LocationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_location(store, body)


@router.get("/locations/{location_id}", response_model=LocationResponse)
def get_location(location_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_location(store, location_id)
    if not result:
        raise HTTPException(status_code=404, detail="Location not found")
    return result


@router.put("/locations/{location_id}", response_model=LocationResponse)
def update_location(location_id: str, body: LocationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_location(store, location_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Location not found")
    return result


@router.delete("/locations/{location_id}", status_code=204)
def delete_location(location_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_location(store, location_id):
        raise HTTPException(status_code=404, detail="Location not found")
    return None


# ==================== DASHBOARD ====================
@router.get("/dashboard/overview", response_model=DashboardOverview)
def get_dashboard_overview(
    tenant_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_overview(store, tenant_id=tenant_id, date_from=date_from, date_to=date_to)


@router.get("/dashboard/attendance-trends")
def get_attendance_trends(
    tenant_id: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    cohort_id: Optional[str] = Query(default=None),
    period: str = Query(default="daily"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_trends(store, tenant_id=tenant_id, program_id=program_id,
                                       cohort_id=cohort_id, period=period,
                                       date_from=date_from, date_to=date_to)


@router.get("/dashboard/widgets")
def list_dashboard_widgets(
    user_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_dashboard_widgets(store, user_id=user_id)


@router.post("/dashboard/widgets", response_model=DashboardWidgetResponse, status_code=201)
def create_dashboard_widget(body: DashboardWidgetCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_dashboard_widget(store, body)


@router.put("/dashboard/widgets/{widget_id}", response_model=DashboardWidgetResponse)
def update_dashboard_widget(widget_id: str, body: DashboardWidgetUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_dashboard_widget(store, widget_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Widget not found")
    return result


@router.delete("/dashboard/widgets/{widget_id}", status_code=204)
def delete_dashboard_widget(widget_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_dashboard_widget(store, widget_id):
        raise HTTPException(status_code=404, detail="Widget not found")
    return None


# ==================== REPORTS ====================
@router.get("/reports")
def list_reports(
    report_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reports(store, report_type=report_type, status=status,
                             tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/reports", response_model=ReportResponse, status_code=201)
def generate_report(body: ReportCreate, store: dict[str, Any] = Depends(get_store)):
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


@router.get("/reports/{report_id}/download")
def download_report(
    report_id: str,
    format: str = Query(default="pdf"),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"file_url": result.get("file_url"), "format": format}


# ==================== REPORT SCHEDULES ====================
@router.get("/report-schedules")
def list_report_schedules(
    is_active: Optional[bool] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_report_schedules(store, is_active=is_active, tenant_id=tenant_id, page=page, page_size=page_size)


@router.post("/report-schedules", response_model=ReportScheduleResponse, status_code=201)
def create_report_schedule(body: ReportScheduleCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_report_schedule(store, body)


@router.get("/report-schedules/{schedule_id}", response_model=ReportScheduleResponse)
def get_report_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report_schedule(store, schedule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return result


@router.put("/report-schedules/{schedule_id}", response_model=ReportScheduleResponse)
def update_report_schedule(schedule_id: str, body: ReportScheduleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_report_schedule(store, schedule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return result


@router.delete("/report-schedules/{schedule_id}", status_code=204)
def delete_report_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_report_schedule(store, schedule_id):
        raise HTTPException(status_code=404, detail="Report schedule not found")
    return None


# ==================== AUDIT LOGS ====================
@router.get("/audit-logs")
def list_audit_logs(
    user_id: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None, max_length=50),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    tenant_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_audit_logs(store, user_id=user_id, entity_type=entity_type, entity_id=entity_id,
                                 action=action, date_from=date_from, date_to=date_to,
                                 tenant_id=tenant_id, page=page, page_size=page_size)


# ==================== NOTIFICATIONS ====================
@router.get("/notifications")
def list_notifications(
    user_id: Optional[str] = Query(default=None),
    is_read: Optional[bool] = Query(default=None),
    notification_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, user_id=user_id, is_read=is_read,
                                    notification_type=notification_type, page=page, page_size=page_size)


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/mark-all-read")
def mark_all_notifications_read(body: dict[str, Any], store: dict[str, Any] = Depends(get_store)):
    user_id = body.get("user_id")
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")
    return core.mark_all_notifications_read(store, user_id)


# ==================== SYSTEM SETTINGS ====================
@router.get("/settings/system", response_model=SystemSettingsResponse)
def get_system_settings(
    tenant_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_system_settings(store, tenant_id=tenant_id)


@router.put("/settings/system", response_model=SystemSettingsResponse)
def update_system_settings(body: SystemSettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_system_settings(store, body)