"""API routes for Student Attendance Tracking System."""
from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AttendanceRecordWithStudent,
    AttendanceStatus,
    AttendanceSubmit,
    AttendanceSubmitResponse,
    AuthResponse,
    Class,
    ClassAttendanceReport,
    ClassCreate,
    ClassUpdate,
    ClassWithStudents,
    DailyAttendance,
    MessageResponse,
    PaginatedResponse,
    Student,
    StudentAttendanceHistory,
    StudentCreate,
    StudentUpdate,
    StudentWithClass,
    TeacherClassCreate,
    User,
    UserLogin,
)
from src.services.core import (
    assign_teacher_to_class,
    create_class,
    create_student,
    delete_class,
    delete_student,
    get_attendance_by_class_date,
    get_attendance_by_student,
    get_class_attendance_summary,
    get_class_by_id,
    get_class_teachers,
    get_classes,
    get_student_by_id,
    get_students,
    get_teacher_classes,
    get_teachers,
    get_user_by_email,
    get_user_by_id,
    get_users,
    remove_teacher_from_class,
    submit_attendance,
    update_class,
    update_student,
)

router = APIRouter()


# ============== Health Check ==============

@router.get("/api/health")
async def health_check() -> dict:
    return {"status": "healthy", "service": "Student Attendance Tracking System"}


# ============== Authentication ==============

@router.post("/api/auth/login", response_model=AuthResponse)
async def login(credentials: UserLogin) -> AuthResponse:
    user_data = get_user_by_email(credentials.email)
    
    if not user_data or user_data["password"] != credentials.password:
        return AuthResponse(
            success=False,
            message="Invalid email or password",
        )
    
    if not user_data.get("is_active", True):
        return AuthResponse(
            success=False,
            message="Account is disabled",
        )
    
    user = User(**{k: v for k, v in user_data.items() if k != "password"})
    
    return AuthResponse(
        success=True,
        message="Login successful",
        user=user,
        token=f"token_{user.id}",  # Simplified token for demo
    )


@router.post("/api/auth/logout", response_model=MessageResponse)
async def logout() -> MessageResponse:
    return MessageResponse(success=True, message="Logged out successfully")


# ============== Users ==============

@router.get("/api/users", response_model=list[User])
async def list_users() -> list[User]:
    return get_users()


@router.get("/api/users/teachers", response_model=list[User])
async def list_teachers() -> list[User]:
    return get_teachers()


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str) -> User:
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ============== Classes ==============

@router.get("/api/classes", response_model=list[Class])
async def list_classes(
    is_active: Optional[bool] = Query(None),
) -> list[Class]:
    return get_classes(is_active=is_active)


@router.get("/api/classes/teacher/{user_id}", response_model=list[Class])
async def get_classes_for_teacher(user_id: str) -> list[Class]:
    return get_teacher_classes(user_id)


@router.get("/api/classes/{class_id}", response_model=ClassWithStudents)
async def get_class_details(class_id: str) -> ClassWithStudents:
    class_obj = get_class_by_id(class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    students, _ = get_students(class_id=class_id, is_active=True)
    teachers = get_class_teachers(class_id)
    
    return ClassWithStudents(
        **class_obj.model_dump(),
        students=students,
        teachers=teachers,
    )


@router.post("/api/classes", response_model=Class, status_code=201)
async def create_new_class(class_data: ClassCreate) -> Class:
    return create_class(
        name=class_data.name,
        grade=class_data.grade,
        section=class_data.section,
        academic_year=class_data.academic_year,
    )


@router.put("/api/classes/{class_id}", response_model=Class)
async def update_existing_class(class_id: str, class_data: ClassUpdate) -> Class:
    updated = update_class(
        class_id,
        name=class_data.name,
        grade=class_data.grade,
        section=class_data.section,
        academic_year=class_data.academic_year,
        is_active=class_data.is_active,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Class not found")
    return updated


@router.delete("/api/classes/{class_id}", response_model=MessageResponse)
async def delete_existing_class(class_id: str) -> MessageResponse:
    if not delete_class(class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return MessageResponse(success=True, message="Class deleted successfully")


@router.post("/api/classes/{class_id}/teachers", response_model=MessageResponse)
async def assign_teacher(class_id: str, assignment: TeacherClassCreate) -> MessageResponse:
    if not get_class_by_id(class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    if not get_user_by_id(assignment.user_id):
        raise HTTPException(status_code=404, detail="User not found")
    
    assign_teacher_to_class(assignment.user_id, class_id)
    return MessageResponse(success=True, message="Teacher assigned successfully")


@router.delete("/api/classes/{class_id}/teachers/{user_id}", response_model=MessageResponse)
async def remove_teacher(class_id: str, user_id: str) -> MessageResponse:
    if not remove_teacher_from_class(user_id, class_id):
        raise HTTPException(status_code=404, detail="Assignment not found")
    return MessageResponse(success=True, message="Teacher removed from class")


# ============== Students ==============

@router.get("/api/students", response_model=PaginatedResponse)
async def list_students(
    class_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
) -> PaginatedResponse:
    students, total = get_students(
        class_id=class_id,
        search=search,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )
    
    total_pages = (total + page_size - 1) // page_size
    
    return PaginatedResponse(
        items=[s.model_dump() for s in students],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/api/students/{student_id}", response_model=StudentWithClass)
async def get_student_details(student_id: str) -> StudentWithClass:
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    class_info = get_class_by_id(student.class_id) if student.class_id else None
    
    return StudentWithClass(
        **student.model_dump(),
        class_info=class_info,
    )


@router.post("/api/students", response_model=Student, status_code=201)
async def create_new_student(student_data: StudentCreate) -> Student:
    # Check if class exists
    if student_data.class_id and not get_class_by_id(student_data.class_id):
        raise HTTPException(status_code=400, detail="Class not found")
    
    return create_student(
        student_id=student_data.student_id,
        first_name=student_data.first_name,
        last_name=student_data.last_name,
        email=student_data.email,
        class_id=student_data.class_id,
        parent_phone=student_data.parent_phone,
        parent_email=student_data.parent_email,
    )


@router.put("/api/students/{student_id}", response_model=Student)
async def update_existing_student(student_id: str, student_data: StudentUpdate) -> Student:
    # Check if class exists
    if student_data.class_id and not get_class_by_id(student_data.class_id):
        raise HTTPException(status_code=400, detail="Class not found")
    
    updated = update_student(
        student_id,
        student_id=student_data.student_id,
        first_name=student_data.first_name,
        last_name=student_data.last_name,
        email=student_data.email,
        class_id=student_data.class_id,
        parent_phone=student_data.parent_phone,
        parent_email=student_data.parent_email,
        is_active=student_data.is_active,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Student not found")
    return updated


@router.delete("/api/students/{student_id}", response_model=MessageResponse)
async def delete_existing_student(student_id: str) -> MessageResponse:
    if not delete_student(student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return MessageResponse(success=True, message="Student deleted successfully")


# ============== Attendance ==============
# Note: More specific paths must come before generic path parameters

@router.get("/api/attendance/student/{student_id}", response_model=StudentAttendanceHistory)
async def get_student_attendance_history(
    student_id: str,
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
) -> StudentAttendanceHistory:
    student = get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records = get_attendance_by_student(student_id, start_date, end_date)
    
    total_days = len(records)
    present_days = len([r for r in records if r.status == AttendanceStatus.PRESENT])
    absent_days = len([r for r in records if r.status == AttendanceStatus.ABSENT])
    late_days = len([r for r in records if r.status == AttendanceStatus.LATE])
    excused_days = len([r for r in records if r.status == AttendanceStatus.EXCUSED])
    
    attendance_percentage = ((present_days + late_days) / total_days * 100) if total_days > 0 else 0
    
    return StudentAttendanceHistory(
        student=student,
        records=records,
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        late_days=late_days,
        excused_days=excused_days,
        attendance_percentage=round(attendance_percentage, 2),
    )


@router.get("/api/attendance/report/class/{class_id}", response_model=ClassAttendanceReport)
async def get_class_attendance_report(
    class_id: str,
    start_date: date = Query(...),
    end_date: date = Query(...),
) -> ClassAttendanceReport:
    class_obj = get_class_by_id(class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    students, _ = get_students(class_id=class_id, is_active=True)
    
    student_summaries = []
    total_attendance_pct = 0
    
    for student in students:
        records = get_attendance_by_student(student.id, start_date, end_date)
        total_days = len(records)
        present_days = len([r for r in records if r.status in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]])
        attendance_pct = (present_days / total_days * 100) if total_days > 0 else 0
        total_attendance_pct += attendance_pct
        
        student_summaries.append({
            "student_id": student.id,
            "student_name": f"{student.first_name} {student.last_name}",
            "total_days": total_days,
            "present_days": present_days,
            "attendance_percentage": round(attendance_pct, 2),
        })
    
    avg_attendance = (total_attendance_pct / len(students)) if students else 0
    
    # Calculate total school days in range (excluding weekends)
    total_days_count = 0
    current = start_date
    while current <= end_date:
        if current.weekday() < 5:  # Monday to Friday
            total_days_count += 1
        current += timedelta(days=1)
    
    return ClassAttendanceReport(
        class_info=class_obj,
        start_date=start_date,
        end_date=end_date,
        total_days=total_days_count,
        average_attendance_percentage=round(avg_attendance, 2),
        student_summaries=student_summaries,
    )


@router.get("/api/attendance/export")
async def export_attendance(
    class_id: Optional[str] = Query(None),
    start_date: date = Query(...),
    end_date: date = Query(...),
) -> dict:
    """Export attendance data as CSV-compatible format."""
    # Build CSV content
    csv_lines = ["Date,Student ID,Student Name,Class,Status,Notes"]
    
    if class_id:
        classes = [get_class_by_id(class_id)] if get_class_by_id(class_id) else []
    else:
        classes = get_classes(is_active=True)
    
    for class_obj in classes:
        if not class_obj:
            continue
        students, _ = get_students(class_id=class_obj.id, is_active=True)
        
        for student in students:
            records = get_attendance_by_student(student.id, start_date, end_date)
            for record in records:
                csv_lines.append(
                    f"{record.date},{student.student_id},{student.first_name} {student.last_name},"
                    f"{class_obj.name},{record.status.value},{record.notes or ''}"
                )
    
    csv_content = "\n".join(csv_lines)
    
    return {
        "filename": f"attendance_{start_date}_{end_date}.csv",
        "content": csv_content,
        "content_type": "text/csv",
    }


@router.get("/api/attendance/{class_id}/{attendance_date}", response_model=DailyAttendance)
async def get_daily_attendance(class_id: str, attendance_date: date) -> DailyAttendance:
    class_obj = get_class_by_id(class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = get_attendance_by_class_date(class_id, attendance_date)
    students, _ = get_students(class_id=class_id, is_active=True)
    
    # Build records with student info
    records_with_students = []
    student_map = {s.id: s for s in students}
    
    for record in records:
        records_with_students.append(
            AttendanceRecordWithStudent(
                **record.model_dump(),
                student=student_map.get(record.student_id),
            )
        )
    
    # Calculate counts
    present = len([r for r in records if r.status == AttendanceStatus.PRESENT])
    absent = len([r for r in records if r.status == AttendanceStatus.ABSENT])
    late = len([r for r in records if r.status == AttendanceStatus.LATE])
    excused = len([r for r in records if r.status == AttendanceStatus.EXCUSED])
    
    return DailyAttendance(
        class_id=class_id,
        date=attendance_date,
        total_students=len(students),
        present=present,
        absent=absent,
        late=late,
        excused=excused,
        records=records_with_students,
    )


@router.post("/api/attendance", response_model=AttendanceSubmitResponse)
async def submit_attendance_records(data: AttendanceSubmit) -> AttendanceSubmitResponse:
    # Validate class exists
    class_obj = get_class_by_id(data.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Validate date is not in the future
    today = date.today()
    if data.date > today:
        raise HTTPException(status_code=400, detail="Cannot mark attendance for future dates")
    
    # Validate date is not more than 7 days ago
    if data.date < today - timedelta(days=7):
        raise HTTPException(status_code=400, detail="Cannot modify attendance older than 7 days")
    
    # Validate students exist
    for record in data.records:
        student = get_student_by_id(record.student_id)
        if not student:
            raise HTTPException(status_code=400, detail=f"Student {record.student_id} not found")
    
    # Submit attendance
    records = submit_attendance(
        class_id=data.class_id,
        attendance_date=data.date,
        records=[{"student_id": r.student_id, "status": r.status.value, "notes": r.notes} for r in data.records],
        marked_by="system",  # In production, this would be the authenticated user
    )
    
    # Calculate summary
    present = len([r for r in records if r.status == AttendanceStatus.PRESENT])
    absent = len([r for r in records if r.status == AttendanceStatus.ABSENT])
    late = len([r for r in records if r.status == AttendanceStatus.LATE])
    excused = len([r for r in records if r.status == AttendanceStatus.EXCUSED])
    
    students, total_students = get_students(class_id=data.class_id, is_active=True)
    
    return AttendanceSubmitResponse(
        success=True,
        message="Attendance recorded successfully",
        data={
            "classId": data.class_id,
            "date": data.date.isoformat(),
            "totalStudents": total_students,
            "present": present,
            "absent": absent,
            "late": late,
            "excused": excused,
        },
    )
