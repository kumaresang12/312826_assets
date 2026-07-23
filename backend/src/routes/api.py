from datetime import date, datetime, timedelta
from typing import Optional
from fastapi import APIRouter, HTTPException, Header, Query

from src.schemas import (
    LoginRequest, LoginResponse, UserResponse, PasswordResetRequest,
    PasswordUpdateRequest, ClassResponse, StudentResponse, AttendanceStatus,
    ReasonCode, AttendanceSubmission, AttendanceRecordUpdate, AttendanceRecordResponse,
    AbsenceReasonResponse, NotificationResponse, NotificationCreate, Notification,
    AttendanceStatistics, DailySubmissionStatusResponse, ClassSubmissionStatus,
    ClassAttendanceResponse, StudentAttendanceEntry, NotificationType
)
from src.services.core import (
    authenticate_user, create_session, get_user_from_session, destroy_session,
    get_teacher_classes, get_class_students, get_class_by_id, get_student_by_id,
    get_user_by_id, get_parent_by_id, get_attendance_for_class_date,
    get_attendance_record_by_id, create_or_update_attendance, update_attendance_record,
    get_parents_for_student, create_notification, get_all_notifications,
    get_notifications_for_parent, mark_notification_read, get_all_classes,
    get_all_students, get_attendance_records_filtered, get_grade_levels,
    get_student_count_for_class, get_daily_submission_status, calculate_attendance_statistics
)

router = APIRouter()


# ============ Helper Functions ============
def get_current_user(authorization: Optional[str] = Header(None)):
    """Extract and validate user from authorization header."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # Expect "Bearer <token>"
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(status_code=401, detail="Invalid authorization header")

    token = parts[1]
    user = get_user_from_session(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    return user


# ============ Health Check ============
@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# ============ Authentication APIs ============
@router.post("/api/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """User authentication."""
    user = authenticate_user(request.email, request.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_session(user.id)
    return LoginResponse(
        user=UserResponse(
            id=user.id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            role=user.role,
            is_active=user.is_active,
        ),
        token=token,
    )


@router.post("/api/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    """Session termination."""
    if authorization:
        parts = authorization.split()
        if len(parts) == 2:
            destroy_session(parts[1])
    return {"message": "Logged out successfully"}


@router.post("/api/auth/reset-password")
async def reset_password(request: PasswordResetRequest):
    """Password reset request (stub - just returns success)."""
    return {"message": "Password reset email sent if account exists"}


@router.put("/api/auth/password")
async def update_password(
    request: PasswordUpdateRequest,
    authorization: Optional[str] = Header(None)
):
    """Password update (stub - just returns success)."""
    user = get_current_user(authorization)
    return {"message": "Password updated successfully"}


# ============ Teacher APIs ============
@router.get("/api/teachers/classes", response_model=list[ClassResponse])
async def get_my_classes(authorization: Optional[str] = Header(None)):
    """Get assigned classes for the current teacher."""
    user = get_current_user(authorization)
    classes = get_teacher_classes(user.id)

    return [
        ClassResponse(
            id=c.id,
            name=c.name,
            grade_level=c.grade_level,
            academic_year=c.academic_year,
            is_active=c.is_active,
            student_count=get_student_count_for_class(c.id),
        )
        for c in classes
    ]


@router.get("/api/classes/{class_id}/students", response_model=list[StudentResponse])
async def get_class_roster(
    class_id: str,
    authorization: Optional[str] = Header(None)
):
    """Get class roster (all active students in the class)."""
    user = get_current_user(authorization)
    class_obj = get_class_by_id(class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")

    students = get_class_students(class_id)
    return [
        StudentResponse(
            id=s.id,
            student_id=s.student_id,
            first_name=s.first_name,
            last_name=s.last_name,
            grade_level=s.grade_level,
            is_active=s.is_active,
        )
        for s in students
    ]


@router.get("/api/classes/{class_id}/attendance/{target_date}", response_model=ClassAttendanceResponse)
async def get_class_attendance(
    class_id: str,
    target_date: date,
    authorization: Optional[str] = Header(None)
):
    """Get attendance for a class on a specific date."""
    user = get_current_user(authorization)
    class_obj = get_class_by_id(class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")

    students = get_class_students(class_id)
    attendance_records = get_attendance_for_class_date(class_id, target_date)

    # Map records by student_id for easy lookup
    records_by_student = {ar.student_id: ar for ar in attendance_records}

    entries = []
    for student in students:
        entries.append(StudentAttendanceEntry(
            student=StudentResponse(
                id=student.id,
                student_id=student.student_id,
                first_name=student.first_name,
                last_name=student.last_name,
                grade_level=student.grade_level,
                is_active=student.is_active,
            ),
            attendance=records_by_student.get(student.id),
        ))

    return ClassAttendanceResponse(
        class_info=ClassResponse(
            id=class_obj.id,
            name=class_obj.name,
            grade_level=class_obj.grade_level,
            academic_year=class_obj.academic_year,
            is_active=class_obj.is_active,
            student_count=len(students),
        ),
        date=target_date,
        entries=entries,
    )


@router.post("/api/attendance", response_model=list[AttendanceRecordResponse])
async def submit_attendance(
    submission: AttendanceSubmission,
    authorization: Optional[str] = Header(None)
):
    """Submit attendance for a class."""
    user = get_current_user(authorization)
    class_obj = get_class_by_id(submission.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")

    results = []
    for record in submission.records:
        student = get_student_by_id(record.student_id)
        if not student:
            continue

        # Create or update the attendance record
        ar = create_or_update_attendance(
            student_id=record.student_id,
            class_id=submission.class_id,
            target_date=submission.date,
            status=record.status,
            reason_code=record.reason_code,
            reason_notes=record.reason_notes,
            marked_by=user.id,
        )

        # Create notifications for absences/late/excused
        if record.status in [AttendanceStatus.ABSENT, AttendanceStatus.LATE, AttendanceStatus.EXCUSED]:
            parents = get_parents_for_student(record.student_id)
            for parent in parents:
                notif_type = (
                    NotificationType.ABSENCE if record.status == AttendanceStatus.ABSENT
                    else (NotificationType.LATE if record.status == AttendanceStatus.LATE else NotificationType.EXCUSED)
                )
                create_notification(
                    parent_id=parent.id,
                    student_id=record.student_id,
                    attendance_record_id=ar.id,
                    notif_type=notif_type,
                    title=f"{student.first_name} was marked {record.status.value.lower()}",
                    message=f"Your child {student.first_name} {student.last_name} was marked {record.status.value.lower()} on {submission.date.strftime('%B %d, %Y')}.",
                )

        marker = get_user_by_id(ar.marked_by)
        marker_name = f"{marker.first_name} {marker.last_name}" if marker else "Unknown"

        results.append(AttendanceRecordResponse(
            id=ar.id,
            student_id=ar.student_id,
            student_name=f"{student.first_name} {student.last_name}",
            class_id=ar.class_id,
            class_name=class_obj.name,
            date=ar.date,
            status=ar.status,
            reason_code=ar.reason_code,
            reason_notes=ar.reason_notes,
            marked_by=ar.marked_by,
            marked_by_name=marker_name,
            marked_at=ar.marked_at,
            updated_by=ar.updated_by,
            updated_at=ar.updated_at,
        ))

    return results


@router.put("/api/attendance/{record_id}", response_model=AttendanceRecordResponse)
async def update_attendance(
    record_id: str,
    update: AttendanceRecordUpdate,
    authorization: Optional[str] = Header(None)
):
    """Update an attendance record."""
    user = get_current_user(authorization)
    existing = get_attendance_record_by_id(record_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    # Check if editing is allowed (same day only)
    today = date.today()
    if existing.date != today:
        raise HTTPException(status_code=400, detail="Cannot edit attendance from previous days")

    ar = update_attendance_record(
        record_id=record_id,
        status=update.status,
        reason_code=update.reason_code,
        reason_notes=update.reason_notes,
        updated_by=user.id,
    )

    if not ar:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    student = get_student_by_id(ar.student_id)
    class_obj = get_class_by_id(ar.class_id)
    marker = get_user_by_id(ar.marked_by)

    return AttendanceRecordResponse(
        id=ar.id,
        student_id=ar.student_id,
        student_name=f"{student.first_name} {student.last_name}" if student else "Unknown",
        class_id=ar.class_id,
        class_name=class_obj.name if class_obj else "Unknown",
        date=ar.date,
        status=ar.status,
        reason_code=ar.reason_code,
        reason_notes=ar.reason_notes,
        marked_by=ar.marked_by,
        marked_by_name=f"{marker.first_name} {marker.last_name}" if marker else "Unknown",
        marked_at=ar.marked_at,
        updated_by=ar.updated_by,
        updated_at=ar.updated_at,
    )


@router.get("/api/attendance/reasons", response_model=list[AbsenceReasonResponse])
async def get_absence_reasons():
    """Get predefined absence reasons."""
    return [
        AbsenceReasonResponse(code=ReasonCode.ILLNESS, display_name="Illness"),
        AbsenceReasonResponse(code=ReasonCode.FAMILY_EMERGENCY, display_name="Family Emergency"),
        AbsenceReasonResponse(code=ReasonCode.MEDICAL_APPOINTMENT, display_name="Medical Appointment"),
        AbsenceReasonResponse(code=ReasonCode.SCHOOL_ACTIVITY, display_name="School Activity"),
        AbsenceReasonResponse(code=ReasonCode.OTHER, display_name="Other"),
    ]


# ============ Administrator APIs ============
@router.get("/api/admin/reports/attendance", response_model=list[AttendanceRecordResponse])
async def get_attendance_report(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    class_id: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    status: Optional[AttendanceStatus] = Query(None),
    authorization: Optional[str] = Header(None)
):
    """Get attendance report with filters."""
    user = get_current_user(authorization)

    records = get_attendance_records_filtered(
        start_date=start_date,
        end_date=end_date,
        class_id=class_id,
        grade_level=grade_level,
        student_id=student_id,
        status=status,
    )

    results = []
    for ar in records:
        student = get_student_by_id(ar.student_id)
        class_obj = get_class_by_id(ar.class_id)
        marker = get_user_by_id(ar.marked_by)

        results.append(AttendanceRecordResponse(
            id=ar.id,
            student_id=ar.student_id,
            student_name=f"{student.first_name} {student.last_name}" if student else "Unknown",
            class_id=ar.class_id,
            class_name=class_obj.name if class_obj else "Unknown",
            date=ar.date,
            status=ar.status,
            reason_code=ar.reason_code,
            reason_notes=ar.reason_notes,
            marked_by=ar.marked_by,
            marked_by_name=f"{marker.first_name} {marker.last_name}" if marker else "Unknown",
            marked_at=ar.marked_at,
            updated_by=ar.updated_by,
            updated_at=ar.updated_at,
        ))

    return results


@router.get("/api/admin/reports/attendance/export")
async def export_attendance_report(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    class_id: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    status: Optional[AttendanceStatus] = Query(None),
    authorization: Optional[str] = Header(None)
):
    """Export attendance report as CSV."""
    from fastapi.responses import StreamingResponse
    import io

    user = get_current_user(authorization)

    records = get_attendance_records_filtered(
        start_date=start_date,
        end_date=end_date,
        class_id=class_id,
        grade_level=grade_level,
        student_id=student_id,
        status=status,
    )

    # Build CSV content
    output = io.StringIO()
    output.write("Date,Student ID,Student Name,Class,Status,Reason Code,Reason Notes,Marked By,Marked At\n")

    for ar in records:
        student = get_student_by_id(ar.student_id)
        class_obj = get_class_by_id(ar.class_id)
        marker = get_user_by_id(ar.marked_by)

        student_name = f"{student.first_name} {student.last_name}" if student else "Unknown"
        class_name = class_obj.name if class_obj else "Unknown"
        marker_name = f"{marker.first_name} {marker.last_name}" if marker else "Unknown"
        reason_code = ar.reason_code.value if ar.reason_code else ""
        reason_notes = (ar.reason_notes or "").replace(",", ";").replace("\n", " ")

        output.write(f"{ar.date},{student.student_id if student else ''},{student_name},{class_name},{ar.status.value},{reason_code},{reason_notes},{marker_name},{ar.marked_at.isoformat()}\n")

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_report_{date.today().isoformat()}.csv"}
    )


@router.get("/api/admin/reports/statistics", response_model=AttendanceStatistics)
async def get_attendance_statistics(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    authorization: Optional[str] = Header(None)
):
    """Get attendance statistics."""
    user = get_current_user(authorization)

    # Default to last 30 days if no dates provided
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()

    stats = calculate_attendance_statistics(start_date, end_date)

    return AttendanceStatistics(
        daily_rate=stats["attendance_rate"],
        weekly_rate=stats["attendance_rate"],  # Simplified - same as daily for demo
        monthly_rate=stats["attendance_rate"],  # Simplified - same as daily for demo
        total_students=stats["total_students"],
        total_present=stats["total_present"],
        total_absent=stats["total_absent"],
        total_late=stats["total_late"],
        total_excused=stats["total_excused"],
        chronic_absence_list=[
            StudentResponse(
                id=s.id,
                student_id=s.student_id,
                first_name=s.first_name,
                last_name=s.last_name,
                grade_level=s.grade_level,
                is_active=s.is_active,
            )
            for s in stats["chronic_students"]
        ],
    )


@router.get("/api/admin/notifications", response_model=list[NotificationResponse])
async def get_notification_logs(
    authorization: Optional[str] = Header(None)
):
    """Get notification logs."""
    user = get_current_user(authorization)

    notifications = get_all_notifications()
    results = []

    for n in notifications:
        parent = get_parent_by_id(n.parent_id)
        student = get_student_by_id(n.student_id)

        results.append(NotificationResponse(
            id=n.id,
            parent_id=n.parent_id,
            parent_name=f"{parent.first_name} {parent.last_name}" if parent else "Unknown",
            student_id=n.student_id,
            student_name=f"{student.first_name} {student.last_name}" if student else "Unknown",
            attendance_record_id=n.attendance_record_id,
            type=n.type,
            title=n.title,
            message=n.message,
            is_read=n.is_read,
            read_at=n.read_at,
            created_at=n.created_at,
        ))

    # Sort by created_at descending
    results.sort(key=lambda x: x.created_at, reverse=True)
    return results


@router.get("/api/admin/submissions/status", response_model=DailySubmissionStatusResponse)
async def get_submission_status(
    target_date: Optional[date] = Query(None),
    authorization: Optional[str] = Header(None)
):
    """Get daily submission status for all classes."""
    user = get_current_user(authorization)

    if not target_date:
        target_date = date.today()

    status_list = get_daily_submission_status(target_date)

    classes = [
        ClassSubmissionStatus(
            class_info=ClassResponse(
                id=s["class"].id,
                name=s["class"].name,
                grade_level=s["class"].grade_level,
                academic_year=s["class"].academic_year,
                is_active=s["class"].is_active,
                student_count=get_student_count_for_class(s["class"].id),
            ),
            teacher_name=s["teacher_name"],
            submitted=s["submitted"],
            submitted_at=s["submitted_at"],
        )
        for s in status_list
    ]

    submitted_count = sum(1 for c in classes if c.submitted)
    pending_count = len(classes) - submitted_count

    return DailySubmissionStatusResponse(
        date=target_date,
        classes=classes,
        total_classes=len(classes),
        submitted_count=submitted_count,
        pending_count=pending_count,
    )


# ============ Notification APIs (Internal) ============
@router.post("/api/notifications", response_model=NotificationResponse)
async def create_notification_api(
    request: NotificationCreate,
    authorization: Optional[str] = Header(None)
):
    """Create a notification."""
    user = get_current_user(authorization)

    parent = get_parent_by_id(request.parent_id)
    if not parent:
        raise HTTPException(status_code=404, detail="Parent not found")

    student = get_student_by_id(request.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    n = create_notification(
        parent_id=request.parent_id,
        student_id=request.student_id,
        attendance_record_id=request.attendance_record_id,
        notif_type=request.type,
        title=request.title,
        message=request.message,
    )

    return NotificationResponse(
        id=n.id,
        parent_id=n.parent_id,
        parent_name=f"{parent.first_name} {parent.last_name}",
        student_id=n.student_id,
        student_name=f"{student.first_name} {student.last_name}",
        attendance_record_id=n.attendance_record_id,
        type=n.type,
        title=n.title,
        message=n.message,
        is_read=n.is_read,
        read_at=n.read_at,
        created_at=n.created_at,
    )


@router.get("/api/notifications/parent/{parent_id}", response_model=list[NotificationResponse])
async def get_parent_notifications(
    parent_id: str,
    authorization: Optional[str] = Header(None)
):
    """Get notifications for a parent."""
    user = get_current_user(authorization)

    parent = get_parent_by_id(parent_id)
    if not parent:
        raise HTTPException(status_code=404, detail="Parent not found")

    notifications = get_notifications_for_parent(parent_id)
    results = []

    for n in notifications:
        student = get_student_by_id(n.student_id)

        results.append(NotificationResponse(
            id=n.id,
            parent_id=n.parent_id,
            parent_name=f"{parent.first_name} {parent.last_name}",
            student_id=n.student_id,
            student_name=f"{student.first_name} {student.last_name}" if student else "Unknown",
            attendance_record_id=n.attendance_record_id,
            type=n.type,
            title=n.title,
            message=n.message,
            is_read=n.is_read,
            read_at=n.read_at,
            created_at=n.created_at,
        ))

    results.sort(key=lambda x: x.created_at, reverse=True)
    return results


@router.put("/api/notifications/{notif_id}/read", response_model=NotificationResponse)
async def mark_notification_as_read(
    notif_id: str,
    authorization: Optional[str] = Header(None)
):
    """Mark a notification as read."""
    user = get_current_user(authorization)

    n = mark_notification_read(notif_id)
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")

    parent = get_parent_by_id(n.parent_id)
    student = get_student_by_id(n.student_id)

    return NotificationResponse(
        id=n.id,
        parent_id=n.parent_id,
        parent_name=f"{parent.first_name} {parent.last_name}" if parent else "Unknown",
        student_id=n.student_id,
        student_name=f"{student.first_name} {student.last_name}" if student else "Unknown",
        attendance_record_id=n.attendance_record_id,
        type=n.type,
        title=n.title,
        message=n.message,
        is_read=n.is_read,
        read_at=n.read_at,
        created_at=n.created_at,
    )


# ============ Utility APIs ============
@router.get("/api/classes", response_model=list[ClassResponse])
async def get_all_classes_api(authorization: Optional[str] = Header(None)):
    """Get all classes (for admin)."""
    user = get_current_user(authorization)

    classes = get_all_classes()
    return [
        ClassResponse(
            id=c.id,
            name=c.name,
            grade_level=c.grade_level,
            academic_year=c.academic_year,
            is_active=c.is_active,
            student_count=get_student_count_for_class(c.id),
        )
        for c in classes
    ]


@router.get("/api/students", response_model=list[StudentResponse])
async def get_all_students_api(authorization: Optional[str] = Header(None)):
    """Get all students (for admin)."""
    user = get_current_user(authorization)

    students = get_all_students()
    return [
        StudentResponse(
            id=s.id,
            student_id=s.student_id,
            first_name=s.first_name,
            last_name=s.last_name,
            grade_level=s.grade_level,
            is_active=s.is_active,
        )
        for s in sorted(students, key=lambda x: (x.last_name, x.first_name))
    ]


@router.get("/api/grade-levels", response_model=list[str])
async def get_all_grade_levels(authorization: Optional[str] = Header(None)):
    """Get all grade levels."""
    user = get_current_user(authorization)
    return sorted(get_grade_levels())
