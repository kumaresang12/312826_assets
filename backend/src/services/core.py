"""In-memory storage and CRUD operations for the Attendance Tracking System."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceStatus,
    StudentStatus,
    EnrollmentStatus,
    UserRole,
    Schedule,
    ScheduleSession,
)


# In-memory storage
_store: dict = {
    "users": {},
    "students": {},
    "classes": {},
    "enrollments": {},
    "attendance": {},
    "teachers": {},
}


def _now() -> datetime:
    """Get current timestamp."""
    return datetime.utcnow()


def _new_id() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


# User CRUD
def create_user(data: dict) -> dict:
    """Create a new user."""
    user_id = _new_id()
    now = _now()
    user = {
        "id": user_id,
        "email": data["email"],
        "first_name": data["first_name"],
        "last_name": data["last_name"],
        "role": data["role"],
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    return user


def get_user(user_id: str) -> Optional[dict]:
    """Get a user by ID."""
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[dict]:
    """Get a user by email."""
    for user in _store["users"].values():
        if user["email"] == email:
            return user
    return None


def list_users(role: Optional[str] = None) -> list[dict]:
    """List all users, optionally filtered by role."""
    users = list(_store["users"].values())
    if role:
        users = [u for u in users if u["role"] == role]
    return users


def update_user(user_id: str, data: dict) -> Optional[dict]:
    """Update a user."""
    user = _store["users"].get(user_id)
    if not user:
        return None
    for key, value in data.items():
        if value is not None and key in user:
            user[key] = value
    user["updated_at"] = _now()
    return user


def delete_user(user_id: str) -> bool:
    """Soft delete a user."""
    user = _store["users"].get(user_id)
    if not user:
        return False
    user["is_active"] = False
    user["updated_at"] = _now()
    return True


# Student CRUD
def create_student(data: dict) -> dict:
    """Create a new student."""
    student_id = _new_id()
    now = _now()
    student = {
        "id": student_id,
        "user_id": data.get("user_id"),
        "student_id": data["student_id"],
        "first_name": data["first_name"],
        "last_name": data["last_name"],
        "email": data["email"],
        "phone": data.get("phone"),
        "date_of_birth": data.get("date_of_birth"),
        "grade": data.get("grade"),
        "enrollment_date": data.get("enrollment_date") or date.today(),
        "status": data.get("status", StudentStatus.ACTIVE.value),
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][student_id] = student
    return student


def get_student(student_id: str) -> Optional[dict]:
    """Get a student by ID."""
    return _store["students"].get(student_id)


def get_student_by_student_id(student_id: str) -> Optional[dict]:
    """Get a student by their student ID (not UUID)."""
    for student in _store["students"].values():
        if student["student_id"] == student_id:
            return student
    return None


def list_students(
    status: Optional[str] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
    class_id: Optional[str] = None,
) -> list[dict]:
    """List all students with optional filters."""
    students = list(_store["students"].values())
    
    if status:
        students = [s for s in students if s["status"] == status]
    
    if grade:
        students = [s for s in students if s.get("grade") == grade]
    
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s["first_name"].lower()
            or search_lower in s["last_name"].lower()
            or search_lower in s["student_id"].lower()
            or search_lower in s["email"].lower()
        ]
    
    if class_id:
        enrolled_student_ids = {
            e["student_id"] for e in _store["enrollments"].values()
            if e["class_id"] == class_id and e["status"] == EnrollmentStatus.ACTIVE.value
        }
        students = [s for s in students if s["id"] in enrolled_student_ids]
    
    return students


def update_student(student_id: str, data: dict) -> Optional[dict]:
    """Update a student."""
    student = _store["students"].get(student_id)
    if not student:
        return None
    for key, value in data.items():
        if value is not None and key in student:
            student[key] = value
    student["updated_at"] = _now()
    return student


def delete_student(student_id: str) -> bool:
    """Soft delete a student."""
    student = _store["students"].get(student_id)
    if not student:
        return False
    student["status"] = StudentStatus.INACTIVE.value
    student["updated_at"] = _now()
    return True


# Class CRUD
def create_class(data: dict) -> dict:
    """Create a new class."""
    class_id = _new_id()
    now = _now()
    cls = {
        "id": class_id,
        "class_code": data["class_code"],
        "name": data["name"],
        "subject": data.get("subject"),
        "description": data.get("description"),
        "room": data.get("room"),
        "schedule": data.get("schedule"),
        "teacher_id": data.get("teacher_id"),
        "max_students": data.get("max_students", 30),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["classes"][class_id] = cls
    return cls


def get_class(class_id: str) -> Optional[dict]:
    """Get a class by ID."""
    return _store["classes"].get(class_id)


def get_class_by_code(class_code: str) -> Optional[dict]:
    """Get a class by class code."""
    for cls in _store["classes"].values():
        if cls["class_code"] == class_code:
            return cls
    return None


def list_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
) -> list[dict]:
    """List all classes with optional filters."""
    classes = list(_store["classes"].values())
    
    if teacher_id:
        classes = [c for c in classes if c.get("teacher_id") == teacher_id]
    
    if is_active is not None:
        classes = [c for c in classes if c["is_active"] == is_active]
    
    if search:
        search_lower = search.lower()
        classes = [
            c for c in classes
            if search_lower in c["name"].lower()
            or search_lower in c["class_code"].lower()
            or (c.get("subject") and search_lower in c["subject"].lower())
        ]
    
    return classes


def update_class(class_id: str, data: dict) -> Optional[dict]:
    """Update a class."""
    cls = _store["classes"].get(class_id)
    if not cls:
        return None
    for key, value in data.items():
        if value is not None and key in cls:
            cls[key] = value
    cls["updated_at"] = _now()
    return cls


def delete_class(class_id: str) -> bool:
    """Soft delete a class."""
    cls = _store["classes"].get(class_id)
    if not cls:
        return False
    cls["is_active"] = False
    cls["updated_at"] = _now()
    return True


# Enrollment CRUD
def create_enrollment(data: dict) -> dict:
    """Create a new enrollment."""
    enrollment_id = _new_id()
    enrollment = {
        "id": enrollment_id,
        "student_id": data["student_id"],
        "class_id": data["class_id"],
        "enrolled_at": _now(),
        "status": EnrollmentStatus.ACTIVE.value,
    }
    _store["enrollments"][enrollment_id] = enrollment
    return enrollment


def get_enrollment(enrollment_id: str) -> Optional[dict]:
    """Get an enrollment by ID."""
    return _store["enrollments"].get(enrollment_id)


def get_enrollment_by_student_and_class(student_id: str, class_id: str) -> Optional[dict]:
    """Get enrollment for a specific student and class."""
    for enrollment in _store["enrollments"].values():
        if enrollment["student_id"] == student_id and enrollment["class_id"] == class_id:
            return enrollment
    return None


def list_enrollments(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    status: Optional[str] = None,
) -> list[dict]:
    """List enrollments with optional filters."""
    enrollments = list(_store["enrollments"].values())
    
    if student_id:
        enrollments = [e for e in enrollments if e["student_id"] == student_id]
    
    if class_id:
        enrollments = [e for e in enrollments if e["class_id"] == class_id]
    
    if status:
        enrollments = [e for e in enrollments if e["status"] == status]
    
    return enrollments


def delete_enrollment(student_id: str, class_id: str) -> bool:
    """Remove a student from a class."""
    for eid, enrollment in list(_store["enrollments"].items()):
        if enrollment["student_id"] == student_id and enrollment["class_id"] == class_id:
            enrollment["status"] = EnrollmentStatus.DROPPED.value
            return True
    return False


# Attendance CRUD
def create_attendance(data: dict) -> dict:
    """Create a new attendance record."""
    attendance_id = _new_id()
    now = _now()
    attendance = {
        "id": attendance_id,
        "student_id": data["student_id"],
        "class_id": data["class_id"],
        "date": data["date"],
        "status": data["status"],
        "arrival_time": data.get("arrival_time"),
        "notes": data.get("notes"),
        "marked_by": data.get("marked_by", "system"),
        "marked_at": now,
        "updated_by": None,
        "updated_at": None,
    }
    _store["attendance"][attendance_id] = attendance
    return attendance


def get_attendance(attendance_id: str) -> Optional[dict]:
    """Get an attendance record by ID."""
    return _store["attendance"].get(attendance_id)


def get_attendance_by_student_class_date(
    student_id: str, class_id: str, att_date: date
) -> Optional[dict]:
    """Get attendance for a specific student, class, and date."""
    for attendance in _store["attendance"].values():
        if (
            attendance["student_id"] == student_id
            and attendance["class_id"] == class_id
            and attendance["date"] == att_date
        ):
            return attendance
    return None


def list_attendance(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    status: Optional[str] = None,
) -> list[dict]:
    """List attendance records with optional filters."""
    records = list(_store["attendance"].values())
    
    if student_id:
        records = [r for r in records if r["student_id"] == student_id]
    
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    if status:
        records = [r for r in records if r["status"] == status]
    
    return sorted(records, key=lambda r: r["date"], reverse=True)


def update_attendance(attendance_id: str, data: dict, updated_by: str = "system") -> Optional[dict]:
    """Update an attendance record."""
    attendance = _store["attendance"].get(attendance_id)
    if not attendance:
        return None
    for key, value in data.items():
        if value is not None and key in attendance:
            attendance[key] = value
    attendance["updated_by"] = updated_by
    attendance["updated_at"] = _now()
    return attendance


def delete_attendance(attendance_id: str) -> bool:
    """Delete an attendance record."""
    if attendance_id in _store["attendance"]:
        del _store["attendance"][attendance_id]
        return True
    return False


# Utility functions
def get_class_students(class_id: str) -> list[dict]:
    """Get all students enrolled in a class."""
    enrollments = list_enrollments(class_id=class_id, status=EnrollmentStatus.ACTIVE.value)
    students = []
    for enrollment in enrollments:
        student = get_student(enrollment["student_id"])
        if student:
            students.append(student)
    return students


def get_student_classes(student_id: str) -> list[dict]:
    """Get all classes a student is enrolled in."""
    enrollments = list_enrollments(student_id=student_id, status=EnrollmentStatus.ACTIVE.value)
    classes = []
    for enrollment in enrollments:
        cls = get_class(enrollment["class_id"])
        if cls:
            classes.append(cls)
    return classes


def calculate_attendance_stats(records: list[dict]) -> dict:
    """Calculate attendance statistics from a list of records."""
    total = len(records)
    if total == 0:
        return {
            "total_classes": 0,
            "present": 0,
            "absent": 0,
            "late": 0,
            "excused": 0,
            "attendance_rate": 0.0,
        }
    
    present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT.value)
    absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT.value)
    late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE.value)
    excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED.value)
    
    # Present and Late count towards attendance rate
    attended = present + late
    attendance_rate = (attended / total) * 100 if total > 0 else 0.0
    
    return {
        "total_classes": total,
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "attendance_rate": round(attendance_rate, 2),
    }


def get_students_below_threshold(threshold: float = 85.0) -> list[dict]:
    """Get students with attendance rate below threshold."""
    students_below = []
    for student in _store["students"].values():
        if student["status"] != StudentStatus.ACTIVE.value:
            continue
        records = list_attendance(student_id=student["id"])
        stats = calculate_attendance_stats(records)
        if stats["total_classes"] > 0 and stats["attendance_rate"] < threshold:
            students_below.append({
                **student,
                "attendance_rate": stats["attendance_rate"],
            })
    return students_below


def get_teacher_name(teacher_id: Optional[str]) -> str:
    """Get teacher name by ID."""
    if not teacher_id:
        return "Unassigned"
    user = get_user(teacher_id)
    if user:
        return f"{user['first_name']} {user['last_name']}"
    return "Unknown"


# Seed data
def _seed():
    """Seed the database with initial data."""
    if _store["users"]:
        return  # Already seeded
    
    # Create users
    admin1 = create_user({
        "email": "admin@school.edu",
        "first_name": "Admin",
        "last_name": "User",
        "role": UserRole.ADMIN.value,
    })
    
    teacher1 = create_user({
        "email": "jsmith@school.edu",
        "first_name": "John",
        "last_name": "Smith",
        "role": UserRole.TEACHER.value,
    })
    
    teacher2 = create_user({
        "email": "mwilson@school.edu",
        "first_name": "Mary",
        "last_name": "Wilson",
        "role": UserRole.TEACHER.value,
    })
    
    teacher3 = create_user({
        "email": "rjohnson@school.edu",
        "first_name": "Robert",
        "last_name": "Johnson",
        "role": UserRole.TEACHER.value,
    })
    
    # Create students
    students_data = [
        {"student_id": "STU001", "first_name": "Alice", "last_name": "Anderson", "email": "alice.a@student.edu", "grade": "10", "phone": "555-0101"},
        {"student_id": "STU002", "first_name": "Bob", "last_name": "Brown", "email": "bob.b@student.edu", "grade": "10", "phone": "555-0102"},
        {"student_id": "STU003", "first_name": "Carol", "last_name": "Clark", "email": "carol.c@student.edu", "grade": "10", "phone": "555-0103"},
        {"student_id": "STU004", "first_name": "David", "last_name": "Davis", "email": "david.d@student.edu", "grade": "10", "phone": "555-0104"},
        {"student_id": "STU005", "first_name": "Eva", "last_name": "Evans", "email": "eva.e@student.edu", "grade": "11", "phone": "555-0105"},
        {"student_id": "STU006", "first_name": "Frank", "last_name": "Foster", "email": "frank.f@student.edu", "grade": "11", "phone": "555-0106"},
        {"student_id": "STU007", "first_name": "Grace", "last_name": "Green", "email": "grace.g@student.edu", "grade": "11", "phone": "555-0107"},
        {"student_id": "STU008", "first_name": "Henry", "last_name": "Hill", "email": "henry.h@student.edu", "grade": "11", "phone": "555-0108"},
        {"student_id": "STU009", "first_name": "Iris", "last_name": "Irving", "email": "iris.i@student.edu", "grade": "12", "phone": "555-0109"},
        {"student_id": "STU010", "first_name": "Jack", "last_name": "Jones", "email": "jack.j@student.edu", "grade": "12", "phone": "555-0110"},
        {"student_id": "STU011", "first_name": "Kate", "last_name": "King", "email": "kate.k@student.edu", "grade": "12", "phone": "555-0111"},
        {"student_id": "STU012", "first_name": "Leo", "last_name": "Lee", "email": "leo.l@student.edu", "grade": "12", "phone": "555-0112"},
    ]
    
    created_students = []
    for data in students_data:
        data["enrollment_date"] = date.today() - timedelta(days=90)
        student = create_student(data)
        created_students.append(student)
    
    # Create classes
    classes_data = [
        {
            "class_code": "MATH101",
            "name": "Algebra I",
            "subject": "Mathematics",
            "room": "Room 101",
            "teacher_id": teacher1["id"],
            "schedule": {
                "timezone": "America/New_York",
                "sessions": [
                    {"day_of_week": 1, "start_time": "09:00", "end_time": "10:00"},
                    {"day_of_week": 3, "start_time": "09:00", "end_time": "10:00"},
                    {"day_of_week": 5, "start_time": "09:00", "end_time": "10:00"},
                ]
            },
        },
        {
            "class_code": "ENG201",
            "name": "English Literature",
            "subject": "English",
            "room": "Room 202",
            "teacher_id": teacher2["id"],
            "schedule": {
                "timezone": "America/New_York",
                "sessions": [
                    {"day_of_week": 2, "start_time": "10:00", "end_time": "11:00"},
                    {"day_of_week": 4, "start_time": "10:00", "end_time": "11:00"},
                ]
            },
        },
        {
            "class_code": "SCI301",
            "name": "Physics",
            "subject": "Science",
            "room": "Lab 1",
            "teacher_id": teacher3["id"],
            "schedule": {
                "timezone": "America/New_York",
                "sessions": [
                    {"day_of_week": 1, "start_time": "11:00", "end_time": "12:00"},
                    {"day_of_week": 3, "start_time": "11:00", "end_time": "12:00"},
                ]
            },
        },
        {
            "class_code": "HIST101",
            "name": "World History",
            "subject": "History",
            "room": "Room 105",
            "teacher_id": teacher1["id"],
            "schedule": {
                "timezone": "America/New_York",
                "sessions": [
                    {"day_of_week": 2, "start_time": "14:00", "end_time": "15:00"},
                    {"day_of_week": 4, "start_time": "14:00", "end_time": "15:00"},
                ]
            },
        },
    ]
    
    created_classes = []
    for data in classes_data:
        cls = create_class(data)
        created_classes.append(cls)
    
    # Enroll students in classes
    # Math 101: students 0-7
    for i in range(8):
        create_enrollment({
            "student_id": created_students[i]["id"],
            "class_id": created_classes[0]["id"],
        })
    
    # English 201: students 2-9
    for i in range(2, 10):
        create_enrollment({
            "student_id": created_students[i]["id"],
            "class_id": created_classes[1]["id"],
        })
    
    # Physics 301: students 4-11
    for i in range(4, 12):
        create_enrollment({
            "student_id": created_students[i]["id"],
            "class_id": created_classes[2]["id"],
        })
    
    # History 101: students 0-5
    for i in range(6):
        create_enrollment({
            "student_id": created_students[i]["id"],
            "class_id": created_classes[3]["id"],
        })
    
    # Create some historical attendance records
    today = date.today()
    statuses = [AttendanceStatus.PRESENT.value, AttendanceStatus.PRESENT.value, 
                AttendanceStatus.PRESENT.value, AttendanceStatus.LATE.value,
                AttendanceStatus.ABSENT.value, AttendanceStatus.EXCUSED.value]
    
    for cls in created_classes:
        enrolled_students = get_class_students(cls["id"])
        # Create attendance for the past 5 class days
        for day_offset in range(1, 6):
            att_date = today - timedelta(days=day_offset)
            for idx, student in enumerate(enrolled_students):
                # Vary status based on student index and day
                status_idx = (idx + day_offset) % len(statuses)
                status = statuses[status_idx]
                
                attendance_data = {
                    "student_id": student["id"],
                    "class_id": cls["id"],
                    "date": att_date,
                    "status": status,
                    "marked_by": cls.get("teacher_id", "system"),
                }
                
                if status == AttendanceStatus.LATE.value:
                    attendance_data["arrival_time"] = "09:15"
                    attendance_data["notes"] = "Traffic delay"
                elif status == AttendanceStatus.EXCUSED.value:
                    attendance_data["notes"] = "Medical appointment"
                elif status == AttendanceStatus.ABSENT.value:
                    attendance_data["notes"] = "Unexcused absence"
                
                create_attendance(attendance_data)


# Run seed on module load
_seed()
