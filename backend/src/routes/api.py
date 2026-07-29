"""API routes for Student Attendance Tracker."""

from datetime import date, datetime

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse

from src.schemas import (
    AttendanceStatus,
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentListResponse,
    AttendanceCreate,
    AttendanceBulkCreate,
    AttendanceResponse,
    AttendanceListResponse,
    ApiResponse,
    ErrorInfo,
    ErrorDetail,
)
from src.services.core import (
    get_all_students,
    get_student_by_id,
    get_student_by_student_id,
    create_student,
    update_student,
    delete_student,
    get_attendance_by_date,
    get_attendance_by_student,
    create_or_update_attendance,
    bulk_update_attendance,
    can_edit_attendance,
)


router = APIRouter()


# ============ Health Check ============

@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# ============ Student Endpoints ============

@router.get("/api/v1/students", response_model=StudentListResponse)
async def list_students() -> StudentListResponse:
    """Get all active students."""
    students = get_all_students(active_only=True)
    return StudentListResponse(data=students)


@router.get("/api/v1/students/{student_uuid}", response_model=StudentResponse)
async def get_student(student_uuid: str) -> StudentResponse:
    """Get a single student by internal UUID."""
    student = get_student_by_id(student_uuid)
    if not student:
        raise HTTPException(
            status_code=404,
            detail={
                "success": False,
                "error": {
                    "code": "NOT_FOUND",
                    "message": "Student not found"
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    return StudentResponse(data=student)


@router.post("/api/v1/students", response_model=StudentResponse, status_code=201)
async def create_new_student(data: StudentCreate) -> StudentResponse:
    """Create a new student."""
    # Check for duplicate student_id
    existing = get_student_by_student_id(data.student_id)
    if existing:
        return JSONResponse(
            status_code=409,
            content={
                "success": False,
                "error": {
                    "code": "CONFLICT",
                    "message": "Student ID already exists",
                    "details": [{"field": "studentId", "message": "Must be unique"}]
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    student = create_student(data)
    return StudentResponse(data=student)


@router.put("/api/v1/students/{student_uuid}", response_model=StudentResponse)
async def update_existing_student(student_uuid: str, data: StudentUpdate) -> StudentResponse:
    """Update an existing student."""
    student = get_student_by_id(student_uuid)
    if not student:
        raise HTTPException(
            status_code=404,
            detail={
                "success": False,
                "error": {
                    "code": "NOT_FOUND",
                    "message": "Student not found"
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    updated = update_student(student_uuid, data)
    return StudentResponse(data=updated)


@router.delete("/api/v1/students/{student_uuid}", status_code=204)
async def delete_existing_student(student_uuid: str) -> None:
    """Soft delete a student."""
    student = get_student_by_id(student_uuid)
    if not student:
        raise HTTPException(
            status_code=404,
            detail={
                "success": False,
                "error": {
                    "code": "NOT_FOUND",
                    "message": "Student not found"
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    delete_student(student_uuid)
    return None


# ============ Attendance Endpoints ============

@router.get("/api/v1/attendance", response_model=AttendanceListResponse)
async def list_attendance(
    date_param: date = Query(..., alias="date", description="Date in YYYY-MM-DD format")
) -> AttendanceListResponse:
    """Get attendance records for a specific date."""
    records = get_attendance_by_date(date_param)
    return AttendanceListResponse(data=records)


@router.get("/api/v1/attendance/student/{student_uuid}", response_model=AttendanceListResponse)
async def get_student_attendance(
    student_uuid: str,
    start_date: date | None = Query(None, alias="startDate"),
    end_date: date | None = Query(None, alias="endDate")
) -> AttendanceListResponse:
    """Get attendance history for a student."""
    # Verify student exists
    student = get_student_by_id(student_uuid)
    if not student:
        raise HTTPException(
            status_code=404,
            detail={
                "success": False,
                "error": {
                    "code": "NOT_FOUND",
                    "message": "Student not found"
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    records = get_attendance_by_student(student_uuid, start_date, end_date)
    return AttendanceListResponse(data=records)


@router.post("/api/v1/attendance", response_model=AttendanceResponse)
async def create_attendance(data: AttendanceCreate) -> AttendanceResponse:
    """Create or update an attendance record."""
    # Check if date is valid for editing
    if not can_edit_attendance(data.date):
        if data.date > date.today():
            message = "Cannot mark attendance for future dates"
        else:
            message = "Past records are locked (older than 7 days)"
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": message,
                    "details": [{"field": "date", "message": message}]
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    # Verify student exists
    student = get_student_by_id(data.student_id)
    if not student:
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": "Student not found",
                    "details": [{"field": "studentId", "message": "Invalid student ID"}]
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    # Check if attendance date is before enrollment
    if data.date < student.enrollment_date:
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": "Cannot mark attendance before student enrollment date",
                    "details": [{"field": "date", "message": f"Student enrolled on {student.enrollment_date}"}]
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    attendance = create_or_update_attendance(data)
    return AttendanceResponse(data=attendance)


@router.post("/api/v1/attendance/bulk", response_model=AttendanceListResponse)
async def bulk_create_attendance(data: AttendanceBulkCreate) -> AttendanceListResponse:
    """Bulk update attendance records for a date."""
    # Check if date is valid for editing
    if not can_edit_attendance(data.date):
        if data.date > date.today():
            message = "Cannot mark attendance for future dates"
        else:
            message = "Past records are locked (older than 7 days)"
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": message,
                    "details": [{"field": "date", "message": message}]
                },
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    
    # Convert records to dicts
    records_data = [{"student_id": r.student_id, "status": r.status} for r in data.records]
    results = bulk_update_attendance(data.date, records_data)
    return AttendanceListResponse(data=results)
