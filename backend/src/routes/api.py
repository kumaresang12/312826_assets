"""API routes for the Daily Attendance System."""
from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AnalyticsSummary,
    AttendanceRecord,
    AttendanceRecordInput,
    AttendanceStatus,
    AttendanceSubmission,
    AttendanceSubmissionResponse,
    AttendanceSummary,
    AttendanceTrendPoint,
    CourseAttendanceReport,
    CourseListResponse,
    CourseWithDepartment,
    CurrentUser,
    DailyAttendanceReport,
    DepartmentComparison,
    DepartmentListResponse,
    DepartmentSummaryReport,
    HealthResponse,
    LowAttendanceStudent,
    SectionListResponse,
    SectionWithCourse,
    StudentAttendanceReport,
    StudentListResponse,
    StudentWithDepartment,
    UserRole,
)
from src.services.core import (
    check_attendance_exists,
    create_attendance_record,
    get_all_attendance_records,
    get_all_courses,
    get_all_departments,
    get_all_sections,
    get_all_students,
    get_all_users,
    get_attendance_for_section_date,
    get_attendance_for_student,
    get_attendance_in_date_range,
    get_course,
    get_department,
    get_sections_for_faculty,
    get_student,
    get_students_by_section,
    get_section,
    get_user,
    update_attendance_record,
)

router = APIRouter()


# Health check
@router.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse(status="healthy", timestamp=datetime.utcnow())


# Auth endpoints (simplified - returns mock user)
@router.get("/api/v1/auth/me", response_model=CurrentUser)
async def get_current_user(user_id: Optional[str] = Query(None)) -> CurrentUser:
    """Get current user profile. In production, this would use session/JWT."""
    # For demo, return the first faculty user or specified user
    if user_id:
        user = get_user(user_id)
        if user:
            dept = get_department(user.department_id) if user.department_id else None
            return CurrentUser(
                user_id=user.user_id,
                email=user.email,
                role=user.role,
                first_name=user.first_name,
                last_name=user.last_name,
                department_id=user.department_id,
                department_name=dept.name if dept else None,
            )
    
    # Return first faculty by default
    users = get_all_users()
    for user in users:
        if user.role == UserRole.FACULTY:
            dept = get_department(user.department_id) if user.department_id else None
            return CurrentUser(
                user_id=user.user_id,
                email=user.email,
                role=user.role,
                first_name=user.first_name,
                last_name=user.last_name,
                department_id=user.department_id,
                department_name=dept.name if dept else None,
            )
    raise HTTPException(status_code=404, detail="No users found")


@router.get("/api/v1/users", response_model=list[CurrentUser])
async def list_users() -> list[CurrentUser]:
    """List all users for user switching in demo mode."""
    users = get_all_users()
    result = []
    for user in users:
        dept = get_department(user.department_id) if user.department_id else None
        result.append(CurrentUser(
            user_id=user.user_id,
            email=user.email,
            role=user.role,
            first_name=user.first_name,
            last_name=user.last_name,
            department_id=user.department_id,
            department_name=dept.name if dept else None,
        ))
    return result


# Department endpoints
@router.get("/api/v1/departments", response_model=DepartmentListResponse)
async def list_departments() -> DepartmentListResponse:
    departments = get_all_departments()
    return DepartmentListResponse(departments=departments)


# Course endpoints
@router.get("/api/v1/courses", response_model=CourseListResponse)
async def list_courses(
    user_id: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
) -> CourseListResponse:
    """Get courses. If user_id provided and user is faculty, returns only assigned courses."""
    courses = get_all_courses()
    
    # Filter by department if specified
    if department_id:
        courses = [c for c in courses if c.department_id == department_id]
    
    # If user_id provided and is faculty, filter to assigned sections
    if user_id:
        user = get_user(user_id)
        if user and user.role == UserRole.FACULTY:
            faculty_sections = get_sections_for_faculty(user_id)
            course_ids = {s.course_id for s in faculty_sections}
            courses = [c for c in courses if c.course_id in course_ids]
    
    # Enrich with department info
    result = []
    for course in courses:
        dept = get_department(course.department_id)
        if dept:
            result.append(CourseWithDepartment(
                **course.model_dump(),
                department_name=dept.name,
                department_code=dept.code,
            ))
    
    # Sort by code
    result.sort(key=lambda c: c.code)
    return CourseListResponse(courses=result)


# Section endpoints
@router.get("/api/v1/sections", response_model=SectionListResponse)
async def list_sections(
    user_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
) -> SectionListResponse:
    """Get sections. If user_id provided and user is faculty, returns only assigned sections."""
    sections = get_all_sections()
    
    # Filter by course if specified
    if course_id:
        sections = [s for s in sections if s.course_id == course_id]
    
    # If user_id provided and is faculty, filter to assigned sections
    if user_id:
        user = get_user(user_id)
        if user and user.role == UserRole.FACULTY:
            faculty_sections = get_sections_for_faculty(user_id)
            section_ids = {s.section_id for s in faculty_sections}
            sections = [s for s in sections if s.section_id in section_ids]
    
    # Enrich with course and department info
    result = []
    for section in sections:
        course = get_course(section.course_id)
        if course:
            dept = get_department(course.department_id)
            if dept:
                result.append(SectionWithCourse(
                    **section.model_dump(),
                    course_code=course.code,
                    course_name=course.name,
                    department_id=course.department_id,
                    department_name=dept.name,
                ))
    
    return SectionListResponse(sections=result)


# Student endpoints
@router.get("/api/v1/courses/{course_id}/sections/{section_id}/students", response_model=StudentListResponse)
async def get_section_students(course_id: str, section_id: str) -> StudentListResponse:
    """Get enrolled students for a section."""
    section = get_section(section_id)
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    if section.course_id != course_id:
        raise HTTPException(status_code=400, detail="Section does not belong to course")
    
    students = get_students_by_section(section_id)
    
    # Enrich with department info
    result = []
    for student in students:
        dept = get_department(student.department_id)
        if dept:
            result.append(StudentWithDepartment(
                **student.model_dump(),
                department_name=dept.name,
                department_code=dept.code,
            ))
    
    return StudentListResponse(students=result, total=len(result))


@router.get("/api/v1/students", response_model=StudentListResponse)
async def list_students(
    department_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
) -> StudentListResponse:
    """List all students with optional filters."""
    students = get_all_students()
    
    if department_id:
        students = [s for s in students if s.department_id == department_id]
    
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s.first_name.lower()
            or search_lower in s.last_name.lower()
            or search_lower in s.roll_number.lower()
        ]
    
    # Enrich with department info
    result = []
    for student in students:
        dept = get_department(student.department_id)
        if dept:
            result.append(StudentWithDepartment(
                **student.model_dump(),
                department_name=dept.name,
                department_code=dept.code,
            ))
    
    # Sort by roll number
    result.sort(key=lambda s: s.roll_number)
    return StudentListResponse(students=result, total=len(result))


# Attendance endpoints
@router.get("/api/v1/attendance/{section_id}/{attendance_date}", response_model=list[AttendanceRecord])
async def get_attendance(section_id: str, attendance_date: date) -> list[AttendanceRecord]:
    """Get attendance records for a section on a specific date."""
    section = get_section(section_id)
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    
    records = get_attendance_for_section_date(section_id, attendance_date)
    return records


@router.post("/api/v1/attendance", response_model=AttendanceSubmissionResponse)
async def submit_attendance(submission: AttendanceSubmission) -> AttendanceSubmissionResponse:
    """Submit attendance for a section."""
    section = get_section(submission.section_id)
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    
    # Check for duplicate submission
    existing = get_attendance_for_section_date(submission.section_id, submission.date)
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Attendance already submitted for {submission.date}. Use PUT to update."
        )
    
    # Validate date (not in future)
    if submission.date > date.today():
        raise HTTPException(status_code=400, detail="Cannot mark attendance for future dates")
    
    # Create attendance records
    present_count = 0
    absent_count = 0
    first_record_id = ""
    
    for record_input in submission.records:
        record = create_attendance_record(
            section_id=submission.section_id,
            student_id=record_input.student_id,
            attendance_date=submission.date,
            status=record_input.status,
            marked_by="demo-user",  # In production, from auth
        )
        if not first_record_id:
            first_record_id = record.attendance_id
        if record_input.status == AttendanceStatus.PRESENT:
            present_count += 1
        else:
            absent_count += 1
    
    total = present_count + absent_count
    percentage = (present_count / total * 100) if total > 0 else 0.0
    
    return AttendanceSubmissionResponse(
        success=True,
        attendance_id=first_record_id,
        summary=AttendanceSummary(
            total=total,
            present=present_count,
            absent=absent_count,
            percentage=round(percentage, 2),
        ),
        timestamp=datetime.utcnow(),
    )


@router.put("/api/v1/attendance/{attendance_id}", response_model=AttendanceRecord)
async def update_attendance(attendance_id: str, status: AttendanceStatus) -> AttendanceRecord:
    """Update an attendance record."""
    from src.services.core import get_attendance_record
    
    record = get_attendance_record(attendance_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    # Check edit window (7 days)
    days_since = (date.today() - record.date).days
    if days_since > 7:
        raise HTTPException(
            status_code=400,
            detail="Cannot edit attendance older than 7 days"
        )
    
    updated = update_attendance_record(attendance_id, status, "demo-user")
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update record")
    
    return updated


@router.get("/api/v1/attendance/history/{section_id}", response_model=list[AttendanceRecord])
async def get_attendance_history(
    section_id: str,
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
) -> list[AttendanceRecord]:
    """Get attendance history for a section."""
    section = get_section(section_id)
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    
    if not from_date:
        from_date = date.today() - timedelta(days=30)
    if not to_date:
        to_date = date.today()
    
    records = get_attendance_in_date_range(from_date, to_date, section_id)
    return records


# Reports endpoints
@router.get("/api/v1/reports/daily", response_model=list[DailyAttendanceReport])
async def get_daily_report(
    report_date: date = Query(...),
    department_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
) -> list[DailyAttendanceReport]:
    """Get daily attendance report."""
    sections = get_all_sections()
    
    # Filter by course if specified
    if course_id:
        sections = [s for s in sections if s.course_id == course_id]
    
    # Filter by department if specified
    if department_id:
        filtered = []
        for section in sections:
            course = get_course(section.course_id)
            if course and course.department_id == department_id:
                filtered.append(section)
        sections = filtered
    
    reports = []
    for section in sections:
        course = get_course(section.course_id)
        if not course:
            continue
        
        records = get_attendance_for_section_date(section.section_id, report_date)
        if not records:
            continue
        
        present = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
        absent = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
        total = present + absent
        percentage = (present / total * 100) if total > 0 else 0.0
        
        reports.append(DailyAttendanceReport(
            date=report_date,
            section_id=section.section_id,
            section_name=section.name,
            course_code=course.code,
            course_name=course.name,
            total_students=total,
            present_count=present,
            absent_count=absent,
            attendance_percentage=round(percentage, 2),
        ))
    
    return reports


@router.get("/api/v1/reports/student/{student_id}", response_model=StudentAttendanceReport)
async def get_student_report(
    student_id: str,
    threshold: float = Query(75.0),
) -> StudentAttendanceReport:
    """Get attendance report for a specific student."""
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records = get_attendance_for_student(student_id)
    total = len(records)
    present = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
    absent = total - present
    percentage = (present / total * 100) if total > 0 else 0.0
    
    return StudentAttendanceReport(
        student_id=student.student_id,
        roll_number=student.roll_number,
        student_name=f"{student.first_name} {student.last_name}",
        total_classes=total,
        present_count=present,
        absent_count=absent,
        attendance_percentage=round(percentage, 2),
        is_below_threshold=percentage < threshold,
    )


@router.get("/api/v1/reports/course/{course_id}", response_model=list[CourseAttendanceReport])
async def get_course_report(course_id: str, threshold: float = Query(75.0)) -> list[CourseAttendanceReport]:
    """Get attendance report for a course (all sections)."""
    course = get_course(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    sections = [s for s in get_all_sections() if s.course_id == course_id]
    reports = []
    
    for section in sections:
        # Get all attendance records for this section
        all_records = [r for r in get_all_attendance_records() if r.section_id == section.section_id]
        
        if not all_records:
            continue
        
        # Group by date to count classes
        dates = set(r.date for r in all_records)
        total_classes = len(dates)
        
        # Calculate average attendance
        total_present = sum(1 for r in all_records if r.status == AttendanceStatus.PRESENT)
        total_records = len(all_records)
        avg_attendance = (total_present / total_records * 100) if total_records > 0 else 0.0
        
        # Count students below threshold
        students = get_students_by_section(section.section_id)
        below_threshold = 0
        for student in students:
            student_records = [r for r in all_records if r.student_id == student.student_id]
            if student_records:
                student_present = sum(1 for r in student_records if r.status == AttendanceStatus.PRESENT)
                student_pct = (student_present / len(student_records) * 100)
                if student_pct < threshold:
                    below_threshold += 1
        
        reports.append(CourseAttendanceReport(
            course_id=course.course_id,
            course_code=course.code,
            course_name=course.name,
            section_id=section.section_id,
            section_name=section.name,
            total_classes=total_classes,
            average_attendance=round(avg_attendance, 2),
            students_below_threshold=below_threshold,
        ))
    
    return reports


@router.get("/api/v1/reports/department/{department_id}", response_model=DepartmentSummaryReport)
async def get_department_report(
    department_id: str,
    threshold: float = Query(75.0),
) -> DepartmentSummaryReport:
    """Get department summary report."""
    dept = get_department(department_id)
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    
    # Get courses in department
    courses = [c for c in get_all_courses() if c.department_id == department_id]
    
    # Get students in department
    students = [s for s in get_all_students() if s.department_id == department_id]
    
    # Calculate average attendance and students below threshold
    all_records = get_all_attendance_records()
    dept_course_ids = {c.course_id for c in courses}
    dept_sections = [s for s in get_all_sections() if s.course_id in dept_course_ids]
    dept_section_ids = {s.section_id for s in dept_sections}
    
    dept_records = [r for r in all_records if r.section_id in dept_section_ids]
    
    total_present = sum(1 for r in dept_records if r.status == AttendanceStatus.PRESENT)
    total_records = len(dept_records)
    avg_attendance = (total_present / total_records * 100) if total_records > 0 else 0.0
    
    # Count students below threshold
    below_threshold = 0
    for student in students:
        student_records = [r for r in dept_records if r.student_id == student.student_id]
        if student_records:
            student_present = sum(1 for r in student_records if r.status == AttendanceStatus.PRESENT)
            student_pct = (student_present / len(student_records) * 100)
            if student_pct < threshold:
                below_threshold += 1
    
    return DepartmentSummaryReport(
        department_id=dept.department_id,
        department_code=dept.code,
        department_name=dept.name,
        total_courses=len(courses),
        total_students=len(students),
        average_attendance=round(avg_attendance, 2),
        students_below_threshold=below_threshold,
    )


@router.get("/api/v1/reports/low-attendance", response_model=list[LowAttendanceStudent])
async def get_low_attendance_report(
    threshold: float = Query(75.0),
    department_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
) -> list[LowAttendanceStudent]:
    """Get students with attendance below threshold."""
    students = get_all_students()
    
    if department_id:
        students = [s for s in students if s.department_id == department_id]
    
    all_records = get_all_attendance_records()
    sections = get_all_sections()
    
    if course_id:
        sections = [s for s in sections if s.course_id == course_id]
    
    section_ids = {s.section_id for s in sections}
    filtered_records = [r for r in all_records if r.section_id in section_ids]
    
    result = []
    for student in students:
        student_records = [r for r in filtered_records if r.student_id == student.student_id]
        if not student_records:
            continue
        
        total = len(student_records)
        present = sum(1 for r in student_records if r.status == AttendanceStatus.PRESENT)
        percentage = (present / total * 100) if total > 0 else 0.0
        
        if percentage < threshold:
            dept = get_department(student.department_id)
            # Find which section(s) this student is enrolled in
            student_sections = set(r.section_id for r in student_records)
            for sid in student_sections:
                section = get_section(sid)
                if section:
                    course = get_course(section.course_id)
                    if course:
                        result.append(LowAttendanceStudent(
                            student_id=student.student_id,
                            roll_number=student.roll_number,
                            student_name=f"{student.first_name} {student.last_name}",
                            department_name=dept.name if dept else "Unknown",
                            course_code=course.code,
                            section_name=section.name,
                            attendance_percentage=round(percentage, 2),
                            total_classes=total,
                            present_count=present,
                        ))
    
    # Sort by attendance percentage ascending
    result.sort(key=lambda x: x.attendance_percentage)
    return result


# Analytics endpoints
@router.get("/api/v1/analytics/trend", response_model=list[AttendanceTrendPoint])
async def get_attendance_trend(
    from_date: date = Query(...),
    to_date: date = Query(...),
    department_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
) -> list[AttendanceTrendPoint]:
    """Get attendance trend over a date range."""
    records = get_attendance_in_date_range(from_date, to_date, section_id)
    
    # Filter by department/course if specified
    if department_id or course_id:
        sections = get_all_sections()
        if course_id:
            sections = [s for s in sections if s.course_id == course_id]
        if department_id:
            filtered = []
            for section in sections:
                course = get_course(section.course_id)
                if course and course.department_id == department_id:
                    filtered.append(section)
            sections = filtered
        valid_section_ids = {s.section_id for s in sections}
        records = [r for r in records if r.section_id in valid_section_ids]
    
    # Group by date
    date_records: dict[date, list] = {}
    for record in records:
        if record.date not in date_records:
            date_records[record.date] = []
        date_records[record.date].append(record)
    
    # Calculate trend points
    trend = []
    for d in sorted(date_records.keys()):
        day_records = date_records[d]
        total = len(day_records)
        present = sum(1 for r in day_records if r.status == AttendanceStatus.PRESENT)
        percentage = (present / total * 100) if total > 0 else 0.0
        trend.append(AttendanceTrendPoint(
            date=d,
            attendance_percentage=round(percentage, 2),
            total_students=total,
            present_count=present,
        ))
    
    return trend


@router.get("/api/v1/analytics/comparison", response_model=list[DepartmentComparison])
async def get_department_comparison(
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
) -> list[DepartmentComparison]:
    """Get department-wise attendance comparison."""
    if not from_date:
        from_date = date.today() - timedelta(days=30)
    if not to_date:
        to_date = date.today()
    
    departments = get_all_departments()
    records = get_attendance_in_date_range(from_date, to_date)
    sections = get_all_sections()
    courses = get_all_courses()
    
    result = []
    for dept in departments:
        # Get courses in department
        dept_course_ids = {c.course_id for c in courses if c.department_id == dept.department_id}
        # Get sections for those courses
        dept_section_ids = {s.section_id for s in sections if s.course_id in dept_course_ids}
        # Get records for those sections
        dept_records = [r for r in records if r.section_id in dept_section_ids]
        
        if dept_records:
            total = len(dept_records)
            present = sum(1 for r in dept_records if r.status == AttendanceStatus.PRESENT)
            percentage = (present / total * 100) if total > 0 else 0.0
        else:
            percentage = 0.0
        
        result.append(DepartmentComparison(
            department_id=dept.department_id,
            department_code=dept.code,
            department_name=dept.name,
            attendance_percentage=round(percentage, 2),
        ))
    
    # Sort by attendance descending
    result.sort(key=lambda x: x.attendance_percentage, reverse=True)
    return result


@router.get("/api/v1/analytics/summary", response_model=AnalyticsSummary)
async def get_analytics_summary(
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
    department_id: Optional[str] = Query(None),
    threshold: float = Query(75.0),
) -> AnalyticsSummary:
    """Get dashboard summary metrics."""
    if not from_date:
        from_date = date.today() - timedelta(days=30)
    if not to_date:
        to_date = date.today()
    
    records = get_attendance_in_date_range(from_date, to_date)
    
    # Filter by department if specified
    if department_id:
        courses = [c for c in get_all_courses() if c.department_id == department_id]
        course_ids = {c.course_id for c in courses}
        sections = [s for s in get_all_sections() if s.course_id in course_ids]
        section_ids = {s.section_id for s in sections}
        records = [r for r in records if r.section_id in section_ids]
    
    # Count unique dates (classes)
    unique_dates = set(r.date for r in records)
    total_classes = len(unique_dates)
    
    # Calculate attendance percentage
    total_records = len(records)
    present_count = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
    absent_count = total_records - present_count
    avg_percentage = (present_count / total_records * 100) if total_records > 0 else 0.0
    
    # Count unique students
    student_ids = set(r.student_id for r in records)
    total_students = len(student_ids)
    
    # Count students below threshold
    students_below = 0
    for student_id in student_ids:
        student_records = [r for r in records if r.student_id == student_id]
        if student_records:
            s_present = sum(1 for r in student_records if r.status == AttendanceStatus.PRESENT)
            s_pct = (s_present / len(student_records) * 100)
            if s_pct < threshold:
                students_below += 1
    
    # Distribution percentages
    present_dist = (present_count / total_records * 100) if total_records > 0 else 0.0
    absent_dist = (absent_count / total_records * 100) if total_records > 0 else 0.0
    
    return AnalyticsSummary(
        total_classes=total_classes,
        average_attendance_percentage=round(avg_percentage, 2),
        total_students=total_students,
        students_below_threshold=students_below,
        present_distribution=round(present_dist, 2),
        absent_distribution=round(absent_dist, 2),
    )
