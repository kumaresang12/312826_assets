"""API routes for the Attendance Tracking System."""

from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from src.schemas import (
    User,
    UserCreate,
    UserUpdate,
    Student,
    StudentCreate,
    StudentUpdate,
    StudentWithClasses,
    Class,
    ClassCreate,
    ClassUpdate,
    ClassWithStudents,
    ClassSummary,
    StudentSummary,
    Enrollment,
    EnrollmentCreate,
    Attendance,
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceWithDetails,
    BulkAttendanceRequest,
    BulkAttendanceResponse,
    AttendanceSummary,
    StudentAttendanceReport,
    ClassAttendanceReport,
    DailyReport,
    DashboardMetrics,
    AttendanceStatus,
    EnrollmentStatus,
)
from src.services.core import (
    create_user,
    get_user,
    list_users,
    update_user,
    delete_user,
    create_student,
    get_student,
    list_students,
    update_student,
    delete_student,
    create_class,
    get_class,
    list_classes,
    update_class,
    delete_class,
    create_enrollment,
    get_enrollment_by_student_and_class,
    list_enrollments,
    delete_enrollment,
    create_attendance,
    get_attendance,
    get_attendance_by_student_class_date,
    list_attendance,
    update_attendance,
    get_class_students,
    get_student_classes,
    calculate_attendance_stats,
    get_students_below_threshold,
    get_teacher_name,
    _store,
)

router = APIRouter()


# Health check
@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "attendance-tracking-system"}


# Users endpoints
@router.get("/api/users", response_model=list[User])
async def api_list_users(role: Optional[str] = None):
    """List all users, optionally filtered by role."""
    users = list_users(role=role)
    return users


@router.post("/api/users", response_model=User, status_code=201)
async def api_create_user(data: UserCreate):
    """Create a new user."""
    user = create_user(data.model_dump())
    return user


@router.get("/api/users/{user_id}", response_model=User)
async def api_get_user(user_id: str):
    """Get a user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/api/users/{user_id}", response_model=User)
async def api_update_user(user_id: str, data: UserUpdate):
    """Update a user."""
    user = update_user(user_id, data.model_dump(exclude_unset=True))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
async def api_delete_user(user_id: str):
    """Delete a user (soft delete)."""
    success = delete_user(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}


# Students endpoints
@router.get("/api/students", response_model=list[Student])
async def api_list_students(
    status: Optional[str] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
    class_id: Optional[str] = None,
):
    """List all students with optional filters."""
    students = list_students(status=status, grade=grade, search=search, class_id=class_id)
    return students


@router.post("/api/students", response_model=Student, status_code=201)
async def api_create_student(data: StudentCreate):
    """Create a new student."""
    student = create_student(data.model_dump())
    return student


@router.get("/api/students/{student_id}", response_model=StudentWithClasses)
async def api_get_student(student_id: str):
    """Get a student by ID with their enrolled classes."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get enrolled classes
    classes = get_student_classes(student_id)
    class_summaries = [
        ClassSummary(
            id=c["id"],
            class_code=c["class_code"],
            name=c["name"],
            subject=c.get("subject"),
        )
        for c in classes
    ]
    
    # Calculate attendance rate
    records = list_attendance(student_id=student_id)
    stats = calculate_attendance_stats(records)
    
    return StudentWithClasses(
        **student,
        classes=class_summaries,
        attendance_rate=stats["attendance_rate"],
    )


@router.patch("/api/students/{student_id}", response_model=Student)
async def api_update_student(student_id: str, data: StudentUpdate):
    """Update a student."""
    student = update_student(student_id, data.model_dump(exclude_unset=True))
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/api/students/{student_id}")
async def api_delete_student(student_id: str):
    """Delete a student (soft delete)."""
    success = delete_student(student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student deleted"}


@router.get("/api/students/{student_id}/attendance", response_model=list[AttendanceWithDetails])
async def api_get_student_attendance(
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Get attendance history for a student."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records = list_attendance(student_id=student_id, start_date=start_date, end_date=end_date)
    
    # Add student and class names
    result = []
    for record in records:
        cls = get_class(record["class_id"])
        result.append(AttendanceWithDetails(
            **record,
            student_name=f"{student['first_name']} {student['last_name']}",
            class_name=cls["name"] if cls else "Unknown",
        ))
    
    return result


# Classes endpoints
@router.get("/api/classes", response_model=list[Class])
async def api_list_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
):
    """List all classes with optional filters."""
    classes = list_classes(teacher_id=teacher_id, is_active=is_active, search=search)
    return classes


@router.post("/api/classes", response_model=Class, status_code=201)
async def api_create_class(data: ClassCreate):
    """Create a new class."""
    cls = create_class(data.model_dump())
    return cls


@router.get("/api/classes/{class_id}", response_model=ClassWithStudents)
async def api_get_class(class_id: str):
    """Get a class by ID with enrolled students."""
    cls = get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Get enrolled students
    students = get_class_students(class_id)
    student_summaries = [
        StudentSummary(
            id=s["id"],
            student_id=s["student_id"],
            first_name=s["first_name"],
            last_name=s["last_name"],
            email=s["email"],
        )
        for s in students
    ]
    
    # Calculate attendance rate
    records = list_attendance(class_id=class_id)
    stats = calculate_attendance_stats(records)
    
    return ClassWithStudents(
        **cls,
        students=student_summaries,
        attendance_rate=stats["attendance_rate"],
    )


@router.patch("/api/classes/{class_id}", response_model=Class)
async def api_update_class(class_id: str, data: ClassUpdate):
    """Update a class."""
    cls = update_class(class_id, data.model_dump(exclude_unset=True))
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.delete("/api/classes/{class_id}")
async def api_delete_class(class_id: str):
    """Delete a class (soft delete)."""
    success = delete_class(class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"message": "Class deleted"}


@router.get("/api/classes/{class_id}/students", response_model=list[StudentSummary])
async def api_get_class_students(class_id: str):
    """Get all students enrolled in a class."""
    cls = get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    students = get_class_students(class_id)
    return [
        StudentSummary(
            id=s["id"],
            student_id=s["student_id"],
            first_name=s["first_name"],
            last_name=s["last_name"],
            email=s["email"],
        )
        for s in students
    ]


@router.post("/api/classes/{class_id}/students", response_model=Enrollment)
async def api_enroll_student(class_id: str, data: EnrollmentCreate):
    """Enroll a student in a class."""
    cls = get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    student = get_student(data.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check if already enrolled
    existing = get_enrollment_by_student_and_class(data.student_id, class_id)
    if existing and existing["status"] == EnrollmentStatus.ACTIVE.value:
        raise HTTPException(status_code=400, detail="Student already enrolled in this class")
    
    enrollment = create_enrollment({
        "student_id": data.student_id,
        "class_id": class_id,
    })
    return enrollment


@router.delete("/api/classes/{class_id}/students/{student_id}")
async def api_remove_student_from_class(class_id: str, student_id: str):
    """Remove a student from a class."""
    success = delete_enrollment(student_id, class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return {"message": "Student removed from class"}


@router.get("/api/classes/{class_id}/attendance", response_model=list[AttendanceWithDetails])
async def api_get_class_attendance(
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    att_date: Optional[date] = Query(None, alias="date"),
):
    """Get attendance records for a class."""
    cls = get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # If specific date provided, use it
    if att_date:
        start_date = att_date
        end_date = att_date
    
    records = list_attendance(class_id=class_id, start_date=start_date, end_date=end_date)
    
    result = []
    for record in records:
        student = get_student(record["student_id"])
        result.append(AttendanceWithDetails(
            **record,
            student_name=f"{student['first_name']} {student['last_name']}" if student else "Unknown",
            class_name=cls["name"],
        ))
    
    return result


# Attendance endpoints
@router.get("/api/attendance", response_model=list[AttendanceWithDetails])
async def api_list_attendance(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    status: Optional[str] = None,
):
    """List attendance records with optional filters."""
    records = list_attendance(
        student_id=student_id,
        class_id=class_id,
        start_date=start_date,
        end_date=end_date,
        status=status,
    )
    
    result = []
    for record in records:
        student = get_student(record["student_id"])
        cls = get_class(record["class_id"])
        result.append(AttendanceWithDetails(
            **record,
            student_name=f"{student['first_name']} {student['last_name']}" if student else "Unknown",
            class_name=cls["name"] if cls else "Unknown",
        ))
    
    return result


@router.post("/api/attendance", response_model=Attendance, status_code=201)
async def api_create_attendance(data: AttendanceCreate):
    """Create a new attendance record."""
    # Check for duplicate
    existing = get_attendance_by_student_class_date(data.student_id, data.class_id, data.date)
    if existing:
        raise HTTPException(status_code=400, detail="Attendance already marked for this student/class/date")
    
    attendance = create_attendance(data.model_dump())
    return attendance


@router.get("/api/attendance/{attendance_id}", response_model=AttendanceWithDetails)
async def api_get_attendance(attendance_id: str):
    """Get an attendance record by ID."""
    attendance = get_attendance(attendance_id)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    student = get_student(attendance["student_id"])
    cls = get_class(attendance["class_id"])
    
    return AttendanceWithDetails(
        **attendance,
        student_name=f"{student['first_name']} {student['last_name']}" if student else "Unknown",
        class_name=cls["name"] if cls else "Unknown",
    )


@router.patch("/api/attendance/{attendance_id}", response_model=Attendance)
async def api_update_attendance(attendance_id: str, data: AttendanceUpdate):
    """Update an attendance record."""
    attendance = update_attendance(attendance_id, data.model_dump(exclude_unset=True))
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance


@router.post("/api/attendance/bulk", response_model=BulkAttendanceResponse)
async def api_bulk_attendance(data: BulkAttendanceRequest):
    """Bulk create or update attendance records."""
    cls = get_class(data.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = []
    present = 0
    absent = 0
    late = 0
    excused = 0
    
    for record_input in data.records:
        # Check if already exists
        existing = get_attendance_by_student_class_date(
            record_input.student_id, data.class_id, data.date
        )
        
        attendance_data = {
            "student_id": record_input.student_id,
            "class_id": data.class_id,
            "date": data.date,
            "status": record_input.status.value,
            "arrival_time": record_input.arrival_time,
            "notes": record_input.notes,
        }
        
        if existing:
            # Update existing
            updated = update_attendance(
                existing["id"],
                {
                    "status": record_input.status.value,
                    "arrival_time": record_input.arrival_time,
                    "notes": record_input.notes,
                },
            )
            records.append(updated)
        else:
            # Create new
            created = create_attendance(attendance_data)
            records.append(created)
        
        # Count statuses
        if record_input.status == AttendanceStatus.PRESENT:
            present += 1
        elif record_input.status == AttendanceStatus.ABSENT:
            absent += 1
        elif record_input.status == AttendanceStatus.LATE:
            late += 1
        elif record_input.status == AttendanceStatus.EXCUSED:
            excused += 1
    
    total = len(records)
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
        records=[Attendance(**r) for r in records],
    )


@router.get("/api/attendance/summary", response_model=AttendanceSummary)
async def api_attendance_summary(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Get attendance summary statistics."""
    records = list_attendance(
        student_id=student_id,
        class_id=class_id,
        start_date=start_date,
        end_date=end_date,
    )
    stats = calculate_attendance_stats(records)
    return AttendanceSummary(**stats)


# Reports endpoints
@router.get("/api/reports/daily", response_model=DailyReport)
async def api_daily_report(report_date: Optional[date] = None):
    """Generate daily attendance report."""
    if not report_date:
        report_date = date.today()
    
    records = list_attendance(start_date=report_date, end_date=report_date)
    stats = calculate_attendance_stats(records)
    
    # Get per-class breakdown
    class_data = {}
    for record in records:
        class_id = record["class_id"]
        if class_id not in class_data:
            cls = get_class(class_id)
            class_data[class_id] = {
                "class_id": class_id,
                "class_name": cls["name"] if cls else "Unknown",
                "records": [],
            }
        class_data[class_id]["records"].append(record)
    
    classes = []
    for class_id, data in class_data.items():
        class_stats = calculate_attendance_stats(data["records"])
        classes.append({
            "class_id": class_id,
            "class_name": data["class_name"],
            **class_stats,
        })
    
    return DailyReport(
        date=report_date,
        total_students=stats["total_classes"],  # total records
        present=stats["present"],
        absent=stats["absent"],
        late=stats["late"],
        excused=stats["excused"],
        attendance_rate=stats["attendance_rate"],
        classes=classes,
    )


@router.get("/api/reports/student/{student_id}", response_model=StudentAttendanceReport)
async def api_student_report(
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Generate student attendance report."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()
    
    records = list_attendance(student_id=student_id, start_date=start_date, end_date=end_date)
    stats = calculate_attendance_stats(records)
    
    detailed_records = []
    for record in records:
        cls = get_class(record["class_id"])
        detailed_records.append(AttendanceWithDetails(
            **record,
            student_name=f"{student['first_name']} {student['last_name']}",
            class_name=cls["name"] if cls else "Unknown",
        ))
    
    return StudentAttendanceReport(
        student=Student(**student),
        start_date=start_date,
        end_date=end_date,
        summary=AttendanceSummary(**stats),
        records=detailed_records,
    )


@router.get("/api/reports/class/{class_id}", response_model=ClassAttendanceReport)
async def api_class_report(
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    """Generate class attendance report."""
    cls = get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()
    
    records = list_attendance(class_id=class_id, start_date=start_date, end_date=end_date)
    stats = calculate_attendance_stats(records)
    
    # Get per-student breakdown
    student_records = {}
    for record in records:
        student_id = record["student_id"]
        if student_id not in student_records:
            student_records[student_id] = []
        student_records[student_id].append(record)
    
    student_summaries = []
    for student_id, recs in student_records.items():
        student = get_student(student_id)
        student_stats = calculate_attendance_stats(recs)
        student_summaries.append({
            "student_id": student_id,
            "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown",
            **student_stats,
        })
    
    return ClassAttendanceReport(
        class_info=Class(**cls),
        start_date=start_date,
        end_date=end_date,
        summary=AttendanceSummary(**stats),
        student_summaries=student_summaries,
    )


# Dashboard endpoint
@router.get("/api/dashboard", response_model=DashboardMetrics)
async def api_dashboard():
    """Get dashboard metrics."""
    today = date.today()
    week_ago = today - timedelta(days=7)
    
    # Total counts
    total_students = len([s for s in _store["students"].values() if s["status"] == "ACTIVE"])
    total_classes = len([c for c in _store["classes"].values() if c["is_active"]])
    
    # Today's attendance
    today_records = list_attendance(start_date=today, end_date=today)
    today_stats = calculate_attendance_stats(today_records)
    
    # Weekly attendance
    week_records = list_attendance(start_date=week_ago, end_date=today)
    week_stats = calculate_attendance_stats(week_records)
    
    # Students below threshold
    students_below = get_students_below_threshold(85.0)
    
    # Classes that need attendance marked today
    # (classes with enrolled students but no attendance records for today)
    pending_classes = 0
    for cls in _store["classes"].values():
        if not cls["is_active"]:
            continue
        enrolled = get_class_students(cls["id"])
        if enrolled:
            class_today_records = [
                r for r in today_records if r["class_id"] == cls["id"]
            ]
            if len(class_today_records) < len(enrolled):
                pending_classes += 1
    
    return DashboardMetrics(
        total_students=total_students,
        total_classes=total_classes,
        today_attendance_rate=today_stats["attendance_rate"],
        weekly_attendance_rate=week_stats["attendance_rate"],
        students_below_threshold=len(students_below),
        pending_attendance_classes=pending_classes,
    )


# Teachers endpoint (list users with TEACHER role)
@router.get("/api/teachers", response_model=list[User])
async def api_list_teachers():
    """List all teachers."""
    return list_users(role="TEACHER")
