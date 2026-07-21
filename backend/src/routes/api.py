"""API routes for the Student Attendance Tracking System."""

from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AttendanceBulkCreate,
    AttendanceBulkResponse,
    AttendanceRecord,
    AttendanceStatus,
    AttendanceSummary,
    AttendanceUpdate,
    ClassAttendanceReport,
    ClassAttendanceSummary,
    ClassCreate,
    ClassModel,
    ClassUpdate,
    DailyAttendanceReport,
    DashboardMetrics,
    HealthResponse,
    MessageResponse,
    Student,
    StudentAttendanceReport,
    StudentAttendanceSummary,
    StudentCreate,
    StudentStatus,
    StudentUpdate,
    User,
    UserCreate,
    UserRole,
    UserUpdate,
)
from src.services.core import (
    calculate_attendance_summary,
    create_attendance,
    create_class,
    create_student,
    create_user,
    delete_class,
    delete_student,
    delete_user,
    enroll_student,
    get_attendance,
    get_attendance_by_class_date,
    get_attendance_records,
    get_class,
    get_class_students,
    get_classes,
    get_student,
    get_student_classes,
    get_students,
    get_students_below_threshold,
    get_user,
    get_users,
    remove_student_from_class,
    update_attendance,
    update_class,
    update_student,
    update_user,
)

router = APIRouter()

# Default user ID for marking attendance (in production, this would come from auth)
DEFAULT_USER_ID = "system"


# Health check
@router.get("/api/health", response_model=HealthResponse)
def health_check():
    """Health check endpoint."""
    return HealthResponse(status="healthy", version="1.0.0")


# User endpoints
@router.get("/api/users", response_model=list[User])
def list_users(role: Optional[UserRole] = None):
    """List all users, optionally filtered by role."""
    return get_users(role=role)


@router.post("/api/users", response_model=User, status_code=201)
def create_user_endpoint(user_data: UserCreate):
    """Create a new user."""
    return create_user(user_data.model_dump())


@router.get("/api/users/{user_id}", response_model=User)
def get_user_endpoint(user_id: str):
    """Get a user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/api/users/{user_id}", response_model=User)
def update_user_endpoint(user_id: str, user_data: UserUpdate):
    """Update a user."""
    user = update_user(user_id, user_data.model_dump(exclude_unset=True))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}", response_model=MessageResponse)
def delete_user_endpoint(user_id: str):
    """Delete a user (soft delete)."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return MessageResponse(message="User deleted successfully")


# Student endpoints
@router.get("/api/students", response_model=list[Student])
def list_students(
    status: Optional[StudentStatus] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
):
    """List all students with optional filters."""
    return get_students(status=status, grade=grade, search=search)


@router.post("/api/students", response_model=Student, status_code=201)
def create_student_endpoint(student_data: StudentCreate):
    """Create a new student."""
    return create_student(student_data.model_dump())


@router.get("/api/students/{student_id}", response_model=Student)
def get_student_endpoint(student_id: str):
    """Get a student by ID."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/api/students/{student_id}", response_model=Student)
def update_student_endpoint(student_id: str, student_data: StudentUpdate):
    """Update a student."""
    student = update_student(student_id, student_data.model_dump(exclude_unset=True))
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/api/students/{student_id}", response_model=MessageResponse)
def delete_student_endpoint(student_id: str):
    """Delete a student (soft delete)."""
    if not delete_student(student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return MessageResponse(message="Student deleted successfully")


@router.get("/api/students/{student_id}/attendance", response_model=list[AttendanceRecord])
def get_student_attendance_endpoint(
    student_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    """Get attendance records for a specific student."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return get_attendance_records(student_id=student_id, date_from=date_from, date_to=date_to)


@router.get("/api/students/{student_id}/classes", response_model=list[ClassModel])
def get_student_classes_endpoint(student_id: str):
    """Get classes a student is enrolled in."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return get_student_classes(student_id)


# Class endpoints
@router.get("/api/classes", response_model=list[ClassModel])
def list_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
):
    """List all classes with optional filters."""
    return get_classes(teacher_id=teacher_id, is_active=is_active, search=search)


@router.post("/api/classes", response_model=ClassModel, status_code=201)
def create_class_endpoint(class_data: ClassCreate):
    """Create a new class."""
    return create_class(class_data.model_dump())


@router.get("/api/classes/{class_id}", response_model=ClassModel)
def get_class_endpoint(class_id: str):
    """Get a class by ID."""
    class_model = get_class(class_id)
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_model


@router.put("/api/classes/{class_id}", response_model=ClassModel)
def update_class_endpoint(class_id: str, class_data: ClassUpdate):
    """Update a class."""
    class_model = update_class(class_id, class_data.model_dump(exclude_unset=True))
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_model


@router.delete("/api/classes/{class_id}", response_model=MessageResponse)
def delete_class_endpoint(class_id: str):
    """Delete a class (soft delete)."""
    if not delete_class(class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return MessageResponse(message="Class deleted successfully")


@router.get("/api/classes/{class_id}/students", response_model=list[Student])
def get_class_students_endpoint(class_id: str):
    """Get students enrolled in a class."""
    class_model = get_class(class_id)
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    return get_class_students(class_id)


@router.post("/api/classes/{class_id}/students", response_model=MessageResponse)
def enroll_students_endpoint(class_id: str, student_ids: list[str]):
    """Enroll students in a class."""
    class_model = get_class(class_id)
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    
    enrolled = 0
    for student_id in student_ids:
        result = enroll_student(student_id, class_id)
        if result:
            enrolled += 1
    
    return MessageResponse(message=f"Enrolled {enrolled} students")


@router.delete("/api/classes/{class_id}/students/{student_id}", response_model=MessageResponse)
def remove_student_from_class_endpoint(class_id: str, student_id: str):
    """Remove a student from a class."""
    if not remove_student_from_class(student_id, class_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return MessageResponse(message="Student removed from class")


@router.get("/api/classes/{class_id}/attendance", response_model=list[AttendanceRecord])
def get_class_attendance_endpoint(
    class_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    """Get attendance records for a class."""
    class_model = get_class(class_id)
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    return get_attendance_records(class_id=class_id, date_from=date_from, date_to=date_to)


# Attendance endpoints
@router.get("/api/attendance", response_model=list[AttendanceRecord])
def list_attendance(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[AttendanceStatus] = None,
):
    """List attendance records with filters."""
    return get_attendance_records(
        student_id=student_id,
        class_id=class_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
    )


@router.post("/api/attendance/bulk", response_model=AttendanceBulkResponse)
def bulk_create_attendance(data: AttendanceBulkCreate):
    """Bulk create/update attendance records for a class."""
    class_model = get_class(data.class_id)
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check if attendance already exists for this class/date
    existing = get_attendance_by_class_date(data.class_id, data.date)
    existing_map = {r.student_id: r for r in existing}
    
    records = []
    for record_input in data.records:
        student = get_student(record_input.student_id)
        if not student:
            continue
        
        if record_input.student_id in existing_map:
            # Update existing record
            existing_record = existing_map[record_input.student_id]
            updated = update_attendance(
                existing_record.id,
                {
                    "status": record_input.status,
                    "arrival_time": record_input.arrival_time,
                    "notes": record_input.notes,
                },
                DEFAULT_USER_ID,
            )
            if updated:
                records.append(updated)
        else:
            # Create new record
            record = create_attendance({
                "student_id": record_input.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": record_input.status,
                "arrival_time": record_input.arrival_time,
                "notes": record_input.notes,
                "marked_by": DEFAULT_USER_ID,
            })
            records.append(record)
    
    # Calculate summary
    present = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
    absent = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
    late = sum(1 for r in records if r.status == AttendanceStatus.LATE)
    excused = sum(1 for r in records if r.status == AttendanceStatus.EXCUSED)
    total = len(records)
    attended = present + late
    attendance_rate = (attended / total * 100) if total > 0 else 0.0
    
    return AttendanceBulkResponse(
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


@router.get("/api/attendance/{attendance_id}", response_model=AttendanceRecord)
def get_attendance_endpoint(attendance_id: str):
    """Get an attendance record by ID."""
    record = get_attendance(attendance_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/api/attendance/{attendance_id}", response_model=AttendanceRecord)
def update_attendance_endpoint(attendance_id: str, data: AttendanceUpdate):
    """Update an attendance record."""
    record = update_attendance(attendance_id, data.model_dump(exclude_unset=True), DEFAULT_USER_ID)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.get("/api/attendance/summary/student/{student_id}", response_model=StudentAttendanceSummary)
def get_student_attendance_summary(
    student_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    """Get attendance summary for a student."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records = get_attendance_records(student_id=student_id, date_from=date_from, date_to=date_to)
    summary = calculate_attendance_summary(records)
    
    return StudentAttendanceSummary(
        student_id=student_id,
        student_name=f"{student.first_name} {student.last_name}",
        summary=summary,
    )


@router.get("/api/attendance/summary/class/{class_id}", response_model=ClassAttendanceSummary)
def get_class_attendance_summary(
    class_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    """Get attendance summary for a class."""
    class_model = get_class(class_id)
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = get_attendance_records(class_id=class_id, date_from=date_from, date_to=date_to)
    summary = calculate_attendance_summary(records)
    
    return ClassAttendanceSummary(
        class_id=class_id,
        class_name=class_model.name,
        summary=summary,
    )


# Reports endpoints
@router.get("/api/reports/daily", response_model=list[DailyAttendanceReport])
def get_daily_report(
    report_date: date = Query(default_factory=date.today),
):
    """Get daily attendance report for all classes."""
    classes = get_classes(is_active=True)
    reports = []
    
    for class_model in classes:
        records = get_attendance_by_class_date(class_model.id, report_date)
        if records:
            present = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
            absent = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
            late = sum(1 for r in records if r.status == AttendanceStatus.LATE)
            excused = sum(1 for r in records if r.status == AttendanceStatus.EXCUSED)
            total = len(records)
            attended = present + late
            rate = (attended / total * 100) if total > 0 else 0.0
            
            reports.append(DailyAttendanceReport(
                date=report_date,
                class_id=class_model.id,
                class_name=class_model.name,
                total_students=total,
                present=present,
                absent=absent,
                late=late,
                excused=excused,
                attendance_rate=round(rate, 2),
                records=records,
            ))
    
    return reports


@router.get("/api/reports/student/{student_id}", response_model=StudentAttendanceReport)
def get_student_report(
    student_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    """Get detailed attendance report for a student."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    if not date_from:
        date_from = date.today() - timedelta(days=30)
    if not date_to:
        date_to = date.today()
    
    records = get_attendance_records(student_id=student_id, date_from=date_from, date_to=date_to)
    summary = calculate_attendance_summary(records)
    
    return StudentAttendanceReport(
        student=student,
        start_date=date_from,
        end_date=date_to,
        summary=summary,
        records=records,
    )


@router.get("/api/reports/class/{class_id}", response_model=ClassAttendanceReport)
def get_class_report(
    class_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    """Get detailed attendance report for a class."""
    class_model = get_class(class_id)
    if not class_model:
        raise HTTPException(status_code=404, detail="Class not found")
    
    if not date_from:
        date_from = date.today() - timedelta(days=30)
    if not date_to:
        date_to = date.today()
    
    records = get_attendance_records(class_id=class_id, date_from=date_from, date_to=date_to)
    summary = calculate_attendance_summary(records)
    
    # Group records by date for daily reports
    daily_reports = []
    dates_seen = set()
    for record in records:
        record_date = record.date
        if record_date not in dates_seen:
            dates_seen.add(record_date)
            day_records = [r for r in records if r.date == record_date]
            present = sum(1 for r in day_records if r.status == AttendanceStatus.PRESENT)
            absent = sum(1 for r in day_records if r.status == AttendanceStatus.ABSENT)
            late = sum(1 for r in day_records if r.status == AttendanceStatus.LATE)
            excused = sum(1 for r in day_records if r.status == AttendanceStatus.EXCUSED)
            total = len(day_records)
            attended = present + late
            rate = (attended / total * 100) if total > 0 else 0.0
            
            daily_reports.append(DailyAttendanceReport(
                date=record_date,
                class_id=class_id,
                class_name=class_model.name,
                total_students=total,
                present=present,
                absent=absent,
                late=late,
                excused=excused,
                attendance_rate=round(rate, 2),
                records=day_records,
            ))
    
    return ClassAttendanceReport(
        class_info=class_model,
        start_date=date_from,
        end_date=date_to,
        summary=summary,
        daily_reports=sorted(daily_reports, key=lambda r: r.date, reverse=True),
    )


# Dashboard endpoints
@router.get("/api/dashboard/metrics", response_model=DashboardMetrics)
def get_dashboard_metrics():
    """Get dashboard metrics for admin view."""
    students = get_students(status=StudentStatus.ACTIVE)
    classes = get_classes(is_active=True)
    teachers = get_users(role=UserRole.TEACHER)
    
    # Today's attendance
    today = date.today()
    today_records = get_attendance_records(date_from=today, date_to=today)
    today_summary = calculate_attendance_summary(today_records)
    
    # Weekly attendance
    week_ago = today - timedelta(days=7)
    week_records = get_attendance_records(date_from=week_ago, date_to=today)
    week_summary = calculate_attendance_summary(week_records)
    
    # Students below threshold
    students_below = get_students_below_threshold(threshold=85.0)
    
    # Classes with sessions today (simplified - just count active classes for now)
    classes_today = len(classes)
    
    return DashboardMetrics(
        total_students=len(students),
        total_classes=len(classes),
        total_teachers=len(teachers),
        todays_attendance_rate=today_summary.attendance_rate,
        weekly_attendance_rate=week_summary.attendance_rate,
        students_below_threshold=len(students_below),
        classes_today=classes_today,
    )


@router.get("/api/dashboard/students-below-threshold")
def get_students_below_threshold_endpoint(threshold: float = 85.0):
    """Get students with attendance below threshold."""
    return get_students_below_threshold(threshold=threshold)
