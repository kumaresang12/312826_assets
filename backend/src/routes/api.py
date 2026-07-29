"""API routes for the Student Attendance Tracking Application."""

import csv
import io
from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Cookie, Header, HTTPException, Query, Response

from src.schemas import (
    ApiResponse,
    AttendanceCreate,
    AttendanceResponse,
    AttendanceUpdate,
    BulkImportResult,
    Class,
    ClassAttendanceResponse,
    ClassComparisonData,
    ClassCreate,
    ClassStudentAssignment,
    ClassTeacherAssignment,
    ClassUpdate,
    DetailedAttendanceRecord,
    LowAttendanceStudent,
    LoginResponse,
    PaginatedRecords,
    Student,
    StudentCreate,
    StudentUpdate,
    SummaryStats,
    TrendDataPoint,
    UserLogin,
    UserResponse,
    UserRole,
)
from src.services.core import (
    assign_students_to_class,
    assign_teacher_to_class,
    authenticate_user,
    create_class,
    create_or_update_attendance,
    create_session,
    create_student,
    delete_class,
    delete_session,
    delete_student,
    get_all_classes,
    get_all_students,
    get_attendance_by_filters,
    get_attendance_for_class_date,
    get_attendance_summary,
    get_attendance_trends,
    get_class_by_id,
    get_class_comparison,
    get_low_attendance_students,
    get_session_user,
    get_student_by_id,
    get_student_by_school_id,
    get_students_in_class,
    get_teacher_classes,
    get_user_by_id,
    remove_student_from_class,
    remove_teacher_from_class,
    search_students,
    update_class,
    update_student,
)

router = APIRouter()


# Helper function to get current user from token
def get_current_user(authorization: Optional[str] = None) -> dict:
    """Get current user from authorization header."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Extract token from "Bearer <token>" format
    token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
    
    user = get_session_user(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    
    return user


def require_admin(user: dict) -> None:
    """Require user to be admin."""
    if user["role"] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")


def require_teacher(user: dict) -> None:
    """Require user to be teacher."""
    if user["role"] != UserRole.TEACHER:
        raise HTTPException(status_code=403, detail="Teacher access required")


# Health check
@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# Authentication endpoints
@router.post("/api/auth/login", response_model=LoginResponse)
async def login(credentials: UserLogin) -> LoginResponse:
    """Authenticate user and create session."""
    user = authenticate_user(credentials.username, credentials.password)
    if not user:
        return LoginResponse(
            success=False,
            message="Invalid username or password",
            data=None,
            token=None,
        )
    
    token = create_session(user["id"])
    
    return LoginResponse(
        success=True,
        message="Login successful",
        data=UserResponse(
            id=user["id"],
            username=user["username"],
            email=user["email"],
            first_name=user["first_name"],
            last_name=user["last_name"],
            role=user["role"],
            is_active=user["is_active"],
        ),
        token=token,
    )


@router.post("/api/auth/logout")
async def logout(authorization: Optional[str] = Header(None)) -> ApiResponse:
    """Logout and invalidate session."""
    if authorization:
        token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
        delete_session(token)
    
    return ApiResponse(
        success=True,
        message="Logged out successfully",
        data=None,
    )


@router.get("/api/auth/me", response_model=LoginResponse)
async def get_me(authorization: Optional[str] = Header(None)) -> LoginResponse:
    """Get current authenticated user."""
    try:
        user = get_current_user(authorization)
        return LoginResponse(
            success=True,
            message="User retrieved",
            data=UserResponse(
                id=user["id"],
                username=user["username"],
                email=user["email"],
                first_name=user["first_name"],
                last_name=user["last_name"],
                role=user["role"],
                is_active=user["is_active"],
            ),
            token=None,
        )
    except HTTPException:
        return LoginResponse(
            success=False,
            message="Not authenticated",
            data=None,
            token=None,
        )


# Attendance endpoints (Teacher)
@router.get("/api/attendance/classes")
async def get_my_classes(authorization: Optional[str] = Header(None)) -> ApiResponse:
    """Get classes assigned to the current teacher."""
    user = get_current_user(authorization)
    
    if user["role"] == UserRole.ADMIN:
        # Admin can see all classes
        classes = get_all_classes(active_only=True)
    else:
        # Teacher sees only assigned classes
        classes = get_teacher_classes(user["id"])
    
    return ApiResponse(
        success=True,
        message="Classes retrieved",
        data=[{
            "id": c["id"],
            "name": c["name"],
            "grade": c["grade"],
            "section": c["section"],
            "academic_year": c["academic_year"],
        } for c in classes],
    )


@router.get("/api/attendance/students/{class_id}")
async def get_class_students(
    class_id: str,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Get students in a class."""
    user = get_current_user(authorization)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    students = get_students_in_class(class_id)
    
    return ApiResponse(
        success=True,
        message="Students retrieved",
        data=[{
            "id": s["id"],
            "student_id": s["student_id"],
            "first_name": s["first_name"],
            "last_name": s["last_name"],
            "name": f"{s['first_name']} {s['last_name']}",
        } for s in students],
    )


@router.get("/api/attendance/{class_id}/{date_str}")
async def get_class_attendance(
    class_id: str,
    date_str: str,
    authorization: Optional[str] = Header(None),
) -> ClassAttendanceResponse:
    """Get attendance for a class on a specific date."""
    user = get_current_user(authorization)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    try:
        attendance_date = date.fromisoformat(date_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    students = get_students_in_class(class_id)
    records = get_attendance_for_class_date(class_id, attendance_date)
    
    # Build response with all students
    attendance_map = {r["student_id"]: r for r in records}
    
    response_records = []
    for student in students:
        att = attendance_map.get(student["id"])
        response_records.append(AttendanceResponse(
            student_id=student["id"],
            student_name=f"{student['first_name']} {student['last_name']}",
            student_school_id=student["student_id"],
            status=att["status"] if att else None,
            notes=att["notes"] if att else None,
        ))
    
    return ClassAttendanceResponse(
        class_id=class_id,
        class_name=f"{cls['name']} ({cls['grade']})",
        date=attendance_date,
        records=response_records,
        is_edit_mode=len(records) > 0,
    )


@router.post("/api/attendance")
async def submit_attendance(
    data: AttendanceCreate,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Submit attendance for a class."""
    user = get_current_user(authorization)
    
    cls = get_class_by_id(data.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Can't submit for future dates
    if data.date > date.today():
        raise HTTPException(status_code=400, detail="Cannot mark attendance for future dates")
    
    # Check if editing past attendance (only same day allowed)
    existing = get_attendance_for_class_date(data.class_id, data.date)
    if existing and data.date != date.today():
        raise HTTPException(
            status_code=400, 
            detail="Attendance can only be modified on the day it was recorded"
        )
    
    records = create_or_update_attendance(
        class_id=data.class_id,
        attendance_date=data.date,
        records=[{"student_id": r.student_id, "status": r.status, "notes": r.notes} for r in data.records],
        marked_by=user["id"],
    )
    
    return ApiResponse(
        success=True,
        message="Attendance saved successfully",
        data={"records_count": len(records)},
    )


@router.put("/api/attendance/{class_id}/{date_str}")
async def update_attendance(
    class_id: str,
    date_str: str,
    data: AttendanceUpdate,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Update attendance for a class on a specific date."""
    user = get_current_user(authorization)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    try:
        attendance_date = date.fromisoformat(date_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    # Only allow editing same day
    if attendance_date != date.today():
        raise HTTPException(
            status_code=400, 
            detail="Attendance can only be modified on the day it was recorded"
        )
    
    records = create_or_update_attendance(
        class_id=class_id,
        attendance_date=attendance_date,
        records=[{"student_id": r.student_id, "status": r.status, "notes": r.notes} for r in data.records],
        marked_by=user["id"],
    )
    
    return ApiResponse(
        success=True,
        message="Attendance updated successfully",
        data={"records_count": len(records)},
    )


# Analytics endpoints (Admin)
@router.get("/api/analytics/summary", response_model=SummaryStats)
async def get_analytics_summary(
    authorization: Optional[str] = Header(None),
) -> SummaryStats:
    """Get summary statistics."""
    user = get_current_user(authorization)
    require_admin(user)
    
    summary = get_attendance_summary()
    return SummaryStats(**summary)


@router.get("/api/analytics/trends")
async def get_analytics_trends(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    class_ids: Optional[str] = Query(None, description="Comma-separated class IDs"),
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Get attendance trends over time."""
    user = get_current_user(authorization)
    require_admin(user)
    
    try:
        start = date.fromisoformat(start_date)
        end = date.fromisoformat(end_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    class_id_list = class_ids.split(",") if class_ids else None
    
    trends = get_attendance_trends(start, end, class_id_list)
    
    return ApiResponse(
        success=True,
        message="Trends retrieved",
        data=[{
            "date": t["date"].isoformat(),
            "attendance_pct": t["attendance_pct"],
            "total_students": t["total_students"],
            "present_count": t["present_count"],
        } for t in trends],
    )


@router.get("/api/analytics/by-class")
async def get_analytics_by_class(
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Get class comparison data."""
    user = get_current_user(authorization)
    require_admin(user)
    
    start = date.fromisoformat(start_date) if start_date else None
    end = date.fromisoformat(end_date) if end_date else None
    
    comparison = get_class_comparison(start, end)
    
    return ApiResponse(
        success=True,
        message="Class comparison retrieved",
        data=comparison,
    )


@router.get("/api/analytics/low-attendance")
async def get_analytics_low_attendance(
    threshold: float = Query(75.0, description="Attendance threshold percentage"),
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Get students with low attendance."""
    user = get_current_user(authorization)
    require_admin(user)
    
    students = get_low_attendance_students(threshold)
    
    return ApiResponse(
        success=True,
        message="Low attendance students retrieved",
        data=students,
    )


@router.get("/api/analytics/records")
async def get_detailed_records(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    class_ids: Optional[str] = Query(None),
    student_search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    authorization: Optional[str] = Header(None),
) -> PaginatedRecords:
    """Get detailed attendance records with pagination."""
    user = get_current_user(authorization)
    require_admin(user)
    
    start = date.fromisoformat(start_date) if start_date else None
    end = date.fromisoformat(end_date) if end_date else None
    class_id_list = class_ids.split(",") if class_ids else None
    
    # Get filtered records
    records = get_attendance_by_filters(start, end, class_id_list)
    
    # Filter by student search if provided
    if student_search:
        matching_students = search_students(student_search)
        matching_ids = {s["id"] for s in matching_students}
        records = [r for r in records if r["student_id"] in matching_ids]
    
    # Pagination
    total = len(records)
    total_pages = (total + page_size - 1) // page_size
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    page_records = records[start_idx:end_idx]
    
    # Build detailed records
    detailed = []
    for r in page_records:
        student = get_student_by_id(r["student_id"])
        cls = get_class_by_id(r["class_id"])
        marker = get_user_by_id(r["marked_by"])
        
        detailed.append(DetailedAttendanceRecord(
            id=r["id"],
            student_id=r["student_id"],
            student_name=f"{student['first_name']} {student['last_name']}" if student else "Unknown",
            student_school_id=student["student_id"] if student else "",
            class_id=r["class_id"],
            class_name=f"{cls['name']} ({cls['grade']})" if cls else "Unknown",
            date=r["date"],
            status=r["status"],
            marked_by_name=f"{marker['first_name']} {marker['last_name']}" if marker else "Unknown",
        ))
    
    return PaginatedRecords(
        records=detailed,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/api/analytics/export/csv")
async def export_csv(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    class_ids: Optional[str] = Query(None),
    authorization: Optional[str] = Header(None),
) -> Response:
    """Export attendance data as CSV."""
    user = get_current_user(authorization)
    require_admin(user)
    
    start = date.fromisoformat(start_date) if start_date else None
    end = date.fromisoformat(end_date) if end_date else None
    class_id_list = class_ids.split(",") if class_ids else None
    
    records = get_attendance_by_filters(start, end, class_id_list)
    
    # Build CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Student ID", "Student Name", "Class", "Status", "Marked By"])
    
    for r in records:
        student = get_student_by_id(r["student_id"])
        cls = get_class_by_id(r["class_id"])
        marker = get_user_by_id(r["marked_by"])
        
        writer.writerow([
            r["date"].isoformat(),
            student["student_id"] if student else "",
            f"{student['first_name']} {student['last_name']}" if student else "Unknown",
            f"{cls['name']} ({cls['grade']})" if cls else "Unknown",
            r["status"],
            f"{marker['first_name']} {marker['last_name']}" if marker else "Unknown",
        ])
    
    csv_content = output.getvalue()
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_export_{date.today().isoformat()}.csv"},
    )


# Student management endpoints (Admin)
@router.get("/api/students")
async def list_students(
    search: Optional[str] = Query(None),
    active_only: bool = Query(True),
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """List all students."""
    user = get_current_user(authorization)
    require_admin(user)
    
    if search:
        students = search_students(search)
    else:
        students = get_all_students(active_only=active_only)
    
    return ApiResponse(
        success=True,
        message="Students retrieved",
        data=[{
            "id": s["id"],
            "student_id": s["student_id"],
            "first_name": s["first_name"],
            "last_name": s["last_name"],
            "email": s["email"],
            "is_active": s["is_active"],
            "created_at": s["created_at"].isoformat(),
        } for s in students],
    )


@router.post("/api/students")
async def create_student_endpoint(
    data: StudentCreate,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Create a new student."""
    user = get_current_user(authorization)
    require_admin(user)
    
    # Check for duplicate student ID
    existing = get_student_by_school_id(data.student_id)
    if existing:
        raise HTTPException(status_code=400, detail="Student ID already exists")
    
    student = create_student(
        student_id=data.student_id,
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
    )
    
    return ApiResponse(
        success=True,
        message="Student created successfully",
        data={
            "id": student["id"],
            "student_id": student["student_id"],
            "first_name": student["first_name"],
            "last_name": student["last_name"],
            "email": student["email"],
        },
    )


@router.put("/api/students/{student_id}")
async def update_student_endpoint(
    student_id: str,
    data: StudentUpdate,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Update a student."""
    user = get_current_user(authorization)
    require_admin(user)
    
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check for duplicate student ID if changing
    if data.student_id and data.student_id != student["student_id"]:
        existing = get_student_by_school_id(data.student_id)
        if existing and existing["id"] != student_id:
            raise HTTPException(status_code=400, detail="Student ID already exists")
    
    updated = update_student(student_id, data.model_dump(exclude_unset=True))
    
    return ApiResponse(
        success=True,
        message="Student updated successfully",
        data={
            "id": updated["id"],
            "student_id": updated["student_id"],
            "first_name": updated["first_name"],
            "last_name": updated["last_name"],
            "email": updated["email"],
            "is_active": updated["is_active"],
        },
    )


@router.delete("/api/students/{student_id}")
async def delete_student_endpoint(
    student_id: str,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Delete (deactivate) a student."""
    user = get_current_user(authorization)
    require_admin(user)
    
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    delete_student(student_id)
    
    return ApiResponse(
        success=True,
        message="Student deactivated successfully",
        data=None,
    )


@router.post("/api/students/import")
async def import_students(
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Bulk import students from CSV. Expects CSV content in request body."""
    user = get_current_user(authorization)
    require_admin(user)
    
    # This would normally parse CSV from request body
    # For now, return a placeholder response
    return ApiResponse(
        success=True,
        message="Import endpoint ready. Send CSV data to import.",
        data={"success_count": 0, "error_count": 0, "errors": []},
    )


# Class management endpoints (Admin)
@router.get("/api/classes")
async def list_classes(
    active_only: bool = Query(True),
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """List all classes."""
    user = get_current_user(authorization)
    require_admin(user)
    
    classes = get_all_classes(active_only=active_only)
    
    return ApiResponse(
        success=True,
        message="Classes retrieved",
        data=[{
            "id": c["id"],
            "name": c["name"],
            "grade": c["grade"],
            "section": c["section"],
            "academic_year": c["academic_year"],
            "is_active": c["is_active"],
            "student_count": len(get_students_in_class(c["id"])),
            "created_at": c["created_at"].isoformat(),
        } for c in classes],
    )


@router.post("/api/classes")
async def create_class_endpoint(
    data: ClassCreate,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Create a new class."""
    user = get_current_user(authorization)
    require_admin(user)
    
    cls = create_class(
        name=data.name,
        grade=data.grade,
        section=data.section,
        academic_year=data.academic_year,
    )
    
    return ApiResponse(
        success=True,
        message="Class created successfully",
        data={
            "id": cls["id"],
            "name": cls["name"],
            "grade": cls["grade"],
            "section": cls["section"],
            "academic_year": cls["academic_year"],
        },
    )


@router.put("/api/classes/{class_id}")
async def update_class_endpoint(
    class_id: str,
    data: ClassUpdate,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Update a class."""
    user = get_current_user(authorization)
    require_admin(user)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    updated = update_class(class_id, data.model_dump(exclude_unset=True))
    
    return ApiResponse(
        success=True,
        message="Class updated successfully",
        data={
            "id": updated["id"],
            "name": updated["name"],
            "grade": updated["grade"],
            "section": updated["section"],
            "academic_year": updated["academic_year"],
            "is_active": updated["is_active"],
        },
    )


@router.delete("/api/classes/{class_id}")
async def delete_class_endpoint(
    class_id: str,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Delete (deactivate) a class."""
    user = get_current_user(authorization)
    require_admin(user)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    delete_class(class_id)
    
    return ApiResponse(
        success=True,
        message="Class deactivated successfully",
        data=None,
    )


@router.post("/api/classes/{class_id}/students")
async def assign_students_endpoint(
    class_id: str,
    data: ClassStudentAssignment,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Assign students to a class."""
    user = get_current_user(authorization)
    require_admin(user)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    success = assign_students_to_class(class_id, data.student_ids)
    
    return ApiResponse(
        success=success,
        message="Students assigned successfully" if success else "Failed to assign students",
        data={"assigned_count": len(data.student_ids)},
    )


@router.delete("/api/classes/{class_id}/students/{student_id}")
async def remove_student_endpoint(
    class_id: str,
    student_id: str,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Remove a student from a class."""
    user = get_current_user(authorization)
    require_admin(user)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    success = remove_student_from_class(class_id, student_id)
    
    return ApiResponse(
        success=success,
        message="Student removed from class" if success else "Failed to remove student",
        data=None,
    )


@router.post("/api/classes/{class_id}/teachers")
async def assign_teacher_endpoint(
    class_id: str,
    data: ClassTeacherAssignment,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Assign a teacher to a class."""
    user = get_current_user(authorization)
    require_admin(user)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    success = assign_teacher_to_class(data.user_id, class_id)
    
    return ApiResponse(
        success=success,
        message="Teacher assigned successfully" if success else "Failed to assign teacher. Ensure user is a teacher.",
        data=None,
    )


@router.get("/api/classes/{class_id}/students")
async def get_class_students_list(
    class_id: str,
    authorization: Optional[str] = Header(None),
) -> ApiResponse:
    """Get students assigned to a class."""
    user = get_current_user(authorization)
    require_admin(user)
    
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    students = get_students_in_class(class_id)
    
    return ApiResponse(
        success=True,
        message="Students retrieved",
        data=[{
            "id": s["id"],
            "student_id": s["student_id"],
            "first_name": s["first_name"],
            "last_name": s["last_name"],
            "email": s["email"],
        } for s in students],
    )
