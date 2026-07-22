"""Report routes."""

from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel

from src.services.core import DB
from src.deps import get_current_user, require_admin, require_admin_or_teacher

router = APIRouter()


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
    students_below_threshold: list[dict]
    daily_attendance: list[dict]


class ConsecutiveAbsenceReport(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    section: str
    consecutive_absences: int
    last_present_date: date | None


class TeacherSubmissionReport(BaseModel):
    teacher_id: str
    teacher_name: str
    expected_submissions: int
    actual_submissions: int
    submission_percentage: float
    pending_classes: list[dict]


def get_class_name(class_id: str) -> str:
    """Get class name from class ID."""
    cls = DB["classes"].get(class_id)
    return cls["name"] if cls else "Unknown"


def get_student_name(student_id: str) -> str:
    """Get student name from student ID."""
    student = DB["students"].get(student_id)
    return student["name"] if student else "Unknown"


@router.get("/student/{student_id}", response_model=StudentReport)
async def get_student_report(
    student_id: str,
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user: dict = Depends(get_current_user)
):
    """Get attendance report for a student."""
    student = DB["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Check access
    if user["role"] == "student" and user.get("student_profile_id") != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if user["role"] == "parent" and student_id not in user.get("children_ids", []):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    # Set default date range
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    # Calculate attendance stats
    total_days = 0
    present_days = 0
    absent_days = 0
    late_days = 0
    leave_days = 0
    monthly_data: dict = {}
    
    for attendance in DB["attendance"].values():
        record_date = attendance["date"]
        if record_date < start_date or record_date > end_date:
            continue
        
        for entry in attendance["entries"]:
            if entry["student_id"] == student_id:
                total_days += 1
                status = entry["status"]
                
                if status in ["present"]:
                    present_days += 1
                elif status == "absent":
                    absent_days += 1
                elif status == "late":
                    late_days += 1
                    present_days += 1  # Late counts as present
                elif status == "leave":
                    leave_days += 1
                
                # Monthly breakdown
                month_key = record_date.strftime("%Y-%m")
                if month_key not in monthly_data:
                    monthly_data[month_key] = {"month": month_key, "present": 0, "absent": 0, "late": 0, "leave": 0}
                
                if status == "present":
                    monthly_data[month_key]["present"] += 1
                elif status == "absent":
                    monthly_data[month_key]["absent"] += 1
                elif status == "late":
                    monthly_data[month_key]["late"] += 1
                elif status == "leave":
                    monthly_data[month_key]["leave"] += 1
    
    attendance_percentage = (present_days / total_days * 100) if total_days > 0 else 100.0
    
    return StudentReport(
        student_id=student_id,
        student_name=student["name"],
        class_name=get_class_name(student["class_id"]),
        section=student["section"],
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        late_days=late_days,
        leave_days=leave_days,
        attendance_percentage=round(attendance_percentage, 1),
        monthly_breakdown=list(monthly_data.values())
    )


@router.get("/class/{class_id}", response_model=ClassReport)
async def get_class_report(
    class_id: str,
    section: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user: dict = Depends(require_admin_or_teacher)
):
    """Get attendance report for a class."""
    cls = DB["classes"].get(class_id)
    if not cls:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Default section
    if not section:
        section = cls["sections"][0] if cls["sections"] else "A"
    
    # Set default date range
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    # Get students in the class/section
    students = [
        s for s in DB["students"].values() 
        if s["class_id"] == class_id and s["section"] == section
    ]
    
    total_students = len(students)
    
    # Calculate attendance for each student
    student_attendance: dict = {}
    daily_attendance: dict = {}
    
    for student in students:
        student_attendance[student["id"]] = {"present": 0, "total": 0}
    
    for attendance in DB["attendance"].values():
        if attendance["class_id"] != class_id or attendance["section"] != section:
            continue
        
        record_date = attendance["date"]
        if record_date < start_date or record_date > end_date:
            continue
        
        date_key = record_date.isoformat()
        if date_key not in daily_attendance:
            daily_attendance[date_key] = {"date": date_key, "present": 0, "total": 0}
        
        for entry in attendance["entries"]:
            student_id = entry["student_id"]
            if student_id not in student_attendance:
                continue
            
            student_attendance[student_id]["total"] += 1
            daily_attendance[date_key]["total"] += 1
            
            if entry["status"] in ["present", "late"]:
                student_attendance[student_id]["present"] += 1
                daily_attendance[date_key]["present"] += 1
    
    # Calculate average attendance
    total_present = sum(s["present"] for s in student_attendance.values())
    total_records = sum(s["total"] for s in student_attendance.values())
    average_attendance = (total_present / total_records * 100) if total_records > 0 else 100.0
    
    # Find students below threshold
    threshold = DB["settings"].get("low_attendance_threshold", 75.0)
    students_below_threshold = []
    
    for student_id, stats in student_attendance.items():
        if stats["total"] == 0:
            continue
        percentage = stats["present"] / stats["total"] * 100
        if percentage < threshold:
            student = DB["students"].get(student_id)
            if student:
                students_below_threshold.append({
                    "student_id": student_id,
                    "student_name": student["name"],
                    "attendance_percentage": round(percentage, 1)
                })
    
    return ClassReport(
        class_id=class_id,
        class_name=cls["name"],
        section=section,
        total_students=total_students,
        average_attendance=round(average_attendance, 1),
        students_below_threshold=students_below_threshold,
        daily_attendance=list(daily_attendance.values())
    )


@router.get("/consecutive-absences", response_model=list[ConsecutiveAbsenceReport])
async def get_consecutive_absences(
    min_days: int = Query(3, ge=1),
    user: dict = Depends(require_admin_or_teacher)
):
    """Get students with consecutive absences."""
    reports = []
    
    for student in DB["students"].values():
        if student["status"] != "active":
            continue
        
        # Get attendance records for this student sorted by date
        student_records = []
        for attendance in DB["attendance"].values():
            for entry in attendance["entries"]:
                if entry["student_id"] == student["id"]:
                    student_records.append({
                        "date": attendance["date"],
                        "status": entry["status"]
                    })
        
        student_records.sort(key=lambda r: r["date"], reverse=True)
        
        # Count consecutive absences from most recent
        consecutive = 0
        last_present = None
        
        for record in student_records:
            if record["status"] == "absent":
                consecutive += 1
            else:
                if record["status"] in ["present", "late"]:
                    last_present = record["date"]
                break
        
        if consecutive >= min_days:
            reports.append(ConsecutiveAbsenceReport(
                student_id=student["id"],
                student_name=student["name"],
                class_name=get_class_name(student["class_id"]),
                section=student["section"],
                consecutive_absences=consecutive,
                last_present_date=last_present
            ))
    
    # Sort by consecutive absences descending
    reports.sort(key=lambda r: r.consecutive_absences, reverse=True)
    
    return reports


@router.get("/teacher-submission", response_model=list[TeacherSubmissionReport])
async def get_teacher_submission_report(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user: dict = Depends(require_admin)
):
    """Get teacher attendance submission report."""
    # Set default date range
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=7)
    
    reports = []
    
    for teacher in DB["teachers"].values():
        # Count submissions by this teacher
        submissions = 0
        for attendance in DB["attendance"].values():
            if attendance["submitted_by"] == teacher["id"]:
                record_date = attendance["date"]
                if start_date <= record_date <= end_date:
                    submissions += 1
        
        # Estimate expected submissions (simplified)
        assigned_classes = len(teacher.get("assigned_classes", []))
        assigned_subjects = len(teacher.get("assigned_subjects", []))
        days = (end_date - start_date).days + 1
        expected = assigned_classes * assigned_subjects * days // 5  # Rough estimate
        
        if expected == 0:
            expected = 1
        
        percentage = min(100.0, submissions / expected * 100)
        
        # Find pending classes
        pending_classes = []
        for class_id in teacher.get("assigned_classes", []):
            cls = DB["classes"].get(class_id)
            if cls:
                pending_classes.append({
                    "class_id": class_id,
                    "class_name": cls["name"]
                })
        
        reports.append(TeacherSubmissionReport(
            teacher_id=teacher["id"],
            teacher_name=teacher["name"],
            expected_submissions=expected,
            actual_submissions=submissions,
            submission_percentage=round(percentage, 1),
            pending_classes=pending_classes[:3]  # Limit to 3
        ))
    
    # Sort by submission percentage ascending
    reports.sort(key=lambda r: r.submission_percentage)
    
    return reports
