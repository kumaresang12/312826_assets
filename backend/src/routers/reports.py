"""Report routes."""

from datetime import date, timedelta
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status, Query

from src.store import DB
from src.deps import require_admin_or_teacher, require_admin

router = APIRouter(prefix="/api/reports", tags=["reports"])


class StudentReport(BaseModel):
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
    class_id: str
    class_name: str
    section: str
    total_students: int
    average_attendance: float
    students: list[StudentReport]


class ConsecutiveAbsenceReport(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section: str
    consecutive_days: int
    start_date: date
    end_date: date


class TeacherSubmissionReport(BaseModel):
    teacher_id: str
    teacher_name: str
    expected_submissions: int
    actual_submissions: int
    submission_percentage: float


@router.get("/student/{student_id}", response_model=StudentReport)
def get_student_report(
    student_id: str,
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    current_user: dict = Depends(require_admin_or_teacher),
) -> StudentReport:
    """Generate attendance report for a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found",
        )
    
    class_data = DB["classes"].get(student["class_id"], {})
    
    # Default date range: last 30 days
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    # Collect attendance data
    present_days = 0
    absent_days = 0
    late_days = 0
    leave_days = 0
    total_days = 0
    monthly_data = {}
    
    for att in DB["attendance"].values():
        if att.get("is_draft"):
            continue
        if att["date"] < start_date or att["date"] > end_date:
            continue
        
        for entry in att.get("entries", []):
            if entry["student_id"] == student_id:
                total_days += 1
                status_val = entry["status"]
                
                if status_val == "present":
                    present_days += 1
                elif status_val == "absent":
                    absent_days += 1
                elif status_val == "late":
                    late_days += 1
                    present_days += 1  # Late counts as present
                elif status_val == "leave":
                    leave_days += 1
                
                # Monthly breakdown
                month_key = att["date"].strftime("%Y-%m")
                if month_key not in monthly_data:
                    monthly_data[month_key] = {"month": month_key, "present": 0, "absent": 0, "late": 0, "leave": 0}
                
                if status_val == "present":
                    monthly_data[month_key]["present"] += 1
                elif status_val == "absent":
                    monthly_data[month_key]["absent"] += 1
                elif status_val == "late":
                    monthly_data[month_key]["late"] += 1
                elif status_val == "leave":
                    monthly_data[month_key]["leave"] += 1
    
    attendance_percentage = (present_days / total_days * 100) if total_days > 0 else 100.0
    
    return StudentReport(
        student_id=student_id,
        student_name=student["name"],
        class_name=class_data.get("name", "Unknown"),
        section=student["section"],
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        late_days=late_days,
        leave_days=leave_days,
        attendance_percentage=round(attendance_percentage, 1),
        monthly_breakdown=list(monthly_data.values()),
    )


@router.get("/class/{class_id}", response_model=ClassReport)
def get_class_report(
    class_id: str,
    section: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    current_user: dict = Depends(require_admin),
) -> ClassReport:
    """Generate attendance report for a class."""
    class_data = DB["classes"].get(class_id)
    if not class_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found",
        )
    
    # Get students in this class
    students = [
        s for s in DB["students"].values()
        if s["class_id"] == class_id and s["status"] == "active"
    ]
    
    if section:
        students = [s for s in students if s["section"] == section]
    
    # Default date range
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    # Generate report for each student
    student_reports = []
    total_percentage = 0
    
    for student in students:
        report = get_student_report(student["id"], start_date, end_date, current_user)
        student_reports.append(report)
        total_percentage += report.attendance_percentage
    
    average_attendance = (total_percentage / len(students)) if students else 0
    
    return ClassReport(
        class_id=class_id,
        class_name=class_data["name"],
        section=section or "All",
        total_students=len(students),
        average_attendance=round(average_attendance, 1),
        students=student_reports,
    )


@router.get("/consecutive-absences", response_model=list[ConsecutiveAbsenceReport])
def get_consecutive_absences(
    threshold: int = Query(3, ge=2),
    current_user: dict = Depends(require_admin_or_teacher),
) -> list[ConsecutiveAbsenceReport]:
    """Find students with consecutive absences."""
    results = []
    
    for student in DB["students"].values():
        if student["status"] != "active":
            continue
        
        class_data = DB["classes"].get(student["class_id"], {})
        
        # Collect absence dates for this student
        absence_dates = []
        
        for att in DB["attendance"].values():
            if att.get("is_draft"):
                continue
            
            for entry in att.get("entries", []):
                if entry["student_id"] == student["id"] and entry["status"] == "absent":
                    absence_dates.append(att["date"])
        
        if len(absence_dates) < threshold:
            continue
        
        # Sort dates and find consecutive sequences
        absence_dates = sorted(set(absence_dates))
        
        consecutive_start = absence_dates[0]
        consecutive_count = 1
        max_consecutive = 1
        max_start = absence_dates[0]
        max_end = absence_dates[0]
        
        for i in range(1, len(absence_dates)):
            if absence_dates[i] - absence_dates[i-1] == timedelta(days=1):
                consecutive_count += 1
                if consecutive_count > max_consecutive:
                    max_consecutive = consecutive_count
                    max_start = consecutive_start
                    max_end = absence_dates[i]
            else:
                consecutive_start = absence_dates[i]
                consecutive_count = 1
        
        if max_consecutive >= threshold:
            results.append(ConsecutiveAbsenceReport(
                student_id=student["id"],
                student_name=student["name"],
                class_name=class_data.get("name", "Unknown"),
                section=student["section"],
                consecutive_days=max_consecutive,
                start_date=max_start,
                end_date=max_end,
            ))
    
    return results


@router.get("/teacher-submission", response_model=list[TeacherSubmissionReport])
def get_teacher_submission_report(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    current_user: dict = Depends(require_admin),
) -> list[TeacherSubmissionReport]:
    """Get teacher attendance submission compliance report."""
    # Default date range
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    results = []
    
    for teacher in DB["teachers"].values():
        # Count expected submissions (simplified: assigned classes * weekdays in range)
        num_assigned_classes = len(teacher.get("assigned_classes", []))
        
        # Count weekdays in date range
        weekdays = 0
        current = start_date
        while current <= end_date:
            if current.weekday() < 5:  # Monday = 0, Friday = 4
                weekdays += 1
            current += timedelta(days=1)
        
        expected = num_assigned_classes * weekdays
        
        # Count actual submissions
        actual = 0
        for att in DB["attendance"].values():
            if att.get("is_draft"):
                continue
            if att["submitted_by"] == teacher["id"]:
                if start_date <= att["date"] <= end_date:
                    actual += 1
        
        submission_percentage = (actual / expected * 100) if expected > 0 else 100.0
        
        results.append(TeacherSubmissionReport(
            teacher_id=teacher["id"],
            teacher_name=teacher["name"],
            expected_submissions=expected,
            actual_submissions=actual,
            submission_percentage=round(submission_percentage, 1),
        ))
    
    return results
