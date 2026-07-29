"""In-memory store and CRUD operations for Student Attendance Tracker."""

import uuid
from datetime import date, datetime, timedelta
from typing import Any

from src.schemas import (
    AttendanceStatus,
    Student,
    StudentCreate,
    StudentUpdate,
    Attendance,
    AttendanceCreate,
)


# In-memory storage
_store: dict[str, dict[str, Any]] = {
    "students": {},      # id -> Student dict
    "attendance": {},    # id -> Attendance dict
}


# ============ Student CRUD ============

def get_all_students(active_only: bool = True) -> list[Student]:
    """Get all students, optionally filtering by active status."""
    students = []
    for student_data in _store["students"].values():
        if active_only and not student_data["is_active"]:
            continue
        students.append(Student(**student_data))
    # Sort by last name, then first name
    students.sort(key=lambda s: (s.last_name.lower(), s.first_name.lower()))
    return students


def get_student_by_id(student_uuid: str) -> Student | None:
    """Get a student by internal UUID."""
    student_data = _store["students"].get(student_uuid)
    if student_data:
        return Student(**student_data)
    return None


def get_student_by_student_id(student_id: str) -> Student | None:
    """Get a student by their business student_id."""
    for student_data in _store["students"].values():
        if student_data["student_id"] == student_id:
            return Student(**student_data)
    return None


def create_student(data: StudentCreate) -> Student:
    """Create a new student."""
    now = datetime.utcnow()
    student_uuid = str(uuid.uuid4())
    student_data = {
        "id": student_uuid,
        "student_id": data.student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "enrollment_date": date.today(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][student_uuid] = student_data
    return Student(**student_data)


def update_student(student_uuid: str, data: StudentUpdate) -> Student | None:
    """Update an existing student."""
    student_data = _store["students"].get(student_uuid)
    if not student_data:
        return None
    
    if data.first_name is not None:
        student_data["first_name"] = data.first_name
    if data.last_name is not None:
        student_data["last_name"] = data.last_name
    if data.email is not None:
        student_data["email"] = data.email if data.email else None
    
    student_data["updated_at"] = datetime.utcnow()
    _store["students"][student_uuid] = student_data
    return Student(**student_data)


def delete_student(student_uuid: str) -> bool:
    """Soft delete a student (mark as inactive)."""
    student_data = _store["students"].get(student_uuid)
    if not student_data:
        return False
    
    student_data["is_active"] = False
    student_data["updated_at"] = datetime.utcnow()
    _store["students"][student_uuid] = student_data
    return True


# ============ Attendance CRUD ============

def get_attendance_by_date(attendance_date: date) -> list[Attendance]:
    """Get all attendance records for a specific date."""
    records = []
    for att_data in _store["attendance"].values():
        if att_data["date"] == attendance_date:
            records.append(Attendance(**att_data))
    return records


def get_attendance_by_student(
    student_uuid: str,
    start_date: date | None = None,
    end_date: date | None = None
) -> list[Attendance]:
    """Get attendance history for a student within optional date range."""
    records = []
    for att_data in _store["attendance"].values():
        if att_data["student_id"] != student_uuid:
            continue
        if start_date and att_data["date"] < start_date:
            continue
        if end_date and att_data["date"] > end_date:
            continue
        records.append(Attendance(**att_data))
    # Sort by date descending
    records.sort(key=lambda a: a.date, reverse=True)
    return records


def get_attendance_record(student_uuid: str, attendance_date: date) -> Attendance | None:
    """Get a specific attendance record for a student on a date."""
    for att_data in _store["attendance"].values():
        if att_data["student_id"] == student_uuid and att_data["date"] == attendance_date:
            return Attendance(**att_data)
    return None


def create_or_update_attendance(data: AttendanceCreate) -> Attendance:
    """Create or update an attendance record (upsert)."""
    now = datetime.utcnow()
    
    # Check if record exists for this student and date
    existing_id = None
    for att_id, att_data in _store["attendance"].items():
        if att_data["student_id"] == data.student_id and att_data["date"] == data.date:
            existing_id = att_id
            break
    
    if existing_id:
        # Update existing
        att_data = _store["attendance"][existing_id]
        att_data["status"] = data.status
        att_data["updated_at"] = now
        return Attendance(**att_data)
    else:
        # Create new
        att_uuid = str(uuid.uuid4())
        att_data = {
            "id": att_uuid,
            "student_id": data.student_id,
            "date": data.date,
            "status": data.status,
            "created_at": now,
            "updated_at": now,
        }
        _store["attendance"][att_uuid] = att_data
        return Attendance(**att_data)


def bulk_update_attendance(attendance_date: date, records: list[dict]) -> list[Attendance]:
    """Bulk update attendance records for a date."""
    results = []
    for record in records:
        data = AttendanceCreate(
            student_id=record["student_id"],
            date=attendance_date,
            status=record["status"]
        )
        results.append(create_or_update_attendance(data))
    return results


def can_edit_attendance(attendance_date: date) -> bool:
    """Check if attendance can be edited for a given date."""
    today = date.today()
    # Cannot mark future dates
    if attendance_date > today:
        return False
    # Can edit current date and past 7 days
    seven_days_ago = today - timedelta(days=7)
    return attendance_date >= seven_days_ago


# ============ Seed Data ============

def _seed() -> None:
    """Seed initial data (idempotent)."""
    if _store["students"]:
        return  # Already seeded
    
    # Create some sample students
    sample_students = [
        {"student_id": "STU001", "first_name": "Alice", "last_name": "Anderson", "email": "alice@school.edu"},
        {"student_id": "STU002", "first_name": "Bob", "last_name": "Brown", "email": "bob@school.edu"},
        {"student_id": "STU003", "first_name": "Charlie", "last_name": "Chen", "email": None},
        {"student_id": "STU004", "first_name": "Diana", "last_name": "Davis", "email": "diana@school.edu"},
        {"student_id": "STU005", "first_name": "Edward", "last_name": "Evans", "email": "edward@school.edu"},
    ]
    
    for student in sample_students:
        create_student(StudentCreate(**student))
    
    # Create some sample attendance for today and yesterday
    today = date.today()
    yesterday = today - timedelta(days=1)
    
    students = get_all_students()
    statuses = [AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.LATE, 
                AttendanceStatus.ABSENT, AttendanceStatus.PRESENT]
    
    for i, student in enumerate(students[:5]):
        # Yesterday's attendance
        create_or_update_attendance(AttendanceCreate(
            student_id=student.id,
            date=yesterday,
            status=statuses[i]
        ))


# Run seed on module import
_seed()
