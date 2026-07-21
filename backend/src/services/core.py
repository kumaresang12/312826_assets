"""In-memory storage and core business logic for the attendance tracking application."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceStatus,
    AttendanceRecord,
    AttendanceSummary,
    StudentWithAttendance,
    DailyTrend,
    AtRiskStudent,
)

# ----- In-Memory Storage -----
_store: dict = {
    "teachers": {},
    "classes": {},
    "students": {},
    "attendance": {},
}


def _now() -> datetime:
    """Return current UTC datetime."""
    return datetime.utcnow()


def _uuid() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


# ----- Teacher Operations -----
def get_teacher(teacher_id: str) -> Optional[dict]:
    """Get teacher by ID."""
    return _store["teachers"].get(teacher_id)


def get_teacher_by_email(email: str) -> Optional[dict]:
    """Get teacher by email."""
    for teacher in _store["teachers"].values():
        if teacher["email"].lower() == email.lower():
            return teacher
    return None


def create_teacher(email: str, password_hash: str, first_name: str, last_name: str, timezone: str = "UTC") -> dict:
    """Create a new teacher."""
    teacher_id = _uuid()
    now = _now()
    teacher = {
        "id": teacher_id,
        "email": email.lower(),
        "password_hash": password_hash,
        "first_name": first_name,
        "last_name": last_name,
        "timezone": timezone,
        "created_at": now,
        "updated_at": now,
    }
    _store["teachers"][teacher_id] = teacher
    return teacher


# ----- Class Operations -----
def get_classes_for_teacher(teacher_id: str, include_archived: bool = False) -> list[dict]:
    """Get all classes for a teacher."""
    classes = []
    for cls in _store["classes"].values():
        if cls["teacher_id"] == teacher_id:
            if include_archived or not cls["is_archived"]:
                classes.append(cls)
    return sorted(classes, key=lambda x: x["name"])


def get_class(class_id: str) -> Optional[dict]:
    """Get class by ID."""
    return _store["classes"].get(class_id)


def create_class(teacher_id: str, name: str, subject: Optional[str] = None, schedule: Optional[str] = None) -> dict:
    """Create a new class."""
    class_id = _uuid()
    now = _now()
    cls = {
        "id": class_id,
        "teacher_id": teacher_id,
        "name": name,
        "subject": subject,
        "schedule": schedule,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    _store["classes"][class_id] = cls
    return cls


def update_class(class_id: str, name: Optional[str] = None, subject: Optional[str] = None, schedule: Optional[str] = None) -> Optional[dict]:
    """Update a class."""
    cls = _store["classes"].get(class_id)
    if not cls:
        return None
    if name is not None:
        cls["name"] = name
    if subject is not None:
        cls["subject"] = subject
    if schedule is not None:
        cls["schedule"] = schedule
    cls["updated_at"] = _now()
    return cls


def archive_class(class_id: str) -> Optional[dict]:
    """Archive (soft delete) a class."""
    cls = _store["classes"].get(class_id)
    if not cls:
        return None
    cls["is_archived"] = True
    cls["updated_at"] = _now()
    return cls


def get_student_count(class_id: str) -> int:
    """Get count of active students in a class."""
    count = 0
    for student in _store["students"].values():
        if student["class_id"] == class_id and student["is_active"]:
            count += 1
    return count


# ----- Student Operations -----
def get_students_for_class(class_id: str, include_inactive: bool = False) -> list[dict]:
    """Get all students for a class, sorted by last name, first name."""
    students = []
    for student in _store["students"].values():
        if student["class_id"] == class_id:
            if include_inactive or student["is_active"]:
                students.append(student)
    return sorted(students, key=lambda x: (x["last_name"].lower(), x["first_name"].lower()))


def get_student(student_id: str) -> Optional[dict]:
    """Get student by ID."""
    return _store["students"].get(student_id)


def create_student(class_id: str, first_name: str, last_name: str, student_id: Optional[str] = None) -> dict:
    """Create a new student."""
    sid = _uuid()
    now = _now()
    student = {
        "id": sid,
        "class_id": class_id,
        "first_name": first_name,
        "last_name": last_name,
        "student_id": student_id,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][sid] = student
    return student


def update_student(student_id: str, first_name: Optional[str] = None, last_name: Optional[str] = None, ext_student_id: Optional[str] = None) -> Optional[dict]:
    """Update a student."""
    student = _store["students"].get(student_id)
    if not student:
        return None
    if first_name is not None:
        student["first_name"] = first_name
    if last_name is not None:
        student["last_name"] = last_name
    if ext_student_id is not None:
        student["student_id"] = ext_student_id
    student["updated_at"] = _now()
    return student


def delete_student(student_id: str) -> Optional[dict]:
    """Soft delete a student."""
    student = _store["students"].get(student_id)
    if not student:
        return None
    student["is_active"] = False
    student["updated_at"] = _now()
    return student


def bulk_create_students(class_id: str, students_data: list[dict]) -> tuple[int, list[str], list[str]]:
    """Bulk create students from CSV data. Returns (imported_count, errors, warnings)."""
    imported = 0
    errors = []
    warnings = []
    
    existing_ids = set()
    for student in _store["students"].values():
        if student["class_id"] == class_id and student["student_id"]:
            existing_ids.add(student["student_id"])
    
    seen_ids = set()
    
    for i, data in enumerate(students_data, 1):
        first_name = data.get("first_name", "").strip()
        last_name = data.get("last_name", "").strip()
        ext_id = data.get("student_id", "").strip() if data.get("student_id") else None
        
        if not first_name:
            errors.append(f"Row {i}: Missing first_name")
            continue
        if not last_name:
            errors.append(f"Row {i}: Missing last_name")
            continue
        
        if ext_id:
            if ext_id in existing_ids:
                warnings.append(f"Row {i}: Duplicate student_id '{ext_id}' already exists in class")
            elif ext_id in seen_ids:
                warnings.append(f"Row {i}: Duplicate student_id '{ext_id}' in CSV")
            seen_ids.add(ext_id)
        
        create_student(class_id, first_name, last_name, ext_id)
        imported += 1
    
    return imported, errors, warnings


# ----- Attendance Operations -----
def _attendance_key(student_id: str, class_id: str, att_date: date) -> str:
    """Generate unique key for attendance record."""
    return f"{student_id}:{class_id}:{att_date.isoformat()}"


def get_attendance_record(student_id: str, class_id: str, att_date: date) -> Optional[dict]:
    """Get attendance record for student on a specific date."""
    key = _attendance_key(student_id, class_id, att_date)
    return _store["attendance"].get(key)


def mark_attendance(
    student_id: str, 
    class_id: str, 
    att_date: date, 
    status: AttendanceStatus, 
    marked_by: str,
    notes: Optional[str] = None
) -> dict:
    """Mark or update attendance for a student."""
    key = _attendance_key(student_id, class_id, att_date)
    now = _now()
    
    existing = _store["attendance"].get(key)
    if existing:
        existing["status"] = status
        existing["notes"] = notes
        existing["updated_at"] = now
        return existing
    
    record = {
        "id": _uuid(),
        "student_id": student_id,
        "class_id": class_id,
        "date": att_date,
        "status": status,
        "notes": notes,
        "marked_by": marked_by,
        "created_at": now,
        "updated_at": now,
    }
    _store["attendance"][key] = record
    return record


def get_attendance_for_date(class_id: str, att_date: date) -> list[StudentWithAttendance]:
    """Get all students with their attendance status for a specific date."""
    students = get_students_for_class(class_id)
    result = []
    
    for student in students:
        record = get_attendance_record(student["id"], class_id, att_date)
        
        result.append(StudentWithAttendance(
            id=student["id"],
            class_id=student["class_id"],
            first_name=student["first_name"],
            last_name=student["last_name"],
            student_id=student.get("student_id"),
            is_active=student["is_active"],
            created_at=student["created_at"],
            updated_at=student["updated_at"],
            attendance_status=AttendanceStatus(record["status"]) if record else None,
            attendance_notes=record.get("notes") if record else None,
        ))
    
    return result


def calculate_attendance_summary(students: list[StudentWithAttendance]) -> AttendanceSummary:
    """Calculate attendance summary from student list."""
    total = len(students)
    present = sum(1 for s in students if s.attendance_status == AttendanceStatus.PRESENT)
    absent = sum(1 for s in students if s.attendance_status == AttendanceStatus.ABSENT)
    late = sum(1 for s in students if s.attendance_status == AttendanceStatus.LATE)
    excused = sum(1 for s in students if s.attendance_status == AttendanceStatus.EXCUSED)
    unmarked = sum(1 for s in students if s.attendance_status is None)
    
    # Attendance rate = (Present + Late) / Total
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0.0
    
    return AttendanceSummary(
        total=total,
        present=present,
        absent=absent,
        late=late,
        excused=excused,
        unmarked=unmarked,
        attendance_rate=round(attendance_rate, 1),
    )


def get_student_attendance_history(student_id: str, start_date: date, end_date: date) -> list[dict]:
    """Get attendance history for a student within date range."""
    student = get_student(student_id)
    if not student:
        return []
    
    class_id = student["class_id"]
    records = []
    
    for key, record in _store["attendance"].items():
        if record["student_id"] == student_id and record["class_id"] == class_id:
            if start_date <= record["date"] <= end_date:
                records.append({
                    "date": record["date"],
                    "status": record["status"],
                    "notes": record.get("notes"),
                })
    
    return sorted(records, key=lambda x: x["date"], reverse=True)


def calculate_student_attendance_stats(student_id: str, start_date: date, end_date: date) -> dict:
    """Calculate attendance statistics for a student."""
    history = get_student_attendance_history(student_id, start_date, end_date)
    
    total = len(history)
    present = sum(1 for r in history if r["status"] == AttendanceStatus.PRESENT)
    absent = sum(1 for r in history if r["status"] == AttendanceStatus.ABSENT)
    late = sum(1 for r in history if r["status"] == AttendanceStatus.LATE)
    excused = sum(1 for r in history if r["status"] == AttendanceStatus.EXCUSED)
    
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0.0
    
    return {
        "total_days": total,
        "present_days": present,
        "absent_days": absent,
        "late_days": late,
        "excused_days": excused,
        "attendance_rate": round(attendance_rate, 1),
    }


# ----- Reporting Operations -----
def get_daily_trends(class_id: str, start_date: date, end_date: date) -> list[DailyTrend]:
    """Get daily attendance trends for a class."""
    trends = []
    current = start_date
    
    while current <= end_date:
        students = get_attendance_for_date(class_id, current)
        summary = calculate_attendance_summary(students)
        
        # Only include days with at least one marked attendance
        if summary.total > 0 and summary.unmarked < summary.total:
            trends.append(DailyTrend(
                date=current,
                attendance_rate=summary.attendance_rate,
                present=summary.present,
                absent=summary.absent,
                late=summary.late,
                excused=summary.excused,
                total=summary.total,
            ))
        
        current += timedelta(days=1)
    
    return trends


def get_at_risk_students(class_id: str, threshold: float, days: int = 30) -> list[AtRiskStudent]:
    """Get students with attendance below threshold."""
    end_date = date.today()
    start_date = end_date - timedelta(days=days)
    
    students = get_students_for_class(class_id)
    at_risk = []
    
    for student in students:
        stats = calculate_student_attendance_stats(student["id"], start_date, end_date)
        
        if stats["total_days"] > 0 and stats["attendance_rate"] < threshold:
            at_risk.append(AtRiskStudent(
                id=student["id"],
                first_name=student["first_name"],
                last_name=student["last_name"],
                student_id=student.get("student_id"),
                attendance_rate=stats["attendance_rate"],
                absent_days=stats["absent_days"],
                total_days=stats["total_days"],
            ))
    
    return sorted(at_risk, key=lambda x: x.attendance_rate)


# ----- Seed Data -----
def _seed():
    """Seed the database with sample data for development."""
    if _store["teachers"]:
        return  # Already seeded
    
    # Create demo teacher
    teacher = create_teacher(
        email="demo@school.edu",
        password_hash="demo123",  # In real app, this would be hashed
        first_name="Sarah",
        last_name="Johnson",
    )
    teacher_id = teacher["id"]
    
    # Create sample classes
    classes_data = [
        {"name": "Math 101", "subject": "Mathematics", "schedule": "MWF 9:00 AM"},
        {"name": "English 202", "subject": "English Literature", "schedule": "TTh 10:30 AM"},
        {"name": "Science 101", "subject": "General Science", "schedule": "MWF 11:00 AM"},
    ]
    
    class_ids = []
    for cls_data in classes_data:
        cls = create_class(teacher_id, **cls_data)
        class_ids.append(cls["id"])
    
    # Sample student names
    student_names = [
        ("Alice", "Anderson"), ("Bob", "Brown"), ("Charlie", "Clark"),
        ("Diana", "Davis"), ("Ethan", "Edwards"), ("Fiona", "Fisher"),
        ("George", "Garcia"), ("Hannah", "Harris"), ("Ivan", "Ingram"),
        ("Julia", "Jackson"), ("Kevin", "King"), ("Laura", "Lee"),
        ("Michael", "Miller"), ("Nancy", "Nelson"), ("Oscar", "Ortiz"),
        ("Patricia", "Parker"), ("Quinn", "Quinn"), ("Rachel", "Roberts"),
        ("Samuel", "Smith"), ("Tina", "Taylor"), ("Ulysses", "Underwood"),
        ("Victoria", "Vargas"), ("William", "Wilson"), ("Xena", "Xavier"),
        ("Yolanda", "Young"), ("Zachary", "Zimmerman"),
    ]
    
    # Add students to classes
    for i, class_id in enumerate(class_ids):
        # Each class gets a subset of students
        start_idx = i * 8
        end_idx = start_idx + 20 + (i * 2)  # Varying class sizes
        
        for j, (first, last) in enumerate(student_names[start_idx % len(student_names):end_idx % len(student_names) + 10]):
            create_student(class_id, first, last, f"STU{i+1}{j+1:03d}")
    
    # Add some historical attendance data
    today = date.today()
    
    for class_id in class_ids:
        students = get_students_for_class(class_id)
        
        # Add attendance for past 14 days
        for days_ago in range(14):
            att_date = today - timedelta(days=days_ago)
            
            # Skip weekends
            if att_date.weekday() >= 5:
                continue
            
            for student in students:
                # Generate somewhat realistic attendance patterns
                import random
                random.seed(hash(f"{student['id']}{att_date}"))
                
                rand = random.random()
                if rand < 0.85:
                    status = AttendanceStatus.PRESENT
                elif rand < 0.92:
                    status = AttendanceStatus.LATE
                elif rand < 0.97:
                    status = AttendanceStatus.EXCUSED
                else:
                    status = AttendanceStatus.ABSENT
                
                notes = None
                if status == AttendanceStatus.LATE:
                    notes = random.choice(["Bus delay", "Traffic", "Overslept", None])
                elif status == AttendanceStatus.EXCUSED:
                    notes = random.choice(["Doctor appointment", "Family emergency", "School event"])
                
                mark_attendance(
                    student["id"],
                    class_id,
                    att_date,
                    status,
                    teacher_id,
                    notes,
                )


# Seed on module load
_seed()
