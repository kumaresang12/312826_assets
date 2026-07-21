"""API routes for Student Attendance Tracking System."""

from datetime import date
from typing import Optional, List

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    HealthResponse,
    Student, StudentCreate, StudentUpdate,
    ClassInfo, ClassCreate, ClassUpdate,
    Attendance, AttendanceCreate, AttendanceUpdate, AttendanceWithStudent,
    BulkAttendanceRequest, BulkAttendanceResponse,
    User, UserCreate, UserUpdate,
    Enrollment, EnrollmentCreate,
    AttendanceSummary, DashboardStats,
    StudentAttendanceReport, ClassAttendanceReport, DailyReport,
    AttendanceStatus,
)
from src.services.core import (
    get_users, get_user_by_id, create_user, update_user, delete_user,
    get_students, get_student_by_id, create_student, update_student, delete_student,
    get_classes, get_class_by_id, create_class, update_class, delete_class,
    get_enrollments_for_class, get_enrollments_for_student,
    enroll_student, unenroll_student,
    get_attendance_records, get_attendance_by_id, get_attendance_for_class_date,
    create_or_update_attendance, update_attendance,
    get_attendance_summary, get_dashboard_stats,
)

router = APIRouter()


# ============ Health Check ============

@router.get("/api/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    """Health check endpoint."""
    return HealthResponse(status="healthy", version="1.0.0")


# ============ Dashboard ============

@router.get("/api/dashboard/stats", response_model=DashboardStats, tags=["Dashboard"])
def get_stats():
    """Get dashboard statistics."""
    stats = get_dashboard_stats()
    return DashboardStats(**stats)


# ============ Users ============

@router.get("/api/users", response_model=List[User], tags=["Users"])
def list_users():
    """List all users."""
    users = get_users()
    return [User(**u) for u in users]


@router.post("/api/users", response_model=User, status_code=201, tags=["Users"])
def create_user_endpoint(data: UserCreate):
    """Create a new user."""
    user_data = data.model_dump()
    # In production, hash the password
    user_data.pop("password", None)
    user = create_user(user_data)
    return User(**user)


@router.get("/api/users/{user_id}", response_model=User, tags=["Users"])
def get_user(user_id: str):
    """Get user by ID."""
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)


@router.patch("/api/users/{user_id}", response_model=User, tags=["Users"])
def update_user_endpoint(user_id: str, data: UserUpdate):
    """Update user."""
    update_data = data.model_dump(exclude_unset=True)
    user = update_user(user_id, update_data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)


@router.delete("/api/users/{user_id}", status_code=204, tags=["Users"])
def delete_user_endpoint(user_id: str):
    """Delete user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# ============ Students ============

@router.get("/api/students", response_model=List[Student], tags=["Students"])
def list_students(
    search: Optional[str] = Query(None, description="Search by name, student ID, or email"),
    status: Optional[str] = Query(None, description="Filter by status"),
    grade: Optional[str] = Query(None, description="Filter by grade"),
    class_id: Optional[str] = Query(None, description="Filter by class enrollment"),
):
    """List all students with optional filters."""
    students = get_students(search=search, status=status, grade=grade, class_id=class_id)
    return [Student(**s) for s in students]


@router.post("/api/students", response_model=Student, status_code=201, tags=["Students"])
def create_student_endpoint(data: StudentCreate):
    """Create a new student."""
    student = create_student(data.model_dump())
    return Student(**student)


@router.get("/api/students/{student_id}", response_model=Student, tags=["Students"])
def get_student(student_id: str):
    """Get student by ID."""
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return Student(**student)


@router.patch("/api/students/{student_id}", response_model=Student, tags=["Students"])
def update_student_endpoint(student_id: str, data: StudentUpdate):
    """Update student."""
    update_data = data.model_dump(exclude_unset=True)
    student = update_student(student_id, update_data)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return Student(**student)


@router.delete("/api/students/{student_id}", status_code=204, tags=["Students"])
def delete_student_endpoint(student_id: str):
    """Delete student (soft delete)."""
    if not delete_student(student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/api/students/{student_id}/attendance", response_model=StudentAttendanceReport, tags=["Students"])
def get_student_attendance(
    student_id: str,
    date_from: Optional[date] = Query(None, description="Start date"),
    date_to: Optional[date] = Query(None, description="End date"),
):
    """Get student attendance history."""
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records = get_attendance_records(student_id=student_id, date_from=date_from, date_to=date_to)
    summary = get_attendance_summary(student_id=student_id, date_from=date_from, date_to=date_to)
    
    return StudentAttendanceReport(
        student=Student(**student),
        summary=AttendanceSummary(**summary),
        records=[Attendance(**r) for r in records],
    )


@router.get("/api/students/{student_id}/enrollments", response_model=List[Enrollment], tags=["Students"])
def get_student_enrollments(student_id: str):
    """Get student's class enrollments."""
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    enrollments = get_enrollments_for_student(student_id)
    return [Enrollment(**e) for e in enrollments]


# ============ Classes ============

@router.get("/api/classes", response_model=List[ClassInfo], tags=["Classes"])
def list_classes(
    search: Optional[str] = Query(None, description="Search by name or code"),
    teacher_id: Optional[str] = Query(None, description="Filter by teacher"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
):
    """List all classes with optional filters."""
    classes = get_classes(search=search, teacher_id=teacher_id, is_active=is_active)
    return [ClassInfo(**c) for c in classes]


@router.post("/api/classes", response_model=ClassInfo, status_code=201, tags=["Classes"])
def create_class_endpoint(data: ClassCreate):
    """Create a new class."""
    cls = create_class(data.model_dump())
    return ClassInfo(**cls)


@router.get("/api/classes/{class_id}", response_model=ClassInfo, tags=["Classes"])
def get_class(class_id: str):
    """Get class by ID."""
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return ClassInfo(**cls)


@router.patch("/api/classes/{class_id}", response_model=ClassInfo, tags=["Classes"])
def update_class_endpoint(class_id: str, data: ClassUpdate):
    """Update class."""
    update_data = data.model_dump(exclude_unset=True)
    cls = update_class(class_id, update_data)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return ClassInfo(**cls)


@router.delete("/api/classes/{class_id}", status_code=204, tags=["Classes"])
def delete_class_endpoint(class_id: str):
    """Delete class (soft delete)."""
    if not delete_class(class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/api/classes/{class_id}/students", response_model=List[Student], tags=["Classes"])
def get_class_students(class_id: str):
    """Get students enrolled in a class."""
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    enrollments = get_enrollments_for_class(class_id)
    students = [Student(**e["student"]) for e in enrollments if "student" in e]
    return students


@router.post("/api/classes/{class_id}/students", response_model=Enrollment, status_code=201, tags=["Classes"])
def enroll_student_in_class(class_id: str, data: EnrollmentCreate):
    """Enroll a student in a class."""
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    student = get_student_by_id(data.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    enrollment = enroll_student(data.student_id, class_id)
    return Enrollment(**enrollment)


@router.delete("/api/classes/{class_id}/students/{student_id}", status_code=204, tags=["Classes"])
def remove_student_from_class(class_id: str, student_id: str):
    """Remove a student from a class."""
    if not unenroll_student(student_id, class_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


@router.get("/api/classes/{class_id}/attendance", response_model=ClassAttendanceReport, tags=["Classes"])
def get_class_attendance(
    class_id: str,
    attendance_date: date = Query(..., description="Attendance date"),
):
    """Get class attendance for a specific date."""
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = get_attendance_for_class_date(class_id, attendance_date)
    summary = get_attendance_summary(class_id=class_id, date_from=attendance_date, date_to=attendance_date)
    
    return ClassAttendanceReport(
        class_info=ClassInfo(**cls),
        date=attendance_date,
        summary=AttendanceSummary(**summary),
        records=[AttendanceWithStudent(**r) for r in records],
    )


# ============ Attendance ============

@router.get("/api/attendance", response_model=List[Attendance], tags=["Attendance"])
def list_attendance(
    class_id: Optional[str] = Query(None, description="Filter by class"),
    student_id: Optional[str] = Query(None, description="Filter by student"),
    date_from: Optional[date] = Query(None, description="Start date"),
    date_to: Optional[date] = Query(None, description="End date"),
    status: Optional[str] = Query(None, description="Filter by status"),
):
    """List attendance records with optional filters."""
    records = get_attendance_records(
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
    )
    return [Attendance(**r) for r in records]


@router.get("/api/attendance/summary", response_model=AttendanceSummary, tags=["Attendance"])
def get_attendance_summary_endpoint(
    class_id: Optional[str] = Query(None, description="Filter by class"),
    student_id: Optional[str] = Query(None, description="Filter by student"),
    date_from: Optional[date] = Query(None, description="Start date"),
    date_to: Optional[date] = Query(None, description="End date"),
):
    """Get attendance summary statistics."""
    summary = get_attendance_summary(
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )
    return AttendanceSummary(**summary)


@router.post("/api/attendance", response_model=Attendance, status_code=201, tags=["Attendance"])
def create_attendance_endpoint(data: AttendanceCreate):
    """Create a single attendance record."""
    # Validate student exists
    student = get_student_by_id(data.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate class exists
    cls = get_class_by_id(data.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    record = create_or_update_attendance(
        student_id=data.student_id,
        class_id=data.class_id,
        attendance_date=data.date,
        status=data.status.value,
        marked_by="system",  # In production, use authenticated user
        arrival_time=data.arrival_time,
        notes=data.notes,
    )
    return Attendance(**record)


@router.post("/api/attendance/bulk", response_model=BulkAttendanceResponse, tags=["Attendance"])
def bulk_mark_attendance(data: BulkAttendanceRequest):
    """Bulk create/update attendance records for a class."""
    # Validate class exists
    cls = get_class_by_id(data.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = []
    for record_input in data.records:
        # Validate student exists
        student = get_student_by_id(record_input.student_id)
        if not student:
            continue  # Skip invalid students
        
        record = create_or_update_attendance(
            student_id=record_input.student_id,
            class_id=data.class_id,
            attendance_date=data.date,
            status=record_input.status.value,
            marked_by="system",
            arrival_time=record_input.arrival_time,
            notes=record_input.notes,
        )
        records.append(Attendance(**record))
    
    # Calculate summary
    total = len(records)
    present = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
    absent = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
    late = sum(1 for r in records if r.status == AttendanceStatus.LATE)
    excused = sum(1 for r in records if r.status == AttendanceStatus.EXCUSED)
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0.0
    
    return BulkAttendanceResponse(
        success=True,
        class_id=data.class_id,
        date=data.date,
        total_students=total,
        present=present,
        absent=absent,
        late=late,
        excused=excused,
        attendance_rate=round(attendance_rate, 2),
        records=records,
    )


@router.get("/api/attendance/{attendance_id}", response_model=Attendance, tags=["Attendance"])
def get_attendance(attendance_id: str):
    """Get attendance record by ID."""
    record = get_attendance_by_id(attendance_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return Attendance(**record)


@router.patch("/api/attendance/{attendance_id}", response_model=Attendance, tags=["Attendance"])
def update_attendance_endpoint(attendance_id: str, data: AttendanceUpdate):
    """Update attendance record."""
    update_data = data.model_dump(exclude_unset=True)
    if "status" in update_data and update_data["status"]:
        update_data["status"] = update_data["status"].value
    
    record = update_attendance(attendance_id, update_data, updated_by="system")
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return Attendance(**record)


# ============ Reports ============

@router.get("/api/reports/daily", response_model=DailyReport, tags=["Reports"])
def get_daily_report(
    report_date: date = Query(..., description="Report date"),
):
    """Get daily attendance report."""
    classes = get_classes(is_active=True)
    
    total_students = 0
    total_present = 0
    total_absent = 0
    total_late = 0
    total_excused = 0
    class_reports = []
    
    for cls in classes:
        records = get_attendance_for_class_date(cls["id"], report_date)
        summary = get_attendance_summary(class_id=cls["id"], date_from=report_date, date_to=report_date)
        
        total_students += len(records)
        total_present += summary["present"]
        total_absent += summary["absent"]
        total_late += summary["late"]
        total_excused += summary["excused"]
        
        class_reports.append(ClassAttendanceReport(
            class_info=ClassInfo(**cls),
            date=report_date,
            summary=AttendanceSummary(**summary),
            records=[AttendanceWithStudent(**r) for r in records],
        ))
    
    overall_rate = ((total_present + total_late) / total_students * 100) if total_students > 0 else 0.0
    
    return DailyReport(
        date=report_date,
        total_students=total_students,
        present=total_present,
        absent=total_absent,
        late=total_late,
        excused=total_excused,
        attendance_rate=round(overall_rate, 2),
        classes=class_reports,
    )


@router.get("/api/reports/student/{student_id}", response_model=StudentAttendanceReport, tags=["Reports"])
def get_student_report(
    student_id: str,
    date_from: Optional[date] = Query(None, description="Start date"),
    date_to: Optional[date] = Query(None, description="End date"),
):
    """Get student attendance report."""
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records = get_attendance_records(student_id=student_id, date_from=date_from, date_to=date_to)
    summary = get_attendance_summary(student_id=student_id, date_from=date_from, date_to=date_to)
    
    return StudentAttendanceReport(
        student=Student(**student),
        summary=AttendanceSummary(**summary),
        records=[Attendance(**r) for r in records],
    )


@router.get("/api/reports/class/{class_id}", response_model=ClassAttendanceReport, tags=["Reports"])
def get_class_report(
    class_id: str,
    report_date: date = Query(..., description="Report date"),
):
    """Get class attendance report."""
    cls = get_class_by_id(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = get_attendance_for_class_date(class_id, report_date)
    summary = get_attendance_summary(class_id=class_id, date_from=report_date, date_to=report_date)
    
    return ClassAttendanceReport(
        class_info=ClassInfo(**cls),
        date=report_date,
        summary=AttendanceSummary(**summary),
        records=[AttendanceWithStudent(**r) for r in records],
    )
