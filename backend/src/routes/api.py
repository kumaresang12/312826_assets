"""API routes for STU Student Attendance System."""

from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status

from src.schemas import (
    AttendanceEntryStatus,
    AttendanceEntryWithStudent,
    AttendanceHistoryItem,
    AttendanceHistoryResponse,
    AttendanceRecordDetail,
    AttendanceRecordStatus,
    AttendanceSubmitResponse,
    ClassroomDetail,
    ClassroomWithStatus,
    CreateAttendanceRequest,
    ErrorResponse,
    LoginResponse,
    SessionResponse,
    StudentListItem,
    SuccessResponse,
    Teacher,
    TeacherLogin,
)
from src.services.core import (
    create_attendance_record,
    create_session,
    delete_session,
    get_attendance_entries,
    get_attendance_history,
    get_attendance_record,
    get_attendance_record_by_id,
    get_classroom,
    get_classroom_attendance_status,
    get_classroom_student_count,
    get_classroom_students,
    get_session,
    get_student,
    get_teacher,
    get_teacher_classrooms,
    validate_teacher_credentials,
)

router = APIRouter()


# Dependency for authenticated routes
def get_current_teacher(authorization: Optional[str] = Header(None)) -> Teacher:
    """Get the current authenticated teacher from the session token."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header required",
        )
    
    # Extract token from "Bearer <token>" format
    parts = authorization.split(" ")
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format",
        )
    
    token = parts[1]
    session = get_session(token)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session",
        )
    
    teacher = get_teacher(session.teacherId)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Teacher not found",
        )
    
    return teacher


# Health check
@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "STU Attendance System"}


# Authentication endpoints
@router.post("/api/v1/auth/login", response_model=LoginResponse)
async def login(credentials: TeacherLogin) -> LoginResponse:
    """Authenticate a teacher and create a session."""
    teacher = validate_teacher_credentials(credentials.email, credentials.password)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    
    session = create_session(teacher.id)
    return LoginResponse(success=True, token=session.token, teacher=teacher)


@router.post("/api/v1/auth/logout", response_model=SuccessResponse)
async def logout(authorization: Optional[str] = Header(None)) -> SuccessResponse:
    """Log out the current teacher and invalidate the session."""
    if authorization:
        parts = authorization.split(" ")
        if len(parts) == 2:
            token = parts[1]
            delete_session(token)
    return SuccessResponse(success=True, message="Logged out successfully")


@router.get("/api/v1/auth/session", response_model=SessionResponse)
async def get_session_info(
    teacher: Teacher = Depends(get_current_teacher),
) -> SessionResponse:
    """Get the current session information."""
    return SessionResponse(success=True, teacher=teacher)


# Teacher endpoints
@router.get("/api/v1/teachers/me", response_model=Teacher)
async def get_current_teacher_info(
    teacher: Teacher = Depends(get_current_teacher),
) -> Teacher:
    """Get the current teacher's information."""
    return teacher


@router.get("/api/v1/teachers/me/classrooms", response_model=list[ClassroomWithStatus])
async def get_my_classrooms(
    teacher: Teacher = Depends(get_current_teacher),
) -> list[ClassroomWithStatus]:
    """Get all classrooms assigned to the current teacher."""
    classroom_ids = get_teacher_classrooms(teacher.id)
    classrooms = []
    today = date.today()
    
    for classroom_id in classroom_ids:
        classroom = get_classroom(classroom_id)
        if classroom:
            student_count = get_classroom_student_count(classroom_id)
            attendance_status = get_classroom_attendance_status(classroom_id, today)
            classrooms.append(
                ClassroomWithStatus(
                    id=classroom.id,
                    name=classroom.name,
                    gradeLevel=classroom.gradeLevel,
                    academicYear=classroom.academicYear,
                    studentCount=student_count,
                    attendanceStatus=attendance_status,
                    createdAt=classroom.createdAt,
                )
            )
    
    # Sort alphabetically by name
    return sorted(classrooms, key=lambda c: c.name.lower())


# Classroom endpoints
@router.get("/api/v1/classrooms/{classroom_id}", response_model=ClassroomDetail)
async def get_classroom_info(
    classroom_id: str,
    teacher: Teacher = Depends(get_current_teacher),
) -> ClassroomDetail:
    """Get details of a specific classroom."""
    # Verify teacher has access to this classroom
    teacher_classrooms = get_teacher_classrooms(teacher.id)
    if classroom_id not in teacher_classrooms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this classroom",
        )
    
    classroom = get_classroom(classroom_id)
    if not classroom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classroom not found",
        )
    
    student_count = get_classroom_student_count(classroom_id)
    return ClassroomDetail(
        id=classroom.id,
        name=classroom.name,
        gradeLevel=classroom.gradeLevel,
        academicYear=classroom.academicYear,
        studentCount=student_count,
        createdAt=classroom.createdAt,
    )


@router.get("/api/v1/classrooms/{classroom_id}/students", response_model=list[StudentListItem])
async def get_classroom_students_list(
    classroom_id: str,
    teacher: Teacher = Depends(get_current_teacher),
) -> list[StudentListItem]:
    """Get all students in a classroom."""
    # Verify teacher has access
    teacher_classrooms = get_teacher_classrooms(teacher.id)
    if classroom_id not in teacher_classrooms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this classroom",
        )
    
    students = get_classroom_students(classroom_id)
    return [
        StudentListItem(
            id=s.id,
            studentCode=s.studentCode,
            firstName=s.firstName,
            lastName=s.lastName,
        )
        for s in students
    ]


# Attendance endpoints
@router.get("/api/v1/classrooms/{classroom_id}/attendance")
async def get_attendance(
    classroom_id: str,
    date: Optional[str] = None,
    teacher: Teacher = Depends(get_current_teacher),
) -> AttendanceRecordDetail:
    """Get attendance record for a classroom on a specific date."""
    # Verify teacher has access
    teacher_classrooms = get_teacher_classrooms(teacher.id)
    if classroom_id not in teacher_classrooms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this classroom",
        )
    
    # Parse date or use today
    from datetime import date as date_type
    if date:
        try:
            record_date = date_type.fromisoformat(date)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid date format. Use YYYY-MM-DD",
            )
    else:
        record_date = date_type.today()
    
    # Get or create attendance record
    record = get_attendance_record(classroom_id, record_date)
    students = get_classroom_students(classroom_id)
    
    entries: list[AttendanceEntryWithStudent] = []
    present_count = 0
    absent_count = 0
    unmarked_count = 0
    
    if record:
        # Get existing entries
        existing_entries = get_attendance_entries(record.id)
        entry_map = {e.studentId: e for e in existing_entries}
        
        for student in students:
            entry = entry_map.get(student.id)
            if entry:
                status_val = entry.status
                entries.append(
                    AttendanceEntryWithStudent(
                        id=entry.id,
                        studentId=student.id,
                        studentCode=student.studentCode,
                        firstName=student.firstName,
                        lastName=student.lastName,
                        status=status_val,
                        markedAt=entry.markedAt,
                    )
                )
                if status_val == AttendanceEntryStatus.PRESENT:
                    present_count += 1
                elif status_val == AttendanceEntryStatus.ABSENT:
                    absent_count += 1
                else:
                    unmarked_count += 1
            else:
                entries.append(
                    AttendanceEntryWithStudent(
                        id="",
                        studentId=student.id,
                        studentCode=student.studentCode,
                        firstName=student.firstName,
                        lastName=student.lastName,
                        status=AttendanceEntryStatus.UNMARKED,
                        markedAt=None,
                    )
                )
                unmarked_count += 1
        
        # Get submitter name
        submitter_name = None
        if record.submittedBy:
            submitter = get_teacher(record.submittedBy)
            if submitter:
                submitter_name = f"{submitter.firstName} {submitter.lastName}"
        
        return AttendanceRecordDetail(
            attendanceId=record.id,
            classroomId=classroom_id,
            date=record_date,
            submittedAt=record.submittedAt,
            submittedBy=record.submittedBy,
            submittedByName=submitter_name,
            totalStudents=len(students),
            presentCount=present_count,
            absentCount=absent_count,
            unmarkedCount=unmarked_count,
            status=record.status,
            entries=entries,
        )
    else:
        # No record exists yet, return empty entries
        for student in students:
            entries.append(
                AttendanceEntryWithStudent(
                    id="",
                    studentId=student.id,
                    studentCode=student.studentCode,
                    firstName=student.firstName,
                    lastName=student.lastName,
                    status=AttendanceEntryStatus.UNMARKED,
                    markedAt=None,
                )
            )
            unmarked_count += 1
        
        return AttendanceRecordDetail(
            attendanceId="",
            classroomId=classroom_id,
            date=record_date,
            submittedAt=None,
            submittedBy=None,
            submittedByName=None,
            totalStudents=len(students),
            presentCount=0,
            absentCount=0,
            unmarkedCount=unmarked_count,
            status=AttendanceRecordStatus.DRAFT,
            entries=entries,
        )


@router.post("/api/v1/classrooms/{classroom_id}/attendance")
async def submit_attendance(
    classroom_id: str,
    request: CreateAttendanceRequest,
    teacher: Teacher = Depends(get_current_teacher),
) -> AttendanceSubmitResponse:
    """Submit attendance for a classroom."""
    # Verify teacher has access
    teacher_classrooms = get_teacher_classrooms(teacher.id)
    if classroom_id not in teacher_classrooms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this classroom",
        )
    
    # Validate date is not in the future
    from datetime import date as date_type
    today = date_type.today()
    if request.date > today:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot mark attendance for future dates",
        )
    
    # Validate all students are marked
    students = get_classroom_students(classroom_id)
    student_ids = {s.id for s in students}
    submitted_ids = {r.studentId for r in request.records}
    
    if student_ids != submitted_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance must be marked for all students",
        )
    
    # Check for unmarked entries
    unmarked = [r for r in request.records if r.status == AttendanceEntryStatus.UNMARKED]
    if unmarked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="All students must be marked as present or absent",
        )
    
    # Create attendance record
    entries = [{"studentId": r.studentId, "status": r.status.value} for r in request.records]
    record = create_attendance_record(classroom_id, request.date, entries, teacher.id, submit=True)
    
    # Count present/absent
    present_count = sum(1 for r in request.records if r.status == AttendanceEntryStatus.PRESENT)
    absent_count = sum(1 for r in request.records if r.status == AttendanceEntryStatus.ABSENT)
    
    return AttendanceSubmitResponse(
        success=True,
        data={
            "attendanceId": record.id,
            "classroomId": classroom_id,
            "date": request.date.isoformat(),
            "submittedAt": record.submittedAt.isoformat() if record.submittedAt else None,
            "submittedBy": teacher.id,
            "totalStudents": len(students),
            "presentCount": present_count,
            "absentCount": absent_count,
            "status": record.status.value,
        },
    )


@router.put("/api/v1/classrooms/{classroom_id}/attendance/{attendance_id}")
async def update_attendance(
    classroom_id: str,
    attendance_id: str,
    request: CreateAttendanceRequest,
    teacher: Teacher = Depends(get_current_teacher),
) -> AttendanceSubmitResponse:
    """Update an existing attendance record (today only)."""
    # Verify teacher has access
    teacher_classrooms = get_teacher_classrooms(teacher.id)
    if classroom_id not in teacher_classrooms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this classroom",
        )
    
    # Get existing record
    record = get_attendance_record_by_id(attendance_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found",
        )
    
    # Verify it's for today only
    from datetime import date as date_type
    today = date_type.today()
    if record.date != today:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Can only edit today's attendance",
        )
    
    # Validate all students are marked
    students = get_classroom_students(classroom_id)
    student_ids = {s.id for s in students}
    submitted_ids = {r.studentId for r in request.records}
    
    if student_ids != submitted_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance must be marked for all students",
        )
    
    # Check for unmarked entries
    unmarked = [r for r in request.records if r.status == AttendanceEntryStatus.UNMARKED]
    if unmarked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="All students must be marked as present or absent",
        )
    
    # Update attendance record
    entries = [{"studentId": r.studentId, "status": r.status.value} for r in request.records]
    updated_record = create_attendance_record(classroom_id, request.date, entries, teacher.id, submit=True)
    
    # Count present/absent
    present_count = sum(1 for r in request.records if r.status == AttendanceEntryStatus.PRESENT)
    absent_count = sum(1 for r in request.records if r.status == AttendanceEntryStatus.ABSENT)
    
    return AttendanceSubmitResponse(
        success=True,
        data={
            "attendanceId": updated_record.id,
            "classroomId": classroom_id,
            "date": request.date.isoformat(),
            "submittedAt": updated_record.submittedAt.isoformat() if updated_record.submittedAt else None,
            "submittedBy": teacher.id,
            "totalStudents": len(students),
            "presentCount": present_count,
            "absentCount": absent_count,
            "status": updated_record.status.value,
        },
    )


@router.get("/api/v1/classrooms/{classroom_id}/attendance/history")
async def get_attendance_history_list(
    classroom_id: str,
    startDate: Optional[str] = None,
    endDate: Optional[str] = None,
    teacher: Teacher = Depends(get_current_teacher),
) -> AttendanceHistoryResponse:
    """Get attendance history for a classroom within a date range."""
    # Verify teacher has access
    teacher_classrooms = get_teacher_classrooms(teacher.id)
    if classroom_id not in teacher_classrooms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this classroom",
        )
    
    # Parse dates or use defaults (last 30 days)
    from datetime import date as date_type
    today = date_type.today()
    
    if startDate:
        try:
            start = date_type.fromisoformat(startDate)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid startDate format. Use YYYY-MM-DD",
            )
    else:
        start = today - timedelta(days=30)
    
    if endDate:
        try:
            end = date_type.fromisoformat(endDate)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid endDate format. Use YYYY-MM-DD",
            )
    else:
        end = today
    
    # Get attendance records
    records = get_attendance_history(classroom_id, start, end)
    
    history_items = []
    for record in records:
        entries = get_attendance_entries(record.id)
        present_count = sum(1 for e in entries if e.status == AttendanceEntryStatus.PRESENT)
        absent_count = sum(1 for e in entries if e.status == AttendanceEntryStatus.ABSENT)
        
        submitter_name = None
        if record.submittedBy:
            submitter = get_teacher(record.submittedBy)
            if submitter:
                submitter_name = f"{submitter.firstName} {submitter.lastName}"
        
        history_items.append(
            AttendanceHistoryItem(
                attendanceId=record.id,
                date=record.date,
                submittedAt=record.submittedAt,
                submittedByName=submitter_name,
                totalStudents=len(entries),
                presentCount=present_count,
                absentCount=absent_count,
                status=record.status,
            )
        )
    
    return AttendanceHistoryResponse(success=True, data=history_items)
