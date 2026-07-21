"""In-memory data store and CRUD operations for Attendance Tracking System."""

import uuid
from datetime import datetime, date, timedelta
from typing import Dict, List, Optional, Any

from src.schemas import (
    UserRole, StudentStatus, AttendanceStatus,
    Student, StudentCreate, StudentUpdate,
    ClassInfo, ClassCreate, ClassUpdate, ClassSchedule,
    AttendanceRecord, AttendanceCreate, AttendanceUpdate,
    User, UserCreate,
)

# In-memory data stores
_store: Dict[str, Dict[str, Any]] = {
    "users": {},
    "students": {},
    "classes": {},
    "attendance": {},
    "enrollments": {},  # class_id -> set of student_ids
}


def _generate_id() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ============== USER OPERATIONS ==============

def create_user(data: UserCreate) -> User:
    user_id = _generate_id()
    now = _now()
    user = User(
        id=user_id,
        email=data.email,
        first_name=data.first_name,
        last_name=data.last_name,
        role=data.role,
        is_active=True,
        created_at=now,
        updated_at=now,
    )
    _store["users"][user_id] = user.model_dump()
    return user


def get_user(user_id: str) -> Optional[User]:
    data = _store["users"].get(user_id)
    if data:
        return User(**data)
    return None


def get_user_by_email(email: str) -> Optional[User]:
    for data in _store["users"].values():
        if data["email"] == email:
            return User(**data)
    return None


def list_users(role: Optional[UserRole] = None) -> List[User]:
    users = []
    for data in _store["users"].values():
        if role is None or data["role"] == role:
            users.append(User(**data))
    return users


def get_user_name(user_id: str) -> str:
    user = get_user(user_id)
    if user:
        return f"{user.first_name} {user.last_name}"
    return "Unknown"


# ============== STUDENT OPERATIONS ==============

def create_student(data: StudentCreate) -> Student:
    student_id = _generate_id()
    now = _now()
    enrollment_date = data.enrollment_date or _today()
    
    student = Student(
        id=student_id,
        student_id=data.student_id,
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        date_of_birth=data.date_of_birth,
        grade=data.grade,
        enrollment_date=enrollment_date,
        status=data.status,
        created_at=now,
        updated_at=now,
    )
    _store["students"][student_id] = student.model_dump()
    return student


def get_student(student_id: str) -> Optional[Student]:
    data = _store["students"].get(student_id)
    if data:
        return Student(**data)
    return None


def get_student_by_student_id(student_id_code: str) -> Optional[Student]:
    for data in _store["students"].values():
        if data["student_id"] == student_id_code:
            return Student(**data)
    return None


def update_student(student_id: str, data: StudentUpdate) -> Optional[Student]:
    if student_id not in _store["students"]:
        return None
    
    existing = _store["students"][student_id]
    update_data = data.model_dump(exclude_unset=True)
    update_data["updated_at"] = _now()
    
    for key, value in update_data.items():
        existing[key] = value
    
    _store["students"][student_id] = existing
    return Student(**existing)


def delete_student(student_id: str) -> bool:
    if student_id in _store["students"]:
        del _store["students"][student_id]
        # Remove from all enrollments
        for class_id in _store["enrollments"]:
            _store["enrollments"][class_id].discard(student_id)
        return True
    return False


def list_students(
    grade: Optional[str] = None,
    status: Optional[StudentStatus] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[List[Student], int]:
    students = []
    for data in _store["students"].values():
        if grade and data.get("grade") != grade:
            continue
        if status and data.get("status") != status:
            continue
        if search:
            search_lower = search.lower()
            name = f"{data['first_name']} {data['last_name']}".lower()
            if search_lower not in name and search_lower not in data.get("student_id", "").lower():
                continue
        students.append(Student(**data))
    
    # Sort by name
    students.sort(key=lambda s: f"{s.last_name} {s.first_name}")
    
    total = len(students)
    start = (page - 1) * page_size
    end = start + page_size
    return students[start:end], total


def get_student_name(student_id: str) -> str:
    student = get_student(student_id)
    if student:
        return f"{student.first_name} {student.last_name}"
    return "Unknown"


# ============== CLASS OPERATIONS ==============

def create_class(data: ClassCreate) -> ClassInfo:
    class_id = _generate_id()
    now = _now()
    
    class_info = ClassInfo(
        id=class_id,
        class_code=data.class_code,
        name=data.name,
        subject=data.subject,
        description=data.description,
        room=data.room,
        schedule=data.schedule,
        max_students=data.max_students,
        teacher_id=data.teacher_id,
        teacher_name=get_user_name(data.teacher_id) if data.teacher_id else None,
        enrolled_count=0,
        is_active=True,
        created_at=now,
        updated_at=now,
    )
    _store["classes"][class_id] = class_info.model_dump()
    _store["enrollments"][class_id] = set()
    return class_info


def get_class(class_id: str) -> Optional[ClassInfo]:
    data = _store["classes"].get(class_id)
    if data:
        enrolled_count = len(_store["enrollments"].get(class_id, set()))
        class_data = {**data, "enrolled_count": enrolled_count}
        return ClassInfo(**class_data)
    return None


def update_class(class_id: str, data: ClassUpdate) -> Optional[ClassInfo]:
    if class_id not in _store["classes"]:
        return None
    
    existing = _store["classes"][class_id]
    update_data = data.model_dump(exclude_unset=True)
    update_data["updated_at"] = _now()
    
    if "teacher_id" in update_data and update_data["teacher_id"]:
        update_data["teacher_name"] = get_user_name(update_data["teacher_id"])
    
    for key, value in update_data.items():
        existing[key] = value
    
    _store["classes"][class_id] = existing
    return get_class(class_id)


def delete_class(class_id: str) -> bool:
    if class_id in _store["classes"]:
        del _store["classes"][class_id]
        if class_id in _store["enrollments"]:
            del _store["enrollments"][class_id]
        return True
    return False


def list_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[List[ClassInfo], int]:
    classes = []
    for class_id, data in _store["classes"].items():
        if teacher_id and data.get("teacher_id") != teacher_id:
            continue
        if is_active is not None and data.get("is_active") != is_active:
            continue
        if search:
            search_lower = search.lower()
            if (search_lower not in data["name"].lower() and 
                search_lower not in data.get("class_code", "").lower() and
                search_lower not in (data.get("subject") or "").lower()):
                continue
        
        enrolled_count = len(_store["enrollments"].get(class_id, set()))
        class_data = {**data, "enrolled_count": enrolled_count}
        classes.append(ClassInfo(**class_data))
    
    classes.sort(key=lambda c: c.name)
    
    total = len(classes)
    start = (page - 1) * page_size
    end = start + page_size
    return classes[start:end], total


def get_class_name(class_id: str) -> str:
    class_info = get_class(class_id)
    if class_info:
        return class_info.name
    return "Unknown"


# ============== ENROLLMENT OPERATIONS ==============

def enroll_students(class_id: str, student_ids: List[str]) -> List[str]:
    if class_id not in _store["classes"]:
        return []
    
    if class_id not in _store["enrollments"]:
        _store["enrollments"][class_id] = set()
    
    enrolled = []
    for student_id in student_ids:
        if student_id in _store["students"]:
            _store["enrollments"][class_id].add(student_id)
            enrolled.append(student_id)
    
    return enrolled


def remove_student_from_class(class_id: str, student_id: str) -> bool:
    if class_id in _store["enrollments"]:
        if student_id in _store["enrollments"][class_id]:
            _store["enrollments"][class_id].discard(student_id)
            return True
    return False


def get_class_students(class_id: str) -> List[Student]:
    student_ids = _store["enrollments"].get(class_id, set())
    students = []
    for student_id in student_ids:
        student = get_student(student_id)
        if student and student.status == StudentStatus.ACTIVE:
            students.append(student)
    students.sort(key=lambda s: f"{s.last_name} {s.first_name}")
    return students


def get_student_classes(student_id: str) -> List[ClassInfo]:
    classes = []
    for class_id, enrolled_students in _store["enrollments"].items():
        if student_id in enrolled_students:
            class_info = get_class(class_id)
            if class_info:
                classes.append(class_info)
    return classes


# ============== ATTENDANCE OPERATIONS ==============

def create_attendance(data: AttendanceCreate, marked_by: str) -> AttendanceRecord:
    attendance_id = _generate_id()
    now = _now()
    
    record = AttendanceRecord(
        id=attendance_id,
        student_id=data.student_id,
        student_name=get_student_name(data.student_id),
        class_id=data.class_id,
        class_name=get_class_name(data.class_id),
        date=data.date,
        status=data.status,
        arrival_time=data.arrival_time,
        notes=data.notes,
        marked_by=marked_by,
        marked_by_name=get_user_name(marked_by),
        marked_at=now,
    )
    _store["attendance"][attendance_id] = record.model_dump()
    return record


def get_attendance(attendance_id: str) -> Optional[AttendanceRecord]:
    data = _store["attendance"].get(attendance_id)
    if data:
        return AttendanceRecord(**data)
    return None


def update_attendance(attendance_id: str, data: AttendanceUpdate, updated_by: str) -> Optional[AttendanceRecord]:
    if attendance_id not in _store["attendance"]:
        return None
    
    existing = _store["attendance"][attendance_id]
    update_data = data.model_dump(exclude_unset=True)
    update_data["updated_by"] = updated_by
    update_data["updated_at"] = _now()
    
    for key, value in update_data.items():
        existing[key] = value
    
    _store["attendance"][attendance_id] = existing
    return AttendanceRecord(**existing)


def get_attendance_for_class_date(class_id: str, attendance_date: date) -> List[AttendanceRecord]:
    records = []
    for data in _store["attendance"].values():
        if data["class_id"] == class_id and data["date"] == attendance_date:
            records.append(AttendanceRecord(**data))
    return records


def list_attendance(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    status: Optional[AttendanceStatus] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[List[AttendanceRecord], int]:
    records = []
    for data in _store["attendance"].values():
        if student_id and data["student_id"] != student_id:
            continue
        if class_id and data["class_id"] != class_id:
            continue
        if status and data["status"] != status:
            continue
        if start_date and data["date"] < start_date:
            continue
        if end_date and data["date"] > end_date:
            continue
        records.append(AttendanceRecord(**data))
    
    records.sort(key=lambda r: (r.date, r.class_name, r.student_name), reverse=True)
    
    total = len(records)
    start = (page - 1) * page_size
    end = start + page_size
    return records[start:end], total


def bulk_create_attendance(
    class_id: str,
    attendance_date: date,
    records: List[dict],
    marked_by: str
) -> tuple[List[AttendanceRecord], dict]:
    # Check for existing records
    existing_records = {
        r.student_id: r for r in get_attendance_for_class_date(class_id, attendance_date)
    }
    
    created_records = []
    stats = {"present": 0, "absent": 0, "late": 0, "excused": 0}
    
    for record_data in records:
        student_id = record_data["student_id"]
        status = record_data["status"]
        
        # Count stats
        stats[status.lower()] = stats.get(status.lower(), 0) + 1
        
        if student_id in existing_records:
            # Update existing
            existing = existing_records[student_id]
            update = AttendanceUpdate(
                status=AttendanceStatus(status),
                arrival_time=record_data.get("arrival_time"),
                notes=record_data.get("notes"),
            )
            updated = update_attendance(existing.id, update, marked_by)
            if updated:
                created_records.append(updated)
        else:
            # Create new
            create_data = AttendanceCreate(
                student_id=student_id,
                class_id=class_id,
                date=attendance_date,
                status=AttendanceStatus(status),
                arrival_time=record_data.get("arrival_time"),
                notes=record_data.get("notes"),
            )
            record = create_attendance(create_data, marked_by)
            created_records.append(record)
    
    return created_records, stats


def get_student_attendance_summary(
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> dict:
    records, _ = list_attendance(
        student_id=student_id,
        start_date=start_date,
        end_date=end_date,
        page_size=10000
    )
    
    stats = {
        "total_classes": len(records),
        "present": 0,
        "absent": 0,
        "late": 0,
        "excused": 0,
    }
    
    for r in records:
        status_key = r.status.value.lower()
        stats[status_key] = stats.get(status_key, 0) + 1
    
    total = stats["total_classes"]
    present_count = stats["present"] + stats["late"]  # Late counts as present
    stats["attendance_rate"] = (present_count / total * 100) if total > 0 else 0
    
    return stats


def get_class_attendance_summary(
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> dict:
    records, _ = list_attendance(
        class_id=class_id,
        start_date=start_date,
        end_date=end_date,
        page_size=10000
    )
    
    dates = set(r.date for r in records)
    stats = {
        "total_sessions": len(dates),
        "total_records": len(records),
        "present": 0,
        "absent": 0,
        "late": 0,
        "excused": 0,
    }
    
    for r in records:
        status_key = r.status.value.lower()
        stats[status_key] = stats.get(status_key, 0) + 1
    
    total = stats["total_records"]
    present_count = stats["present"] + stats["late"]
    stats["attendance_rate"] = (present_count / total * 100) if total > 0 else 0
    
    return stats


def get_daily_summary(report_date: date) -> dict:
    records = []
    for data in _store["attendance"].values():
        if data["date"] == report_date:
            records.append(data)
    
    classes = set(r["class_id"] for r in records)
    students = set(r["student_id"] for r in records)
    
    stats = {
        "date": report_date,
        "total_classes": len(classes),
        "total_students": len(students),
        "present": 0,
        "absent": 0,
        "late": 0,
        "excused": 0,
    }
    
    for r in records:
        status_key = r["status"].lower() if isinstance(r["status"], str) else r["status"].value.lower()
        stats[status_key] = stats.get(status_key, 0) + 1
    
    total = len(records)
    present_count = stats["present"] + stats["late"]
    stats["attendance_rate"] = (present_count / total * 100) if total > 0 else 0
    
    return stats


def get_institution_summary(start_date: date, end_date: date) -> dict:
    records = []
    for data in _store["attendance"].values():
        record_date = data["date"]
        if isinstance(record_date, str):
            record_date = date.fromisoformat(record_date)
        if start_date <= record_date <= end_date:
            records.append(data)
    
    total_students = len(_store["students"])
    total_classes = len(_store["classes"])
    
    stats = {
        "present": 0,
        "absent": 0,
        "late": 0,
        "excused": 0,
    }
    
    for r in records:
        status_key = r["status"].lower() if isinstance(r["status"], str) else r["status"].value.lower()
        stats[status_key] = stats.get(status_key, 0) + 1
    
    total = len(records)
    present_count = stats["present"] + stats["late"]
    attendance_rate = (present_count / total * 100) if total > 0 else 0
    
    # Students below threshold (< 85%)
    students_below = 0
    for student_id in _store["students"]:
        summary = get_student_attendance_summary(student_id, start_date, end_date)
        if summary["attendance_rate"] < 85 and summary["total_classes"] > 0:
            students_below += 1
    
    return {
        "date_range_start": start_date,
        "date_range_end": end_date,
        "total_students": total_students,
        "total_classes": total_classes,
        "total_attendance_records": total,
        "overall_attendance_rate": attendance_rate,
        "students_below_threshold": students_below,
    }


def get_dashboard_metrics() -> dict:
    today = _today()
    total_students = len([s for s in _store["students"].values() if s.get("status") == "ACTIVE" or s.get("status") == StudentStatus.ACTIVE])
    total_classes = len([c for c in _store["classes"].values() if c.get("is_active", True)])
    
    # Today's attendance
    daily = get_daily_summary(today)
    
    # Students below threshold (last 30 days)
    start_date = today - timedelta(days=30)
    inst_summary = get_institution_summary(start_date, today)
    
    # Recent absences (last 7 days)
    recent_absences = 0
    week_ago = today - timedelta(days=7)
    for data in _store["attendance"].values():
        record_date = data["date"]
        if isinstance(record_date, str):
            record_date = date.fromisoformat(record_date)
        status = data["status"]
        if isinstance(status, str):
            is_absent = status == "ABSENT"
        else:
            is_absent = status == AttendanceStatus.ABSENT
        if week_ago <= record_date <= today and is_absent:
            recent_absences += 1
    
    # Classes with pending attendance today (no records)
    pending_classes = 0
    for class_id in _store["classes"]:
        if _store["classes"][class_id].get("is_active", True):
            records = get_attendance_for_class_date(class_id, today)
            if len(records) == 0:
                pending_classes += 1
    
    return {
        "total_students": total_students,
        "total_classes": total_classes,
        "todays_attendance_rate": daily["attendance_rate"],
        "students_below_threshold": inst_summary["students_below_threshold"],
        "recent_absences": recent_absences,
        "pending_classes_today": pending_classes,
    }


# ============== SEED DATA ==============

def _seed():
    """Initialize with sample data if store is empty."""
    if _store["users"]:
        return
    
    # Create admin user
    admin = create_user(UserCreate(
        email="admin@school.edu",
        first_name="System",
        last_name="Admin",
        role=UserRole.ADMIN,
        password="admin123"
    ))
    
    # Create teachers
    teachers = []
    teacher_data = [
        ("John", "Smith", "john.smith@school.edu"),
        ("Sarah", "Johnson", "sarah.johnson@school.edu"),
        ("Michael", "Williams", "michael.williams@school.edu"),
    ]
    for first, last, email in teacher_data:
        teacher = create_user(UserCreate(
            email=email,
            first_name=first,
            last_name=last,
            role=UserRole.TEACHER,
            password="teacher123"
        ))
        teachers.append(teacher)
    
    # Create students
    student_data = [
        ("STU001", "Alice", "Anderson", "10th", "alice@student.edu"),
        ("STU002", "Bob", "Brown", "10th", "bob@student.edu"),
        ("STU003", "Charlie", "Clark", "10th", "charlie@student.edu"),
        ("STU004", "Diana", "Davis", "10th", "diana@student.edu"),
        ("STU005", "Edward", "Evans", "11th", "edward@student.edu"),
        ("STU006", "Fiona", "Foster", "11th", "fiona@student.edu"),
        ("STU007", "George", "Garcia", "11th", "george@student.edu"),
        ("STU008", "Hannah", "Hill", "11th", "hannah@student.edu"),
        ("STU009", "Isaac", "Irving", "12th", "isaac@student.edu"),
        ("STU010", "Julia", "Jones", "12th", "julia@student.edu"),
        ("STU011", "Kevin", "King", "12th", "kevin@student.edu"),
        ("STU012", "Laura", "Lee", "12th", "laura@student.edu"),
    ]
    
    students = []
    for sid, first, last, grade, email in student_data:
        student = create_student(StudentCreate(
            student_id=sid,
            first_name=first,
            last_name=last,
            email=email,
            grade=grade,
            enrollment_date=date(2023, 9, 1),
            status=StudentStatus.ACTIVE
        ))
        students.append(student)
    
    # Create classes
    class_data = [
        ("MATH101", "Mathematics 101", "Mathematics", teachers[0].id, "Room 101"),
        ("ENG101", "English Literature", "English", teachers[1].id, "Room 102"),
        ("SCI101", "General Science", "Science", teachers[2].id, "Room 103"),
        ("HIST101", "World History", "History", teachers[0].id, "Room 104"),
        ("ART101", "Introduction to Art", "Art", teachers[1].id, "Room 105"),
    ]
    
    classes = []
    for code, name, subject, teacher_id, room in class_data:
        cls = create_class(ClassCreate(
            class_code=code,
            name=name,
            subject=subject,
            room=room,
            teacher_id=teacher_id,
            max_students=30,
            schedule=ClassSchedule(
                timezone="America/New_York",
                sessions=[
                    {"day_of_week": 1, "start_time": "09:00", "end_time": "10:30"},
                    {"day_of_week": 3, "start_time": "09:00", "end_time": "10:30"},
                    {"day_of_week": 5, "start_time": "09:00", "end_time": "10:30"},
                ]
            )
        ))
        classes.append(cls)
    
    # Enroll students in classes
    # First 8 students in Math and English
    enroll_students(classes[0].id, [s.id for s in students[:8]])
    enroll_students(classes[1].id, [s.id for s in students[:8]])
    
    # Students 4-12 in Science
    enroll_students(classes[2].id, [s.id for s in students[3:]])
    
    # Students 0-6 and 8-10 in History
    enroll_students(classes[3].id, [s.id for s in students[:6]] + [s.id for s in students[8:10]])
    
    # All students in Art
    enroll_students(classes[4].id, [s.id for s in students])
    
    # Create some attendance records for past week
    today = _today()
    for days_ago in range(1, 6):
        attendance_date = today - timedelta(days=days_ago)
        if attendance_date.weekday() >= 5:  # Skip weekends
            continue
        
        for cls in classes[:3]:  # First 3 classes
            enrolled = get_class_students(cls.id)
            records = []
            for i, student in enumerate(enrolled):
                # Most students present, some variation
                if i % 5 == 0:
                    status = AttendanceStatus.LATE
                    arrival = "09:15"
                elif i % 7 == 0:
                    status = AttendanceStatus.ABSENT
                    arrival = None
                elif i % 11 == 0:
                    status = AttendanceStatus.EXCUSED
                    arrival = None
                else:
                    status = AttendanceStatus.PRESENT
                    arrival = None
                
                records.append({
                    "student_id": student.id,
                    "status": status.value,
                    "arrival_time": arrival,
                    "notes": None,
                })
            
            if records:
                bulk_create_attendance(cls.id, attendance_date, records, teachers[0].id)


# Run seed on module load
_seed()
