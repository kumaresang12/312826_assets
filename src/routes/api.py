from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import datetime

from src.database import get_store
from src.services import core
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse, AttendanceSummary,
    ProgramCreate, ProgramUpdate, ProgramResponse, ProgramListResponse,
    BatchCreate, BatchUpdate, BatchResponse, BatchListResponse,
    CourseCreate, CourseUpdate, CourseResponse, CourseListResponse,
    InstructorCreate, InstructorUpdate, InstructorResponse, InstructorListResponse,
    ScheduleCreate, ScheduleUpdate, ScheduleResponse, ScheduleListResponse,
    AttendanceSessionCreate, AttendanceSessionUpdate, AttendanceSessionResponse, AttendanceSessionListResponse, QRCodeResponse,
    AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecordResponse, AttendanceRecordListResponse,
    BulkAttendanceRecordCreate, BulkAttendanceResult, QRCheckIn, BiometricCheckIn,
    LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestResponse, LeaveRequestListResponse, LeaveApproval, LeaveRejection,
    DepartmentCreate, DepartmentUpdate, DepartmentResponse, DepartmentListResponse,
    RoomCreate, RoomUpdate, RoomResponse, RoomListResponse,
    ReportCreate, ReportUpdate, ReportResponse, ReportListResponse, ReportRunParameters, ReportResult, ExportResponse,
    DashboardOverview, AttendanceTrends, RealTimeStats, AlertResponse, AlertListResponse,
    NotificationCreate, NotificationResponse, NotificationListResponse, BulkNotificationCreate, BulkNotificationResult,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse, EnrollmentListResponse, BulkEnrollmentCreate, BulkEnrollmentResult,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    SystemSettings, SystemSettingsUpdate,
    AuditLogResponse, AuditLogListResponse,
)

router = APIRouter()


# Health Check
@router.get("/health")
def get_health(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=255),
    batch_id: Optional[str] = Query(default=None),
    program_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    enrollment_year: Optional[int] = Query(default=None, ge=2000, le=2100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(store, search, batch_id, program_id, status, enrollment_year, sort_by, order, page, page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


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
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")


@router.get("/students/{student_id}/documents", response_model=DocumentListResponse)
def list_student_documents(
    student_id: str,
    document_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.list_student_documents(store, student_id, document_type, page, page_size)


@router.post("/students/{student_id}/documents", response_model=DocumentResponse, status_code=201)
def upload_student_document(student_id: str, body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    if not core.get_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_document(store, student_id, body)


@router.get("/students/{student_id}/attendance-summary", response_model=AttendanceSummary)
def get_student_attendance_summary(
    student_id: str,
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_attendance_summary(store, student_id, start_date, end_date, course_id)


# Program Endpoints
@router.get("/programs", response_model=ProgramListResponse)
def list_programs(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_programs(store, search, status, department_id, sort_by, order, page, page_size)


@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(body: ProgramCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_program(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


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
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/programs/{program_id}", status_code=204)
def delete_program(program_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_program(store, program_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Program not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete program with active dependencies")


# Batch Endpoints
@router.get("/batches", response_model=BatchListResponse)
def list_batches(
    search: Optional[str] = Query(default=None, max_length=255),
    program_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date_from: Optional[str] = Query(default=None),
    start_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_batches(store, search, program_id, status, start_date_from, start_date_to, sort_by, order, page, page_size)


@router.post("/batches", response_model=BatchResponse, status_code=201)
def create_batch(body: BatchCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_batch(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/batches/{batch_id}", response_model=BatchResponse)
def get_batch(batch_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_batch(store, batch_id)
    if not result:
        raise HTTPException(status_code=404, detail="Batch not found")
    return result


@router.put("/batches/{batch_id}", response_model=BatchResponse)
def update_batch(batch_id: str, body: BatchUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_batch(store, batch_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Batch not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/batches/{batch_id}", status_code=204)
def delete_batch(batch_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_batch(store, batch_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Batch not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete batch with active enrollments")


# Course Endpoints
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None, max_length=255),
    program_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(store, search, program_id, instructor_id, status, sort_by, order, page, page_size)


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_course(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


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
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_course(store, course_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete course with active schedules")


# Instructor Endpoints
@router.get("/instructors", response_model=InstructorListResponse)
def list_instructors(
    search: Optional[str] = Query(default=None, max_length=255),
    department_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_instructors(store, search, department_id, status, sort_by, order, page, page_size)


@router.post("/instructors", response_model=InstructorResponse, status_code=201)
def create_instructor(body: InstructorCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_instructor(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/instructors/{instructor_id}", response_model=InstructorResponse)
def get_instructor(instructor_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_instructor(store, instructor_id)
    if not result:
        raise HTTPException(status_code=404, detail="Instructor not found")
    return result


@router.put("/instructors/{instructor_id}", response_model=InstructorResponse)
def update_instructor(instructor_id: str, body: InstructorUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_instructor(store, instructor_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Instructor not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/instructors/{instructor_id}", status_code=204)
def delete_instructor(instructor_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_instructor(store, instructor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Instructor not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete instructor with active courses")


# Schedule Endpoints
@router.get("/schedules", response_model=ScheduleListResponse)
def list_schedules(
    course_id: Optional[str] = Query(default=None),
    batch_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    room_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    day_of_week: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_time"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_schedules(store, course_id, batch_id, instructor_id, room_id, date_from, date_to, day_of_week, sort_by, order, page, page_size)


@router.post("/schedules", response_model=ScheduleResponse, status_code=201)
def create_schedule(body: ScheduleCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_schedule(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/schedules/{schedule_id}", response_model=ScheduleResponse)
def get_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_schedule(store, schedule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return result


@router.put("/schedules/{schedule_id}", response_model=ScheduleResponse)
def update_schedule(schedule_id: str, body: ScheduleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_schedule(store, schedule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Schedule not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/schedules/{schedule_id}", status_code=204)
def delete_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_schedule(store, schedule_id):
        raise HTTPException(status_code=404, detail="Schedule not found")


# Attendance Session Endpoints
@router.get("/attendance-sessions", response_model=AttendanceSessionListResponse)
def list_attendance_sessions(
    schedule_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    batch_id: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="session_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_sessions(store, schedule_id, course_id, batch_id, instructor_id, date_from, date_to, status, sort_by, order, page, page_size)


@router.post("/attendance-sessions", response_model=AttendanceSessionResponse, status_code=201)
def create_attendance_session(body: AttendanceSessionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_session(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance-sessions/{session_id}", response_model=AttendanceSessionResponse)
def get_attendance_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    return result


@router.put("/attendance-sessions/{session_id}", response_model=AttendanceSessionResponse)
def update_attendance_session(session_id: str, body: AttendanceSessionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_session(store, session_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    return result


@router.post("/attendance-sessions/{session_id}/start", response_model=AttendanceSessionResponse)
def start_attendance_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.start_attendance_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/attendance-sessions/{session_id}/end", response_model=AttendanceSessionResponse)
def end_attendance_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.end_attendance_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/attendance-sessions/{session_id}/qr-code", response_model=QRCodeResponse)
def get_session_qr_code(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_session_qr_code(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance session not found")
    return result


# Attendance Record Endpoints
@router.get("/attendance-records", response_model=AttendanceRecordListResponse)
def list_attendance_records(
    session_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    batch_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    check_in_method: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="check_in_time"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(store, session_id, student_id, course_id, batch_id, status, check_in_method, date_from, date_to, sort_by, order, page, page_size)


@router.post("/attendance-records", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(body: AttendanceRecordCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_record(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance-records/{record_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance-records/{record_id}", response_model=AttendanceRecordResponse)
def update_attendance_record(record_id: str, body: AttendanceRecordUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_record(store, record_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.post("/attendance-records/bulk", response_model=BulkAttendanceResult, status_code=201)
def bulk_create_attendance_records(body: BulkAttendanceRecordCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.bulk_create_attendance_records(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/attendance-records/check-in/qr", response_model=AttendanceRecordResponse, status_code=201)
def check_in_via_qr(body: QRCheckIn, store: dict[str, Any] = Depends(get_store)):
    result = core.check_in_via_qr(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/attendance-records/check-in/biometric", response_model=AttendanceRecordResponse, status_code=201)
def check_in_via_biometric(body: BiometricCheckIn, store: dict[str, Any] = Depends(get_store)):
    result = core.check_in_via_biometric(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Leave Request Endpoints
@router.get("/leave-requests", response_model=LeaveRequestListResponse)
def list_leave_requests(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    leave_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_leave_requests(store, student_id, status, leave_type, date_from, date_to, sort_by, order, page, page_size)


@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(body: LeaveRequestCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_leave_request(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/leave-requests/{request_id}", response_model=LeaveRequestResponse)
def get_leave_request(request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_leave_request(store, request_id)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result


@router.put("/leave-requests/{request_id}", response_model=LeaveRequestResponse)
def update_leave_request(request_id: str, body: LeaveRequestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_leave_request(store, request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/leave-requests/{request_id}", status_code=204)
def delete_leave_request(request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_leave_request(store, request_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete non-pending leave request")


@router.post("/leave-requests/{request_id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(request_id: str, body: LeaveApproval = None, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_leave_request(store, request_id, body.comments if body else None)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/leave-requests/{request_id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(request_id: str, body: LeaveRejection, store: dict[str, Any] = Depends(get_store)):
    result = core.reject_leave_request(store, request_id, body.reason)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Department Endpoints
@router.get("/departments", response_model=DepartmentListResponse)
def list_departments(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_departments(store, search, status, sort_by, order, page, page_size)


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: DepartmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_department(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/departments/{department_id}", response_model=DepartmentResponse)
def get_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_department(store, department_id)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{department_id}", response_model=DepartmentResponse)
def update_department(department_id: str, body: DepartmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_department(store, department_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/departments/{department_id}", status_code=204)
def delete_department(department_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_department(store, department_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete department with active references")


# Room Endpoints
@router.get("/rooms", response_model=RoomListResponse)
def list_rooms(
    search: Optional[str] = Query(default=None, max_length=255),
    building: Optional[str] = Query(default=None, max_length=100),
    room_type: Optional[str] = Query(default=None),
    min_capacity: Optional[int] = Query(default=None, ge=1),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_rooms(store, search, building, room_type, min_capacity, status, sort_by, order, page, page_size)


@router.post("/rooms", response_model=RoomResponse, status_code=201)
def create_room(body: RoomCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_room(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/rooms/{room_id}", response_model=RoomResponse)
def get_room(room_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_room(store, room_id)
    if not result:
        raise HTTPException(status_code=404, detail="Room not found")
    return result


@router.put("/rooms/{room_id}", response_model=RoomResponse)
def update_room(room_id: str, body: RoomUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_room(store, room_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Room not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/rooms/{room_id}", status_code=204)
def delete_room(room_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_room(store, room_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Room not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete room with active schedules")


# Report Endpoints
@router.get("/reports", response_model=ReportListResponse)
def list_reports(
    search: Optional[str] = Query(default=None, max_length=255),
    report_type: Optional[str] = Query(default=None),
    created_by: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reports(store, search, report_type, created_by, sort_by, order, page, page_size)


@router.post("/reports", response_model=ReportResponse, status_code=201)
def create_report(body: ReportCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_report(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.put("/reports/{report_id}", response_model=ReportResponse)
def update_report(report_id: str, body: ReportUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_report(store, report_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.delete("/reports/{report_id}", status_code=204)
def delete_report(report_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_report(store, report_id):
        raise HTTPException(status_code=404, detail="Report not found")


@router.post("/reports/{report_id}/run", response_model=ReportResult)
def run_report(report_id: str, body: ReportRunParameters = None, store: dict[str, Any] = Depends(get_store)):
    result = core.run_report(store, report_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


@router.get("/reports/{report_id}/export", response_model=ExportResponse)
def export_report(report_id: str, format: str = Query(...), store: dict[str, Any] = Depends(get_store)):
    result = core.export_report(store, report_id, format)
    if not result:
        raise HTTPException(status_code=404, detail="Report not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/overview", response_model=DashboardOverview)
def get_dashboard_overview(
    role: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_overview(store, role, date_from, date_to)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrends)
def get_attendance_trends(
    period: str = Query(default="daily"),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    batch_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_trends(store, period, date_from, date_to, batch_id, course_id)


@router.get("/dashboard/real-time", response_model=RealTimeStats)
def get_real_time_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_real_time_stats(store)


@router.get("/dashboard/alerts", response_model=AlertListResponse)
def list_dashboard_alerts(
    severity: Optional[str] = Query(default=None),
    acknowledged: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_alerts(store, severity, acknowledged, page, page_size)


@router.post("/dashboard/alerts/{alert_id}/acknowledge", response_model=AlertResponse)
def acknowledge_alert(alert_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.acknowledge_alert(store, alert_id)
    if not result:
        raise HTTPException(status_code=404, detail="Alert not found")
    return result


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    recipient_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, recipient_type, status, channel, date_from, date_to, sort_by, order, page, page_size)


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(body: NotificationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_notification(store, body)


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/bulk", response_model=BulkNotificationResult, status_code=201)
def send_bulk_notifications(body: BulkNotificationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.send_bulk_notifications(store, body)


# Enrollment Endpoints
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    batch_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    enrollment_date_from: Optional[str] = Query(default=None),
    enrollment_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="enrollment_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollments(store, student_id, batch_id, course_id, status, enrollment_date_from, enrollment_date_to, sort_by, order, page, page_size)


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_enrollment(store, enrollment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, enrollment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_enrollment(store, enrollment_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")


@router.post("/enrollments/bulk", response_model=BulkEnrollmentResult, status_code=201)
def bulk_create_enrollments(body: BulkEnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.bulk_create_enrollments(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search, role, status, sort_by, order, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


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
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")


# Settings Endpoints
@router.get("/settings", response_model=SystemSettings)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SystemSettings)
def update_settings(body: SystemSettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    user_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None, max_length=50),
    entity_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="timestamp"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(store, user_id, action, entity_type, entity_id, date_from, date_to, sort_by, order, page, page_size)