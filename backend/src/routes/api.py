"""API routes for the attendance tracking application."""

import csv
import io
from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, UploadFile, File

from src.schemas import (
    TeacherCreate,
    TeacherLogin,
    Teacher,
    AuthResponse,
    ClassCreate,
    ClassUpdate,
    ClassResponse,
    ClassWithStats,
    StudentCreate,
    StudentUpdate,
    Student,
    StudentWithAttendance,
    StudentAttendanceHistory,
    AttendanceStatus,
    AttendanceMarkRequest,
    AttendanceBulkRequest,
    AttendanceMarkAllRequest,
    AttendanceRecord,
    AttendanceForDate,
    AttendanceSummary,
    StudentAttendanceRecord,
    TrendReport,
    AtRiskReport,
    CSVImportResult,
)
from src.services import core

router = APIRouter()

# For MVP, we use a simple demo teacher ID
DEMO_TEACHER_ID = None


def _get_demo_teacher_id() -> str:
    """Get the demo teacher ID (lazy initialization)."""
    global DEMO_TEACHER_ID
    if DEMO_TEACHER_ID is None:
        teacher = core.get_teacher_by_email("demo@school.edu")
        if teacher:
            DEMO_TEACHER_ID = teacher["id"]
        else:
            raise HTTPException(status_code=500, detail="Demo teacher not found")
    return DEMO_TEACHER_ID


# ----- Health Check -----
@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "attendance-tracker"}


# ----- Authentication -----
@router.post("/api/auth/login", response_model=AuthResponse)
async def login(credentials: TeacherLogin):
    """Login and get authentication token."""
    teacher = core.get_teacher_by_email(credentials.email)
    
    if not teacher or teacher["password_hash"] != credentials.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return AuthResponse(
        success=True,
        token="demo-token-12345",
        teacher=Teacher(
            id=teacher["id"],
            email=teacher["email"],
            first_name=teacher["first_name"],
            last_name=teacher["last_name"],
            timezone=teacher["timezone"],
            created_at=teacher["created_at"],
            updated_at=teacher["updated_at"],
        ),
    )


@router.post("/api/auth/logout")
async def logout():
    """Logout endpoint."""
    return {"success": True}


@router.get("/api/auth/me", response_model=Teacher)
async def get_current_user():
    """Get current authenticated user."""
    teacher_id = _get_demo_teacher_id()
    teacher = core.get_teacher(teacher_id)
    
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    return Teacher(
        id=teacher["id"],
        email=teacher["email"],
        first_name=teacher["first_name"],
        last_name=teacher["last_name"],
        timezone=teacher["timezone"],
        created_at=teacher["created_at"],
        updated_at=teacher["updated_at"],
    )


# ----- Classes -----
@router.get("/api/classes", response_model=list[ClassWithStats])
async def list_classes(include_archived: bool = False):
    """List all classes for the current teacher."""
    teacher_id = _get_demo_teacher_id()
    classes = core.get_classes_for_teacher(teacher_id, include_archived)
    
    result = []
    today = date.today()
    
    for cls in classes:
        student_count = core.get_student_count(cls["id"])
        students_with_attendance = core.get_attendance_for_date(cls["id"], today)
        summary = core.calculate_attendance_summary(students_with_attendance)
        
        result.append(ClassWithStats(
            id=cls["id"],
            teacher_id=cls["teacher_id"],
            name=cls["name"],
            subject=cls["subject"],
            schedule=cls["schedule"],
            is_archived=cls["is_archived"],
            student_count=student_count,
            created_at=cls["created_at"],
            updated_at=cls["updated_at"],
            today_attendance_rate=summary.attendance_rate if summary.unmarked < summary.total else None,
            today_marked=summary.total - summary.unmarked,
            today_total=summary.total,
        ))
    
    return result


@router.post("/api/classes", response_model=ClassResponse, status_code=201)
async def create_class(class_data: ClassCreate):
    """Create a new class."""
    teacher_id = _get_demo_teacher_id()
    
    # Check class limit (max 10 active classes)
    existing = core.get_classes_for_teacher(teacher_id, include_archived=False)
    if len(existing) >= 10:
        raise HTTPException(status_code=400, detail="Maximum 10 active classes allowed")
    
    cls = core.create_class(
        teacher_id=teacher_id,
        name=class_data.name,
        subject=class_data.subject,
        schedule=class_data.schedule,
    )
    
    return ClassResponse(
        id=cls["id"],
        teacher_id=cls["teacher_id"],
        name=cls["name"],
        subject=cls["subject"],
        schedule=cls["schedule"],
        is_archived=cls["is_archived"],
        student_count=0,
        created_at=cls["created_at"],
        updated_at=cls["updated_at"],
    )


@router.get("/api/classes/{class_id}", response_model=ClassWithStats)
async def get_class(class_id: str):
    """Get a single class by ID."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    student_count = core.get_student_count(cls["id"])
    today = date.today()
    students_with_attendance = core.get_attendance_for_date(cls["id"], today)
    summary = core.calculate_attendance_summary(students_with_attendance)
    
    return ClassWithStats(
        id=cls["id"],
        teacher_id=cls["teacher_id"],
        name=cls["name"],
        subject=cls["subject"],
        schedule=cls["schedule"],
        is_archived=cls["is_archived"],
        student_count=student_count,
        created_at=cls["created_at"],
        updated_at=cls["updated_at"],
        today_attendance_rate=summary.attendance_rate if summary.unmarked < summary.total else None,
        today_marked=summary.total - summary.unmarked,
        today_total=summary.total,
    )


@router.put("/api/classes/{class_id}", response_model=ClassResponse)
async def update_class(class_id: str, class_data: ClassUpdate):
    """Update a class."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    updated = core.update_class(
        class_id=class_id,
        name=class_data.name,
        subject=class_data.subject,
        schedule=class_data.schedule,
    )
    
    student_count = core.get_student_count(class_id)
    
    return ClassResponse(
        id=updated["id"],
        teacher_id=updated["teacher_id"],
        name=updated["name"],
        subject=updated["subject"],
        schedule=updated["schedule"],
        is_archived=updated["is_archived"],
        student_count=student_count,
        created_at=updated["created_at"],
        updated_at=updated["updated_at"],
    )


@router.delete("/api/classes/{class_id}")
async def delete_class(class_id: str):
    """Archive (soft delete) a class."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    core.archive_class(class_id)
    return {"success": True}


# ----- Students -----
@router.get("/api/classes/{class_id}/students", response_model=list[Student])
async def list_students(class_id: str, include_inactive: bool = False):
    """List all students in a class."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    students = core.get_students_for_class(class_id, include_inactive)
    
    return [
        Student(
            id=s["id"],
            class_id=s["class_id"],
            first_name=s["first_name"],
            last_name=s["last_name"],
            student_id=s.get("student_id"),
            is_active=s["is_active"],
            created_at=s["created_at"],
            updated_at=s["updated_at"],
        )
        for s in students
    ]


@router.post("/api/classes/{class_id}/students", response_model=Student, status_code=201)
async def add_student(class_id: str, student_data: StudentCreate):
    """Add a student to a class."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check student limit
    current_count = core.get_student_count(class_id)
    if current_count >= 50:
        raise HTTPException(status_code=400, detail="Maximum 50 students per class")
    
    student = core.create_student(
        class_id=class_id,
        first_name=student_data.first_name,
        last_name=student_data.last_name,
        student_id=student_data.student_id,
    )
    
    return Student(
        id=student["id"],
        class_id=student["class_id"],
        first_name=student["first_name"],
        last_name=student["last_name"],
        student_id=student.get("student_id"),
        is_active=student["is_active"],
        created_at=student["created_at"],
        updated_at=student["updated_at"],
    )


@router.post("/api/classes/{class_id}/students/bulk", response_model=CSVImportResult)
async def import_students(class_id: str, file: UploadFile = File(...)):
    """Import students from CSV file."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check file type
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a CSV")
    
    # Read and parse CSV
    content = await file.read()
    try:
        decoded = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="Invalid file encoding. Use UTF-8.")
    
    reader = csv.DictReader(io.StringIO(decoded))
    students_data = list(reader)
    
    # Check student limit
    current_count = core.get_student_count(class_id)
    if current_count + len(students_data) > 50:
        raise HTTPException(
            status_code=400, 
            detail=f"Import would exceed 50 student limit. Current: {current_count}, Import: {len(students_data)}"
        )
    
    imported, errors, warnings = core.bulk_create_students(class_id, students_data)
    
    return CSVImportResult(
        success=len(errors) == 0,
        imported=imported,
        errors=errors,
        warnings=warnings,
    )


@router.get("/api/students/{student_id}", response_model=StudentAttendanceHistory)
async def get_student(student_id: str):
    """Get a single student with attendance stats."""
    student = core.get_student(student_id)
    
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    cls = core.get_class(student["class_id"])
    teacher_id = _get_demo_teacher_id()
    if not cls or cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get 30-day stats
    end_date = date.today()
    start_date = end_date - timedelta(days=30)
    stats = core.calculate_student_attendance_stats(student_id, start_date, end_date)
    
    return StudentAttendanceHistory(
        id=student["id"],
        class_id=student["class_id"],
        first_name=student["first_name"],
        last_name=student["last_name"],
        student_id=student.get("student_id"),
        is_active=student["is_active"],
        created_at=student["created_at"],
        updated_at=student["updated_at"],
        attendance_rate=stats["attendance_rate"],
        total_days=stats["total_days"],
        present_days=stats["present_days"],
        absent_days=stats["absent_days"],
        late_days=stats["late_days"],
        excused_days=stats["excused_days"],
    )


@router.put("/api/students/{student_id}", response_model=Student)
async def update_student(student_id: str, student_data: StudentUpdate):
    """Update a student."""
    student = core.get_student(student_id)
    
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    cls = core.get_class(student["class_id"])
    teacher_id = _get_demo_teacher_id()
    if not cls or cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    updated = core.update_student(
        student_id=student_id,
        first_name=student_data.first_name,
        last_name=student_data.last_name,
        ext_student_id=student_data.student_id,
    )
    
    return Student(
        id=updated["id"],
        class_id=updated["class_id"],
        first_name=updated["first_name"],
        last_name=updated["last_name"],
        student_id=updated.get("student_id"),
        is_active=updated["is_active"],
        created_at=updated["created_at"],
        updated_at=updated["updated_at"],
    )


@router.delete("/api/students/{student_id}")
async def delete_student(student_id: str):
    """Remove (soft delete) a student."""
    student = core.get_student(student_id)
    
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    cls = core.get_class(student["class_id"])
    teacher_id = _get_demo_teacher_id()
    if not cls or cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    core.delete_student(student_id)
    return {"success": True}


# ----- Attendance -----
@router.get("/api/classes/{class_id}/attendance", response_model=AttendanceForDate)
async def get_attendance(class_id: str, attendance_date: date = Query(alias="date", default=None)):
    """Get attendance for a class on a specific date."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if attendance_date is None:
        attendance_date = date.today()
    
    students = core.get_attendance_for_date(class_id, attendance_date)
    summary = core.calculate_attendance_summary(students)
    
    return AttendanceForDate(
        class_id=class_id,
        date=attendance_date,
        students=students,
        summary=summary,
    )


@router.post("/api/classes/{class_id}/attendance", response_model=AttendanceRecord)
async def mark_attendance(class_id: str, record: AttendanceMarkRequest, attendance_date: date = Query(alias="date", default=None)):
    """Mark attendance for a single student."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    student = core.get_student(record.student_id)
    if not student or student["class_id"] != class_id:
        raise HTTPException(status_code=404, detail="Student not found in this class")
    
    if attendance_date is None:
        attendance_date = date.today()
    
    # Check if editing is allowed (same day only)
    if attendance_date != date.today():
        raise HTTPException(status_code=400, detail=f"Attendance for {attendance_date} is now locked")
    
    attendance = core.mark_attendance(
        student_id=record.student_id,
        class_id=class_id,
        att_date=attendance_date,
        status=record.status,
        marked_by=teacher_id,
        notes=record.notes,
    )
    
    return AttendanceRecord(
        id=attendance["id"],
        student_id=attendance["student_id"],
        class_id=attendance["class_id"],
        date=attendance["date"],
        status=attendance["status"],
        notes=attendance.get("notes"),
        marked_by=attendance["marked_by"],
        created_at=attendance["created_at"],
        updated_at=attendance["updated_at"],
    )


@router.post("/api/classes/{class_id}/attendance/bulk")
async def mark_attendance_bulk(class_id: str, request: AttendanceBulkRequest):
    """Mark attendance for multiple students at once."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check if editing is allowed (same day only)
    if request.date != date.today():
        raise HTTPException(status_code=400, detail=f"Attendance for {request.date} is now locked")
    
    marked = 0
    for record in request.records:
        student = core.get_student(record.student_id)
        if student and student["class_id"] == class_id:
            core.mark_attendance(
                student_id=record.student_id,
                class_id=class_id,
                att_date=request.date,
                status=record.status,
                marked_by=teacher_id,
                notes=record.notes,
            )
            marked += 1
    
    return {"success": True, "marked": marked}


@router.post("/api/classes/{class_id}/attendance/mark-all")
async def mark_all_attendance(class_id: str, request: AttendanceMarkAllRequest):
    """Mark all students with the same status."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Check if editing is allowed (same day only)
    if request.date != date.today():
        raise HTTPException(status_code=400, detail=f"Attendance for {request.date} is now locked")
    
    students = core.get_students_for_class(class_id)
    
    for student in students:
        core.mark_attendance(
            student_id=student["id"],
            class_id=class_id,
            att_date=request.date,
            status=request.status,
            marked_by=teacher_id,
        )
    
    return {"success": True, "marked": len(students)}


@router.get("/api/students/{student_id}/attendance", response_model=list[StudentAttendanceRecord])
async def get_student_attendance_history(
    student_id: str, 
    start: date = Query(default=None),
    end: date = Query(default=None)
):
    """Get attendance history for a student."""
    student = core.get_student(student_id)
    
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    cls = core.get_class(student["class_id"])
    teacher_id = _get_demo_teacher_id()
    if not cls or cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if end is None:
        end = date.today()
    if start is None:
        start = end - timedelta(days=30)
    
    history = core.get_student_attendance_history(student_id, start, end)
    
    return [
        StudentAttendanceRecord(
            date=r["date"],
            status=r["status"],
            notes=r.get("notes"),
        )
        for r in history
    ]


# ----- Reports -----
@router.get("/api/classes/{class_id}/reports/trends", response_model=TrendReport)
async def get_trends(class_id: str, period: str = Query(default="weekly")):
    """Get attendance trend report for a class."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    end_date = date.today()
    if period == "weekly":
        start_date = end_date - timedelta(days=7)
    elif period == "monthly":
        start_date = end_date - timedelta(days=30)
    else:
        raise HTTPException(status_code=400, detail="Invalid period. Use 'weekly' or 'monthly'")
    
    trends = core.get_daily_trends(class_id, start_date, end_date)
    
    # Calculate average rate
    avg_rate = 0.0
    if trends:
        avg_rate = sum(t.attendance_rate for t in trends) / len(trends)
    
    return TrendReport(
        class_id=class_id,
        period=period,
        trends=trends,
        average_rate=round(avg_rate, 1),
    )


@router.get("/api/classes/{class_id}/reports/at-risk", response_model=AtRiskReport)
async def get_at_risk_students(class_id: str, threshold: float = Query(default=80.0)):
    """Get students below attendance threshold."""
    cls = core.get_class(class_id)
    
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    teacher_id = _get_demo_teacher_id()
    if cls["teacher_id"] != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    students = core.get_at_risk_students(class_id, threshold)
    
    return AtRiskReport(
        class_id=class_id,
        threshold=threshold,
        students=students,
    )
