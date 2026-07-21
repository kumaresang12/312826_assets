"""API routes for the Attendance Tracking System."""

from datetime import datetime, date
from typing import Optional, List

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    HealthResponse,
    Student, StudentCreate, StudentUpdate, StudentListResponse, StudentStatus,
    ClassInfo, ClassCreate, ClassUpdate, ClassListResponse,
    AttendanceRecord, AttendanceCreate, AttendanceUpdate, AttendanceListResponse,
    AttendanceBulkCreate, AttendanceBulkResponse, AttendanceStatus,
    EnrollmentCreate,
    DashboardMetrics, StudentAttendanceSummary, ClassAttendanceSummary,
    DailyAttendanceReport, InstitutionReport,
    User, UserResponse,
)
from src.services.core import (
    list_students, create_student, get_student, update_student, delete_student,
    get_student_name, get_student_attendance_summary,
    list_classes, create_class, get_class, update_class, delete_class,
    get_class_students, enroll_students, remove_student_from_class,
    list_attendance, create_attendance, get_attendance, update_attendance,
    bulk_create_attendance, get_attendance_for_class_date,
    get_class_attendance_summary, get_daily_summary, get_institution_summary,
    get_dashboard_metrics, list_users, get_user,
)

router = APIRouter()

# Default user for marking (in production, this would come from auth)
DEFAULT_USER_ID = "system"


# ============== HEALTH CHECK ==============

@router.get("/api/health", response_model=HealthResponse)
def health_check():
    return HealthResponse(status="healthy", timestamp=datetime.utcnow())


# ============== DASHBOARD ==============

@router.get("/api/dashboard", response_model=DashboardMetrics)
def get_dashboard():
    """Get dashboard metrics for the admin/teacher view."""
    metrics = get_dashboard_metrics()
    return DashboardMetrics(**metrics)


# ============== STUDENTS ==============

@router.get("/api/students", response_model=StudentListResponse)
def get_students(
    grade: Optional[str] = None,
    status: Optional[StudentStatus] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List all students with optional filtering."""
    students, total = list_students(
        grade=grade,
        status=status,
        search=search,
        page=page,
        page_size=page_size,
    )
    return StudentListResponse(
        items=students,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("/api/students", response_model=Student)
def create_new_student(data: StudentCreate):
    """Create a new student."""
    return create_student(data)


@router.get("/api/students/{student_id}", response_model=Student)
def get_student_details(student_id: str):
    """Get a single student by ID."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/api/students/{student_id}", response_model=Student)
def update_student_details(student_id: str, data: StudentUpdate):
    """Update a student."""
    student = update_student(student_id, data)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/api/students/{student_id}")
def delete_student_record(student_id: str):
    """Delete a student (soft delete)."""
    success = delete_student(student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"success": True}


@router.get("/api/students/{student_id}/attendance", response_model=StudentAttendanceSummary)
def get_student_attendance(
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Get attendance summary for a student."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    summary = get_student_attendance_summary(student_id, start_date, end_date)
    return StudentAttendanceSummary(
        student_id=student_id,
        student_name=f"{student.first_name} {student.last_name}",
        **summary,
    )


# ============== CLASSES ==============

@router.get("/api/classes", response_model=ClassListResponse)
def get_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List all classes with optional filtering."""
    classes, total = list_classes(
        teacher_id=teacher_id,
        is_active=is_active,
        search=search,
        page=page,
        page_size=page_size,
    )
    return ClassListResponse(
        items=classes,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("/api/classes", response_model=ClassInfo)
def create_new_class(data: ClassCreate):
    """Create a new class."""
    return create_class(data)


@router.get("/api/classes/{class_id}", response_model=ClassInfo)
def get_class_details(class_id: str):
    """Get a single class by ID."""
    class_info = get_class(class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_info


@router.put("/api/classes/{class_id}", response_model=ClassInfo)
def update_class_details(class_id: str, data: ClassUpdate):
    """Update a class."""
    class_info = update_class(class_id, data)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_info


@router.delete("/api/classes/{class_id}")
def delete_class_record(class_id: str):
    """Delete a class."""
    success = delete_class(class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"success": True}


@router.get("/api/classes/{class_id}/students", response_model=List[Student])
def get_enrolled_students(class_id: str):
    """Get all students enrolled in a class."""
    class_info = get_class(class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    return get_class_students(class_id)


@router.post("/api/classes/{class_id}/students")
def enroll_students_in_class(class_id: str, data: EnrollmentCreate):
    """Enroll students in a class."""
    class_info = get_class(class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    
    enrolled = enroll_students(class_id, data.student_ids)
    return {"enrolled": len(enrolled), "student_ids": enrolled}


@router.delete("/api/classes/{class_id}/students/{student_id}")
def remove_student_enrollment(class_id: str, student_id: str):
    """Remove a student from a class."""
    success = remove_student_from_class(class_id, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return {"success": True}


@router.get("/api/classes/{class_id}/attendance", response_model=ClassAttendanceSummary)
def get_class_attendance(
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Get attendance summary for a class."""
    class_info = get_class(class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    
    summary = get_class_attendance_summary(class_id, start_date, end_date)
    return ClassAttendanceSummary(
        class_id=class_id,
        class_name=class_info.name,
        total_sessions=summary["total_sessions"],
        avg_attendance_rate=summary["attendance_rate"],
        total_enrolled=class_info.enrolled_count,
    )


# ============== ATTENDANCE ==============

@router.get("/api/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    status: Optional[AttendanceStatus] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List attendance records with filtering."""
    records, total = list_attendance(
        student_id=student_id,
        class_id=class_id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )
    return AttendanceListResponse(
        items=records,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("/api/attendance", response_model=AttendanceRecord)
def create_attendance_record(data: AttendanceCreate):
    """Create a single attendance record."""
    # Get first user as marker (in production, use auth)
    users = list_users()
    marker_id = users[0].id if users else DEFAULT_USER_ID
    return create_attendance(data, marker_id)


@router.get("/api/attendance/{attendance_id}", response_model=AttendanceRecord)
def get_attendance_record(attendance_id: str):
    """Get a single attendance record."""
    record = get_attendance(attendance_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/api/attendance/{attendance_id}", response_model=AttendanceRecord)
def update_attendance_record(attendance_id: str, data: AttendanceUpdate):
    """Update an attendance record."""
    users = list_users()
    updater_id = users[0].id if users else DEFAULT_USER_ID
    
    record = update_attendance(attendance_id, data, updater_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.post("/api/attendance/bulk", response_model=AttendanceBulkResponse)
def bulk_mark_attendance(data: AttendanceBulkCreate):
    """Bulk create/update attendance for a class on a date."""
    class_info = get_class(data.class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Get first user as marker (in production, use auth)
    users = list_users()
    marker_id = users[0].id if users else DEFAULT_USER_ID
    
    records_data = [r.model_dump() for r in data.records]
    records, stats = bulk_create_attendance(
        data.class_id,
        data.date,
        records_data,
        marker_id
    )
    
    total = len(records)
    present_count = stats.get("present", 0) + stats.get("late", 0)
    attendance_rate = (present_count / total * 100) if total > 0 else 0
    
    return AttendanceBulkResponse(
        success=True,
        class_id=data.class_id,
        date=data.date,
        total_students=total,
        present=stats.get("present", 0),
        absent=stats.get("absent", 0),
        late=stats.get("late", 0),
        excused=stats.get("excused", 0),
        attendance_rate=attendance_rate,
        records=records,
    )


@router.get("/api/attendance/class/{class_id}/date/{attendance_date}")
def get_class_date_attendance(class_id: str, attendance_date: date):
    """Get attendance records for a class on a specific date."""
    class_info = get_class(class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = get_attendance_for_class_date(class_id, attendance_date)
    return {"records": records, "class_id": class_id, "date": attendance_date}


# ============== REPORTS ==============

@router.get("/api/reports/daily", response_model=DailyAttendanceReport)
def get_daily_report(report_date: Optional[date] = None):
    """Get daily attendance report."""
    if report_date is None:
        report_date = date.today()
    
    summary = get_daily_summary(report_date)
    return DailyAttendanceReport(**summary)


@router.get("/api/reports/student/{student_id}", response_model=StudentAttendanceSummary)
def get_student_report(
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Get attendance report for a student."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    summary = get_student_attendance_summary(student_id, start_date, end_date)
    return StudentAttendanceSummary(
        student_id=student_id,
        student_name=f"{student.first_name} {student.last_name}",
        **summary,
    )


@router.get("/api/reports/class/{class_id}", response_model=ClassAttendanceSummary)
def get_class_report(
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Get attendance report for a class."""
    class_info = get_class(class_id)
    if not class_info:
        raise HTTPException(status_code=404, detail="Class not found")
    
    summary = get_class_attendance_summary(class_id, start_date, end_date)
    return ClassAttendanceSummary(
        class_id=class_id,
        class_name=class_info.name,
        total_sessions=summary["total_sessions"],
        avg_attendance_rate=summary["attendance_rate"],
        total_enrolled=class_info.enrolled_count,
    )


@router.get("/api/reports/institution", response_model=InstitutionReport)
def get_institution_report(
    start_date: date,
    end_date: date,
):
    """Get institution-wide attendance report."""
    summary = get_institution_summary(start_date, end_date)
    
    # Get class summaries
    classes, _ = list_classes(page_size=1000)
    class_summaries = []
    for cls in classes:
        cls_summary = get_class_attendance_summary(cls.id, start_date, end_date)
        class_summaries.append(ClassAttendanceSummary(
            class_id=cls.id,
            class_name=cls.name,
            total_sessions=cls_summary["total_sessions"],
            avg_attendance_rate=cls_summary["attendance_rate"],
            total_enrolled=cls.enrolled_count,
        ))
    
    return InstitutionReport(
        **summary,
        classes=class_summaries,
    )


# ============== USERS ==============

@router.get("/api/users", response_model=List[UserResponse])
def get_users():
    """List all users (admin only in production)."""
    users = list_users()
    return [UserResponse(
        id=u.id,
        email=u.email,
        first_name=u.first_name,
        last_name=u.last_name,
        role=u.role,
        is_active=u.is_active,
    ) for u in users]


@router.get("/api/users/{user_id}", response_model=UserResponse)
def get_user_details(user_id: str):
    """Get a single user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role,
        is_active=user.is_active,
    )
