from datetime import datetime, date
from typing import List
from fastapi import APIRouter, Depends

from src.schemas.dashboard import (
    AdminDashboardResponse, TeacherDashboardResponse,
    StudentDashboardResponse, ParentDashboardResponse
)
from src.store import store
from src.auth import get_current_user

router = APIRouter()


@router.get("/admin", response_model=AdminDashboardResponse)
async def get_admin_dashboard(
    current_user: dict = Depends(get_current_user)
):
    """Get admin dashboard data."""
    if current_user["role"] != "ADMIN":
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    
    today = date.today().isoformat()
    
    # Count totals
    total_students = len([s for s in store["students"].values() if s["status"] == "ACTIVE"])
    total_teachers = len([t for t in store["teachers"].values() if t["status"] == "ACTIVE"])
    total_classes = len([c for c in store["classes"].values() if c["status"] == "ACTIVE"])
    
    # Today's attendance
    today_records = [
        r for r in store["attendance"].values()
        if r["date"] == today and not r.get("is_draft", False)
    ]
    
    present_today = len([r for r in today_records if r["status"] in ["PRESENT", "LATE"]])
    absent_today = len([r for r in today_records if r["status"] == "ABSENT"])
    late_today = len([r for r in today_records if r["status"] == "LATE"])
    
    total_today = len(today_records)
    today_percentage = (present_today / total_today * 100) if total_today > 0 else 0
    
    # Pending leave requests
    pending_leaves = len([l for l in store["leaves"].values() if l["status"] == "PENDING"])
    
    # Recent activities (simplified)
    recent_activities = [
        {"type": "attendance", "message": f"{present_today} students marked present today", "time": today},
        {"type": "leave", "message": f"{pending_leaves} pending leave requests", "time": today},
    ]
    
    return AdminDashboardResponse(
        total_students=total_students,
        total_teachers=total_teachers,
        total_classes=total_classes,
        today_attendance_percentage=round(today_percentage, 2),
        present_today=present_today,
        absent_today=absent_today,
        late_today=late_today,
        pending_leave_requests=pending_leaves,
        recent_activities=recent_activities
    )


@router.get("/teacher", response_model=TeacherDashboardResponse)
async def get_teacher_dashboard(
    current_user: dict = Depends(get_current_user)
):
    """Get teacher dashboard data."""
    if current_user["role"] != "TEACHER":
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Teacher access required")
    
    teacher_id = current_user.get("reference_id")
    today = date.today()
    today_str = today.isoformat()
    day_of_week = today.weekday()
    
    # Get assigned classes
    assigned_classes = set()
    for entry in store["timetables"].values():
        if entry["teacher_id"] == teacher_id:
            assigned_classes.add(entry["class_id"])
    
    # Today's periods
    today_periods = [
        e for e in store["timetables"].values()
        if e["teacher_id"] == teacher_id and e["day_of_week"] == day_of_week
    ]
    
    # Attendance status
    attendance_pending = 0
    attendance_completed = 0
    
    for entry in today_periods:
        has_attendance = any(
            r for r in store["attendance"].values()
            if r["class_id"] == entry["class_id"]
            and r["section_id"] == entry["section_id"]
            and r["date"] == today_str
            and not r.get("is_draft", False)
        )
        if has_attendance:
            attendance_completed += 1
        else:
            attendance_pending += 1
    
    total_periods = len(today_periods)
    submission_pct = (attendance_completed / total_periods * 100) if total_periods > 0 else 100
    
    recent_activities = []
    
    return TeacherDashboardResponse(
        assigned_classes=len(assigned_classes),
        today_periods=len(today_periods),
        attendance_pending=attendance_pending,
        attendance_completed=attendance_completed,
        submission_percentage=round(submission_pct, 2),
        recent_activities=recent_activities
    )


@router.get("/student", response_model=StudentDashboardResponse)
async def get_student_dashboard(
    current_user: dict = Depends(get_current_user)
):
    """Get student dashboard data."""
    if current_user["role"] != "STUDENT":
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student access required")
    
    student_id = current_user.get("reference_id")
    today = date.today().isoformat()
    
    # Get attendance records
    records = [
        r for r in store["attendance"].values()
        if r["student_id"] == student_id and not r.get("is_draft", False)
    ]
    
    total = len(records)
    present = len([r for r in records if r["status"] in ["PRESENT", "LATE"]])
    absent = len([r for r in records if r["status"] == "ABSENT"])
    late = len([r for r in records if r["status"] == "LATE"])
    
    attendance_pct = (present / total * 100) if total > 0 else 0
    
    # Today's status
    today_record = next((r for r in records if r["date"] == today), None)
    today_status = today_record["status"] if today_record else None
    
    # Leave requests
    leaves = [l for l in store["leaves"].values() if l["applicant_id"] == student_id]
    pending_leaves = len([l for l in leaves if l["status"] == "PENDING"])
    approved_leaves = len([l for l in leaves if l["status"] == "APPROVED"])
    
    return StudentDashboardResponse(
        attendance_percentage=round(attendance_pct, 2),
        today_status=today_status,
        present_days=present,
        absent_days=absent,
        late_days=late,
        pending_leaves=pending_leaves,
        approved_leaves=approved_leaves
    )


@router.get("/parent", response_model=ParentDashboardResponse)
async def get_parent_dashboard(
    current_user: dict = Depends(get_current_user)
):
    """Get parent dashboard data."""
    if current_user["role"] != "PARENT":
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Parent access required")
    
    parent_id = current_user.get("reference_id")
    
    # Get linked students
    student_ids = [
        sp["student_id"] for sp in store["student_parents"].values()
        if sp["parent_id"] == parent_id
    ]
    
    children = []
    for student_id in student_ids:
        student = store["students"].get(student_id)
        if not student:
            continue
        
        # Calculate attendance
        records = [
            r for r in store["attendance"].values()
            if r["student_id"] == student_id and not r.get("is_draft", False)
        ]
        total = len(records)
        present = len([r for r in records if r["status"] in ["PRESENT", "LATE"]])
        attendance_pct = (present / total * 100) if total > 0 else 0
        
        class_obj = store["classes"].get(student["class_id"], {})
        section_obj = store["sections"].get(student["section_id"], {})
        
        children.append({
            "id": student["id"],
            "name": f"{student['first_name']} {student['last_name']}",
            "class_name": class_obj.get("name"),
            "section_name": section_obj.get("name"),
            "attendance_percentage": round(attendance_pct, 2),
            "status": student["status"],
        })
    
    return ParentDashboardResponse(children=children)


@router.get("/charts/attendance-trend")
async def get_attendance_trend(
    days: int = 30,
    class_id: str = None,
    current_user: dict = Depends(get_current_user)
):
    """Get attendance trend data for charts."""
    from datetime import timedelta
    
    end_date = date.today()
    start_date = end_date - timedelta(days=days)
    
    trend_data = []
    current = start_date
    
    while current <= end_date:
        date_str = current.isoformat()
        
        records = [
            r for r in store["attendance"].values()
            if r["date"] == date_str and not r.get("is_draft", False)
        ]
        
        if class_id:
            records = [r for r in records if r["class_id"] == class_id]
        
        total = len(records)
        present = len([r for r in records if r["status"] in ["PRESENT", "LATE"]])
        percentage = (present / total * 100) if total > 0 else 0
        
        trend_data.append({
            "date": date_str,
            "percentage": round(percentage, 2),
            "present": present,
            "total": total,
        })
        
        current += timedelta(days=1)
    
    return trend_data


@router.get("/charts/class-comparison")
async def get_class_comparison(
    current_user: dict = Depends(get_current_user)
):
    """Get class-wise attendance comparison data."""
    classes = [c for c in store["classes"].values() if c["status"] == "ACTIVE"]
    
    comparison_data = []
    for class_obj in classes:
        students = [
            s for s in store["students"].values()
            if s["class_id"] == class_obj["id"] and s["status"] == "ACTIVE"
        ]
        
        total_percentage = 0
        for student in students:
            records = [
                r for r in store["attendance"].values()
                if r["student_id"] == student["id"] and not r.get("is_draft", False)
            ]
            total = len(records)
            present = len([r for r in records if r["status"] in ["PRESENT", "LATE"]])
            pct = (present / total * 100) if total > 0 else 0
            total_percentage += pct
        
        avg_percentage = total_percentage / len(students) if students else 0
        
        comparison_data.append({
            "class_id": class_obj["id"],
            "class_name": class_obj["name"],
            "student_count": len(students),
            "average_attendance": round(avg_percentage, 2),
        })
    
    comparison_data.sort(key=lambda x: x["average_attendance"], reverse=True)
    
    return comparison_data
