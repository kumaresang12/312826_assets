"""Core business logic and CRUD operations."""
import uuid
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException

from src.schemas import (
    StudentCreate,
    StudentUpdate,
    ClassCreate,
    ClassUpdate,
    EnrollmentCreate,
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceBulkCreateRequest,
    ReportGenerateRequest,
    SyncStudentsRequest,
    SyncAttendanceRequest,
)


# ============================================================================
# COLLECTION CONSTANTS
# ============================================================================
_STUDENTS = "students"
_CLASSES = "classes"
_ENROLLMENTS = "enrollments"
_ATTENDANCE = "attendance_records"
_REPORTS = "reports"
_SYNC_JOBS = "sync_jobs"
_ALERTS = "alerts"


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================
def _next_student_id(store: dict[str, Any]) -> str:
    """Generate next sequential student ID."""
    count = len(store[_STUDENTS])
    return f"STU-{count + 1:06d}"


def _get_instructor_name(store: dict[str, Any], instructor_id: str) -> str:
    """Get instructor name from student record."""
    instructor = store[_STUDENTS].get(instructor_id)
    if not instructor:
        return "Unknown"
    return f"{instructor['first_name']} {instructor['last_name']}"


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    """Get student full name."""
    student = store[_STUDENTS].get(student_id)
    if not student:
        return "Unknown"
    return f"{student['first_name']} {student['last_name']}"


def _get_class_name(store: dict[str, Any], class_id: str) -> str:
    """Get class name."""
    cls = store[_CLASSES].get(class_id)
    if not cls:
        return "Unknown"
    return cls.get("class_name", "Unknown")


def _compute_enrolled_count(store: dict[str, Any], class_id: str) -> int:
    """Compute number of enrolled students."""
    return sum(1 for e in store[_ENROLLMENTS].values() if e["class_id"] == class_id)


def _compute_attendance_percentage(store: dict[str, Any], student_id: str, class_id: str) -> float:
    """Compute attendance percentage for a student in a class."""
    records = [
        r for r in store[_ATTENDANCE].values()
        if r["student_id"] == student_id and r["class_id"] == class_id
    ]
    if not records:
        return 0.0
    
    present = sum(1 for r in records if r["status"] in ["present", "late"])
    total = len(records)
    return round((present / total) * 100, 2)


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is unique."""
    for student_id, student in store[_STUDENTS].items():
        if student_id != exclude_id and student["email"] == email:
            return False
    return True


def _check_class_code_unique(store: dict[str, Any], class_code: str) -> bool:
    """Check if class code is unique."""
    return all(c["class_code"] != class_code for c in store[_CLASSES].values())


def _check_enrollment_exists(store: dict[str, Any], student_id: str, class_id: str) -> bool:
    """Check if enrollment already exists."""
    return any(
        e["student_id"] == student_id and e["class_id"] == class_id
        for e in store[_ENROLLMENTS].values()
    )


def _check_attendance_exists(store: dict[str, Any], student_id: str, class_id: str, date_val: date) -> bool:
    """Check if attendance record exists for date."""
    return any(
        r["student_id"] == student_id and r["class_id"] == class_id and r["date"] == date_val
        for r in store[_ATTENDANCE].values()
    )


def _create_alert(store: dict[str, Any], type: str, student_id: str, message: str, details: dict = None) -> None:
    """Create an alert."""
    alert_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    alert = {
        "id": alert_id,
        "type": type,
        "status": "active",
        "student_id": student_id,
        "student_name": _get_student_name(store, student_id),
        "class_id": None,
        "message": message,
        "details": details or {},
        "created_at": now,
        "acknowledged_at": None,
        "acknowledged_by": None,
    }
    store[_ALERTS][alert_id] = alert


# ============================================================================
# STUDENT OPERATIONS
# ============================================================================
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    """Create a new student."""
    # Validate email uniqueness
    if not _check_email_unique(store, data.email):
        raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate date of birth is in the past
    if data.date_of_birth >= date.today():
        raise HTTPException(status_code=422, detail="Date of birth must be in the past")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id or _next_student_id(store),
        **data.model_dump(exclude={"student_id"}),
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return record


def get_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    program: Optional[str] = None,
    enrollment_year: Optional[int] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List students with filtering, sorting, and pagination."""
    items = list(store[_STUDENTS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("student_id", "").lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Program filter
    if program:
        items = [i for i in items if i.get("program") == program]
    
    # Enrollment year filter
    if enrollment_year:
        items = [
            i for i in items
            if i.get("enrollment_date") and i["enrollment_date"].year == enrollment_year
        ]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": paginated,
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID."""
    return store[_STUDENTS].get(student_id)


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    """Update student information."""
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    # Validate email uniqueness if changed
    if data.email and data.email != record["email"]:
        if not _check_email_unique(store, data.email, exclude_id=student_id):
            raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Soft delete student by setting status to inactive."""
    record = store[_STUDENTS].get(student_id)
    if not record:
        return False
    
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


def bulk_import_students(
    store: dict[str, Any],
    file_content: bytes,
    filename: str,
    skip_duplicates: bool,
) -> dict:
    """Bulk import students from CSV or XLSX."""
    total_processed = 0
    successful = 0
    failed = 0
    errors = []
    
    try:
        content = file_content.decode("utf-8")
        reader = csv.DictReader(io.StringIO(content))
        
        for row_num, row in enumerate(reader, start=2):
            total_processed += 1
            try:
                # Map CSV columns to StudentCreate fields
                data = StudentCreate(
                    first_name=row.get("first_name", ""),
                    last_name=row.get("last_name", ""),
                    middle_name=row.get("middle_name"),
                    email=row.get("email", ""),
                    phone=row.get("phone"),
                    date_of_birth=date.fromisoformat(row.get("date_of_birth", "")),
                    address=row.get("address"),
                    city=row.get("city"),
                    state=row.get("state"),
                    zip_code=row.get("zip_code"),
                    program=row.get("program", ""),
                    enrollment_date=date.fromisoformat(row.get("enrollment_date", str(date.today()))),
                    status=row.get("status", "active"),
                )
                
                # Check for duplicate email
                if not _check_email_unique(store, data.email):
                    if skip_duplicates:
                        continue
                    else:
                        raise ValueError("Duplicate email")
                
                create_student(store, data)
                successful += 1
                
            except Exception as e:
                failed += 1
                errors.append({"row": row_num, "message": str(e)})
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {str(e)}")
    
    return {
        "total_processed": total_processed,
        "successful": successful,
        "failed": failed,
        "errors": errors,
    }


def export_students(
    store: dict[str, Any],
    format: str,
    status: Optional[str] = None,
    program: Optional[str] = None,
) -> tuple[bytes, str]:
    """Export students to CSV, XLSX, or PDF."""
    items = list(store[_STUDENTS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if program:
        items = [i for i in items if i.get("program") == program]
    
    if format == "csv":
        output = io.StringIO()
        if items:
            fieldnames = list(items[0].keys())
            writer = csv.DictWriter(output, fieldnames=fieldnames)
            writer.writeheader()
            for item in items:
                row = item.copy()
                # Convert datetime/date objects to strings
                for key, value in row.items():
                    if isinstance(value, (datetime, date)):
                        row[key] = value.isoformat()
                writer.writerow(row)
        
        content = output.getvalue().encode("utf-8")
        filename = f"students_export_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
        return content, filename
    
    elif format == "xlsx":
        # Simplified XLSX export (would use openpyxl in production)
        raise HTTPException(status_code=501, detail="XLSX export not implemented in this version")
    
    elif format == "pdf":
        # Simplified PDF export (would use reportlab in production)
        raise HTTPException(status_code=501, detail="PDF export not implemented in this version")
    
    raise HTTPException(status_code=400, detail="Invalid format")


# ============================================================================
# CLASS OPERATIONS
# ============================================================================
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    """Create a new class."""
    # Validate class_code uniqueness
    if not _check_class_code_unique(store, data.class_code):
        raise HTTPException(status_code=422, detail="Class code already exists")
    
    # Validate instructor exists
    if data.instructor_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Instructor not found")
    
    # Validate dates
    if data.end_date < data.start_date:
        raise HTTPException(status_code=422, detail="End date must be after start date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrolled_count": 0,
        "instructor_name": _get_instructor_name(store, data.instructor_id),
        "created_at": now,
        "updated_at": now,
    }
    store[_CLASSES][record_id] = record
    return record


def get_classes(
    store: dict[str, Any],
    search: Optional[str] = None,
    term: Optional[str] = None,
    instructor_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List classes with filtering and pagination."""
    items = list(store[_CLASSES].values())
    
    # Update enrolled_count for each class
    for item in items:
        item["enrolled_count"] = _compute_enrolled_count(store, item["id"])
        item["instructor_name"] = _get_instructor_name(store, item["instructor_id"])
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("class_code", "").lower()
            or search_lower in i.get("class_name", "").lower()
        ]
    
    # Term filter
    if term:
        items = [i for i in items if i.get("term") == term]
    
    # Instructor filter
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": paginated,
    }


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    """Get class by ID."""
    record = store[_CLASSES].get(class_id)
    if not record:
        return None
    
    record = record.copy()
    record["enrolled_count"] = _compute_enrolled_count(store, class_id)
    record["instructor_name"] = _get_instructor_name(store, record["instructor_id"])
    return record


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    """Update class information."""
    record = store[_CLASSES].get(class_id)
    if not record:
        return None
    
    # Validate instructor if changed
    if data.instructor_id and data.instructor_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Instructor not found")
    
    # Validate dates if changed
    start_date = data.start_date or record["start_date"]
    end_date = data.end_date or record["end_date"]
    if end_date < start_date:
        raise HTTPException(status_code=422, detail="End date must be after start date")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["enrolled_count"] = _compute_enrolled_count(store, class_id)
    record["instructor_name"] = _get_instructor_name(store, record["instructor_id"])
    return record


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    """Delete class and cascade delete enrollments and attendance."""
    if class_id not in store[_CLASSES]:
        return False
    
    # Delete class
    del store[_CLASSES][class_id]
    
    # Cascade delete enrollments
    enrollment_ids = [
        e_id for e_id, e in store[_ENROLLMENTS].items()
        if e["class_id"] == class_id
    ]
    for e_id in enrollment_ids:
        del store[_ENROLLMENTS][e_id]
    
    # Cascade delete attendance records
    attendance_ids = [
        a_id for a_id, a in store[_ATTENDANCE].items()
        if a["class_id"] == class_id
    ]
    for a_id in attendance_ids:
        del store[_ATTENDANCE][a_id]
    
    return True


def get_class_roster(store: dict[str, Any], class_id: str) -> Optional[dict]:
    """Get class roster with attendance statistics."""
    if class_id not in store[_CLASSES]:
        return None
    
    enrollments = [e for e in store[_ENROLLMENTS].values() if e["class_id"] == class_id]
    
    students = []
    for enrollment in enrollments:
        student_id = enrollment["student_id"]
        student = store[_STUDENTS].get(student_id)
        if student:
            students.append({
                "student_id": student_id,
                "student_name": f"{student['first_name']} {student['last_name']}",
                "enrollment_id": enrollment["id"],
                "enrollment_date": enrollment["enrollment_date"],
                "attendance_percentage": _compute_attendance_percentage(store, student_id, class_id),
            })
    
    return {
        "class_id": class_id,
        "students": students,
    }


# ============================================================================
# ENROLLMENT OPERATIONS
# ============================================================================
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    """Create a new enrollment."""
    # Validate student exists
    if data.student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate class exists
    if data.class_id not in store[_CLASSES]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check for duplicate enrollment
    if _check_enrollment_exists(store, data.student_id, data.class_id):
        raise HTTPException(status_code=422, detail="Student already enrolled in this class")
    
    # Check class capacity
    cls = store[_CLASSES][data.class_id]
    enrolled_count = _compute_enrolled_count(store, data.class_id)
    if enrolled_count >= cls["max_capacity"]:
        raise HTTPException(status_code=422, detail="Class is at maximum capacity")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[_ENROLLMENTS][record_id] = record
    return record


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    """Delete enrollment."""
    if enrollment_id not in store[_ENROLLMENTS]:
        return False
    
    del store[_ENROLLMENTS][enrollment_id]
    return True


# ============================================================================
# ATTENDANCE OPERATIONS
# ============================================================================
def record_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    """Record attendance for a student."""
    # Validate student exists
    if data.student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate class exists
    if data.class_id not in store[_CLASSES]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check enrollment exists
    if not _check_enrollment_exists(store, data.student_id, data.class_id):
        raise HTTPException(status_code=422, detail="Student not enrolled in this class")
    
    # Check for duplicate attendance
    if _check_attendance_exists(store, data.student_id, data.class_id, data.date):
        raise HTTPException(status_code=422, detail="Attendance already recorded for this date")
    
    # Validate date not in future
    if data.date > date.today():
        raise HTTPException(status_code=422, detail="Cannot record attendance for future date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "student_name": _get_student_name(store, data.student_id),
        "class_name": _get_class_name(store, data.class_id),
        "modified_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ATTENDANCE][record_id] = record
    
    # Check if alert should be created
    attendance_pct = _compute_attendance_percentage(store, data.student_id, data.class_id)
    if attendance_pct < 75.0:
        student = store[_STUDENTS].get(data.student_id)
        if student:
            _create_alert(
                store,
                "low_attendance",
                data.student_id,
                f"Student {student['first_name']} {student['last_name']} has {attendance_pct:.1f}% attendance",
                {"attendance_percentage": attendance_pct, "class_id": data.class_id}
            )
    
    return record


def bulk_record_attendance(store: dict[str, Any], data: AttendanceBulkCreateRequest) -> dict:
    """Bulk record attendance."""
    # Validate class exists
    if data.class_id not in store[_CLASSES]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    records = []
    for item in data.records:
        # Skip if duplicate
        if _check_attendance_exists(store, item.student_id, data.class_id, data.date):
            continue
        
        # Create attendance record
        try:
            record = record_attendance(
                store,
                AttendanceCreate(
                    student_id=item.student_id,
                    class_id=data.class_id,
                    date=data.date,
                    status=item.status,
                    notes=item.notes,
                )
            )
            records.append(record)
        except HTTPException:
            continue
    
    return {
        "recorded_count": len(records),
        "records": records,
    }


def get_attendance_records(
    store: dict[str, Any],
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """List attendance records with filtering."""
    items = list(store[_ATTENDANCE].values())
    
    # Update display names
    for item in items:
        item["student_name"] = _get_student_name(store, item["student_id"])
        item["class_name"] = _get_class_name(store, item["class_id"])
    
    # Filters
    if class_id:
        items = [i for i in items if i["class_id"] == class_id]
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    if date_from:
        items = [i for i in items if i["date"] >= date_from]
    if date_to:
        items = [i for i in items if i["date"] <= date_to]
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Sort by date descending
    items.sort(key=lambda i: i["date"], reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": paginated,
    }


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    """Get attendance record by ID."""
    record = store[_ATTENDANCE].get(record_id)
    if not record:
        return None
    
    record = record.copy()
    record["student_name"] = _get_student_name(store, record["student_id"])
    record["class_name"] = _get_class_name(store, record["class_id"])
    return record


def update_attendance(store: dict[str, Any], record_id: str, data: AttendanceUpdate) -> Optional[dict]:
    """Update attendance record."""
    record = store[_ATTENDANCE].get(record_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["modified_by"] = "system"
    record["student_name"] = _get_student_name(store, record["student_id"])
    record["class_name"] = _get_class_name(store, record["class_id"])
    return record


def delete_attendance(store: dict[str, Any], record_id: str) -> bool:
    """Delete attendance record."""
    if record_id not in store[_ATTENDANCE]:
        return False
    
    del store[_ATTENDANCE][record_id]
    return True


# ============================================================================
# ANALYTICS OPERATIONS
# ============================================================================
def get_dashboard_analytics(
    store: dict[str, Any],
    role: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> dict:
    """Get dashboard analytics."""
    students = list(store[_STUDENTS].values())
    classes = list(store[_CLASSES].values())
    attendance_records = list(store[_ATTENDANCE].values())
    
    # Apply date filter
    if date_from:
        attendance_records = [r for r in attendance_records if r["date"] >= date_from]
    if date_to:
        attendance_records = [r for r in attendance_records if r["date"] <= date_to]
    
    # Compute metrics
    total_students = len(students)
    active_students = sum(1 for s in students if s["status"] == "active")
    total_classes = len(classes)
    
    # Overall attendance rate
    if attendance_records:
        present_count = sum(1 for r in attendance_records if r["status"] in ["present", "late"])
        overall_attendance_rate = round((present_count / len(attendance_records)) * 100, 2)
    else:
        overall_attendance_rate = 0.0
    
    # At-risk count
    at_risk_count = 0
    for student in students:
        if student["status"] != "active":
            continue
        
        student_records = [r for r in attendance_records if r["student_id"] == student["id"]]
        if student_records:
            present = sum(1 for r in student_records if r["status"] in ["present", "late"])
            pct = (present / len(student_records)) * 100
            if pct < 75.0:
                at_risk_count += 1
    
    # Attendance by status
    attendance_by_status = {
        "present": sum(1 for r in attendance_records if r["status"] == "present"),
        "absent": sum(1 for r in attendance_records if r["status"] == "absent"),
        "late": sum(1 for r in attendance_records if r["status"] == "late"),
        "excused": sum(1 for r in attendance_records if r["status"] == "excused"),
        "sick": sum(1 for r in attendance_records if r["status"] == "sick"),
    }
    
    # Recent attendance trend (last 7 days)
    today = date.today()
    trend = []
    for i in range(7):
        day = today - timedelta(days=6-i)
        day_records = [r for r in attendance_records if r["date"] == day]
        if day_records:
            present = sum(1 for r in day_records if r["status"] in ["present", "late"])
            rate = round((present / len(day_records)) * 100, 2)
        else:
            rate = 0.0
        trend.append({"date": day, "rate": rate})
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_classes": total_classes,
        "overall_attendance_rate": overall_attendance_rate,
        "at_risk_count": at_risk_count,
        "attendance_by_status": attendance_by_status,
        "recent_attendance_trend": trend,
    }


def get_attendance_summary(
    store: dict[str, Any],
    group_by: str,
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    program: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> dict:
    """Get attendance summary aggregated by dimension."""
    attendance_records = list(store[_ATTENDANCE].values())
    
    # Apply filters
    if class_id:
        attendance_records = [r for r in attendance_records if r["class_id"] == class_id]
    if student_id:
        attendance_records = [r for r in attendance_records if r["student_id"] == student_id]
    if date_from:
        attendance_records = [r for r in attendance_records if r["date"] >= date_from]
    if date_to:
        attendance_records = [r for r in attendance_records if r["date"] <= date_to]
    
    # Group by dimension
    summary = []
    
    if group_by == "class":
        class_groups = {}
        for record in attendance_records:
            cid = record["class_id"]
            if cid not in class_groups:
                class_groups[cid] = []
            class_groups[cid].append(record)
        
        for cid, records in class_groups.items():
            cls = store[_CLASSES].get(cid)
            if not cls:
                continue
            
            total = len(records)
            present = sum(1 for r in records if r["status"] == "present")
            absent = sum(1 for r in records if r["status"] == "absent")
            late = sum(1 for r in records if r["status"] == "late")
            excused = sum(1 for r in records if r["status"] == "excused")
            sick = sum(1 for r in records if r["status"] == "sick")
            pct = round(((present + late) / total) * 100, 2) if total > 0 else 0.0
            
            summary.append({
                "id": cid,
                "name": cls["class_name"],
                "total_sessions": total,
                "present_count": present,
                "absent_count": absent,
                "late_count": late,
                "excused_count": excused,
                "sick_count": sick,
                "attendance_percentage": pct,
            })
    
    elif group_by == "student":
        student_groups = {}
        for record in attendance_records:
            sid = record["student_id"]
            if sid not in student_groups:
                student_groups[sid] = []
            student_groups[sid].append(record)
        
        for sid, records in student_groups.items():
            student = store[_STUDENTS].get(sid)
            if not student:
                continue
            
            # Apply program filter if specified
            if program and student.get("program") != program:
                continue
            
            total = len(records)
            present = sum(1 for r in records if r["status"] == "present")
            absent = sum(1 for r in records if r["status"] == "absent")
            late = sum(1 for r in records if r["status"] == "late")
            excused = sum(1 for r in records if r["status"] == "excused")
            sick = sum(1 for r in records if r["status"] == "sick")
            pct = round(((present + late) / total) * 100, 2) if total > 0 else 0.0
            
            summary.append({
                "id": sid,
                "name": f"{student['first_name']} {student['last_name']}",
                "total_sessions": total,
                "present_count": present,
                "absent_count": absent,
                "late_count": late,
                "excused_count": excused,
                "sick_count": sick,
                "attendance_percentage": pct,
            })
    
    elif group_by == "program":
        students = list(store[_STUDENTS].values())
        program_groups = {}
        
        for record in attendance_records:
            student = store[_STUDENTS].get(record["student_id"])
            if not student:
                continue
            
            prog = student.get("program", "Unknown")
            if prog not in program_groups:
                program_groups[prog] = []
            program_groups[prog].append(record)
        
        for prog, records in program_groups.items():
            total = len(records)
            present = sum(1 for r in records if r["status"] == "present")
            absent = sum(1 for r in records if r["status"] == "absent")
            late = sum(1 for r in records if r["status"] == "late")
            excused = sum(1 for r in records if r["status"] == "excused")
            sick = sum(1 for r in records if r["status"] == "sick")
            pct = round(((present + late) / total) * 100, 2) if total > 0 else 0.0
            
            summary.append({
                "id": prog,
                "name": prog,
                "total_sessions": total,
                "present_count": present,
                "absent_count": absent,
                "late_count": late,
                "excused_count": excused,
                "sick_count": sick,
                "attendance_percentage": pct,
            })
    
    elif group_by == "date":
        date_groups = {}
        for record in attendance_records:
            d = record["date"]
            if d not in date_groups:
                date_groups[d] = []
            date_groups[d].append(record)
        
        for d, records in sorted(date_groups.items()):
            total = len(records)
            present = sum(1 for r in records if r["status"] == "present")
            absent = sum(1 for r in records if r["status"] == "absent")
            late = sum(1 for r in records if r["status"] == "late")
            excused = sum(1 for r in records if r["status"] == "excused")
            sick = sum(1 for r in records if r["status"] == "sick")
            pct = round(((present + late) / total) * 100, 2) if total > 0 else 0.0
            
            summary.append({
                "id": d.isoformat(),
                "name": d.isoformat(),
                "total_sessions": total,
                "present_count": present,
                "absent_count": absent,
                "late_count": late,
                "excused_count": excused,
                "sick_count": sick,
                "attendance_percentage": pct,
            })
    
    return {"summary": summary}


def get_at_risk_students(
    store: dict[str, Any],
    threshold: float = 75.0,
    class_id: Optional[str] = None,
    program: Optional[str] = None,
    sort_by: str = "risk_score",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get at-risk students with attendance below threshold."""
    students = [s for s in store[_STUDENTS].values() if s["status"] == "active"]
    attendance_records = list(store[_ATTENDANCE].values())
    
    # Filter by program
    if program:
        students = [s for s in students if s.get("program") == program]
    
    at_risk = []
    for student in students:
        student_id = student["id"]
        
        # Get attendance records for this student
        student_records = [r for r in attendance_records if r["student_id"] == student_id]
        
        # Filter by class if specified
        if class_id:
            student_records = [r for r in student_records if r["class_id"] == class_id]
        
        if not student_records:
            continue
        
        # Calculate overall attendance percentage
        present = sum(1 for r in student_records if r["status"] in ["present", "late"])
        total = len(student_records)
        attendance_pct = round((present / total) * 100, 2)
        
        if attendance_pct < threshold:
            # Calculate risk score
            consecutive_absences = 0
            max_streak = 0
            for record in sorted(student_records, key=lambda r: r["date"]):
                if record["status"] == "absent":
                    consecutive_absences += 1
                    max_streak = max(max_streak, consecutive_absences)
                else:
                    consecutive_absences = 0
            
            risk_score = min(100.0, round(100 - attendance_pct + (max_streak * 5), 2))
            
            # Get class breakdown
            class_breakdown = []
            enrollments = [e for e in store[_ENROLLMENTS].values() if e["student_id"] == student_id]
            for enrollment in enrollments:
                cid = enrollment["class_id"]
                cls = store[_CLASSES].get(cid)
                if cls:
                    class_pct = _compute_attendance_percentage(store, student_id, cid)
                    class_breakdown.append({
                        "class_id": cid,
                        "class_name": cls["class_name"],
                        "attendance_percentage": class_pct,
                    })
            
            at_risk.append({
                "student_id": student_id,
                "student_name": f"{student['first_name']} {student['last_name']}",
                "program": student.get("program", ""),
                "attendance_percentage": attendance_pct,
                "risk_score": risk_score,
                "classes": class_breakdown,
            })
    
    # Sort
    reverse = True
    if sort_by == "attendance_percentage":
        at_risk.sort(key=lambda s: s["attendance_percentage"], reverse=False)
    elif sort_by == "last_name":
        at_risk.sort(key=lambda s: s["student_name"].split()[-1], reverse=False)
    else:  # risk_score
        at_risk.sort(key=lambda s: s["risk_score"], reverse=True)
    
    # Paginate
    total = len(at_risk)
    start = (page - 1) * page_size
    paginated = at_risk[start : start + page_size]
    
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": paginated,
    }


# ============================================================================
# REPORT OPERATIONS
# ============================================================================
def generate_report(store: dict[str, Any], data: ReportGenerateRequest) -> dict:
    """Generate custom report."""
    report_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    report = {
        "id": report_id,
        "report_type": data.report_type,
        "format": data.format,
        "status": "completed",  # Simplified - would be async in production
        "filters": data.filters.model_dump() if data.filters else {},
        "download_url": f"/api/v1/reports/{report_id}",
        "file_size": None,
        "error_message": None,
        "created_at": now,
        "completed_at": now,
    }
    
    # Generate simple report content
    if data.format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        
        if data.report_type == "student_roster":
            writer.writerow(["Student ID", "Name", "Email", "Program", "Status"])
            students = list(store[_STUDENTS].values())
            for student in students:
                writer.writerow([
                    student["student_id"],
                    f"{student['first_name']} {student['last_name']}",
                    student["email"],
                    student["program"],
                    student["status"],
                ])
        
        report["file_content"] = output.getvalue().encode("utf-8")
        report["file_size"] = len(report["file_content"])
        report["filename"] = f"{data.report_type}_{now.strftime('%Y%m%d_%H%M%S')}.csv"
    
    store[_REPORTS][report_id] = report
    
    return {
        "report_id": report_id,
        "status": report["status"],
        "estimated_completion_time": report["completed_at"],
    }


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    """Get report status and download."""
    return store[_REPORTS].get(report_id)


# ============================================================================
# SYNC OPERATIONS
# ============================================================================
def sync_students_from_sis(store: dict[str, Any], data: SyncStudentsRequest) -> dict:
    """Sync students from SIS."""
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    job = {
        "job_id": job_id,
        "sync_type": "students",
        "direction": "inbound",
        "status": "completed",  # Simplified - would be async in production
        "total_records": 0,
        "processed_records": 0,
        "failed_records": 0,
        "error_message": None,
        "created_at": now,
        "started_at": now,
        "completed_at": now,
    }
    
    store[_SYNC_JOBS][job_id] = job
    return job


def sync_attendance_to_sis(store: dict[str, Any], data: SyncAttendanceRequest) -> dict:
    """Sync attendance to SIS."""
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Count records to sync
    records = [
        r for r in store[_ATTENDANCE].values()
        if data.date_from <= r["date"] <= data.date_to
        and (not data.class_id or r["class_id"] == data.class_id)
    ]
    
    job = {
        "job_id": job_id,
        "sync_type": "attendance",
        "direction": "outbound",
        "status": "completed",  # Simplified - would be async in production
        "total_records": len(records),
        "processed_records": len(records),
        "failed_records": 0,
        "error_message": None,
        "created_at": now,
        "started_at": now,
        "completed_at": now,
    }
    
    store[_SYNC_JOBS][job_id] = job
    return job


def get_sync_job_status(store: dict[str, Any], job_id: str) -> Optional[dict]:
    """Get sync job status."""
    return store[_SYNC_JOBS].get(job_id)


# ============================================================================
# ALERT OPERATIONS
# ============================================================================
def get_alerts(
    store: dict[str, Any],
    type: Optional[str] = None,
    status: Optional[str] = None,
    student_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List alerts with filtering."""
    items = list(store[_ALERTS].values())
    
    # Filters
    if type:
        items = [i for i in items if i["type"] == type]
    if status:
        items = [i for i in items if i["status"] == status]
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i["created_at"], reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": paginated,
    }


def acknowledge_alert(store: dict[str, Any], alert_id: str) -> Optional[dict]:
    """Acknowledge an alert."""
    alert = store[_ALERTS].get(alert_id)
    if not alert:
        return None
    
    alert["status"] = "acknowledged"
    alert["acknowledged_at"] = datetime.utcnow()
    alert["acknowledged_by"] = "system"
    return alert


# ============================================================================
# SEED DATA
# ============================================================================
def seed_data() -> None:
    """Populate the store with sample data."""
    from src.database import get_store
    
    store = get_store()
    
    # Check if already seeded
    if store[_STUDENTS]:
        return
    
    today = date.today()
    
    # Create sample students
    students = [
        StudentCreate(
            first_name="Alice",
            last_name="Johnson",
            email="alice.johnson@university.edu",
            phone="555-0101",
            date_of_birth=date(2003, 5, 15),
            address="123 Main St",
            city="Springfield",
            state="IL",
            zip_code="62701",
            program="Computer Science",
            enrollment_date=date(2022, 9, 1),
            status="active",
        ),
        StudentCreate(
            first_name="Bob",
            last_name="Smith",
            email="bob.smith@university.edu",
            phone="555-0102",
            date_of_birth=date(2002, 8, 22),
            address="456 Oak Ave",
            city="Springfield",
            state="IL",
            zip_code="62702",
            program="Computer Science",
            enrollment_date=date(2021, 9, 1),
            status="active",
        ),
        StudentCreate(
            first_name="Carol",
            last_name="Williams",
            email="carol.williams@university.edu",
            phone="555-0103",
            date_of_birth=date(2003, 11, 8),
            address="789 Elm St",
            city="Springfield",
            state="IL",
            zip_code="62703",
            program="Mathematics",
            enrollment_date=date(2022, 9, 1),
            status="active",
        ),
        StudentCreate(
            first_name="David",
            last_name="Brown",
            email="david.brown@university.edu",
            phone="555-0104",
            date_of_birth=date(2001, 3, 30),
            address="321 Pine Rd",
            city="Springfield",
            state="IL",
            zip_code="62704",
            program="Engineering",
            enrollment_date=date(2020, 9, 1),
            status="active",
        ),
        StudentCreate(
            first_name="Dr. Emily",
            last_name="Davis",
            email="emily.davis@university.edu",
            phone="555-0201",
            date_of_birth=date(1980, 7, 12),
            address="100 Faculty Dr",
            city="Springfield",
            state="IL",
            zip_code="62705",
            program="Faculty",
            enrollment_date=date(2010, 8, 1),
            status="active",
        ),
    ]
    
    student_records = []
    for student_data in students:
        student = create_student(store, student_data)
        student_records.append(student)
    
    # Create sample classes
    instructor_id = student_records[4]["id"]  # Dr. Davis
    
    classes_data = [
        ClassCreate(
            class_code="CS101",
            class_name="Introduction to Programming",
            term="Fall 2024",
            instructor_id=instructor_id,
            schedule="Mon/Wed/Fri 9:00-10:00 AM",
            room="Tech Building 201",
            max_capacity=30,
            start_date=date(2024, 9, 1),
            end_date=date(2024, 12, 15),
        ),
        ClassCreate(
            class_code="CS201",
            class_name="Data Structures",
            term="Fall 2024",
            instructor_id=instructor_id,
            schedule="Tue/Thu 2:00-3:30 PM",
            room="Tech Building 305",
            max_capacity=25,
            start_date=date(2024, 9, 1),
            end_date=date(2024, 12, 15),
        ),
        ClassCreate(
            class_code="MATH301",
            class_name="Linear Algebra",
            term="Fall 2024",
            instructor_id=instructor_id,
            schedule="Mon/Wed 11:00 AM-12:30 PM",
            room="Math Building 102",
            max_capacity=35,
            start_date=date(2024, 9, 1),
            end_date=date(2024, 12, 15),
        ),
    ]
    
    class_records = []
    for class_data in classes_data:
        cls = create_class(store, class_data)
        class_records.append(cls)
    
    # Enroll students in classes
    enrollments_data = [
        (student_records[0]["id"], class_records[0]["id"]),
        (student_records[0]["id"], class_records[1]["id"]),
        (student_records[1]["id"], class_records[0]["id"]),
        (student_records[1]["id"], class_records[1]["id"]),
        (student_records[2]["id"], class_records[2]["id"]),
        (student_records[3]["id"], class_records[1]["id"]),
    ]
    
    for student_id, class_id in enrollments_data:
        create_enrollment(
            store,
            EnrollmentCreate(
                student_id=student_id,
                class_id=class_id,
                enrollment_date=date(2024, 9, 1),
            )
        )
    
    # Create sample attendance records (last 14 days)
    for i in range(14):
        attendance_date = today - timedelta(days=13-i)
        
        # Record attendance for enrolled students
        for student_id, class_id in enrollments_data:
            # Vary attendance to create realistic data
            import random
            random.seed(f"{student_id}{class_id}{i}")
            
            # 85% chance of present, 5% late, 10% absent
            rand = random.random()
            if rand < 0.85:
                status = "present"
            elif rand < 0.90:
                status = "late"
            else:
                status = "absent"
            
            try:
                record_attendance(
                    store,
                    AttendanceCreate(
                        student_id=student_id,
                        class_id=class_id,
                        date=attendance_date,
                        status=status,
                    )
                )
            except:
                pass  # Skip if already exists or validation fails