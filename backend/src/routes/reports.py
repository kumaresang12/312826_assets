"""Report routes."""

from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel

from src.store import DB
from src.deps import get_current_user, require_admin_or_teacher

router = APIRouter()


class StudentReport(BaseModel):
    """Student attendance report."""

    student_id: str
    student_name: str
    class_name: str
    section: str
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    leave_days: int
    attendance_percentage: float
    monthly_breakdown: list[dict]


class ClassReport(BaseModel):
    """Class attendance report."""

    class_id: str
    class_name: str
    section: str
    total_students: int
    average_attendance: float
    highest_attendance: dict
    lowest_attendance: dict
    student_breakdown: list[dict]


class ConsecutiveAbsenceReport(BaseModel):
    """Report for consecutive absences."""

    student_id: str
    student_name: str
    class_name: str
    section: str
    consecutive_days: int
    start_date: str
    end_date: str
    parent_name: str
    parent_email: str


class TeacherSubmissionReport(BaseModel):
    """Teacher attendance submission report."""

    teacher_id: str
    teacher_name: str
    expected_submissions: int
    actual_submissions: int
    submission_percentage: float
    pending_today: int


def get_class_name(class_id: str) -> str:
    """Get class name by ID."""
    cls = DB["classes"].get(class_id)
    return cls["name"] if cls else "Unknown"


def get_student_attendance_stats(student_id: str, start_date: str | None = None, end_date: str | None = None) -> dict:
    """Calculate attendance stats for a student."""
    present = 0
    absent = 0
    late = 0
    leave = 0
    total = 0

    for attendance in DB["attendance"].values():
        if attendance.get("is_draft"):
            continue

        att_date = attendance["date"]
        if start_date and att_date < start_date:
            continue
        if end_date and att_date > end_date:
            continue

        for entry in attendance.get("entries", []):
            if entry["student_id"] == student_id:
                total += 1
                status = entry["status"]
                if status == "present":
                    present += 1
                elif status == "absent":
                    absent += 1
                elif status == "late":
                    late += 1
                elif status == "leave":
                    leave += 1
                elif status == "half_day":
                    present += 0.5
                    absent += 0.5

    return {
        "total": total,
        "present": present,
        "absent": absent,
        "late": late,
        "leave": leave,
        "percentage": round((present + late * 0.5 + leave) / total * 100, 1) if total > 0 else 100.0,
    }


@router.get("/student/{student_id}", response_model=StudentReport)
async def get_student_report(
    student_id: str,
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    current_user: dict = Depends(get_current_user),
):
    """Get attendance report for a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )

    # Role-based access
    if current_user["role"] == "student":
        if current_user.get("student_profile_id") != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    elif current_user["role"] == "parent":
        if student_id not in current_user.get("children_ids", []):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    stats = get_student_attendance_stats(student_id, start_date, end_date)

    # Monthly breakdown
    monthly_breakdown = []
    today = date.today()
    for month_offset in range(6):
        month_date = today.replace(day=1) - timedelta(days=30 * month_offset)
        month_start = month_date.replace(day=1).isoformat()
        if month_date.month == 12:
            month_end = month_date.replace(year=month_date.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            month_end = month_date.replace(month=month_date.month + 1, day=1) - timedelta(days=1)
        month_end = month_end.isoformat()

        month_stats = get_student_attendance_stats(student_id, month_start, month_end)
        monthly_breakdown.append({
            "month": month_date.strftime("%B %Y"),
            "percentage": month_stats["percentage"],
            "present": month_stats["present"],
            "absent": month_stats["absent"],
        })

    return StudentReport(
        student_id=student_id,
        student_name=student["name"],
        class_name=get_class_name(student["class_id"]),
        section=student["section"],
        total_days=stats["total"],
        present_days=int(stats["present"]),
        absent_days=int(stats["absent"]),
        late_days=stats["late"],
        leave_days=stats["leave"],
        attendance_percentage=stats["percentage"],
        monthly_breakdown=monthly_breakdown,
    )


@router.get("/class/{class_id}", response_model=ClassReport)
async def get_class_report(
    class_id: str,
    section: str | None = Query(None),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Get attendance report for a class."""
    cls = DB["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )

    # Get students in class
    students = [
        s for s in DB["students"].values()
        if s["class_id"] == class_id and s["status"] == "active"
    ]

    if section:
        students = [s for s in students if s["section"] == section]

    if not students:
        return ClassReport(
            class_id=class_id,
            class_name=cls["name"],
            section=section or "All",
            total_students=0,
            average_attendance=0.0,
            highest_attendance={"student_name": "N/A", "percentage": 0},
            lowest_attendance={"student_name": "N/A", "percentage": 0},
            student_breakdown=[],
        )

    student_breakdown = []
    percentages = []

    for student in students:
        stats = get_student_attendance_stats(student["id"], start_date, end_date)
        percentages.append(stats["percentage"])
        student_breakdown.append({
            "student_id": student["id"],
            "student_name": student["name"],
            "percentage": stats["percentage"],
            "present": stats["present"],
            "absent": stats["absent"],
        })

    # Sort by percentage descending
    student_breakdown.sort(key=lambda s: s["percentage"], reverse=True)

    return ClassReport(
        class_id=class_id,
        class_name=cls["name"],
        section=section or "All",
        total_students=len(students),
        average_attendance=round(sum(percentages) / len(percentages), 1),
        highest_attendance=student_breakdown[0] if student_breakdown else {"student_name": "N/A", "percentage": 0},
        lowest_attendance=student_breakdown[-1] if student_breakdown else {"student_name": "N/A", "percentage": 0},
        student_breakdown=student_breakdown,
    )


@router.get("/consecutive-absences", response_model=list[ConsecutiveAbsenceReport])
async def get_consecutive_absence_report(
    threshold: int = Query(3, ge=1),
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Get students with consecutive absences."""
    results = []

    for student in DB["students"].values():
        if student["status"] != "active":
            continue

        # Get all attendance for this student sorted by date
        student_attendance = []
        for attendance in DB["attendance"].values():
            if attendance.get("is_draft"):
                continue
            for entry in attendance.get("entries", []):
                if entry["student_id"] == student["id"]:
                    student_attendance.append({
                        "date": attendance["date"],
                        "status": entry["status"],
                    })

        student_attendance.sort(key=lambda a: a["date"])

        # Find consecutive absences
        consecutive = 0
        streak_start = None
        streak_end = None

        for att in student_attendance:
            if att["status"] == "absent":
                if consecutive == 0:
                    streak_start = att["date"]
                consecutive += 1
                streak_end = att["date"]
            else:
                if consecutive >= threshold:
                    results.append(ConsecutiveAbsenceReport(
                        student_id=student["id"],
                        student_name=student["name"],
                        class_name=get_class_name(student["class_id"]),
                        section=student["section"],
                        consecutive_days=consecutive,
                        start_date=streak_start,
                        end_date=streak_end,
                        parent_name=student.get("parent_name", ""),
                        parent_email=student.get("parent_email", ""),
                    ))
                consecutive = 0
                streak_start = None

        # Check final streak
        if consecutive >= threshold:
            results.append(ConsecutiveAbsenceReport(
                student_id=student["id"],
                student_name=student["name"],
                class_name=get_class_name(student["class_id"]),
                section=student["section"],
                consecutive_days=consecutive,
                start_date=streak_start,
                end_date=streak_end,
                parent_name=student.get("parent_name", ""),
                parent_email=student.get("parent_email", ""),
            ))

    # Sort by consecutive days descending
    results.sort(key=lambda r: r.consecutive_days, reverse=True)

    return results


@router.get("/teacher-submission", response_model=list[TeacherSubmissionReport])
async def get_teacher_submission_report(
    current_user: dict = Depends(require_admin_or_teacher),
):
    """Get teacher attendance submission report."""
    results = []

    for teacher in DB["teachers"].values():
        if teacher.get("status") != "active":
            continue

        # Count submissions
        submissions = sum(
            1 for a in DB["attendance"].values()
            if a.get("submitted_by") == teacher["id"] and not a.get("is_draft")
        )

        # Count today's submissions
        today = date.today().isoformat()
        today_submissions = sum(
            1 for a in DB["attendance"].values()
            if a.get("submitted_by") == teacher["id"]
            and a.get("date") == today
            and not a.get("is_draft")
        )

        # Estimate expected (based on assigned classes and subjects)
        expected = len(teacher.get("assigned_classes", [])) * len(teacher.get("assigned_subjects", [])) * 5

        results.append(TeacherSubmissionReport(
            teacher_id=teacher["id"],
            teacher_name=teacher["name"],
            expected_submissions=expected,
            actual_submissions=submissions,
            submission_percentage=round(submissions / expected * 100, 1) if expected > 0 else 100.0,
            pending_today=max(0, len(teacher.get("assigned_classes", [])) - today_submissions),
        ))

    # Sort by submission percentage ascending
    results.sort(key=lambda r: r.submission_percentage)

    return results
