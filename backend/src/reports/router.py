"""Reports router with attendance report generation endpoints."""

from datetime import datetime, date as date_type, timedelta
from typing import Optional, List
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.reports.schemas import (
    DailyReportResponse,
    DailyClassBreakdown,
    WeeklyReportResponse,
    MonthlyReportResponse,
    StudentWiseAttendance,
    ConsecutiveAbsenceReport,
    ConsecutiveAbsenceStudent,
    TeacherComplianceReport,
)
from src.store import store
from src.dependencies import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/reports", tags=["Reports"])


def get_daily_report(target_date: date_type, class_id: Optional[str] = None, section_id: Optional[str] = None) -> DailyReportResponse:
    """Generate daily attendance report."""
    date_str = target_date.isoformat()

    # Get all classes/sections
    class_breakdown = []
    total_students = 0
    total_present = 0
    total_absent = 0
    total_late = 0
    total_leave = 0

    for cls in store.classes.values():
        if not cls.get("is_active", True):
            continue
        if class_id and cls["id"] != class_id:
            continue

        for section in store.sections.values():
            if section["class_id"] != cls["id"]:
                continue
            if section_id and section["id"] != section_id:
                continue

            # Count students in section
            students = [
                s for s in store.students.values()
                if s["class_id"] == cls["id"] and s["section_id"] == section["id"] and not s.get("is_archived")
            ]
            section_total = len(students)

            # Get attendance for this section on this date
            present = 0
            absent = 0
            late = 0
            leave = 0

            for student in students:
                att = next(
                    (a for a in store.attendance.values()
                     if a["student_id"] == student["id"] and a["date"] == date_str and not a.get("subject_id")),
                    None
                )
                if att:
                    if att["status"] == "present":
                        present += 1
                    elif att["status"] == "absent":
                        absent += 1
                    elif att["status"] == "late":
                        late += 1
                    elif att["status"] == "leave":
                        leave += 1

            percentage = (present + late) / section_total * 100 if section_total > 0 else 0

            class_breakdown.append(DailyClassBreakdown(
                class_id=cls["id"],
                class_name=cls["name"],
                section_id=section["id"],
                section_name=section["name"],
                total_students=section_total,
                present=present,
                absent=absent,
                late=late,
                leave=leave,
                attendance_percentage=round(percentage, 2),
            ))

            total_students += section_total
            total_present += present
            total_absent += absent
            total_late += late
            total_leave += leave

    overall_percentage = (total_present + total_late) / total_students * 100 if total_students > 0 else 0

    return DailyReportResponse(
        date=target_date,
        total_students=total_students,
        present=total_present,
        absent=total_absent,
        late=total_late,
        leave=total_leave,
        attendance_percentage=round(overall_percentage, 2),
        class_breakdown=class_breakdown,
    )


@router.get("/attendance/daily", response_model=DailyReportResponse)
async def get_daily_attendance_report(
    date: str = Query(...),
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Daily attendance report."""
    target_date = date_type.fromisoformat(date)
    return get_daily_report(target_date, class_id, section_id)


@router.get("/attendance/weekly", response_model=WeeklyReportResponse)
async def get_weekly_attendance_report(
    start_date: str = Query(...),
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Weekly attendance report."""
    week_start = date_type.fromisoformat(start_date)
    week_end = week_start + timedelta(days=6)

    daily_reports = []
    working_days = store.school_settings.get("working_days", ["mon", "tue", "wed", "thu", "fri"])
    day_map = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}
    working_day_numbers = [day_map[d] for d in working_days]

    total_percentage = 0
    count = 0

    for i in range(7):
        current_date = week_start + timedelta(days=i)
        if current_date.weekday() in working_day_numbers:
            report = get_daily_report(current_date, class_id, section_id)
            daily_reports.append(report)
            total_percentage += report.attendance_percentage
            count += 1

    weekly_avg = total_percentage / count if count > 0 else 0

    return WeeklyReportResponse(
        week_start=week_start,
        week_end=week_end,
        daily_breakdown=daily_reports,
        weekly_average=round(weekly_avg, 2),
    )


@router.get("/attendance/monthly", response_model=MonthlyReportResponse)
async def get_monthly_attendance_report(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(...),
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Monthly attendance report."""
    import calendar
    month_name = calendar.month_name[month]
    _, days_in_month = calendar.monthrange(year, month)

    working_days = store.school_settings.get("working_days", ["mon", "tue", "wed", "thu", "fri"])
    day_map = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}
    working_day_numbers = [day_map[d] for d in working_days]

    daily_reports = []
    total_percentage = 0
    working_days_count = 0

    for day in range(1, days_in_month + 1):
        current_date = date_type(year, month, day)
        if current_date.weekday() in working_day_numbers:
            report = get_daily_report(current_date, class_id, section_id)
            daily_reports.append(report)
            total_percentage += report.attendance_percentage
            working_days_count += 1

    monthly_avg = total_percentage / working_days_count if working_days_count > 0 else 0

    # Student-wise breakdown
    student_wise = []
    students_query = list(store.students.values())
    if class_id:
        students_query = [s for s in students_query if s["class_id"] == class_id]
    if section_id:
        students_query = [s for s in students_query if s["section_id"] == section_id]
    students_query = [s for s in students_query if not s.get("is_archived")]

    for student in students_query:
        user = store.users.get(student["user_id"], {})
        
        # Get attendance for this month
        present = 0
        absent = 0
        late = 0
        leave = 0

        for day in range(1, days_in_month + 1):
            current_date = date_type(year, month, day)
            if current_date.weekday() not in working_day_numbers:
                continue

            att = next(
                (a for a in store.attendance.values()
                 if a["student_id"] == student["id"]
                 and a["date"] == current_date.isoformat()
                 and not a.get("subject_id")),
                None
            )
            if att:
                if att["status"] == "present":
                    present += 1
                elif att["status"] == "absent":
                    absent += 1
                elif att["status"] == "late":
                    late += 1
                elif att["status"] == "leave":
                    leave += 1

        total = present + absent + late + leave
        percentage = (present + late) / total * 100 if total > 0 else 0

        student_wise.append(StudentWiseAttendance(
            student_id=student["id"],
            student_name=f"{user.get('first_name', '')} {user.get('last_name', '')}",
            roll_number=student["roll_number"],
            present_days=present,
            absent_days=absent,
            late_days=late,
            leave_days=leave,
            attendance_percentage=round(percentage, 2),
        ))

    return MonthlyReportResponse(
        month=month_name,
        year=year,
        total_working_days=working_days_count,
        daily_breakdown=daily_reports,
        monthly_average=round(monthly_avg, 2),
        student_wise=student_wise,
    )


@router.get("/attendance/yearly")
async def get_yearly_attendance_report(
    year: int = Query(...),
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Yearly attendance report summary."""
    monthly_data = []

    for month in range(1, 13):
        try:
            report = await get_monthly_attendance_report(month, year, class_id, section_id, current_user)
            monthly_data.append({
                "month": report.month,
                "year": report.year,
                "working_days": report.total_working_days,
                "average_attendance": report.monthly_average,
            })
        except Exception:
            continue

    yearly_avg = sum(m["average_attendance"] for m in monthly_data) / len(monthly_data) if monthly_data else 0

    return {
        "year": year,
        "monthly_breakdown": monthly_data,
        "yearly_average": round(yearly_avg, 2),
    }


@router.get("/attendance/subject-wise")
async def get_subject_wise_report(
    class_id: str = Query(...),
    section_id: str = Query(...),
    start_date: str = Query(...),
    end_date: str = Query(...),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Subject-wise attendance report."""
    subjects_data = {}

    for subject in store.subjects.values():
        if not subject.get("is_active", True):
            continue

        subject_id = subject["id"]
        subjects_data[subject_id] = {
            "subject_id": subject_id,
            "subject_name": subject["name"],
            "total_periods": 0,
            "present": 0,
            "absent": 0,
            "late": 0,
        }

    # Get students in section
    students = [
        s for s in store.students.values()
        if s["class_id"] == class_id and s["section_id"] == section_id and not s.get("is_archived")
    ]

    for att in store.attendance.values():
        if not att.get("subject_id"):
            continue
        if att["date"] < start_date or att["date"] > end_date:
            continue

        student = next((s for s in students if s["id"] == att["student_id"]), None)
        if not student:
            continue

        sid = att["subject_id"]
        if sid in subjects_data:
            subjects_data[sid]["total_periods"] += 1
            if att["status"] == "present":
                subjects_data[sid]["present"] += 1
            elif att["status"] == "absent":
                subjects_data[sid]["absent"] += 1
            elif att["status"] == "late":
                subjects_data[sid]["late"] += 1

    result = []
    for data in subjects_data.values():
        total = data["total_periods"]
        percentage = (data["present"] + data["late"]) / total * 100 if total > 0 else 0
        data["attendance_percentage"] = round(percentage, 2)
        result.append(data)

    return result


@router.get("/consecutive-absences", response_model=ConsecutiveAbsenceReport)
async def get_consecutive_absences(
    threshold: int = Query(3, ge=1),
    current_user: dict = Depends(require_admin),
):
    """Report students with consecutive absences."""
    students_with_absences = []

    for student in store.students.values():
        if student.get("is_archived"):
            continue

        user = store.users.get(student["user_id"], {})
        cls = store.classes.get(student["class_id"], {})
        section = store.sections.get(student["section_id"], {})

        # Get attendance sorted by date
        attendance_records = sorted(
            [a for a in store.attendance.values()
             if a["student_id"] == student["id"] and not a.get("subject_id")],
            key=lambda a: a["date"]
        )

        # Find consecutive absences
        consecutive = 0
        max_consecutive = 0
        absence_dates = []
        current_dates = []

        for att in attendance_records:
            if att["status"] == "absent":
                consecutive += 1
                current_dates.append(att["date"])
            else:
                if consecutive > max_consecutive:
                    max_consecutive = consecutive
                    absence_dates = current_dates.copy()
                consecutive = 0
                current_dates = []

        # Check last streak
        if consecutive > max_consecutive:
            max_consecutive = consecutive
            absence_dates = current_dates

        if max_consecutive >= threshold:
            students_with_absences.append(ConsecutiveAbsenceStudent(
                student_id=student["id"],
                student_name=f"{user.get('first_name', '')} {user.get('last_name', '')}",
                class_name=cls.get("name", ""),
                section_name=section.get("name", ""),
                consecutive_days=max_consecutive,
                dates=absence_dates,
            ))

    return ConsecutiveAbsenceReport(
        threshold=threshold,
        students=students_with_absences,
    )


@router.get("/teacher-compliance", response_model=List[TeacherComplianceReport])
async def get_teacher_compliance(
    current_user: dict = Depends(require_admin),
):
    """Teacher attendance submission compliance report."""
    reports = []

    for teacher in store.teachers.values():
        if not teacher.get("is_active", True):
            continue

        user = store.users.get(teacher["user_id"], {})

        # Get teacher's assignments
        assignments = [
            a for a in store.teacher_assignments.values()
            if a["teacher_id"] == teacher["id"]
        ]

        assigned_classes = len(set((a["class_id"], a["section_id"]) for a in assignments))

        # For simplicity, assume teacher should submit attendance daily for each assigned class/section
        # Count total expected submissions based on working days in current month
        today = date_type.today()
        working_days = store.school_settings.get("working_days", ["mon", "tue", "wed", "thu", "fri"])
        day_map = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}
        working_day_numbers = [day_map[d] for d in working_days]

        # Count working days this month
        working_days_count = sum(
            1 for d in range(1, today.day + 1)
            if date_type(today.year, today.month, d).weekday() in working_day_numbers
        )

        total_required = assigned_classes * working_days_count

        # Count actual submissions
        on_time = 0
        late_submissions = 0
        missing = total_required  # Start with all missing

        for assignment in assignments:
            for d in range(1, today.day + 1):
                check_date = date_type(today.year, today.month, d)
                if check_date.weekday() not in working_day_numbers:
                    continue

                # Check if attendance was submitted
                submitted = any(
                    a for a in store.attendance.values()
                    if a["date"] == check_date.isoformat()
                    and not a.get("subject_id")
                    and a.get("marked_by") == teacher["user_id"]
                    and not a.get("is_draft")
                )
                if submitted:
                    on_time += 1
                    missing -= 1

        compliance = on_time / total_required * 100 if total_required > 0 else 100

        reports.append(TeacherComplianceReport(
            teacher_id=teacher["id"],
            teacher_name=f"{user.get('first_name', '')} {user.get('last_name', '')}",
            assigned_classes=assigned_classes,
            total_submissions_required=total_required,
            on_time_submissions=on_time,
            late_submissions=late_submissions,
            missing_submissions=missing,
            compliance_percentage=round(compliance, 2),
        ))

    return reports


@router.get("/export")
async def export_report(
    report_type: str = Query(...),
    format: str = Query("csv"),
    date: Optional[str] = Query(None),
    month: Optional[int] = Query(None),
    year: Optional[int] = Query(None),
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Export report (placeholder - returns data that client can format)."""
    # In a real implementation, this would generate PDF/Excel files
    # For now, return the data that can be formatted by the client

    if report_type == "daily" and date:
        return get_daily_report(date_type.fromisoformat(date), class_id, section_id)
    elif report_type == "monthly" and month and year:
        return await get_monthly_attendance_report(month, year, class_id, section_id, current_user)

    raise HTTPException(status_code=400, detail="Invalid report parameters")
