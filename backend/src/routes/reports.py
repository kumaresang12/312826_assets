"""Report generation routes."""

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query

from src.schemas import (
    ClassAttendanceReport,
    ConsecutiveAbsenceReport,
    ConsecutiveAbsenceStudent,
    DailyRecord,
    DailySummary,
    ExportRequest,
    MessageResponse,
    MonthlyTrend,
    ReportFilters,
    StudentAttendanceReport,
    StudentRanking,
    SubjectBreakdown,
    TeacherSubmission,
    TeacherSubmissionReport,
)
from src.routes.auth import require_roles
from src.services.core import _store, _indexes

router = APIRouter()


@router.get("/student-attendance", response_model=StudentAttendanceReport)
async def get_student_attendance_report(
    student_id: str = Query(...),
    start_date: str = Query(...),
    end_date: str = Query(...),
    subject_id: str | None = Query(None),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Generate student attendance report."""
    student = _store["students"].get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    class_obj = _store["classes"].get(student["class_id"], {})
    section_obj = _store["sections"].get(student["section_id"], {})
    
    record_ids = _indexes.get("attendance_by_student", {}).get(student_id, [])
    
    present = absent = late = leave_count = 0
    daily_records = []
    subject_data = {}  # subject_id -> {present, absent, late, total}
    
    for rec_id in record_ids:
        rec = _store["attendance_records"].get(rec_id)
        if not rec:
            continue
        
        att = _store["attendance"].get(rec.get("attendance_id"))
        if not att:
            continue
        
        # Date filter
        if att["date"] < start_date or att["date"] > end_date:
            continue
        
        # Subject filter
        if subject_id and att["subject_id"] != subject_id:
            continue
        
        subject = _store["subjects"].get(att["subject_id"], {})
        
        daily_records.append(DailyRecord(
            date=date.fromisoformat(att["date"]),
            status=rec["status"],
            subject=subject.get("name"),
        ))
        
        # Count by status
        if rec["status"] == "present":
            present += 1
        elif rec["status"] == "absent":
            absent += 1
        elif rec["status"] == "late":
            late += 1
        elif rec["status"] == "leave":
            leave_count += 1
        
        # Subject breakdown
        subj_id = att["subject_id"]
        if subj_id not in subject_data:
            subject_data[subj_id] = {"present": 0, "absent": 0, "late": 0, "total": 0}
        
        subject_data[subj_id]["total"] += 1
        if rec["status"] == "present":
            subject_data[subj_id]["present"] += 1
        elif rec["status"] == "absent":
            subject_data[subj_id]["absent"] += 1
        elif rec["status"] == "late":
            subject_data[subj_id]["late"] += 1
    
    daily_records.sort(key=lambda x: x.date)
    
    total = present + absent + late + leave_count
    attendance_pct = ((present + late) / total * 100) if total > 0 else 0
    
    # Build subject breakdown
    subject_breakdown = []
    for subj_id, data in subject_data.items():
        subject = _store["subjects"].get(subj_id, {})
        subj_total = data["total"]
        subj_present = data["present"] + data["late"]
        subject_breakdown.append(SubjectBreakdown(
            subject_id=subj_id,
            subject_name=subject.get("name", "Unknown"),
            total_classes=subj_total,
            present=data["present"],
            absent=data["absent"],
            late=data["late"],
            attendance_percentage=round(subj_present / subj_total * 100 if subj_total > 0 else 0, 1),
        ))
    
    return StudentAttendanceReport(
        student={
            "id": student["id"],
            "name": student["name"],
            "admission_number": student["admission_number"],
            "roll_number": student.get("roll_number"),
            "class_name": class_obj.get("name"),
            "section_name": section_obj.get("name"),
        },
        date_range={"start_date": start_date, "end_date": end_date},
        total_days=total,
        present_days=present + late,
        absent_days=absent,
        late_days=late,
        leave_days=leave_count,
        attendance_percentage=round(attendance_pct, 1),
        daily_records=daily_records,
        subject_breakdown=subject_breakdown if subject_breakdown else None,
    )


@router.get("/class-attendance", response_model=ClassAttendanceReport)
async def get_class_attendance_report(
    class_id: str = Query(...),
    start_date: str = Query(...),
    end_date: str = Query(...),
    section_id: str | None = Query(None),
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Generate class attendance report."""
    cls = _store["classes"].get(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Get students in class
    student_ids = _indexes.get("students_by_class", {}).get(class_id, [])
    if section_id:
        section_students = _indexes.get("students_by_section", {}).get(section_id, [])
        student_ids = [sid for sid in student_ids if sid in section_students]
    
    # Calculate per-student attendance
    student_stats = {}  # student_id -> {present, absent, late, total}
    daily_data = {}  # date -> {present, absent, late, leave, total}
    
    for student_id in student_ids:
        student_stats[student_id] = {"present": 0, "absent": 0, "late": 0, "leave": 0, "total": 0}
        
        record_ids = _indexes.get("attendance_by_student", {}).get(student_id, [])
        for rec_id in record_ids:
            rec = _store["attendance_records"].get(rec_id)
            if not rec:
                continue
            
            att = _store["attendance"].get(rec.get("attendance_id"))
            if not att:
                continue
            
            # Date filter
            if att["date"] < start_date or att["date"] > end_date:
                continue
            
            # Class filter
            if att["class_id"] != class_id:
                continue
            if section_id and att["section_id"] != section_id:
                continue
            
            student_stats[student_id]["total"] += 1
            
            if rec["status"] == "present":
                student_stats[student_id]["present"] += 1
            elif rec["status"] == "absent":
                student_stats[student_id]["absent"] += 1
            elif rec["status"] == "late":
                student_stats[student_id]["late"] += 1
            elif rec["status"] == "leave":
                student_stats[student_id]["leave"] += 1
            
            # Daily aggregation
            rec_date = att["date"]
            if rec_date not in daily_data:
                daily_data[rec_date] = {"present": 0, "absent": 0, "late": 0, "leave": 0, "total": 0}
            
            daily_data[rec_date]["total"] += 1
            if rec["status"] == "present":
                daily_data[rec_date]["present"] += 1
            elif rec["status"] == "absent":
                daily_data[rec_date]["absent"] += 1
            elif rec["status"] == "late":
                daily_data[rec_date]["late"] += 1
            elif rec["status"] == "leave":
                daily_data[rec_date]["leave"] += 1
    
    # Build student rankings
    rankings = []
    for student_id, stats in student_stats.items():
        student = _store["students"].get(student_id, {})
        total = stats["total"]
        present = stats["present"] + stats["late"]
        pct = (present / total * 100) if total > 0 else 0
        
        rankings.append({
            "student_id": student_id,
            "student_name": student.get("name", "Unknown"),
            "roll_number": student.get("roll_number"),
            "attendance_percentage": round(pct, 1),
            "present_days": present,
            "absent_days": stats["absent"],
        })
    
    rankings.sort(key=lambda x: x["attendance_percentage"], reverse=True)
    
    # Add rank
    student_rankings = [
        StudentRanking(rank=i+1, **r) for i, r in enumerate(rankings)
    ]
    
    # Calculate average attendance
    total_present = sum(s["present"] + s["late"] for s in student_stats.values())
    total_records = sum(s["total"] for s in student_stats.values())
    average_attendance = (total_present / total_records * 100) if total_records > 0 else 0
    
    # Daily summary
    daily_summary = []
    for rec_date, data in sorted(daily_data.items()):
        total = data["total"]
        present = data["present"] + data["late"]
        daily_summary.append(DailySummary(
            date=date.fromisoformat(rec_date),
            present=data["present"],
            absent=data["absent"],
            late=data["late"],
            leave=data["leave"],
            total=total,
            attendance_percentage=round(present / total * 100 if total > 0 else 0, 1),
        ))
    
    # Monthly trend
    monthly_data = {}
    for rec_date, data in daily_data.items():
        month = rec_date[:7]
        if month not in monthly_data:
            monthly_data[month] = {"present": 0, "total": 0}
        monthly_data[month]["present"] += data["present"] + data["late"]
        monthly_data[month]["total"] += data["total"]
    
    monthly_trend = [
        MonthlyTrend(
            month=month,
            attendance_percentage=round(data["present"] / data["total"] * 100 if data["total"] > 0 else 0, 1),
        )
        for month, data in sorted(monthly_data.items())
    ]
    
    section_obj = _store["sections"].get(section_id, {}) if section_id else {}
    
    return ClassAttendanceReport(
        class_info={
            "id": cls["id"],
            "name": cls["name"],
            "section_id": section_id,
            "section_name": section_obj.get("name"),
            "academic_year": cls["academic_year"],
        },
        date_range={"start_date": start_date, "end_date": end_date},
        average_attendance=round(average_attendance, 1),
        student_rankings=student_rankings,
        daily_summary=daily_summary,
        monthly_trend=monthly_trend,
    )


@router.get("/consecutive-absence", response_model=ConsecutiveAbsenceReport)
async def get_consecutive_absence_report(
    threshold_days: int = Query(3, ge=1),
    class_id: str | None = Query(None),
    current_user: dict = Depends(require_roles("admin")),
):
    """Get students with consecutive absences."""
    students_list = []
    
    students = list(_store["students"].values())
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    for student in students:
        record_ids = _indexes.get("attendance_by_student", {}).get(student["id"], [])
        
        # Get all dates with absence
        absent_dates = []
        for rec_id in record_ids:
            rec = _store["attendance_records"].get(rec_id)
            if not rec or rec["status"] != "absent":
                continue
            
            att = _store["attendance"].get(rec.get("attendance_id"))
            if att:
                absent_dates.append(att["date"])
        
        absent_dates.sort()
        
        # Find consecutive absences
        if len(absent_dates) >= threshold_days:
            consecutive = 1
            max_consecutive = 1
            max_start = max_end = absent_dates[0] if absent_dates else None
            current_start = absent_dates[0] if absent_dates else None
            
            for i in range(1, len(absent_dates)):
                prev = date.fromisoformat(absent_dates[i-1])
                curr = date.fromisoformat(absent_dates[i])
                
                # Account for weekends
                diff = (curr - prev).days
                if diff <= 3:  # Allow for weekend gap
                    consecutive += 1
                    if consecutive > max_consecutive:
                        max_consecutive = consecutive
                        max_start = current_start
                        max_end = absent_dates[i]
                else:
                    consecutive = 1
                    current_start = absent_dates[i]
            
            if max_consecutive >= threshold_days:
                class_obj = _store["classes"].get(student["class_id"], {})
                section_obj = _store["sections"].get(student["section_id"], {})
                
                students_list.append(ConsecutiveAbsenceStudent(
                    student_id=student["id"],
                    student_name=student["name"],
                    class_name=class_obj.get("name", ""),
                    section_name=section_obj.get("name", ""),
                    consecutive_days=max_consecutive,
                    start_date=date.fromisoformat(max_start),
                    end_date=date.fromisoformat(max_end),
                    parent_contact=student.get("parent_contact"),
                ))
    
    students_list.sort(key=lambda x: x.consecutive_days, reverse=True)
    
    return ConsecutiveAbsenceReport(
        threshold_days=threshold_days,
        students=students_list,
    )


@router.get("/teacher-submission", response_model=TeacherSubmissionReport)
async def get_teacher_submission_report(
    start_date: str = Query(...),
    end_date: str = Query(...),
    current_user: dict = Depends(require_roles("admin")),
):
    """Get teacher attendance submission compliance report."""
    teachers_data = []
    
    # Count working days
    start = date.fromisoformat(start_date)
    end = date.fromisoformat(end_date)
    working_days = 0
    current = start
    while current <= end:
        if current.weekday() < 5:  # Not weekend
            date_str = current.isoformat()
            is_holiday = any(h["start_date"] <= date_str <= h["end_date"] for h in _store["holidays"].values())
            if not is_holiday:
                working_days += 1
        current += timedelta(days=1)
    
    for teacher in _store["teachers"].values():
        # Get expected submissions
        timetable_entries = _indexes.get("timetable_by_teacher", {}).get(teacher["id"], [])
        unique_classes = set()
        
        for entry_id in timetable_entries:
            entry = _store["timetable_entries"].get(entry_id)
            if entry:
                unique_classes.add(f"{entry['class_id']}-{entry['section_id']}-{entry['subject_id']}")
        
        expected = len(unique_classes) * working_days
        
        # Count actual submissions
        submitted = 0
        for att in _store["attendance"].values():
            if (att["submitted_by"] == teacher["id"] and
                att["date"] >= start_date and 
                att["date"] <= end_date):
                submitted += 1
        
        pending = max(0, expected - submitted)
        rate = (submitted / expected * 100) if expected > 0 else 100
        
        teachers_data.append(TeacherSubmission(
            teacher_id=teacher["id"],
            teacher_name=teacher["name"],
            total_expected=expected,
            total_submitted=submitted,
            submission_rate=round(rate, 1),
            pending_count=pending,
            average_submission_time=None,  # Would require timestamp analysis
        ))
    
    teachers_data.sort(key=lambda x: x.submission_rate, reverse=True)
    
    return TeacherSubmissionReport(
        date_range={"start_date": start_date, "end_date": end_date},
        teachers=teachers_data,
    )


@router.post("/export", response_model=MessageResponse)
async def export_report(
    data: ExportRequest,
    current_user: dict = Depends(require_roles("admin", "teacher")),
):
    """Export report in specified format."""
    # In production, this would generate and return the file
    return MessageResponse(
        message=f"Export of {data.report_type} in {data.format} format would be generated"
    )
