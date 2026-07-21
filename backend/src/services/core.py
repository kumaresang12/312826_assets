"""Core service with in-memory storage and CRUD operations."""

import uuid
from datetime import date, datetime, timedelta
from typing import Dict, List, Optional, Any

from src.schemas import (
    AttendanceStatus,
    StudentStatus,
    UserRole,
)


# ============ In-Memory Store ============

_store: Dict[str, Dict[str, Any]] = {
    "users": {},
    "students": {},
    "classes": {},
    "enrollments": {},
    "attendance": {},
}


def _now() -> datetime:
    return datetime.utcnow()


def _generate_id() -> str:
    return str(uuid.uuid4())


# ============ User CRUD ============

def get_users() -> List[Dict[str, Any]]:
    return list(_store["users"].values())


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    return _store["users"].get(user_id)


def create_user(data: Dict[str, Any]) -> Dict[str, Any]:
    user_id = _generate_id()
    now = _now()
    user = {
        "id": user_id,
        **data,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    return user


def update_user(user_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if user_id not in _store["users"]:
        return None
    user = _store["users"][user_id]
    for key, value in data.items():
        if value is not None:
            user[key] = value
    user["updated_at"] = _now()
    return user


def delete_user(user_id: str) -> bool:
    if user_id in _store["users"]:
        del _store["users"][user_id]
        return True
    return False


# ============ Student CRUD ============

def get_students(
    search: Optional[str] = None,
    status: Optional[str] = None,
    grade: Optional[str] = None,
    class_id: Optional[str] = None,
) -> List[Dict[str, Any]]:
    students = list(_store["students"].values())
    
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s["first_name"].lower()
            or search_lower in s["last_name"].lower()
            or search_lower in s["student_id"].lower()
            or search_lower in s["email"].lower()
        ]
    
    if status:
        students = [s for s in students if s["status"] == status]
    
    if grade:
        students = [s for s in students if s.get("grade") == grade]
    
    if class_id:
        enrolled_student_ids = {
            e["student_id"] for e in _store["enrollments"].values()
            if e["class_id"] == class_id and e["status"] == "ACTIVE"
        }
        students = [s for s in students if s["id"] in enrolled_student_ids]
    
    return students


def get_student_by_id(student_id: str) -> Optional[Dict[str, Any]]:
    return _store["students"].get(student_id)


def create_student(data: Dict[str, Any]) -> Dict[str, Any]:
    student_id = _generate_id()
    now = _now()
    
    # Convert date objects to ISO strings for storage
    student_data = {**data}
    if isinstance(student_data.get("enrollment_date"), date):
        student_data["enrollment_date"] = student_data["enrollment_date"].isoformat()
    if isinstance(student_data.get("date_of_birth"), date):
        student_data["date_of_birth"] = student_data["date_of_birth"].isoformat()
    
    student = {
        "id": student_id,
        **student_data,
        "user_id": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][student_id] = student
    return student


def update_student(student_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if student_id not in _store["students"]:
        return None
    student = _store["students"][student_id]
    for key, value in data.items():
        if value is not None:
            # Convert date objects to ISO strings
            if isinstance(value, date):
                value = value.isoformat()
            student[key] = value
    student["updated_at"] = _now()
    return student


def delete_student(student_id: str) -> bool:
    if student_id in _store["students"]:
        # Soft delete - change status
        _store["students"][student_id]["status"] = StudentStatus.INACTIVE.value
        _store["students"][student_id]["updated_at"] = _now()
        return True
    return False


# ============ Class CRUD ============

def get_classes(
    search: Optional[str] = None,
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
) -> List[Dict[str, Any]]:
    classes = list(_store["classes"].values())
    
    if search:
        search_lower = search.lower()
        classes = [
            c for c in classes
            if search_lower in c["name"].lower()
            or search_lower in c["class_code"].lower()
            or (c.get("subject") and search_lower in c["subject"].lower())
        ]
    
    if teacher_id:
        classes = [c for c in classes if c.get("teacher_id") == teacher_id]
    
    if is_active is not None:
        classes = [c for c in classes if c.get("is_active", True) == is_active]
    
    # Add enrolled count
    for cls in classes:
        cls["enrolled_count"] = sum(
            1 for e in _store["enrollments"].values()
            if e["class_id"] == cls["id"] and e["status"] == "ACTIVE"
        )
    
    return classes


def get_class_by_id(class_id: str) -> Optional[Dict[str, Any]]:
    cls = _store["classes"].get(class_id)
    if cls:
        cls["enrolled_count"] = sum(
            1 for e in _store["enrollments"].values()
            if e["class_id"] == cls["id"] and e["status"] == "ACTIVE"
        )
    return cls


def create_class(data: Dict[str, Any]) -> Dict[str, Any]:
    class_id = _generate_id()
    now = _now()
    
    # Handle schedule serialization
    class_data = {**data}
    if class_data.get("schedule") and hasattr(class_data["schedule"], "model_dump"):
        class_data["schedule"] = class_data["schedule"].model_dump()
    
    cls = {
        "id": class_id,
        **class_data,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
        "enrolled_count": 0,
    }
    _store["classes"][class_id] = cls
    return cls


def update_class(class_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if class_id not in _store["classes"]:
        return None
    cls = _store["classes"][class_id]
    for key, value in data.items():
        if value is not None:
            if hasattr(value, "model_dump"):
                value = value.model_dump()
            cls[key] = value
    cls["updated_at"] = _now()
    return cls


def delete_class(class_id: str) -> bool:
    if class_id in _store["classes"]:
        _store["classes"][class_id]["is_active"] = False
        _store["classes"][class_id]["updated_at"] = _now()
        return True
    return False


# ============ Enrollment CRUD ============

def get_enrollments_for_class(class_id: str) -> List[Dict[str, Any]]:
    enrollments = [
        e for e in _store["enrollments"].values()
        if e["class_id"] == class_id and e["status"] == "ACTIVE"
    ]
    # Include student info
    for enrollment in enrollments:
        student = _store["students"].get(enrollment["student_id"])
        if student:
            enrollment["student"] = student
    return enrollments


def get_enrollments_for_student(student_id: str) -> List[Dict[str, Any]]:
    enrollments = [
        e for e in _store["enrollments"].values()
        if e["student_id"] == student_id and e["status"] == "ACTIVE"
    ]
    for enrollment in enrollments:
        cls = _store["classes"].get(enrollment["class_id"])
        if cls:
            enrollment["class_info"] = cls
    return enrollments


def enroll_student(student_id: str, class_id: str) -> Optional[Dict[str, Any]]:
    # Check if already enrolled
    for e in _store["enrollments"].values():
        if e["student_id"] == student_id and e["class_id"] == class_id and e["status"] == "ACTIVE":
            return e  # Already enrolled
    
    enrollment_id = _generate_id()
    enrollment = {
        "id": enrollment_id,
        "student_id": student_id,
        "class_id": class_id,
        "enrolled_at": _now(),
        "status": "ACTIVE",
    }
    _store["enrollments"][enrollment_id] = enrollment
    return enrollment


def unenroll_student(student_id: str, class_id: str) -> bool:
    for e_id, e in _store["enrollments"].items():
        if e["student_id"] == student_id and e["class_id"] == class_id and e["status"] == "ACTIVE":
            _store["enrollments"][e_id]["status"] = "INACTIVE"
            return True
    return False


# ============ Attendance CRUD ============

def get_attendance_records(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[str] = None,
) -> List[Dict[str, Any]]:
    records = list(_store["attendance"].values())
    
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    
    if student_id:
        records = [r for r in records if r["student_id"] == student_id]
    
    if date_from:
        date_from_str = date_from.isoformat() if isinstance(date_from, date) else date_from
        records = [r for r in records if r["date"] >= date_from_str]
    
    if date_to:
        date_to_str = date_to.isoformat() if isinstance(date_to, date) else date_to
        records = [r for r in records if r["date"] <= date_to_str]
    
    if status:
        records = [r for r in records if r["status"] == status]
    
    return records


def get_attendance_by_id(attendance_id: str) -> Optional[Dict[str, Any]]:
    return _store["attendance"].get(attendance_id)


def get_attendance_for_class_date(class_id: str, attendance_date: date) -> List[Dict[str, Any]]:
    date_str = attendance_date.isoformat() if isinstance(attendance_date, date) else attendance_date
    records = [
        r for r in _store["attendance"].values()
        if r["class_id"] == class_id and r["date"] == date_str
    ]
    
    # Add student info
    for record in records:
        student = _store["students"].get(record["student_id"])
        if student:
            record["student_name"] = f"{student['first_name']} {student['last_name']}"
            record["student_code"] = student["student_id"]
    
    return records


def create_or_update_attendance(
    student_id: str,
    class_id: str,
    attendance_date: date,
    status: str,
    marked_by: str,
    arrival_time: Optional[str] = None,
    notes: Optional[str] = None,
) -> Dict[str, Any]:
    date_str = attendance_date.isoformat() if isinstance(attendance_date, date) else attendance_date
    now = _now()
    
    # Check for existing record
    existing = None
    for att_id, att in _store["attendance"].items():
        if att["student_id"] == student_id and att["class_id"] == class_id and att["date"] == date_str:
            existing = att_id
            break
    
    if existing:
        # Update existing
        record = _store["attendance"][existing]
        record["status"] = status
        record["arrival_time"] = arrival_time
        record["notes"] = notes
        record["updated_by"] = marked_by
        record["updated_at"] = now
        return record
    else:
        # Create new
        attendance_id = _generate_id()
        record = {
            "id": attendance_id,
            "student_id": student_id,
            "class_id": class_id,
            "date": date_str,
            "status": status,
            "arrival_time": arrival_time,
            "notes": notes,
            "marked_by": marked_by,
            "marked_at": now,
            "updated_by": None,
            "updated_at": None,
        }
        _store["attendance"][attendance_id] = record
        return record


def update_attendance(
    attendance_id: str,
    data: Dict[str, Any],
    updated_by: str,
) -> Optional[Dict[str, Any]]:
    if attendance_id not in _store["attendance"]:
        return None
    record = _store["attendance"][attendance_id]
    for key, value in data.items():
        if value is not None:
            record[key] = value
    record["updated_by"] = updated_by
    record["updated_at"] = _now()
    return record


# ============ Statistics ============

def get_attendance_summary(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> Dict[str, Any]:
    records = get_attendance_records(
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )
    
    total = len(records)
    present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT.value)
    absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT.value)
    late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE.value)
    excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED.value)
    
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0.0
    
    return {
        "total_classes": total,
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "attendance_rate": round(attendance_rate, 2),
    }


def get_dashboard_stats() -> Dict[str, Any]:
    today = date.today().isoformat()
    
    total_students = sum(
        1 for s in _store["students"].values()
        if s["status"] == StudentStatus.ACTIVE.value
    )
    
    total_classes = sum(
        1 for c in _store["classes"].values()
        if c.get("is_active", True)
    )
    
    # Today's attendance
    today_records = [r for r in _store["attendance"].values() if r["date"] == today]
    today_present = sum(
        1 for r in today_records
        if r["status"] in [AttendanceStatus.PRESENT.value, AttendanceStatus.LATE.value]
    )
    today_total = len(today_records) if today_records else total_students
    today_rate = (today_present / today_total * 100) if today_total > 0 else 0.0
    
    # Students below 85% threshold
    students_below_threshold = 0
    for student in _store["students"].values():
        if student["status"] != StudentStatus.ACTIVE.value:
            continue
        summary = get_attendance_summary(student_id=student["id"])
        if summary["attendance_rate"] < 85 and summary["total_classes"] > 0:
            students_below_threshold += 1
    
    # Recent absences (last 7 days)
    week_ago = (date.today() - timedelta(days=7)).isoformat()
    recent_absences = sum(
        1 for r in _store["attendance"].values()
        if r["date"] >= week_ago and r["status"] == AttendanceStatus.ABSENT.value
    )
    
    # Classes with schedule for today (simplified - count all active classes)
    classes_today = total_classes
    
    return {
        "total_students": total_students,
        "total_classes": total_classes,
        "today_attendance_rate": round(today_rate, 2),
        "students_below_threshold": students_below_threshold,
        "recent_absences": recent_absences,
        "classes_today": classes_today,
    }


# ============ Seed Data ============

def _seed():
    """Seed initial data - idempotent."""
    if _store["students"]:
        return  # Already seeded
    
    # Create teachers (users)
    teacher1 = create_user({
        "email": "john.smith@school.edu",
        "first_name": "John",
        "last_name": "Smith",
        "role": UserRole.TEACHER.value,
    })
    
    teacher2 = create_user({
        "email": "sarah.johnson@school.edu",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "role": UserRole.TEACHER.value,
    })
    
    # Create admin
    create_user({
        "email": "admin@school.edu",
        "first_name": "Admin",
        "last_name": "User",
        "role": UserRole.ADMIN.value,
    })
    
    # Create students
    students_data = [
        {"student_id": "STU001", "first_name": "Emma", "last_name": "Wilson", "email": "emma.wilson@student.edu", "grade": "10"},
        {"student_id": "STU002", "first_name": "Liam", "last_name": "Brown", "email": "liam.brown@student.edu", "grade": "10"},
        {"student_id": "STU003", "first_name": "Olivia", "last_name": "Davis", "email": "olivia.davis@student.edu", "grade": "10"},
        {"student_id": "STU004", "first_name": "Noah", "last_name": "Miller", "email": "noah.miller@student.edu", "grade": "10"},
        {"student_id": "STU005", "first_name": "Ava", "last_name": "Garcia", "email": "ava.garcia@student.edu", "grade": "11"},
        {"student_id": "STU006", "first_name": "Ethan", "last_name": "Martinez", "email": "ethan.martinez@student.edu", "grade": "11"},
        {"student_id": "STU007", "first_name": "Sophia", "last_name": "Rodriguez", "email": "sophia.rodriguez@student.edu", "grade": "11"},
        {"student_id": "STU008", "first_name": "Mason", "last_name": "Lee", "email": "mason.lee@student.edu", "grade": "11"},
        {"student_id": "STU009", "first_name": "Isabella", "last_name": "Walker", "email": "isabella.walker@student.edu", "grade": "12"},
        {"student_id": "STU010", "first_name": "James", "last_name": "Hall", "email": "james.hall@student.edu", "grade": "12"},
    ]
    
    students = []
    for sdata in students_data:
        student = create_student({
            **sdata,
            "enrollment_date": "2024-01-15",
            "status": StudentStatus.ACTIVE.value,
        })
        students.append(student)
    
    # Create classes
    class1 = create_class({
        "class_code": "MATH101",
        "name": "Mathematics 101",
        "subject": "Mathematics",
        "description": "Introduction to Algebra and Geometry",
        "room": "Room 101",
        "teacher_id": teacher1["id"],
        "max_students": 30,
        "schedule": {
            "timezone": "America/New_York",
            "sessions": [
                {"day_of_week": 1, "start_time": "09:00", "end_time": "10:30"},
                {"day_of_week": 3, "start_time": "09:00", "end_time": "10:30"},
                {"day_of_week": 5, "start_time": "09:00", "end_time": "10:30"},
            ]
        }
    })
    
    class2 = create_class({
        "class_code": "ENG201",
        "name": "English Literature",
        "subject": "English",
        "description": "Introduction to Classic Literature",
        "room": "Room 202",
        "teacher_id": teacher2["id"],
        "max_students": 25,
        "schedule": {
            "timezone": "America/New_York",
            "sessions": [
                {"day_of_week": 2, "start_time": "11:00", "end_time": "12:30"},
                {"day_of_week": 4, "start_time": "11:00", "end_time": "12:30"},
            ]
        }
    })
    
    class3 = create_class({
        "class_code": "SCI301",
        "name": "Physics Fundamentals",
        "subject": "Science",
        "description": "Basic Physics concepts and experiments",
        "room": "Lab 1",
        "teacher_id": teacher1["id"],
        "max_students": 20,
        "schedule": {
            "timezone": "America/New_York",
            "sessions": [
                {"day_of_week": 2, "start_time": "14:00", "end_time": "15:30"},
                {"day_of_week": 4, "start_time": "14:00", "end_time": "15:30"},
            ]
        }
    })
    
    # Enroll students
    for i, student in enumerate(students):
        # All students in Math
        enroll_student(student["id"], class1["id"])
        # Half in English
        if i < 6:
            enroll_student(student["id"], class2["id"])
        # Half in Physics
        if i >= 4:
            enroll_student(student["id"], class3["id"])
    
    # Create some attendance records
    today = date.today()
    yesterday = today - timedelta(days=1)
    two_days_ago = today - timedelta(days=2)
    
    # Yesterday's attendance for Math 101
    for i, student in enumerate(students):
        if i == 2:
            status = AttendanceStatus.ABSENT.value
            arrival_time = None
            notes = "Called in sick"
        elif i == 4:
            status = AttendanceStatus.LATE.value
            arrival_time = "09:15:00"
            notes = "Traffic delay"
        elif i == 7:
            status = AttendanceStatus.EXCUSED.value
            arrival_time = None
            notes = "Doctor appointment"
        else:
            status = AttendanceStatus.PRESENT.value
            arrival_time = None
            notes = None
        
        create_or_update_attendance(
            student_id=student["id"],
            class_id=class1["id"],
            attendance_date=yesterday,
            status=status,
            marked_by=teacher1["id"],
            arrival_time=arrival_time,
            notes=notes,
        )
    
    # Two days ago attendance for Math 101
    for i, student in enumerate(students):
        if i == 1:
            status = AttendanceStatus.ABSENT.value
        elif i == 5:
            status = AttendanceStatus.LATE.value
        else:
            status = AttendanceStatus.PRESENT.value
        
        create_or_update_attendance(
            student_id=student["id"],
            class_id=class1["id"],
            attendance_date=two_days_ago,
            status=status,
            marked_by=teacher1["id"],
        )


# Run seed on module load
_seed()
