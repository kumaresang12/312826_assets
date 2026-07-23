from datetime import datetime, date
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.report import (
    StudentAttendanceReport, ClassAttendanceReport, SchoolReport,
    ConsecutiveAbsenceReport, LowAttendanceReport
)
from src.store import store
from src.auth import get_current_user, require_roles

router = APIRouter()


def calculate_attendance_stats(student_id: str, start_date: str = None, end_date: str = None):
    """Calculate attendance statistics for a student."""
    records = [
        r for r in store["attendance"].values()
        if r["student_id"] == student_id and not r.get("is_draft", False)
    ]
    
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    total = len(records)
    present = len([r for r in records if r["status"] == "PRESENT"])
    absent = len([r for r in records if r["status"] == "ABSENT"])
    late = len([r for r in records if r["status"] == "LATE"])
    half_day = len([r for r in records if r["status"] == "HALF_DAY"])
    leave = len([r for r in records if r["status"] == "LEAVE"])
    
    effective_present = present + late + (half_day * 0.5)
    percentage = (effective_present / total * 100) if total > 0 else 0
    
    return {
        "total": total,
        "present": present,
        "absent": absent,
        "late": late,
        "half_day": half_day,
        "leave": leave,
        "percentage": round(percentage, 2),
        "records": records
    }


@router.get("/student/{student_id}")
async def get_student_report(
    student_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Generate attendance report for a student."""
    student = store["students"].get(student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    # Access control
    if current_user["role"] == "STUDENT":
        if current_user.get("reference_id") != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    elif current_user["role"] == "PARENT":
        ref_id = current_user.get("reference_id")
        student_ids = [
            sp["student_id"] for sp in store["student_parents"].values()
            if sp["parent_id"] == ref_id
        ]
        if student_id not in student_ids:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    stats = calculate_attendance_stats(student_id, start_date, end_date)
    
    # Get class and section info
    class_obj = store["classes"].get(student["class_id"], {})
    section_obj = store["sections"].get(student["section_id"], {})
    
    # Build daily records
    daily_records = []
    for r in sorted(stats["records"], key=lambda x: x["date"], reverse=True):
        daily_records.append({
            "date": r["date"],
            "status": r["status"],
            "subject_id": r.get("subject_id"),
            "remarks": r.get("remarks"),
        })
    
    # Subject-wise breakdown
    subject_wise = {}
    for r in stats["records"]:
        subj_id = r.get("subject_id") or "general"
        if subj_id not in subject_wise:
            subject = store["subjects"].get(subj_id, {})
            subject_wise[subj_id] = {
                "subject_id": subj_id,
                "subject_name": subject.get("name", "General"),
                "total": 0,
                "present": 0,
                "absent": 0,
            }
        subject_wise[subj_id]["total"] += 1
        if r["status"] in ["PRESENT", "LATE"]:
            subject_wise[subj_id]["present"] += 1
        elif r["status"] == "ABSENT":
            subject_wise[subj_id]["absent"] += 1
    
    for sw in subject_wise.values():
        sw["percentage"] = round((sw["present"] / sw["total"] * 100) if sw["total"] > 0 else 0, 2)
    
    return {
        "student": {
            "id": student["id"],
            "student_id": student["student_id"],
            "name": f"{student['first_name']} {student['last_name']}",
            "class_name": class_obj.get("name"),
            "section_name": section_obj.get("name"),
            "roll_number": student["roll_number"],
        },
        "date_range": {
            "start": start_date or "N/A",
            "end": end_date or "N/A",
        },
        "total_working_days": stats["total"],
        "present_days": stats["present"],
        "absent_days": stats["absent"],
        "late_days": stats["late"],
        "half_days": stats["half_day"],
        "leave_days": stats["leave"],
        "attendance_percentage": stats["percentage"],
        "subject_wise": list(subject_wise.values()),
        "daily_records": daily_records[:100],  # Limit to 100 records
    }


@router.get("/class/{class_id}")
async def get_class_report(
    class_id: str,
    section_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Generate attendance report for a class."""
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Get students in this class
    students = [
        s for s in store["students"].values()
        if s["class_id"] == class_id and s["status"] == "ACTIVE"
    ]
    
    if section_id:
        students = [s for s in students if s["section_id"] == section_id]
    
    # Calculate stats for each student
    student_rankings = []
    total_percentage = 0
    
    for student in students:
        stats = calculate_attendance_stats(student["id"], start_date, end_date)
        student_rankings.append({
            "student_id": student["id"],
            "student_name": f"{student['first_name']} {student['last_name']}",
            "roll_number": student["roll_number"],
            "attendance_percentage": stats["percentage"],
            "present_days": stats["present"],
            "absent_days": stats["absent"],
            "late_days": stats["late"],
        })
        total_percentage += stats["percentage"]
    
    # Sort by attendance percentage descending
    student_rankings.sort(key=lambda x: x["attendance_percentage"], reverse=True)
    
    # Add rank
    for i, s in enumerate(student_rankings, 1):
        s["rank"] = i
    
    average_attendance = total_percentage / len(students) if students else 0
    
    section_info = None
    if section_id:
        section = store["sections"].get(section_id)
        if section:
            teacher = store["teachers"].get(section.get("class_teacher_id"))
            section_info = {
                "id": section["id"],
                "name": section["name"],
                "class_teacher": f"{teacher['first_name']} {teacher['last_name']}" if teacher else None,
            }
    
    return {
        "class_info": {
            "id": class_obj["id"],
            "name": class_obj["name"],
            "academic_year": class_obj["academic_year"],
        },
        "section_info": section_info,
        "date_range": {
            "start": start_date or "N/A",
            "end": end_date or "N/A",
        },
        "total_students": len(students),
        "average_attendance": round(average_attendance, 2),
        "student_rankings": student_rankings,
    }


@router.get("/teacher/{teacher_id}")
async def get_teacher_report(
    teacher_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Generate submission report for a teacher."""
    teacher = store["teachers"].get(teacher_id)
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found"
        )
    
    # Get all attendance records marked by this teacher
    records = [
        r for r in store["attendance"].values()
        if r["marked_by"] == teacher_id and not r.get("is_draft", False)
    ]
    
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    # Group by date
    by_date = {}
    for r in records:
        if r["date"] not in by_date:
            by_date[r["date"]] = 0
        by_date[r["date"]] += 1
    
    return {
        "teacher": {
            "id": teacher["id"],
            "teacher_id": teacher["teacher_id"],
            "name": f"{teacher['first_name']} {teacher['last_name']}",
            "department": teacher.get("department"),
        },
        "date_range": {
            "start": start_date or "N/A",
            "end": end_date or "N/A",
        },
        "total_submissions": len(records),
        "unique_dates": len(by_date),
        "daily_summary": [
            {"date": d, "count": c}
            for d, c in sorted(by_date.items(), reverse=True)
        ],
    }


@router.get("/school")
async def get_school_report(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Generate school-wide attendance report."""
    # Get all active students
    students = [s for s in store["students"].values() if s["status"] == "ACTIVE"]
    
    # Calculate overall stats
    total_percentage = 0
    total_working_days = 0
    
    class_wise = {}
    
    for student in students:
        stats = calculate_attendance_stats(student["id"], start_date, end_date)
        total_percentage += stats["percentage"]
        total_working_days = max(total_working_days, stats["total"])
        
        # Group by class
        class_id = student["class_id"]
        if class_id not in class_wise:
            class_obj = store["classes"].get(class_id, {})
            class_wise[class_id] = {
                "class_id": class_id,
                "class_name": class_obj.get("name", "Unknown"),
                "total_students": 0,
                "total_percentage": 0,
            }
        class_wise[class_id]["total_students"] += 1
        class_wise[class_id]["total_percentage"] += stats["percentage"]
    
    # Calculate class averages
    class_summary = []
    for cw in class_wise.values():
        avg = cw["total_percentage"] / cw["total_students"] if cw["total_students"] > 0 else 0
        class_summary.append({
            "class_id": cw["class_id"],
            "class_name": cw["class_name"],
            "student_count": cw["total_students"],
            "average_attendance": round(avg, 2),
        })
    
    class_summary.sort(key=lambda x: x["average_attendance"], reverse=True)
    
    overall_percentage = total_percentage / len(students) if students else 0
    
    # Monthly trend (simplified)
    monthly_trend = []
    
    return {
        "date_range": {
            "start": start_date or "N/A",
            "end": end_date or "N/A",
        },
        "total_students": len(students),
        "total_working_days": total_working_days,
        "overall_attendance_percentage": round(overall_percentage, 2),
        "class_wise_summary": class_summary,
        "monthly_trend": monthly_trend,
    }


@router.get("/consecutive-absence")
async def get_consecutive_absence_report(
    threshold: int = Query(3, ge=2),
    class_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Find students with consecutive absences."""
    students = [s for s in store["students"].values() if s["status"] == "ACTIVE"]
    
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    results = []
    
    for student in students:
        records = [
            r for r in store["attendance"].values()
            if r["student_id"] == student["id"] and not r.get("is_draft", False)
        ]
        records.sort(key=lambda x: x["date"])
        
        # Find consecutive absences
        consecutive = 0
        start_date = None
        
        for r in records:
            if r["status"] == "ABSENT":
                if consecutive == 0:
                    start_date = r["date"]
                consecutive += 1
            else:
                if consecutive >= threshold:
                    class_obj = store["classes"].get(student["class_id"], {})
                    section_obj = store["sections"].get(student["section_id"], {})
                    results.append({
                        "student_id": student["id"],
                        "student_name": f"{student['first_name']} {student['last_name']}",
                        "class_name": class_obj.get("name", ""),
                        "section_name": section_obj.get("name", ""),
                        "consecutive_days": consecutive,
                        "start_date": start_date,
                        "end_date": records[records.index(r) - 1]["date"] if records.index(r) > 0 else start_date,
                    })
                consecutive = 0
                start_date = None
        
        # Check if current streak meets threshold
        if consecutive >= threshold:
            class_obj = store["classes"].get(student["class_id"], {})
            section_obj = store["sections"].get(student["section_id"], {})
            results.append({
                "student_id": student["id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "class_name": class_obj.get("name", ""),
                "section_name": section_obj.get("name", ""),
                "consecutive_days": consecutive,
                "start_date": start_date,
                "end_date": records[-1]["date"] if records else start_date,
            })
    
    results.sort(key=lambda x: x["consecutive_days"], reverse=True)
    
    return results


@router.get("/low-attendance")
async def get_low_attendance_report(
    threshold: int = Query(75, ge=0, le=100),
    class_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Find students with attendance below threshold."""
    students = [s for s in store["students"].values() if s["status"] == "ACTIVE"]
    
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    results = []
    
    for student in students:
        stats = calculate_attendance_stats(student["id"])
        
        if stats["percentage"] < threshold:
            class_obj = store["classes"].get(student["class_id"], {})
            section_obj = store["sections"].get(student["section_id"], {})
            results.append({
                "student_id": student["id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "class_name": class_obj.get("name", ""),
                "section_name": section_obj.get("name", ""),
                "attendance_percentage": stats["percentage"],
                "present_days": stats["present"],
                "total_days": stats["total"],
            })
    
    results.sort(key=lambda x: x["attendance_percentage"])
    
    return results


@router.get("/export")
async def export_report(
    report_type: str = Query(..., enum=["student", "class", "school"]),
    format: str = Query("csv", enum=["csv", "xlsx", "pdf"]),
    id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Export a report (returns data for download)."""
    # This would generate actual file in production
    return {
        "report_type": report_type,
        "format": format,
        "status": "generated",
        "download_url": f"/api/v1/reports/download/{report_type}_{datetime.now().strftime('%Y%m%d%H%M%S')}.{format}",
    }
