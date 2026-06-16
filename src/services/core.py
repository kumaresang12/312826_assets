import uuid
import io
import csv
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from src.schemas import (
    StudentCreate, StudentUpdate, AttendanceCreate, AttendanceUpdate,
    CourseCreate, CourseUpdate, ReportRequest, BulkError
)
from src.database import get_store

_STUDENTS = "students"
_COURSES = "courses"
_ATTENDANCE = "attendance"
_REPORTS = "reports"

# ============================================================
# STUDENT MANAGEMENT
# ============================================================

def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check for duplicate student_id
    for student in store[_STUDENTS].values():
        if student["student_id"] == data.student_id:
            raise HTTPException(status_code=422, detail="Student ID already exists")
    
    # Check for duplicate email
    for student in store[_STUDENTS].values():
        if student["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "date_of_birth": data.date_of_birth.isoformat(),
        "attendance_rate": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return record

def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    program: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_STUDENTS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("student_id", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by program
    if program:
        items = [i for i in items if i.get("program") == program]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "attendance_rate":
        items.sort(key=lambda i: i.get("attendance_rate", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[_STUDENTS].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    # Check for duplicate email if email is being updated
    update_dict = data.model_dump(exclude_unset=True)
    if "email" in update_dict and update_dict["email"]:
        for sid, student in store[_STUDENTS].items():
            if sid != student_id and student["email"].lower() == update_dict["email"].lower():
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in update_dict.items():
        # student_id and date_of_birth are immutable
        if field not in ["student_id", "date_of_birth"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS]:
        return False
    
    # Cascade delete attendance records
    attendance_to_delete = [
        aid for aid, rec in store[_ATTENDANCE].items()
        if rec["student_id"] == student_id
    ]
    for aid in attendance_to_delete:
        del store[_ATTENDANCE][aid]
    
    del store[_STUDENTS][student_id]
    return True

def export_students(store: dict[str, Any], format: str, status: str = None) -> tuple:
    items = list(store[_STUDENTS].values())
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if format == "csv":
        output = io.StringIO()
        if items:
            writer = csv.DictWriter(output, fieldnames=items[0].keys())
            writer.writeheader()
            writer.writerows(items)
        output.seek(0)
        return io.BytesIO(output.getvalue().encode()), "students.csv", "text/csv"
    else:
        # For xlsx/pdf, return placeholder
        content = f"Student export in {format} format (not implemented)".encode()
        filename = f"students.{format}"
        media_type = "application/octet-stream"
        return io.BytesIO(content), filename, media_type

def import_students(store: dict[str, Any], file: UploadFile) -> dict:
    imported = 0
    failed = 0
    errors = []
    
    try:
        content = file.file.read().decode("utf-8")
        reader = csv.DictReader(io.StringIO(content))
        
        for row_num, row in enumerate(reader, start=2):
            try:
                # Validate required fields
                required = ["student_id", "first_name", "last_name", "email", "date_of_birth", "status"]
                for field in required:
                    if field not in row or not row[field]:
                        raise ValueError(f"Missing required field: {field}")
                
                # Check for duplicates
                for student in store[_STUDENTS].values():
                    if student["student_id"] == row["student_id"]:
                        raise ValueError("Student ID already exists")
                
                # Parse date
                dob = datetime.strptime(row["date_of_birth"], "%Y-%m-%d").date()
                
                # Create student
                student_data = StudentCreate(
                    student_id=row["student_id"],
                    first_name=row["first_name"],
                    last_name=row["last_name"],
                    email=row["email"],
                    phone=row.get("phone"),
                    date_of_birth=dob,
                    status=row["status"],
                    program=row.get("program"),
                    address=row.get("address"),
                    emergency_contact_name=row.get("emergency_contact_name"),
                    emergency_contact_phone=row.get("emergency_contact_phone"),
                    emergency_contact_relationship=row.get("emergency_contact_relationship")
                )
                create_student(store, student_data)
                imported += 1
            except Exception as e:
                failed += 1
                errors.append({"row": row_num, "message": str(e)})
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {str(e)}")
    
    return {"imported": imported, "failed": failed, "errors": errors}

# ============================================================
# ATTENDANCE MANAGEMENT
# ============================================================

def _recalculate_attendance_rate(store: dict[str, Any], student_id: str) -> None:
    """Recalculate attendance rate for a student"""
    records = [r for r in store[_ATTENDANCE].values() if r["student_id"] == student_id]
    if not records:
        if student_id in store[_STUDENTS]:
            store[_STUDENTS][student_id]["attendance_rate"] = 0.0
        return
    
    present_count = sum(1 for r in records if r["status"] in ["present", "late"])
    total_count = len(records)
    rate = (present_count / total_count * 100) if total_count > 0 else 0.0
    
    if student_id in store[_STUDENTS]:
        store[_STUDENTS][student_id]["attendance_rate"] = round(rate, 2)

def record_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Validate student exists
    if data.student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate course exists
    if data.course_id not in store[_COURSES]:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check for future date
    if data.date > date.today():
        raise HTTPException(status_code=422, detail="Attendance date cannot be in the future")
    
    # Check for duplicate
    for record in store[_ATTENDANCE].values():
        if (record["student_id"] == data.student_id and
            record["course_id"] == data.course_id and
            record["date"] == data.date.isoformat()):
            raise HTTPException(status_code=422, detail="Duplicate attendance record")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = store[_STUDENTS][data.student_id]
    course = store[_COURSES][data.course_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "date": data.date.isoformat(),
        "student_name": f"{student['first_name']} {student['last_name']}",
        "course_name": course["name"],
        "modified_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ATTENDANCE][record_id] = record
    
    # Recalculate attendance rate
    _recalculate_attendance_rate(store, data.student_id)
    _recalculate_course_stats(store, data.course_id)
    
    return record

def get_attendance_records(
    store: dict[str, Any],
    student_id: str = None,
    course_id: str = None,
    date_from: date = None,
    date_to: date = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_ATTENDANCE].values())
    
    # Filters
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    if course_id:
        items = [i for i in items if i["course_id"] == course_id]
    if date_from:
        items = [i for i in items if i["date"] >= date_from.isoformat()]
    if date_to:
        items = [i for i in items if i["date"] <= date_to.isoformat()]
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Sort by date descending
    items.sort(key=lambda i: i["date"], reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    return store[_ATTENDANCE].get(record_id)

def update_attendance(store: dict[str, Any], record_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store[_ATTENDANCE].get(record_id)
    if not record:
        return None
    
    record["status"] = data.status
    if data.notes is not None:
        record["notes"] = data.notes
    record["modified_by"] = None
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate attendance rate
    _recalculate_attendance_rate(store, record["student_id"])
    _recalculate_course_stats(store, record["course_id"])
    
    return record

def delete_attendance(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[_ATTENDANCE]:
        return False
    
    record = store[_ATTENDANCE][record_id]
    student_id = record["student_id"]
    course_id = record["course_id"]
    
    del store[_ATTENDANCE][record_id]
    
    # Recalculate attendance rate
    _recalculate_attendance_rate(store, student_id)
    _recalculate_course_stats(store, course_id)
    
    return True

def bulk_record_attendance(store: dict[str, Any], records: List[AttendanceCreate]) -> dict:
    created = 0
    failed = 0
    errors = []
    
    for idx, data in enumerate(records):
        try:
            record_attendance(store, data)
            created += 1
        except HTTPException as e:
            failed += 1
            errors.append({"index": idx, "message": e.detail})
        except Exception as e:
            failed += 1
            errors.append({"index": idx, "message": str(e)})
    
    return {"created": created, "failed": failed, "errors": errors}

# ============================================================
# COURSE MANAGEMENT
# ============================================================

def _recalculate_course_stats(store: dict[str, Any], course_id: str) -> None:
    """Recalculate enrolled count and average attendance for a course"""
    if course_id not in store[_COURSES]:
        return
    
    # Get unique students enrolled
    student_ids = set(r["student_id"] for r in store[_ATTENDANCE].values() if r["course_id"] == course_id)
    enrolled_count = len(student_ids)
    
    # Calculate average attendance rate
    if student_ids:
        rates = [store[_STUDENTS][sid]["attendance_rate"] for sid in student_ids if sid in store[_STUDENTS]]
        avg_rate = sum(rates) / len(rates) if rates else 0.0
    else:
        avg_rate = 0.0
    
    store[_COURSES][course_id]["enrolled_count"] = enrolled_count
    store[_COURSES][course_id]["average_attendance"] = round(avg_rate, 2)

def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    # Check for duplicate course_code
    for course in store[_COURSES].values():
        if course["course_code"] == data.course_code:
            raise HTTPException(status_code=422, detail="Course code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrolled_count": 0,
        "average_attendance": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_COURSES][record_id] = record
    return record

def get_courses(
    store: dict[str, Any],
    search: str = None,
    department: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COURSES].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("course_code", "").lower()
            or search_lower in i.get("name", "").lower()
        ]
    
    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    return store[_COURSES].get(course_id)

def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store[_COURSES].get(course_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        # course_code is immutable
        if field != "course_code":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    _recalculate_course_stats(store, course_id)
    return record

def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store[_COURSES]:
        return False
    
    # Cascade delete attendance records
    attendance_to_delete = [
        aid for aid, rec in store[_ATTENDANCE].items()
        if rec["course_id"] == course_id
    ]
    for aid in attendance_to_delete:
        del store[_ATTENDANCE][aid]
    
    del store[_COURSES][course_id]
    return True

def get_course_roster(store: dict[str, Any], course_id: str) -> List[dict]:
    # Get unique student IDs enrolled in this course
    student_ids = set(
        r["student_id"] for r in store[_ATTENDANCE].values()
        if r["course_id"] == course_id
    )
    
    roster = [store[_STUDENTS][sid] for sid in student_ids if sid in store[_STUDENTS]]
    roster.sort(key=lambda s: s.get("last_name", ""))
    return roster

# ============================================================
# ANALYTICS
# ============================================================

def get_dashboard_metrics(store: dict[str, Any], role: str = None) -> dict:
    students = list(store[_STUDENTS].values())
    courses = list(store[_COURSES].values())
    attendance_records = list(store[_ATTENDANCE].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    
    # Overall attendance rate
    if students:
        rates = [s.get("attendance_rate", 0.0) for s in students]
        overall_rate = sum(rates) / len(rates)
    else:
        overall_rate = 0.0
    
    # At-risk count (attendance < 75%)
    at_risk_count = sum(1 for s in students if s.get("attendance_rate", 0) < 75)
    
    # Attendance today
    today_str = date.today().isoformat()
    attendance_today = sum(1 for r in attendance_records if r.get("date") == today_str)
    
    # Recent alerts (students who just dropped below 75%)
    recent_alerts = []
    for student in students:
        if student.get("attendance_rate", 0) < 75:
            recent_alerts.append({
                "student_id": student["id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "attendance_rate": student["attendance_rate"],
                "created_at": student["created_at"]
            })
    recent_alerts.sort(key=lambda a: a["created_at"], reverse=True)
    recent_alerts = recent_alerts[:10]
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "overall_attendance_rate": round(overall_rate, 2),
        "at_risk_count": at_risk_count,
        "total_courses": len(courses),
        "attendance_today": attendance_today,
        "recent_alerts": recent_alerts
    }

def get_at_risk_students(
    store: dict[str, Any],
    threshold: float = 75,
    page: int = 1,
    page_size: int = 20
) -> dict:
    students = [s for s in store[_STUDENTS].values() if s.get("attendance_rate", 0) < threshold]
    
    # Compute risk score and last attended
    items = []
    for student in students:
        # Get last attended date
        student_records = [
            r for r in store[_ATTENDANCE].values()
            if r["student_id"] == student["id"] and r["status"] in ["present", "late"]
        ]
        last_attended = max([r["date"] for r in student_records], default=None)
        
        items.append({
            "id": student["id"],
            "student_id": student["student_id"],
            "first_name": student["first_name"],
            "last_name": student["last_name"],
            "email": student["email"],
            "program": student.get("program"),
            "attendance_rate": student["attendance_rate"],
            "risk_score": int(100 - student["attendance_rate"]),
            "last_attended": last_attended
        })
    
    # Sort by risk score descending
    items.sort(key=lambda i: i["risk_score"], reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def generate_report(store: dict[str, Any], data: ReportRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "report_type": data.report_type,
        "format": data.format,
        "status": "completed",  # Instant generation for in-memory
        "file_url": f"/api/v1/analytics/reports/{record_id}/download",
        "error_message": None,
        "created_at": now,
        "completed_at": now
    }
    store[_REPORTS][record_id] = record
    return record

def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    return store[_REPORTS].get(report_id)

def download_report(store: dict[str, Any], report_id: str) -> tuple:
    report = store[_REPORTS].get(report_id)
    if not report or report["status"] != "completed":
        return None, None, None
    
    # Generate simple report content
    content = f"Report: {report['report_type']}\nFormat: {report['format']}\nGenerated: {report['created_at']}".encode()
    filename = f"report_{report_id}.{report['format']}"
    media_type = "application/octet-stream"
    
    return io.BytesIO(content), filename, media_type

# ============================================================
# SEED DATA
# ============================================================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_STUDENTS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create courses
    course1 = create_course(store, CourseCreate(
        course_code="MATH101",
        name="Introduction to Mathematics",
        department="Mathematics",
        description="Fundamental concepts in mathematics"
    ))
    course2 = create_course(store, CourseCreate(
        course_code="ENG201",
        name="English Literature",
        department="English",
        description="Study of classic and modern literature"
    ))
    course3 = create_course(store, CourseCreate(
        course_code="SCI301",
        name="Advanced Physics",
        department="Science",
        description="Advanced topics in physics"
    ))
    
    # Create students
    student1 = create_student(store, StudentCreate(
        student_id="STU001",
        first_name="Alice",
        last_name="Johnson",
        email="alice.johnson@school.edu",
        phone="555-0101",
        date_of_birth=today - timedelta(days=6570),  # ~18 years old
        status="active",
        program="Mathematics",
        address="123 Main St, City, State 12345",
        emergency_contact_name="Bob Johnson",
        emergency_contact_phone="555-0102",
        emergency_contact_relationship="Father"
    ))
    
    student2 = create_student(store, StudentCreate(
        student_id="STU002",
        first_name="Brian",
        last_name="Smith",
        email="brian.smith@school.edu",
        phone="555-0201",
        date_of_birth=today - timedelta(days=6390),  # ~17.5 years old
        status="active",
        program="English",
        address="456 Oak Ave, City, State 12345",
        emergency_contact_name="Carol Smith",
        emergency_contact_phone="555-0202",
        emergency_contact_relationship="Mother"
    ))
    
    student3 = create_student(store, StudentCreate(
        student_id="STU003",
        first_name="Catherine",
        last_name="Lee",
        email="catherine.lee@school.edu",
        phone="555-0301",
        date_of_birth=today - timedelta(days=6750),  # ~18.5 years old
        status="active",
        program="Science",
        address="789 Pine Rd, City, State 12345",
        emergency_contact_name="David Lee",
        emergency_contact_phone="555-0302",
        emergency_contact_relationship="Father"
    ))
    
    student4 = create_student(store, StudentCreate(
        student_id="STU004",
        first_name="Daniel",
        last_name="Martinez",
        email="daniel.martinez@school.edu",
        phone="555-0401",
        date_of_birth=today - timedelta(days=6210),  # ~17 years old
        status="active",
        program="Mathematics",
        address="321 Elm St, City, State 12345",
        emergency_contact_name="Elena Martinez",
        emergency_contact_phone="555-0402",
        emergency_contact_relationship="Mother"
    ))
    
    # Create attendance records for past 10 days
    for i in range(10):
        record_date = today - timedelta(days=i)
        
        # Student 1 - good attendance
        if i < 9:
            record_attendance(store, AttendanceCreate(
                student_id=student1["id"],
                course_id=course1["id"],
                date=record_date,
                status="present"
            ))
        
        # Student 2 - mixed attendance
        if i % 2 == 0:
            record_attendance(store, AttendanceCreate(
                student_id=student2["id"],
                course_id=course2["id"],
                date=record_date,
                status="present" if i % 4 == 0 else "absent"
            ))
        
        # Student 3 - poor attendance (at risk)
        if i < 4:
            record_attendance(store, AttendanceCreate(
                student_id=student3["id"],
                course_id=course3["id"],
                date=record_date,
                status="absent" if i < 2 else "present"
            ))
        
        # Student 4 - good attendance with some late
        if i < 8:
            record_attendance(store, AttendanceCreate(
                student_id=student4["id"],
                course_id=course1["id"],
                date=record_date,
                status="late" if i % 3 == 0 else "present"
            ))