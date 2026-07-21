"""
In-memory storage and CRUD operations for the Student Records Management system.
"""
import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceStatus,
    StudentStatus,
    UserRole,
    Schedule,
    ScheduleSession,
)

# In-memory storage
_store: dict = {
    "users": {},
    "students": {},
    "teachers": {},
    "classes": {},
    "enrollments": {},
    "attendance": {},
    "attendance_audit": {},
    "parents": {},
    "parent_student_links": {},
}


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


def _gen_id() -> str:
    return str(uuid.uuid4())


# ============ User Operations ============

def create_user(data: dict) -> dict:
    user_id = _gen_id()
    now = _now()
    user = {
        "id": user_id,
        "email": data["email"],
        "password_hash": data.get("password", "hashed"),  # In real app, hash this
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
    return _store["users"].get(user_id)


def get_users(role: Optional[str] = None) -> list[dict]:
    users = list(_store["users"].values())
    if role:
        users = [u for u in users if u["role"] == role]
    return users


def update_user(user_id: str, data: dict) -> Optional[dict]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    for key, value in data.items():
        if value is not None and key in user:
            user[key] = value
    user["updated_at"] = _now()
    return user


def delete_user(user_id: str) -> bool:
    if user_id in _store["users"]:
        _store["users"][user_id]["is_active"] = False
        _store["users"][user_id]["deleted_at"] = _now()
        return True
    return False


# ============ Student Operations ============

def create_student(data: dict) -> dict:
    student_id = _gen_id()
    now = _now()
    student = {
        "id": student_id,
        "user_id": data.get("user_id"),
        "student_id": data["student_id"],
        "first_name": data["first_name"],
        "last_name": data["last_name"],
        "email": data["email"],
        "phone": data.get("phone"),
        "grade": data.get("grade"),
        "date_of_birth": data.get("date_of_birth"),
        "enrollment_date": data.get("enrollment_date") or _today(),
        "status": data.get("status", StudentStatus.ACTIVE.value),
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][student_id] = student
    return student


def get_student(student_id: str) -> Optional[dict]:
    return _store["students"].get(student_id)


def get_students(
    status: Optional[str] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
) -> list[dict]:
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
    return students


def update_student(student_id: str, data: dict) -> Optional[dict]:
    student = _store["students"].get(student_id)
    if not student:
        return None
    for key, value in data.items():
        if value is not None and key in student:
            student[key] = value
    student["updated_at"] = _now()
    return student


def delete_student(student_id: str) -> bool:
    if student_id in _store["students"]:
        _store["students"][student_id]["status"] = StudentStatus.INACTIVE.value
        _store["students"][student_id]["updated_at"] = _now()
        return True
    return False


# ============ Teacher Operations ============

def create_teacher(data: dict) -> dict:
    teacher_id = _gen_id()
    now = _now()
    teacher = {
        "id": teacher_id,
        "user_id": data.get("user_id"),
        "employee_id": data["employee_id"],
        "first_name": data["first_name"],
        "last_name": data["last_name"],
        "email": data["email"],
        "department": data.get("department"),
        "created_at": now,
        "updated_at": now,
    }
    _store["teachers"][teacher_id] = teacher
    return teacher


def get_teacher(teacher_id: str) -> Optional[dict]:
    return _store["teachers"].get(teacher_id)


def get_teachers() -> list[dict]:
    return list(_store["teachers"].values())


def update_teacher(teacher_id: str, data: dict) -> Optional[dict]:
    teacher = _store["teachers"].get(teacher_id)
    if not teacher:
        return None
    for key, value in data.items():
        if value is not None and key in teacher:
            teacher[key] = value
    teacher["updated_at"] = _now()
    return teacher


# ============ Class Operations ============

def create_class(data: dict) -> dict:
    class_id = _gen_id()
    now = _now()
    cls = {
        "id": class_id,
        "class_code": data["class_code"],
        "name": data["name"],
        "subject": data.get("subject"),
        "description": data.get("description"),
        "room": data.get("room"),
        "max_students": data.get("max_students", 30),
        "teacher_id": data.get("teacher_id"),
        "schedule": data.get("schedule"),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["classes"][class_id] = cls
    return cls


def get_class(class_id: str) -> Optional[dict]:
    return _store["classes"].get(class_id)


def get_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
) -> list[dict]:
    classes = list(_store["classes"].values())
    if teacher_id:
        classes = [c for c in classes if c.get("teacher_id") == teacher_id]
    if is_active is not None:
        classes = [c for c in classes if c.get("is_active") == is_active]
    return classes


def update_class(class_id: str, data: dict) -> Optional[dict]:
    cls = _store["classes"].get(class_id)
    if not cls:
        return None
    for key, value in data.items():
        if value is not None and key in cls:
            cls[key] = value
    cls["updated_at"] = _now()
    return cls


def delete_class(class_id: str) -> bool:
    if class_id in _store["classes"]:
        _store["classes"][class_id]["is_active"] = False
        _store["classes"][class_id]["updated_at"] = _now()
        return True
    return False


# ============ Enrollment Operations ============

def create_enrollment(student_id: str, class_id: str) -> dict:
    enrollment_id = _gen_id()
    enrollment = {
        "id": enrollment_id,
        "student_id": student_id,
        "class_id": class_id,
        "enrolled_at": _now(),
        "status": "ACTIVE",
    }
    _store["enrollments"][enrollment_id] = enrollment
    return enrollment


def get_enrollments_by_class(class_id: str) -> list[dict]:
    return [
        e for e in _store["enrollments"].values()
        if e["class_id"] == class_id and e["status"] == "ACTIVE"
    ]


def get_enrollments_by_student(student_id: str) -> list[dict]:
    return [
        e for e in _store["enrollments"].values()
        if e["student_id"] == student_id and e["status"] == "ACTIVE"
    ]


def get_students_in_class(class_id: str) -> list[dict]:
    enrollments = get_enrollments_by_class(class_id)
    student_ids = [e["student_id"] for e in enrollments]
    return [s for s in _store["students"].values() if s["id"] in student_ids]


def remove_student_from_class(class_id: str, student_id: str) -> bool:
    for e_id, enrollment in _store["enrollments"].items():
        if enrollment["class_id"] == class_id and enrollment["student_id"] == student_id:
            _store["enrollments"][e_id]["status"] = "REMOVED"
            return True
    return False


# ============ Attendance Operations ============

def create_attendance(data: dict, marked_by: str) -> dict:
    attendance_id = _gen_id()
    now = _now()
    attendance = {
        "id": attendance_id,
        "student_id": data["student_id"],
        "class_id": data["class_id"],
        "date": data["date"],
        "status": data["status"],
        "arrival_time": data.get("arrival_time"),
        "notes": data.get("notes"),
        "marked_by": marked_by,
        "marked_at": now,
        "updated_by": None,
        "updated_at": None,
    }
    _store["attendance"][attendance_id] = attendance
    return attendance


def get_attendance(attendance_id: str) -> Optional[dict]:
    return _store["attendance"].get(attendance_id)


def get_attendance_records(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[str] = None,
) -> list[dict]:
    records = list(_store["attendance"].values())
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    if student_id:
        records = [r for r in records if r["student_id"] == student_id]
    if date_from:
        records = [r for r in records if r["date"] >= date_from]
    if date_to:
        records = [r for r in records if r["date"] <= date_to]
    if status:
        records = [r for r in records if r["status"] == status]
    return records


def get_attendance_by_class_date(class_id: str, att_date: date) -> list[dict]:
    return [
        r for r in _store["attendance"].values()
        if r["class_id"] == class_id and r["date"] == att_date
    ]


def get_attendance_by_student(student_id: str) -> list[dict]:
    return [r for r in _store["attendance"].values() if r["student_id"] == student_id]


def update_attendance(attendance_id: str, data: dict, updated_by: str) -> Optional[dict]:
    attendance = _store["attendance"].get(attendance_id)
    if not attendance:
        return None
    
    # Create audit record
    create_attendance_audit(
        attendance_id=attendance_id,
        previous_status=attendance["status"],
        new_status=data.get("status", attendance["status"]),
        previous_notes=attendance.get("notes"),
        new_notes=data.get("notes"),
        changed_by=updated_by,
    )
    
    for key, value in data.items():
        if value is not None and key in attendance:
            attendance[key] = value
    attendance["updated_by"] = updated_by
    attendance["updated_at"] = _now()
    return attendance


def find_existing_attendance(student_id: str, class_id: str, att_date: date) -> Optional[dict]:
    for record in _store["attendance"].values():
        if (record["student_id"] == student_id 
            and record["class_id"] == class_id 
            and record["date"] == att_date):
            return record
    return None


def create_attendance_audit(
    attendance_id: str,
    previous_status: Optional[str],
    new_status: str,
    previous_notes: Optional[str],
    new_notes: Optional[str],
    changed_by: str,
    change_reason: Optional[str] = None,
) -> dict:
    audit_id = _gen_id()
    audit = {
        "id": audit_id,
        "attendance_id": attendance_id,
        "previous_status": previous_status,
        "new_status": new_status,
        "previous_notes": previous_notes,
        "new_notes": new_notes,
        "changed_by": changed_by,
        "changed_at": _now(),
        "change_reason": change_reason,
    }
    _store["attendance_audit"][audit_id] = audit
    return audit


# ============ Report Helper Functions ============

def calculate_attendance_summary(records: list[dict]) -> dict:
    total = len(records)
    present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT.value)
    absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT.value)
    late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE.value)
    excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED.value)
    
    # Present and Late count as "attended" for rate calculation
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0.0
    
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
    result = []
    for student in _store["students"].values():
        if student["status"] != StudentStatus.ACTIVE.value:
            continue
        records = get_attendance_by_student(student["id"])
        if not records:
            continue
        summary = calculate_attendance_summary(records)
        if summary["attendance_rate"] < threshold:
            result.append({
                "student": student,
                "summary": summary,
            })
    return result


# ============ Seed Data ============

def _seed():
    """Seed initial data for development/testing."""
    if _store["students"]:
        return  # Already seeded
    
    # Create admin user
    admin = create_user({
        "email": "admin@school.edu",
        "password": "admin123!",
        "first_name": "System",
        "last_name": "Administrator",
        "role": UserRole.ADMIN.value,
    })
    
    # Create teachers
    teachers_data = [
        {"employee_id": "T001", "first_name": "Sarah", "last_name": "Johnson", "email": "s.johnson@school.edu", "department": "Mathematics"},
        {"employee_id": "T002", "first_name": "Michael", "last_name": "Chen", "email": "m.chen@school.edu", "department": "Science"},
        {"employee_id": "T003", "first_name": "Emily", "last_name": "Davis", "email": "e.davis@school.edu", "department": "English"},
        {"employee_id": "T004", "first_name": "Robert", "last_name": "Wilson", "email": "r.wilson@school.edu", "department": "History"},
    ]
    teachers = [create_teacher(t) for t in teachers_data]
    
    # Create teacher user accounts
    for teacher in teachers:
        create_user({
            "email": teacher["email"],
            "password": "teacher123!",
            "first_name": teacher["first_name"],
            "last_name": teacher["last_name"],
            "role": UserRole.TEACHER.value,
        })
    
    # Create classes
    classes_data = [
        {
            "class_code": "MATH101",
            "name": "Algebra I",
            "subject": "Mathematics",
            "room": "Room 201",
            "teacher_id": teachers[0]["id"],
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
            "class_code": "SCI201",
            "name": "Biology",
            "subject": "Science",
            "room": "Lab A",
            "teacher_id": teachers[1]["id"],
            "schedule": {
                "timezone": "America/New_York",
                "sessions": [
                    {"day_of_week": 2, "start_time": "10:00", "end_time": "11:30"},
                    {"day_of_week": 4, "start_time": "10:00", "end_time": "11:30"},
                ]
            },
        },
        {
            "class_code": "ENG101",
            "name": "English Literature",
            "subject": "English",
            "room": "Room 105",
            "teacher_id": teachers[2]["id"],
            "schedule": {
                "timezone": "America/New_York",
                "sessions": [
                    {"day_of_week": 1, "start_time": "11:00", "end_time": "12:00"},
                    {"day_of_week": 3, "start_time": "11:00", "end_time": "12:00"},
                    {"day_of_week": 5, "start_time": "11:00", "end_time": "12:00"},
                ]
            },
        },
        {
            "class_code": "HIST101",
            "name": "World History",
            "subject": "History",
            "room": "Room 302",
            "teacher_id": teachers[3]["id"],
            "schedule": {
                "timezone": "America/New_York",
                "sessions": [
                    {"day_of_week": 2, "start_time": "13:00", "end_time": "14:00"},
                    {"day_of_week": 4, "start_time": "13:00", "end_time": "14:00"},
                ]
            },
        },
    ]
    classes = [create_class(c) for c in classes_data]
    
    # Create students
    students_data = [
        {"student_id": "STU001", "first_name": "John", "last_name": "Doe", "email": "john.doe@student.edu", "grade": "10"},
        {"student_id": "STU002", "first_name": "Jane", "last_name": "Smith", "email": "jane.smith@student.edu", "grade": "10"},
        {"student_id": "STU003", "first_name": "Alex", "last_name": "Johnson", "email": "alex.j@student.edu", "grade": "10"},
        {"student_id": "STU004", "first_name": "Maria", "last_name": "Garcia", "email": "maria.g@student.edu", "grade": "10"},
        {"student_id": "STU005", "first_name": "David", "last_name": "Brown", "email": "david.b@student.edu", "grade": "10"},
        {"student_id": "STU006", "first_name": "Emma", "last_name": "Wilson", "email": "emma.w@student.edu", "grade": "11"},
        {"student_id": "STU007", "first_name": "James", "last_name": "Taylor", "email": "james.t@student.edu", "grade": "11"},
        {"student_id": "STU008", "first_name": "Olivia", "last_name": "Martinez", "email": "olivia.m@student.edu", "grade": "11"},
        {"student_id": "STU009", "first_name": "William", "last_name": "Anderson", "email": "william.a@student.edu", "grade": "11"},
        {"student_id": "STU010", "first_name": "Sophia", "last_name": "Thomas", "email": "sophia.t@student.edu", "grade": "11"},
        {"student_id": "STU011", "first_name": "Benjamin", "last_name": "Lee", "email": "benjamin.l@student.edu", "grade": "12"},
        {"student_id": "STU012", "first_name": "Charlotte", "last_name": "White", "email": "charlotte.w@student.edu", "grade": "12"},
    ]
    students = [create_student(s) for s in students_data]
    
    # Enroll students in classes
    for student in students[:8]:  # First 8 students in Math
        create_enrollment(student["id"], classes[0]["id"])
    for student in students[2:10]:  # Students 3-10 in Science
        create_enrollment(student["id"], classes[1]["id"])
    for student in students[:6]:  # First 6 students in English
        create_enrollment(student["id"], classes[2]["id"])
    for student in students[6:]:  # Last 6 students in History
        create_enrollment(student["id"], classes[3]["id"])
    
    # Create some attendance records for the past week
    today = _today()
    math_students = get_students_in_class(classes[0]["id"])
    
    for days_ago in range(1, 6):
        att_date = today - timedelta(days=days_ago)
        for i, student in enumerate(math_students):
            # Vary attendance to create realistic data
            if i == 0 and days_ago % 2 == 0:
                status = AttendanceStatus.ABSENT.value
            elif i == 1 and days_ago % 3 == 0:
                status = AttendanceStatus.LATE.value
                arrival_time = "09:15"
            elif i == 2 and days_ago == 3:
                status = AttendanceStatus.EXCUSED.value
            else:
                status = AttendanceStatus.PRESENT.value
                arrival_time = None
            
            create_attendance({
                "student_id": student["id"],
                "class_id": classes[0]["id"],
                "date": att_date,
                "status": status,
                "arrival_time": arrival_time if status == AttendanceStatus.LATE.value else None,
                "notes": "Medical appointment" if status == AttendanceStatus.EXCUSED.value else None,
            }, marked_by=admin["id"])


# Seed on module load
_seed()
