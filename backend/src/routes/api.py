"""API routes for SRAMS."""
from datetime import date
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AttendanceBulkCreate,
    AttendanceCreate,
    AttendanceResponse,
    AttendanceUpdate,
    ClassCreate,
    ClassReportResponse,
    ClassResponse,
    ClassUpdate,
    DailyReportResponse,
    LeaveCreate,
    LeaveResponse,
    LeaveUpdate,
    SectionCreate,
    SectionResponse,
    SectionUpdate,
    StudentCreate,
    StudentReportResponse,
    StudentResponse,
    StudentUpdate,
    SubjectBreakdown,
    SubjectCreate,
    SubjectResponse,
    SubjectUpdate,
    TeacherCreate,
    TeacherResponse,
    TeacherUpdate,
)
from src.services.core import (
    create_item,
    delete_item,
    filter_items,
    get_all,
    get_by_id,
    update_item,
)

router = APIRouter()


# === Health Check ===
@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "srams"}


# === Students ===
@router.get("/api/students", response_model=list[StudentResponse])
async def list_students(
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    """List all students with optional filters."""
    filters = {}
    if class_id:
        filters["class_id"] = class_id
    if section_id:
        filters["section_id"] = section_id

    if filters:
        students = filter_items("students", filters)
    else:
        students = get_all("students")

    if search:
        search_lower = search.lower()
        students = [
            s
            for s in students
            if search_lower in s["first_name"].lower()
            or search_lower in s["last_name"].lower()
            or search_lower in s["admission_number"].lower()
        ]

    return students


@router.get("/api/students/{student_id}", response_model=StudentResponse)
async def get_student(student_id: str):
    """Get a student by ID."""
    student = get_by_id("students", student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.post("/api/students", response_model=StudentResponse, status_code=201)
async def create_student(data: StudentCreate):
    """Create a new student."""
    return create_item("students", data.model_dump())


@router.put("/api/students/{student_id}", response_model=StudentResponse)
async def update_student(student_id: str, data: StudentUpdate):
    """Update a student."""
    student = update_item("students", student_id, data.model_dump(exclude_unset=True))
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/api/students/{student_id}", status_code=204)
async def delete_student(student_id: str):
    """Delete a student."""
    if not delete_item("students", student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# === Teachers ===
@router.get("/api/teachers", response_model=list[TeacherResponse])
async def list_teachers(
    department: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    """List all teachers with optional filters."""
    if department:
        teachers = filter_items("teachers", {"department": department})
    else:
        teachers = get_all("teachers")

    if search:
        search_lower = search.lower()
        teachers = [
            t
            for t in teachers
            if search_lower in t["first_name"].lower()
            or search_lower in t["last_name"].lower()
            or search_lower in t["employee_id"].lower()
        ]

    return teachers


@router.get("/api/teachers/{teacher_id}", response_model=TeacherResponse)
async def get_teacher(teacher_id: str):
    """Get a teacher by ID."""
    teacher = get_by_id("teachers", teacher_id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher


@router.post("/api/teachers", response_model=TeacherResponse, status_code=201)
async def create_teacher(data: TeacherCreate):
    """Create a new teacher."""
    return create_item("teachers", data.model_dump())


@router.put("/api/teachers/{teacher_id}", response_model=TeacherResponse)
async def update_teacher(teacher_id: str, data: TeacherUpdate):
    """Update a teacher."""
    teacher = update_item("teachers", teacher_id, data.model_dump(exclude_unset=True))
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher


@router.delete("/api/teachers/{teacher_id}", status_code=204)
async def delete_teacher(teacher_id: str):
    """Delete a teacher."""
    if not delete_item("teachers", teacher_id):
        raise HTTPException(status_code=404, detail="Teacher not found")
    return None


# === Classes ===
@router.get("/api/classes", response_model=list[ClassResponse])
async def list_classes():
    """List all classes."""
    return get_all("classes")


@router.get("/api/classes/{class_id}", response_model=ClassResponse)
async def get_class(class_id: str):
    """Get a class by ID."""
    cls = get_by_id("classes", class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.post("/api/classes", response_model=ClassResponse, status_code=201)
async def create_class(data: ClassCreate):
    """Create a new class."""
    return create_item("classes", data.model_dump())


@router.put("/api/classes/{class_id}", response_model=ClassResponse)
async def update_class(class_id: str, data: ClassUpdate):
    """Update a class."""
    cls = update_item("classes", class_id, data.model_dump(exclude_unset=True))
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.delete("/api/classes/{class_id}", status_code=204)
async def delete_class(class_id: str):
    """Delete a class."""
    if not delete_item("classes", class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


# === Sections ===
@router.get("/api/sections", response_model=list[SectionResponse])
async def list_sections(class_id: Optional[str] = Query(None)):
    """List all sections, optionally filtered by class."""
    if class_id:
        return filter_items("sections", {"class_id": class_id})
    return get_all("sections")


@router.get("/api/sections/{section_id}", response_model=SectionResponse)
async def get_section(section_id: str):
    """Get a section by ID."""
    section = get_by_id("sections", section_id)
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    return section


@router.post("/api/sections", response_model=SectionResponse, status_code=201)
async def create_section(data: SectionCreate):
    """Create a new section."""
    # Validate class exists
    if not get_by_id("classes", data.class_id):
        raise HTTPException(status_code=400, detail="Class not found")
    return create_item("sections", data.model_dump())


@router.put("/api/sections/{section_id}", response_model=SectionResponse)
async def update_section(section_id: str, data: SectionUpdate):
    """Update a section."""
    if data.class_id and not get_by_id("classes", data.class_id):
        raise HTTPException(status_code=400, detail="Class not found")
    section = update_item("sections", section_id, data.model_dump(exclude_unset=True))
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    return section


@router.delete("/api/sections/{section_id}", status_code=204)
async def delete_section(section_id: str):
    """Delete a section."""
    if not delete_item("sections", section_id):
        raise HTTPException(status_code=404, detail="Section not found")
    return None


# === Subjects ===
@router.get("/api/subjects", response_model=list[SubjectResponse])
async def list_subjects():
    """List all subjects."""
    return get_all("subjects")


@router.get("/api/subjects/{subject_id}", response_model=SubjectResponse)
async def get_subject(subject_id: str):
    """Get a subject by ID."""
    subject = get_by_id("subjects", subject_id)
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    return subject


@router.post("/api/subjects", response_model=SubjectResponse, status_code=201)
async def create_subject(data: SubjectCreate):
    """Create a new subject."""
    return create_item("subjects", data.model_dump())


@router.put("/api/subjects/{subject_id}", response_model=SubjectResponse)
async def update_subject(subject_id: str, data: SubjectUpdate):
    """Update a subject."""
    subject = update_item("subjects", subject_id, data.model_dump(exclude_unset=True))
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    return subject


@router.delete("/api/subjects/{subject_id}", status_code=204)
async def delete_subject(subject_id: str):
    """Delete a subject."""
    if not delete_item("subjects", subject_id):
        raise HTTPException(status_code=404, detail="Subject not found")
    return None


# === Attendance ===
@router.get("/api/attendance", response_model=list[AttendanceResponse])
async def list_attendance(
    student_id: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    section_id: Optional[str] = Query(None),
    subject_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
):
    """List attendance records with optional filters."""
    filters = {}
    if student_id:
        filters["student_id"] = student_id
    if class_id:
        filters["class_id"] = class_id
    if section_id:
        filters["section_id"] = section_id
    if subject_id:
        filters["subject_id"] = subject_id

    if filters:
        records = filter_items("attendance", filters)
    else:
        records = get_all("attendance")

    # Date range filter
    if date_from or date_to:
        filtered = []
        for r in records:
            record_date = r["date"]
            if isinstance(record_date, str):
                record_date = date.fromisoformat(record_date)
            if date_from and record_date < date_from:
                continue
            if date_to and record_date > date_to:
                continue
            filtered.append(r)
        records = filtered

    return records


@router.get("/api/attendance/{attendance_id}", response_model=AttendanceResponse)
async def get_attendance(attendance_id: str):
    """Get an attendance record by ID."""
    record = get_by_id("attendance", attendance_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.post("/api/attendance", response_model=AttendanceResponse, status_code=201)
async def create_attendance(data: AttendanceCreate):
    """Create a single attendance record."""
    return create_item("attendance", data.model_dump())


@router.post("/api/attendance/bulk", response_model=list[AttendanceResponse], status_code=201)
async def create_attendance_bulk(data: AttendanceBulkCreate):
    """Create multiple attendance records at once."""
    results = []
    for record in data.records:
        item = create_item("attendance", record.model_dump())
        results.append(item)
    return results


@router.put("/api/attendance/{attendance_id}", response_model=AttendanceResponse)
async def update_attendance(attendance_id: str, data: AttendanceUpdate):
    """Update an attendance record."""
    record = update_item(
        "attendance", attendance_id, data.model_dump(exclude_unset=True)
    )
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


# === Leaves ===
@router.get("/api/leaves", response_model=list[LeaveResponse])
async def list_leaves(
    student_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    """List leave requests with optional filters."""
    filters = {}
    if student_id:
        filters["student_id"] = student_id
    if status:
        filters["status"] = status

    if filters:
        return filter_items("leaves", filters)
    return get_all("leaves")


@router.get("/api/leaves/{leave_id}", response_model=LeaveResponse)
async def get_leave(leave_id: str):
    """Get a leave request by ID."""
    leave = get_by_id("leaves", leave_id)
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return leave


@router.post("/api/leaves", response_model=LeaveResponse, status_code=201)
async def create_leave(data: LeaveCreate):
    """Create a new leave request."""
    leave_data = data.model_dump()
    leave_data["status"] = "pending"
    leave_data["reviewer_remarks"] = None
    return create_item("leaves", leave_data)


@router.put("/api/leaves/{leave_id}", response_model=LeaveResponse)
async def update_leave(leave_id: str, data: LeaveUpdate):
    """Update a leave request (approve/reject)."""
    leave = update_item("leaves", leave_id, data.model_dump(exclude_unset=True))
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return leave


# === Reports ===
@router.get("/api/reports/daily", response_model=DailyReportResponse)
async def get_daily_report(report_date: date = Query(...)):
    """Get daily attendance report."""
    records = filter_items("attendance", {})
    # Filter by date
    day_records = [
        r
        for r in records
        if (r["date"] if isinstance(r["date"], date) else date.fromisoformat(r["date"]))
        == report_date
    ]

    total = len(day_records)
    present = sum(1 for r in day_records if r["status"] in ["P", "L", "HD", "E"])
    absent = sum(1 for r in day_records if r["status"] == "A")
    late = sum(1 for r in day_records if r["status"] == "L")

    percentage = (present / total * 100) if total > 0 else 0.0

    return DailyReportResponse(
        date=report_date,
        total_students=total,
        present=present,
        absent=absent,
        late=late,
        attendance_percentage=round(percentage, 2),
    )


@router.get("/api/reports/student/{student_id}", response_model=StudentReportResponse)
async def get_student_report(
    student_id: str,
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
):
    """Get attendance report for a specific student."""
    student = get_by_id("students", student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    records = filter_items("attendance", {"student_id": student_id})

    # Filter by date range
    if date_from or date_to:
        filtered = []
        for r in records:
            record_date = r["date"]
            if isinstance(record_date, str):
                record_date = date.fromisoformat(record_date)
            if date_from and record_date < date_from:
                continue
            if date_to and record_date > date_to:
                continue
            filtered.append(r)
        records = filtered

    total = len(records)
    present = sum(1 for r in records if r["status"] == "P")
    absent = sum(1 for r in records if r["status"] == "A")
    late = sum(1 for r in records if r["status"] == "L")

    percentage = (present / total * 100) if total > 0 else 0.0

    # Subject breakdown
    subject_stats: dict[str, dict] = {}
    for r in records:
        sid = r["subject_id"]
        if sid not in subject_stats:
            subject = get_by_id("subjects", sid)
            subject_stats[sid] = {
                "subject_id": sid,
                "subject_name": subject["name"] if subject else "Unknown",
                "total_days": 0,
                "present": 0,
                "absent": 0,
                "late": 0,
            }
        subject_stats[sid]["total_days"] += 1
        if r["status"] == "P":
            subject_stats[sid]["present"] += 1
        elif r["status"] == "A":
            subject_stats[sid]["absent"] += 1
        elif r["status"] == "L":
            subject_stats[sid]["late"] += 1

    breakdown = []
    for sid, stats in subject_stats.items():
        pct = (stats["present"] / stats["total_days"] * 100) if stats["total_days"] > 0 else 0.0
        breakdown.append(
            SubjectBreakdown(
                subject_id=sid,
                subject_name=stats["subject_name"],
                total_days=stats["total_days"],
                present=stats["present"],
                absent=stats["absent"],
                late=stats["late"],
                attendance_percentage=round(pct, 2),
            )
        )

    return StudentReportResponse(
        student_id=student_id,
        student_name=f"{student['first_name']} {student['last_name']}",
        total_days=total,
        present=present,
        absent=absent,
        late=late,
        attendance_percentage=round(percentage, 2),
        subject_breakdown=breakdown,
    )


@router.get("/api/reports/class/{class_id}", response_model=ClassReportResponse)
async def get_class_report(
    class_id: str,
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
):
    """Get attendance report for a class."""
    cls = get_by_id("classes", class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")

    students = filter_items("students", {"class_id": class_id})
    student_reports = []
    total_percentage = 0.0

    for student in students:
        records = filter_items("attendance", {"student_id": student["id"]})

        # Filter by date range
        if date_from or date_to:
            filtered = []
            for r in records:
                record_date = r["date"]
                if isinstance(record_date, str):
                    record_date = date.fromisoformat(record_date)
                if date_from and record_date < date_from:
                    continue
                if date_to and record_date > date_to:
                    continue
                filtered.append(r)
            records = filtered

        total = len(records)
        present = sum(1 for r in records if r["status"] == "P")
        absent = sum(1 for r in records if r["status"] == "A")
        late = sum(1 for r in records if r["status"] == "L")

        percentage = (present / total * 100) if total > 0 else 0.0
        total_percentage += percentage

        student_reports.append(
            StudentReportResponse(
                student_id=student["id"],
                student_name=f"{student['first_name']} {student['last_name']}",
                total_days=total,
                present=present,
                absent=absent,
                late=late,
                attendance_percentage=round(percentage, 2),
                subject_breakdown=[],
            )
        )

    avg_percentage = (total_percentage / len(students)) if students else 0.0

    return ClassReportResponse(
        class_id=class_id,
        class_name=cls["name"],
        total_students=len(students),
        average_attendance_percentage=round(avg_percentage, 2),
        student_reports=student_reports,
    )
