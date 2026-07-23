"""Dashboard routes for role-specific metrics."""

from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException

from src.schemas import (
    AdminDashboard,
    AttendanceStatus,
    ChildInfo,
    ClassWiseAttendance,
    DailyTrend,
    MonthlyBreakdown,
    ParentDashboard,
    RecentActivity,
    StudentDashboard,
    SubjectWiseAttendance,
    TeacherDashboard,
    TimetableEntryResponse,
    TodayClass,
    UpcomingHoliday,
)
from src.routes.auth import get_current_user, require_roles
from src.services.core import _store, _indexes

router = APIRouter()


def _get_today_str() -> str:
    return date.today().isoformat()


def _get_day_of_week() -> str:
    days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    return days[date.today().weekday()]


@router.get("/admin", response_model=AdminDashboard)
async def get_admin_dashboard(
    current_user: dict = Depends(require_roles("admin")),
):
    """Get admin dashboard metrics."""
    today = _get_today_str()
    today_date = date.today()
    
    # Basic counts
    total_students = len([s for s in _store["students"].values() if s["status"] == "active"])
    total_teachers = len([t for t in _store["teachers"].values() if t["status"] == "active"])
    total_classes = len([c for c in _store["classes"].values() if c["status"] == "active"])
    
    # Today's attendance
    present_today = absent_today = late_arrivals = 0
    today_attendance_ids = _indexes.get("attendance_by_date", {}).get(today, [])
    
    for att_id in today_attendance_ids:
        for rec in _store["attendance_records"].values():
            if rec.get("attendance_id") == att_id:
                if rec["status"] == "present":
                    present_today += 1
                elif rec["status"] == "absent":
                    absent_today += 1
                elif rec["status"] == "late":
                    late_arrivals += 1
                    present_today += 1
    
    total_today = present_today + absent_today
    today_attendance_pct = (present_today / total_today * 100) if total_today > 0 else 0
    
    # Pending leave requests
    pending_leave = len([l for l in _store["leave_requests"].values() if l["status"] == "pending"])
    
    # Classes not submitted today
    day_of_week = _get_day_of_week()
    expected_classes = set()
    for entry in _store["timetable_entries"].values():
        if entry["day_of_week"] == day_of_week:
            expected_classes.add(f"{entry['class_id']}-{entry['section_id']}-{entry['subject_id']}")
    
    submitted_classes = set()
    for att_id in today_attendance_ids:
        att = _store["attendance"].get(att_id)
        if att:
            submitted_classes.add(f"{att['class_id']}-{att['section_id']}-{att['subject_id']}")
    
    attendance_not_submitted = len(expected_classes - submitted_classes)
    
    # Monthly stats
    month_start = today_date.replace(day=1)
    total_working_days = 0
    monthly_present = monthly_total = 0
    
    for i in range(today_date.day):
        check_date = month_start + timedelta(days=i)
        if check_date.weekday() < 5:  # Not weekend
            date_str = check_date.isoformat()
            if not any(h["start_date"] <= date_str <= h["end_date"] for h in _store["holidays"].values()):
                total_working_days += 1
    
    # Count holidays this month
    holidays_this_month = 0
    month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
    for holiday in _store["holidays"].values():
        if holiday["start_date"] <= month_end.isoformat() and holiday["end_date"] >= month_start.isoformat():
            holidays_this_month += 1
    
    # Daily trend (last 7 days)
    daily_trend = []
    for i in range(6, -1, -1):
        check_date = today_date - timedelta(days=i)
        if check_date.weekday() >= 5:
            continue
        date_str = check_date.isoformat()
        att_ids = _indexes.get("attendance_by_date", {}).get(date_str, [])
        
        present = absent = 0
        for att_id in att_ids:
            for rec in _store["attendance_records"].values():
                if rec.get("attendance_id") == att_id:
                    if rec["status"] in ["present", "late"]:
                        present += 1
                    elif rec["status"] == "absent":
                        absent += 1
        
        total = present + absent
        pct = (present / total * 100) if total > 0 else 0
        daily_trend.append(DailyTrend(
            date=date_str,
            attendance_percentage=round(pct, 1),
            present=present,
            absent=absent,
        ))
    
    # Class-wise attendance
    class_wise = []
    for cls in _store["classes"].values():
        if cls["status"] != "active":
            continue
        
        student_ids = _indexes.get("students_by_class", {}).get(cls["id"], [])
        present = absent = 0
        
        for att in _store["attendance"].values():
            if att["class_id"] == cls["id"] and att["date"] == today:
                for rec in _store["attendance_records"].values():
                    if rec.get("attendance_id") == att["id"]:
                        if rec["status"] in ["present", "late"]:
                            present += 1
                        elif rec["status"] == "absent":
                            absent += 1
        
        total = present + absent
        class_wise.append(ClassWiseAttendance(
            class_id=cls["id"],
            class_name=cls["name"],
            attendance_percentage=round((present / total * 100) if total > 0 else 0, 1),
            present=present,
            absent=absent,
            total=len(student_ids),
        ))
    
    # Recent activity
    recent_activity = []
    all_activities = []
    
    for leave in _store["leave_requests"].values():
        all_activities.append({
            "id": leave["id"],
            "type": "leave_request",
            "description": f"Leave request from {_store['students'].get(leave['student_id'], {}).get('name', 'Unknown')}",
            "timestamp": leave["created_at"],
            "user_name": None,
        })
    
    for att in _store["attendance"].values():
        teacher = _store["teachers"].get(att["submitted_by"], {})
        all_activities.append({
            "id": att["id"],
            "type": "attendance_submitted",
            "description": f"Attendance submitted for {_store['classes'].get(att['class_id'], {}).get('name', '')}",
            "timestamp": att["submitted_at"],
            "user_name": teacher.get("name"),
        })
    
    all_activities.sort(key=lambda x: x["timestamp"], reverse=True)
    recent_activity = [RecentActivity(**a) for a in all_activities[:10]]
    
    return AdminDashboard(
        total_students=total_students,
        total_teachers=total_teachers,
        total_classes=total_classes,
        today_attendance_percentage=round(today_attendance_pct, 1),
        present_today=present_today,
        absent_today=absent_today,
        late_arrivals=late_arrivals,
        pending_leave_requests=pending_leave,
        attendance_not_submitted=attendance_not_submitted,
        average_monthly_attendance=round(today_attendance_pct, 1),  # Simplified
        total_working_days=total_working_days,
        holidays_this_month=holidays_this_month,
        daily_trend=daily_trend,
        class_wise_attendance=class_wise,
        recent_activity=recent_activity,
    )


@router.get("/teacher", response_model=TeacherDashboard)
async def get_teacher_dashboard(
    current_user: dict = Depends(require_roles("teacher")),
):
    """Get teacher dashboard metrics."""
    # Find teacher record
    teacher = None
    for t in _store["teachers"].values():
        if t["user_id"] == current_user["id"]:
            teacher = t
            break
    
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher record not found")
    
    today = _get_today_str()
    day_of_week = _get_day_of_week()
    
    # Get today's timetable for this teacher
    teacher_entries = []
    for entry in _store["timetable_entries"].values():
        if entry["teacher_id"] == teacher["id"] and entry["day_of_week"] == day_of_week:
            teacher_entries.append(entry)
    
    teacher_entries.sort(key=lambda x: x["period_number"])
    
    # Count completed/pending
    attendance_completed = 0
    attendance_pending = 0
    today_classes = []
    
    for entry in teacher_entries:
        # Check if attendance submitted
        submitted = False
        for att in _store["attendance"].values():
            if (att["class_id"] == entry["class_id"] and 
                att["section_id"] == entry["section_id"] and
                att["subject_id"] == entry["subject_id"] and
                att["date"] == today):
                submitted = True
                break
        
        if submitted:
            attendance_completed += 1
        else:
            attendance_pending += 1
        
        class_obj = _store["classes"].get(entry["class_id"], {})
        section_obj = _store["sections"].get(entry["section_id"], {})
        subject = _store["subjects"].get(entry["subject_id"], {})
        
        # Get period times
        start_time = end_time = ""
        for pc in _store["period_config"].values():
            if pc["period_number"] == entry["period_number"]:
                start_time = pc["start_time"]
                end_time = pc["end_time"]
                break
        
        today_classes.append(TodayClass(
            class_id=entry["class_id"],
            class_name=class_obj.get("name", ""),
            section_id=entry["section_id"],
            section_name=section_obj.get("name", ""),
            subject_id=entry["subject_id"],
            subject_name=subject.get("name", ""),
            period_number=entry["period_number"],
            start_time=start_time,
            end_time=end_time,
            attendance_submitted=submitted,
        ))
    
    # Full timetable
    today_timetable = []
    for entry in teacher_entries:
        class_obj = _store["classes"].get(entry["class_id"], {})
        section_obj = _store["sections"].get(entry["section_id"], {})
        subject = _store["subjects"].get(entry["subject_id"], {})
        
        start_time = end_time = None
        for pc in _store["period_config"].values():
            if pc["period_number"] == entry["period_number"]:
                start_time = pc["start_time"]
                end_time = pc["end_time"]
                break
        
        today_timetable.append(TimetableEntryResponse(
            id=entry["id"],
            class_id=entry["class_id"],
            section_id=entry["section_id"],
            subject_id=entry["subject_id"],
            teacher_id=entry["teacher_id"],
            day_of_week=entry["day_of_week"],
            period_number=entry["period_number"],
            subject_name=subject.get("name", ""),
            teacher_name=teacher["name"],
            class_name=class_obj.get("name"),
            section_name=section_obj.get("name"),
            start_time=start_time,
            end_time=end_time,
        ))
    
    return TeacherDashboard(
        assigned_classes_count=len(teacher.get("assigned_classes", [])),
        today_classes=today_classes,
        attendance_pending=attendance_pending,
        attendance_completed=attendance_completed,
        today_timetable=today_timetable,
    )


@router.get("/student", response_model=StudentDashboard)
async def get_student_dashboard(
    current_user: dict = Depends(require_roles("student")),
):
    """Get student dashboard metrics."""
    # Find student record
    student = None
    for s in _store["students"].values():
        if s["user_id"] == current_user["id"]:
            student = s
            break
    
    if not student:
        raise HTTPException(status_code=404, detail="Student record not found")
    
    today = _get_today_str()
    today_date = date.today()
    
    # Get attendance records
    record_ids = _indexes.get("attendance_by_student", {}).get(student["id"], [])
    
    present = absent = late = leave_count = 0
    today_status = None
    
    for rec_id in record_ids:
        rec = _store["attendance_records"].get(rec_id)
        if not rec:
            continue
        
        att = _store["attendance"].get(rec.get("attendance_id"))
        if not att:
            continue
        
        if att["date"] == today:
            today_status = rec["status"]
        
        if rec["status"] == "present":
            present += 1
        elif rec["status"] == "absent":
            absent += 1
        elif rec["status"] == "late":
            late += 1
            present += 1
        elif rec["status"] == "leave":
            leave_count += 1
    
    total = present + absent + leave_count
    overall_pct = (present / total * 100) if total > 0 else 100
    
    # Monthly breakdown (last 3 months)
    monthly_breakdown = []
    for i in range(2, -1, -1):
        month_date = today_date - timedelta(days=30 * i)
        month_str = month_date.strftime("%Y-%m")
        month_name = month_date.strftime("%B %Y")
        
        m_present = m_absent = m_late = m_leave = 0
        for rec_id in record_ids:
            rec = _store["attendance_records"].get(rec_id)
            if not rec:
                continue
            att = _store["attendance"].get(rec.get("attendance_id"))
            if att and att["date"].startswith(month_str):
                if rec["status"] == "present":
                    m_present += 1
                elif rec["status"] == "absent":
                    m_absent += 1
                elif rec["status"] == "late":
                    m_late += 1
                elif rec["status"] == "leave":
                    m_leave += 1
        
        m_total = m_present + m_absent + m_late + m_leave
        monthly_breakdown.append(MonthlyBreakdown(
            month=month_name,
            present_days=m_present + m_late,
            absent_days=m_absent,
            late_days=m_late,
            leave_days=m_leave,
            attendance_percentage=round((m_present + m_late) / m_total * 100 if m_total > 0 else 0, 1),
        ))
    
    # Subject-wise attendance
    subject_wise = []
    for subject in _store["subjects"].values():
        s_total = s_attended = 0
        for rec_id in record_ids:
            rec = _store["attendance_records"].get(rec_id)
            if not rec:
                continue
            att = _store["attendance"].get(rec.get("attendance_id"))
            if att and att["subject_id"] == subject["id"]:
                s_total += 1
                if rec["status"] in ["present", "late"]:
                    s_attended += 1
        
        if s_total > 0:
            subject_wise.append(SubjectWiseAttendance(
                subject_id=subject["id"],
                subject_name=subject["name"],
                total_classes=s_total,
                attended=s_attended,
                attendance_percentage=round(s_attended / s_total * 100, 1),
            ))
    
    # Pending leave requests
    leave_ids = _indexes.get("leave_by_student", {}).get(student["id"], [])
    pending_leave = len([lid for lid in leave_ids 
                        if lid in _store["leave_requests"] and 
                        _store["leave_requests"][lid]["status"] == "pending"])
    
    # Upcoming holidays
    upcoming_holidays = []
    for holiday in _store["holidays"].values():
        if holiday["start_date"] >= today:
            upcoming_holidays.append(UpcomingHoliday(
                id=holiday["id"],
                name=holiday["name"],
                start_date=date.fromisoformat(holiday["start_date"]),
                end_date=date.fromisoformat(holiday["end_date"]),
                holiday_type=holiday["holiday_type"],
            ))
    upcoming_holidays.sort(key=lambda x: x.start_date)
    upcoming_holidays = upcoming_holidays[:5]
    
    return StudentDashboard(
        overall_attendance_percentage=round(overall_pct, 1),
        today_status=today_status,
        monthly_breakdown=monthly_breakdown,
        subject_wise_attendance=subject_wise,
        pending_leave_requests=pending_leave,
        upcoming_holidays=upcoming_holidays,
    )


@router.get("/parent", response_model=ParentDashboard)
async def get_parent_dashboard(
    current_user: dict = Depends(require_roles("parent")),
):
    """Get parent dashboard metrics."""
    # Find parent record
    parent = None
    for p in _store["parents"].values():
        if p["user_id"] == current_user["id"]:
            parent = p
            break
    
    if not parent:
        raise HTTPException(status_code=404, detail="Parent record not found")
    
    today = _get_today_str()
    today_date = date.today()
    
    children = []
    selected_child = None
    child_attendance_pct = None
    today_attendance = None
    low_alert = False
    
    for child_id in parent.get("children_ids", []):
        student = _store["students"].get(child_id)
        if not student:
            continue
        
        class_obj = _store["classes"].get(student["class_id"], {})
        section_obj = _store["sections"].get(student["section_id"], {})
        
        # Calculate attendance
        record_ids = _indexes.get("attendance_by_student", {}).get(child_id, [])
        present = absent = 0
        child_today_status = None
        
        for rec_id in record_ids:
            rec = _store["attendance_records"].get(rec_id)
            if not rec:
                continue
            
            att = _store["attendance"].get(rec.get("attendance_id"))
            if not att:
                continue
            
            if att["date"] == today:
                child_today_status = rec["status"]
            
            if rec["status"] in ["present", "late"]:
                present += 1
            elif rec["status"] == "absent":
                absent += 1
        
        total = present + absent
        pct = (present / total * 100) if total > 0 else 100
        
        if pct < 75:
            low_alert = True
        
        children.append(ChildInfo(
            id=child_id,
            name=student["name"],
            class_name=class_obj.get("name", ""),
            section_name=section_obj.get("name", ""),
            attendance_percentage=round(pct, 1),
            today_status=child_today_status,
        ))
        
        # Use first child as selected
        if not selected_child:
            selected_child = child_id
            child_attendance_pct = pct
            today_attendance = child_today_status
    
    # Monthly trend for selected child
    monthly_trend = []
    if selected_child:
        record_ids = _indexes.get("attendance_by_student", {}).get(selected_child, [])
        for i in range(2, -1, -1):
            month_date = today_date - timedelta(days=30 * i)
            month_str = month_date.strftime("%Y-%m")
            month_name = month_date.strftime("%B %Y")
            
            m_present = m_absent = m_late = m_leave = 0
            for rec_id in record_ids:
                rec = _store["attendance_records"].get(rec_id)
                if not rec:
                    continue
                att = _store["attendance"].get(rec.get("attendance_id"))
                if att and att["date"].startswith(month_str):
                    if rec["status"] == "present":
                        m_present += 1
                    elif rec["status"] == "absent":
                        m_absent += 1
                    elif rec["status"] == "late":
                        m_late += 1
                    elif rec["status"] == "leave":
                        m_leave += 1
            
            m_total = m_present + m_absent + m_late + m_leave
            monthly_trend.append(MonthlyBreakdown(
                month=month_name,
                present_days=m_present + m_late,
                absent_days=m_absent,
                late_days=m_late,
                leave_days=m_leave,
                attendance_percentage=round((m_present + m_late) / m_total * 100 if m_total > 0 else 0, 1),
            ))
    
    return ParentDashboard(
        children=children,
        selected_child_id=selected_child,
        child_attendance_percentage=round(child_attendance_pct, 1) if child_attendance_pct else None,
        today_attendance=today_attendance,
        monthly_trend=monthly_trend,
        low_attendance_alert=low_alert,
    )
