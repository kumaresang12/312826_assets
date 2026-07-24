"""Dashboard router with role-specific dashboard data endpoints."""

from datetime import datetime, date as date_type, timedelta
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.dashboard.schemas import (
    AdminDashboardResponse,
    AttendanceHeatmapItem,
    RecentRegistration,
    LowAttendanceAlert,
    TeacherDashboardResponse,
    TeacherScheduleItem,
    PendingAttendance,
    StudentDashboardResponse,
    SubjectAttendance,
    UpcomingHoliday,
    RecentAttendance,
    ParentDashboardResponse,
    ChildSummary,
    MonthlyTrend,
    Alert,
)
from src.store import store
from src.dependencies import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


def get_attendance_percentage_color(percentage: float) -> str:
    """Get color based on attendance percentage."""
    if percentage >= 90:
        return "#22c55e"  # green
    elif percentage >= 75:
        return "#84cc16"  # lime
    elif percentage >= 60:
        return "#f59e0b"  # amber
    else:
        return "#ef4444"  # red


@router.get("/admin", response_model=AdminDashboardResponse)
async def get_admin_dashboard(
    current_user: dict = Depends(require_admin),
):
    """Get admin dashboard data."""
    today = date_type.today()
    today_str = today.isoformat()

    # Total counts
    total_students = sum(1 for s in store.students.values() if not s.get("is_archived"))
    total_teachers = sum(1 for t in store.teachers.values() if t.get("is_active", True))
    total_parents = sum(1 for p in store.parents.values() if p.get("is_active", True))

    # Pending leave requests
    pending_leave = sum(1 for l in store.leave_applications.values() if l["status"] == "pending")

    # Overall attendance today
    today_attendance = [
        a for a in store.attendance.values()
        if a["date"] == today_str and not a.get("subject_id")
    ]
    present_count = sum(1 for a in today_attendance if a["status"] in ["present", "late"])
    overall_percentage = present_count / len(today_attendance) * 100 if today_attendance else 0

    # Attendance heatmap by class/section
    heatmap = []
    for cls in store.classes.values():
        if not cls.get("is_active", True):
            continue
        for section in store.sections.values():
            if section["class_id"] != cls["id"]:
                continue

            # Get students in this section
            students = [
                s for s in store.students.values()
                if s["class_id"] == cls["id"] and s["section_id"] == section["id"] and not s.get("is_archived")
            ]

            # Get attendance for today
            section_attendance = [
                a for a in today_attendance
                if a["student_id"] in [s["id"] for s in students]
            ]
            section_present = sum(1 for a in section_attendance if a["status"] in ["present", "late"])
            section_percentage = section_present / len(section_attendance) * 100 if section_attendance else 0

            heatmap.append(AttendanceHeatmapItem(
                class_id=cls["id"],
                class_name=cls["name"],
                section_id=section["id"],
                section_name=section["name"],
                attendance_percentage=round(section_percentage, 2),
                color=get_attendance_percentage_color(section_percentage),
            ))

    # Unsubmitted attendance count
    unsubmitted = 0
    for cls in store.classes.values():
        if not cls.get("is_active", True):
            continue
        for section in store.sections.values():
            if section["class_id"] != cls["id"]:
                continue
            # Check if attendance was submitted for today
            students = [
                s for s in store.students.values()
                if s["class_id"] == cls["id"] and s["section_id"] == section["id"] and not s.get("is_archived")
            ]
            if students:
                submitted = any(
                    a for a in store.attendance.values()
                    if a["date"] == today_str
                    and not a.get("subject_id")
                    and a["student_id"] == students[0]["id"]
                    and not a.get("is_draft")
                )
                if not submitted:
                    unsubmitted += 1

    # Recent registrations (last 7 days)
    week_ago = (today - timedelta(days=7)).isoformat()
    recent_regs = []
    for user in store.users.values():
        if user["created_at"] >= week_ago:
            recent_regs.append(RecentRegistration(
                id=user["id"],
                name=f"{user['first_name']} {user['last_name']}",
                role=user["role"],
                email=user["email"],
                created_at=user["created_at"],
            ))
    recent_regs.sort(key=lambda r: r.created_at, reverse=True)
    recent_regs = recent_regs[:5]

    # Low attendance alerts
    low_attendance = []
    threshold = store.school_settings.get("attendance_threshold_percentage", 75)
    for student in store.students.values():
        if student.get("is_archived"):
            continue

        user = store.users.get(student["user_id"], {})
        cls = store.classes.get(student["class_id"], {})
        section = store.sections.get(student["section_id"], {})

        # Calculate attendance percentage
        records = [
            a for a in store.attendance.values()
            if a["student_id"] == student["id"] and not a.get("subject_id")
        ]
        if records:
            present = sum(1 for r in records if r["status"] in ["present", "late"])
            percentage = present / len(records) * 100
            if percentage < threshold:
                low_attendance.append(LowAttendanceAlert(
                    student_id=student["id"],
                    student_name=f"{user.get('first_name', '')} {user.get('last_name', '')}",
                    class_name=cls.get("name", ""),
                    section_name=section.get("name", ""),
                    attendance_percentage=round(percentage, 2),
                ))

    low_attendance.sort(key=lambda a: a.attendance_percentage)
    low_attendance = low_attendance[:10]

    return AdminDashboardResponse(
        overall_attendance_percentage=round(overall_percentage, 2),
        total_students=total_students,
        total_teachers=total_teachers,
        total_parents=total_parents,
        pending_leave_requests=pending_leave,
        unsubmitted_attendance_count=unsubmitted,
        attendance_heatmap=heatmap,
        recent_registrations=recent_regs,
        low_attendance_alerts=low_attendance,
    )


@router.get("/teacher", response_model=TeacherDashboardResponse)
async def get_teacher_dashboard(
    current_user: dict = Depends(get_current_user),
):
    """Get teacher dashboard data."""
    if current_user["role"] not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Access denied")

    today = date_type.today()
    today_str = today.isoformat()
    day_map = {0: "mon", 1: "tue", 2: "wed", 3: "thu", 4: "fri", 5: "sat", 6: "sun"}
    today_day = day_map[today.weekday()]

    # Find teacher record
    teacher = next(
        (t for t in store.teachers.values() if t["user_id"] == current_user["id"]),
        None
    )

    if not teacher:
        return TeacherDashboardResponse(
            assigned_classes_count=0,
            today_schedule=[],
            pending_attendance=[],
            pending_leave_requests=0,
            attendance_completion_today=0,
        )

    # Get assignments
    assignments = [
        a for a in store.teacher_assignments.values()
        if a["teacher_id"] == teacher["id"]
    ]
    assigned_classes = len(set((a["class_id"], a["section_id"]) for a in assignments))

    # Today's schedule
    schedule = []
    for entry in store.timetable_entries.values():
        if entry["day_of_week"] != today_day:
            continue
        if entry.get("teacher_id") != teacher["id"]:
            continue

        cls = store.classes.get(entry["class_id"], {})
        section = store.sections.get(entry["section_id"], {})
        subject = store.subjects.get(entry.get("subject_id"), {})

        # Check attendance status
        att_status = "not_due"
        if not entry.get("is_break"):
            # Check if attendance was submitted for this class/section today
            students = [
                s for s in store.students.values()
                if s["class_id"] == entry["class_id"] and s["section_id"] == entry["section_id"]
            ]
            if students:
                submitted = any(
                    a for a in store.attendance.values()
                    if a["date"] == today_str
                    and not a.get("subject_id")
                    and a["student_id"] == students[0]["id"]
                    and not a.get("is_draft")
                )
                att_status = "complete" if submitted else "pending"

        schedule.append(TeacherScheduleItem(
            period_number=entry["period_number"],
            start_time=entry["start_time"],
            end_time=entry["end_time"],
            subject_name=subject.get("name", "Break" if entry.get("is_break") else ""),
            class_name=cls.get("name", ""),
            section_name=section.get("name", ""),
            room=entry.get("room"),
            attendance_status=att_status,
        ))

    schedule.sort(key=lambda s: s.period_number)

    # Pending attendance
    pending_att = []
    class_sections = set((a["class_id"], a["section_id"]) for a in assignments)
    for class_id, section_id in class_sections:
        cls = store.classes.get(class_id, {})
        section = store.sections.get(section_id, {})

        students = [
            s for s in store.students.values()
            if s["class_id"] == class_id and s["section_id"] == section_id and not s.get("is_archived")
        ]
        if students:
            submitted = any(
                a for a in store.attendance.values()
                if a["date"] == today_str
                and not a.get("subject_id")
                and a["student_id"] == students[0]["id"]
                and not a.get("is_draft")
            )
            if not submitted:
                pending_att.append(PendingAttendance(
                    class_id=class_id,
                    class_name=cls.get("name", ""),
                    section_id=section_id,
                    section_name=section.get("name", ""),
                    date=today_str,
                ))

    # Pending leave requests (for students in assigned classes)
    pending_leave = 0
    for app in store.leave_applications.values():
        if app["status"] != "pending":
            continue
        applicant = store.users.get(app["applicant_id"])
        if applicant and applicant["role"] == "student":
            student = next(
                (s for s in store.students.values() if s["user_id"] == applicant["id"]),
                None
            )
            if student and (student["class_id"], student["section_id"]) in class_sections:
                pending_leave += 1

    # Attendance completion
    total_classes = len(class_sections)
    completed = total_classes - len(pending_att)
    completion = completed / total_classes * 100 if total_classes > 0 else 100

    return TeacherDashboardResponse(
        assigned_classes_count=assigned_classes,
        today_schedule=schedule,
        pending_attendance=pending_att,
        pending_leave_requests=pending_leave,
        attendance_completion_today=round(completion, 2),
    )


@router.get("/student", response_model=StudentDashboardResponse)
async def get_student_dashboard(
    current_user: dict = Depends(get_current_user),
):
    """Get student dashboard data."""
    if current_user["role"] not in ["admin", "student"]:
        raise HTTPException(status_code=403, detail="Access denied")

    today = date_type.today()
    today_str = today.isoformat()

    # Find student record
    student = next(
        (s for s in store.students.values() if s["user_id"] == current_user["id"]),
        None
    )

    if not student:
        raise HTTPException(status_code=404, detail="Student record not found")

    # Overall attendance
    records = [
        a for a in store.attendance.values()
        if a["student_id"] == student["id"] and not a.get("subject_id")
    ]
    total = len(records)
    present = sum(1 for r in records if r["status"] in ["present", "late"])
    percentage = present / total * 100 if total > 0 else 100

    threshold = store.school_settings.get("attendance_threshold_percentage", 75)
    is_below = percentage < threshold
    deficit = max(0, int((threshold * total / 100) - present)) if is_below else 0

    # Today's status
    today_record = next(
        (a for a in records if a["date"] == today_str),
        None
    )
    today_status = today_record["status"] if today_record else None

    # Subject-wise attendance
    subject_attendance = []
    subject_records = {}
    for a in store.attendance.values():
        if a["student_id"] != student["id"] or not a.get("subject_id"):
            continue
        sid = a["subject_id"]
        if sid not in subject_records:
            subject_records[sid] = {"total": 0, "present": 0}
        subject_records[sid]["total"] += 1
        if a["status"] in ["present", "late"]:
            subject_records[sid]["present"] += 1

    for sid, data in subject_records.items():
        subject = store.subjects.get(sid, {})
        pct = data["present"] / data["total"] * 100 if data["total"] > 0 else 100
        subject_attendance.append(SubjectAttendance(
            subject_id=sid,
            subject_name=subject.get("name", "Unknown"),
            attendance_percentage=round(pct, 2),
        ))

    # Leave balance
    balances = {}
    for balance in store.leave_balances.values():
        if balance["user_id"] == current_user["id"]:
            balances[balance["leave_type"]] = {
                "total": balance["total_days"],
                "used": balance["used_days"],
                "remaining": balance["total_days"] - balance["used_days"],
            }

    # Upcoming holidays
    upcoming = []
    for holiday in store.holidays.values():
        h_date = date_type.fromisoformat(holiday["start_date"])
        if h_date >= today:
            upcoming.append(UpcomingHoliday(
                id=holiday["id"],
                name=holiday["name"],
                date=holiday["start_date"],
            ))
    upcoming.sort(key=lambda h: h.date)
    upcoming = upcoming[:3]

    # Recent attendance
    recent = sorted(records, key=lambda r: r["date"], reverse=True)[:7]
    recent_att = [RecentAttendance(date=r["date"], status=r["status"]) for r in recent]

    return StudentDashboardResponse(
        overall_attendance_percentage=round(percentage, 2),
        is_below_threshold=is_below,
        attendance_deficit=deficit,
        today_status=today_status,
        subject_wise_attendance=subject_attendance,
        leave_balance=balances,
        upcoming_holidays=upcoming,
        recent_attendance=recent_att,
    )


@router.get("/parent", response_model=ParentDashboardResponse)
async def get_parent_dashboard(
    child_id: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get parent dashboard data."""
    if current_user["role"] not in ["admin", "parent"]:
        raise HTTPException(status_code=403, detail="Access denied")

    today = date_type.today()
    threshold = store.school_settings.get("attendance_threshold_percentage", 75)

    # Find parent record
    parent = next(
        (p for p in store.parents.values() if p["user_id"] == current_user["id"]),
        None
    )

    if not parent:
        raise HTTPException(status_code=404, detail="Parent record not found")

    # Get linked children
    children = []
    for link in store.parent_students.values():
        if link["parent_id"] != parent["id"]:
            continue

        student = store.students.get(link["student_id"])
        if not student or student.get("is_archived"):
            continue

        user = store.users.get(student["user_id"], {})
        cls = store.classes.get(student["class_id"], {})
        section = store.sections.get(student["section_id"], {})

        # Calculate attendance
        records = [
            a for a in store.attendance.values()
            if a["student_id"] == student["id"] and not a.get("subject_id")
        ]
        total = len(records)
        present = sum(1 for r in records if r["status"] in ["present", "late"])
        percentage = present / total * 100 if total > 0 else 100

        children.append(ChildSummary(
            student_id=student["id"],
            student_name=f"{user.get('first_name', '')} {user.get('last_name', '')}",
            class_name=cls.get("name", ""),
            section_name=section.get("name", ""),
            attendance_percentage=round(percentage, 2),
            is_below_threshold=percentage < threshold,
        ))

    # Selected child
    selected = None
    if child_id:
        selected = next((c for c in children if c.student_id == child_id), None)
    elif children:
        selected = children[0]

    # Monthly trend for selected child
    monthly_trend = []
    if selected:
        for i in range(6):
            month_date = today.replace(day=1) - timedelta(days=30 * i)
            month_records = [
                a for a in store.attendance.values()
                if a["student_id"] == selected.student_id
                and not a.get("subject_id")
                and a["date"].startswith(f"{month_date.year}-{month_date.month:02d}")
            ]
            if month_records:
                present = sum(1 for r in month_records if r["status"] in ["present", "late"])
                pct = present / len(month_records) * 100
                monthly_trend.append(MonthlyTrend(
                    month=month_date.strftime("%b %Y"),
                    attendance_percentage=round(pct, 2),
                ))

    monthly_trend.reverse()

    # Recent attendance for selected child
    recent_att = []
    if selected:
        records = sorted(
            [a for a in store.attendance.values()
             if a["student_id"] == selected.student_id and not a.get("subject_id")],
            key=lambda r: r["date"],
            reverse=True
        )[:7]
        recent_att = [RecentAttendance(date=r["date"], status=r["status"]) for r in records]

    # Unread notifications
    unread = sum(
        1 for n in store.notifications.values()
        if n["user_id"] == current_user["id"] and not n.get("is_read")
    )

    # Alerts
    alerts = []
    for child in children:
        if child.is_below_threshold:
            alerts.append(Alert(
                type="low_attendance",
                message=f"{child.student_name}'s attendance is below {threshold}%",
                student_id=child.student_id,
            ))

    return ParentDashboardResponse(
        children=children,
        selected_child=selected,
        monthly_trend=monthly_trend,
        recent_attendance=recent_att,
        unread_notifications=unread,
        alerts=alerts,
    )
