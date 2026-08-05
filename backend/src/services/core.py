"""In-memory data store with seed data for the Student Attendance API."""

import uuid
from datetime import date, datetime, timedelta
import random

from src.schemas import (
    User, UserRole, ClassModel, Student, Gender, TeacherClass,
    Attendance, AttendanceStatus, Setting
)


# In-memory storage
_store: dict[str, dict[str, any]] = {
    "users": {},
    "classes": {},
    "students": {},
    "teacher_classes": {},
    "attendance": {},
    "settings": {},
}

# Simulated tokens storage (token -> user_id mapping)
_tokens: dict[str, dict[str, str]] = {}


def _now() -> datetime:
    return datetime.now()


def _generate_id() -> str:
    return str(uuid.uuid4())


# ===== USER OPERATIONS =====

def get_user_by_id(user_id: str) -> User | None:
    data = _store["users"].get(user_id)
    return User(**data) if data else None


def get_user_by_email(email: str) -> dict | None:
    for user_data in _store["users"].values():
        if user_data["email"] == email:
            return user_data
    return None


def get_all_users() -> list[User]:
    return [User(**data) for data in _store["users"].values()]


def create_user(email: str, name: str, password_hash: str, role: UserRole, avatar_url: str | None = None) -> User:
    user_id = _generate_id()
    now = _now()
    data = {
        "id": user_id,
        "email": email,
        "name": name,
        "password_hash": password_hash,
        "role": role.value if isinstance(role, UserRole) else role,
        "avatar_url": avatar_url,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = data
    return User(**{k: v for k, v in data.items() if k != "password_hash"})


def update_user(user_id: str, **updates) -> User | None:
    if user_id not in _store["users"]:
        return None
    _store["users"][user_id].update(updates)
    _store["users"][user_id]["updated_at"] = _now()
    data = _store["users"][user_id]
    return User(**{k: v for k, v in data.items() if k != "password_hash"})


# ===== TOKEN OPERATIONS =====

def create_token(user_id: str, current_role: str) -> str:
    token = _generate_id()
    _tokens[token] = {"user_id": user_id, "current_role": current_role}
    return token


def get_token_data(token: str) -> dict | None:
    return _tokens.get(token)


def update_token_role(token: str, new_role: str) -> bool:
    if token in _tokens:
        _tokens[token]["current_role"] = new_role
        return True
    return False


def delete_token(token: str) -> bool:
    if token in _tokens:
        del _tokens[token]
        return True
    return False


# ===== CLASS OPERATIONS =====

def get_class_by_id(class_id: str) -> ClassModel | None:
    data = _store["classes"].get(class_id)
    return ClassModel(**data) if data else None


def get_all_classes() -> list[ClassModel]:
    return [ClassModel(**data) for data in _store["classes"].values() if data.get("is_active", True)]


def create_class(name: str, grade: str, section: str | None, academic_year: str) -> ClassModel:
    class_id = _generate_id()
    now = _now()
    data = {
        "id": class_id,
        "name": name,
        "grade": grade,
        "section": section,
        "academic_year": academic_year,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["classes"][class_id] = data
    return ClassModel(**data)


def update_class(class_id: str, **updates) -> ClassModel | None:
    if class_id not in _store["classes"]:
        return None
    _store["classes"][class_id].update(updates)
    _store["classes"][class_id]["updated_at"] = _now()
    return ClassModel(**_store["classes"][class_id])


# ===== STUDENT OPERATIONS =====

def get_student_by_id(student_id: str) -> Student | None:
    data = _store["students"].get(student_id)
    return Student(**data) if data else None


def get_student_by_student_id(student_id_code: str) -> Student | None:
    for student_data in _store["students"].values():
        if student_data["student_id"] == student_id_code:
            return Student(**student_data)
    return None


def get_all_students(
    search: str | None = None,
    class_id: str | None = None,
    is_active: bool | None = None,
    page: int = 1,
    page_size: int = 20
) -> tuple[list[Student], int]:
    students = list(_store["students"].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s["first_name"].lower()
            or search_lower in s["last_name"].lower()
            or search_lower in s["student_id"].lower()
        ]
    
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    if is_active is not None:
        students = [s for s in students if s.get("is_active", True) == is_active]
    
    total = len(students)
    
    # Sort by name
    students.sort(key=lambda s: (s["last_name"], s["first_name"]))
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = students[start:end]
    
    return [Student(**s) for s in paginated], total


def get_students_by_class(class_id: str) -> list[Student]:
    students = [
        Student(**s) for s in _store["students"].values()
        if s["class_id"] == class_id and s.get("is_active", True)
    ]
    students.sort(key=lambda s: (s.last_name, s.first_name))
    return students


def create_student(**data) -> Student:
    internal_id = _generate_id()
    now = _now()
    record = {
        "id": internal_id,
        **data,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][internal_id] = record
    return Student(**record)


def update_student(student_id: str, **updates) -> Student | None:
    if student_id not in _store["students"]:
        return None
    _store["students"][student_id].update(updates)
    _store["students"][student_id]["updated_at"] = _now()
    return Student(**_store["students"][student_id])


def delete_student(student_id: str) -> bool:
    if student_id not in _store["students"]:
        return False
    _store["students"][student_id]["is_active"] = False
    _store["students"][student_id]["updated_at"] = _now()
    return True


# ===== TEACHER-CLASS OPERATIONS =====

def get_teacher_classes(teacher_id: str) -> list[TeacherClass]:
    return [
        TeacherClass(**tc) for tc in _store["teacher_classes"].values()
        if tc["teacher_id"] == teacher_id
    ]


def get_class_ids_for_teacher(teacher_id: str) -> list[str]:
    return [tc["class_id"] for tc in _store["teacher_classes"].values() if tc["teacher_id"] == teacher_id]


def assign_teacher_to_class(teacher_id: str, class_id: str, is_primary: bool = False) -> TeacherClass:
    tc_id = _generate_id()
    now = _now()
    data = {
        "id": tc_id,
        "teacher_id": teacher_id,
        "class_id": class_id,
        "is_primary": is_primary,
        "created_at": now,
    }
    _store["teacher_classes"][tc_id] = data
    return TeacherClass(**data)


# ===== ATTENDANCE OPERATIONS =====

def get_attendance_by_id(attendance_id: str) -> Attendance | None:
    data = _store["attendance"].get(attendance_id)
    return Attendance(**data) if data else None


def get_attendance_for_class_date(class_id: str, date_val: date) -> list[Attendance]:
    records = [
        Attendance(**a) for a in _store["attendance"].values()
        if a["class_id"] == class_id and a["date"] == date_val
    ]
    return records


def get_attendance_for_student(student_id: str, start_date: date | None = None, end_date: date | None = None) -> list[Attendance]:
    records = []
    for a in _store["attendance"].values():
        if a["student_id"] != student_id:
            continue
        if start_date and a["date"] < start_date:
            continue
        if end_date and a["date"] > end_date:
            continue
        records.append(Attendance(**a))
    records.sort(key=lambda a: a.date, reverse=True)
    return records


def get_all_attendance(
    start_date: date | None = None,
    end_date: date | None = None,
    class_ids: list[str] | None = None,
    student_id: str | None = None,
    status: AttendanceStatus | None = None,
    page: int = 1,
    page_size: int = 20
) -> tuple[list[Attendance], int]:
    records = list(_store["attendance"].values())
    
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    if class_ids:
        records = [r for r in records if r["class_id"] in class_ids]
    if student_id:
        records = [r for r in records if r["student_id"] == student_id]
    if status:
        status_val = status.value if isinstance(status, AttendanceStatus) else status
        records = [r for r in records if r["status"] == status_val]
    
    total = len(records)
    records.sort(key=lambda r: r["date"], reverse=True)
    
    start = (page - 1) * page_size
    end = start + page_size
    paginated = records[start:end]
    
    return [Attendance(**r) for r in paginated], total


def create_attendance(
    student_id: str,
    class_id: str,
    date_val: date,
    status: AttendanceStatus,
    marked_by: str,
    notes: str | None = None
) -> Attendance:
    # Check for existing record
    for att_id, att in _store["attendance"].items():
        if att["student_id"] == student_id and att["class_id"] == class_id and att["date"] == date_val:
            # Update existing
            att["status"] = status.value if isinstance(status, AttendanceStatus) else status
            att["notes"] = notes
            att["marked_by"] = marked_by
            att["updated_at"] = _now()
            return Attendance(**att)
    
    # Create new
    att_id = _generate_id()
    now = _now()
    data = {
        "id": att_id,
        "student_id": student_id,
        "class_id": class_id,
        "date": date_val,
        "status": status.value if isinstance(status, AttendanceStatus) else status,
        "notes": notes,
        "marked_by": marked_by,
        "created_at": now,
        "updated_at": now,
    }
    _store["attendance"][att_id] = data
    return Attendance(**data)


def update_attendance(attendance_id: str, **updates) -> Attendance | None:
    if attendance_id not in _store["attendance"]:
        return None
    for key, value in updates.items():
        if value is not None:
            if isinstance(value, AttendanceStatus):
                _store["attendance"][attendance_id][key] = value.value
            else:
                _store["attendance"][attendance_id][key] = value
    _store["attendance"][attendance_id]["updated_at"] = _now()
    return Attendance(**_store["attendance"][attendance_id])


def get_attendance_stats(
    class_ids: list[str] | None = None,
    start_date: date | None = None,
    end_date: date | None = None
) -> dict:
    records = list(_store["attendance"].values())
    
    if class_ids:
        records = [r for r in records if r["class_id"] in class_ids]
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    total = len(records)
    present = sum(1 for r in records if r["status"] == "present")
    absent = sum(1 for r in records if r["status"] == "absent")
    late = sum(1 for r in records if r["status"] == "late")
    excused = sum(1 for r in records if r["status"] == "excused")
    
    return {
        "total": total,
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "rate": round((present + late) / total * 100, 1) if total > 0 else 0
    }


def get_today_attendance_stats(class_ids: list[str] | None = None) -> dict:
    today = date.today()
    return get_attendance_stats(class_ids=class_ids, start_date=today, end_date=today)


# ===== SETTINGS OPERATIONS =====

def get_setting(key: str) -> Setting | None:
    for s in _store["settings"].values():
        if s["key"] == key:
            return Setting(**s)
    return None


def get_all_settings() -> list[Setting]:
    return [Setting(**s) for s in _store["settings"].values()]


def update_setting(key: str, value: str, updated_by: str, description: str | None = None) -> Setting | None:
    for s_id, s in _store["settings"].items():
        if s["key"] == key:
            s["value"] = value
            s["updated_by"] = updated_by
            s["updated_at"] = _now()
            if description:
                s["description"] = description
            return Setting(**s)
    # Create if not exists
    s_id = _generate_id()
    now = _now()
    data = {
        "id": s_id,
        "key": key,
        "value": value,
        "description": description,
        "updated_by": updated_by,
        "updated_at": now,
    }
    _store["settings"][s_id] = data
    return Setting(**data)


# ===== SEED DATA =====

def _seed():
    """Seed the database with initial data."""
    if _store["users"]:
        return  # Already seeded
    
    now = _now()
    
    # Create users with fixed IDs for predictable relationships
    users_data = [
        {"id": "u1", "email": "admin@school.edu", "name": "John Administrator", "role": "admin", "password_hash": "admin123"},
        {"id": "u2", "email": "smith@school.edu", "name": "Sarah Smith", "role": "teacher", "password_hash": "teacher123"},
        {"id": "u3", "email": "jones@school.edu", "name": "Michael Jones", "role": "teacher", "password_hash": "teacher123"},
        {"id": "u4", "email": "wilson@school.edu", "name": "Emily Wilson", "role": "both", "password_hash": "wilson123"},
        {"id": "u5", "email": "brown@school.edu", "name": "David Brown", "role": "teacher", "password_hash": "teacher123"},
    ]
    
    for u in users_data:
        _store["users"][u["id"]] = {
            **u,
            "avatar_url": None,
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create classes
    classes_data = [
        {"id": "c1", "name": "Mathematics 101", "grade": "9", "section": "A", "academic_year": "2024-2025"},
        {"id": "c2", "name": "English Literature", "grade": "9", "section": "A", "academic_year": "2024-2025"},
        {"id": "c3", "name": "Science", "grade": "9", "section": "B", "academic_year": "2024-2025"},
        {"id": "c4", "name": "History", "grade": "10", "section": "A", "academic_year": "2024-2025"},
        {"id": "c5", "name": "Mathematics 201", "grade": "10", "section": "A", "academic_year": "2024-2025"},
        {"id": "c6", "name": "Physics", "grade": "10", "section": "B", "academic_year": "2024-2025"},
    ]
    
    for c in classes_data:
        _store["classes"][c["id"]] = {
            **c,
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
    
    # Assign teachers to classes
    teacher_classes_data = [
        {"id": "tc1", "teacher_id": "u2", "class_id": "c1", "is_primary": True},
        {"id": "tc2", "teacher_id": "u2", "class_id": "c2", "is_primary": False},
        {"id": "tc3", "teacher_id": "u3", "class_id": "c3", "is_primary": True},
        {"id": "tc4", "teacher_id": "u3", "class_id": "c4", "is_primary": False},
        {"id": "tc5", "teacher_id": "u4", "class_id": "c5", "is_primary": True},
        {"id": "tc6", "teacher_id": "u4", "class_id": "c6", "is_primary": False},
        {"id": "tc7", "teacher_id": "u5", "class_id": "c1", "is_primary": False},
        {"id": "tc8", "teacher_id": "u5", "class_id": "c4", "is_primary": True},
    ]
    
    for tc in teacher_classes_data:
        _store["teacher_classes"][tc["id"]] = {
            **tc,
            "created_at": now,
        }
    
    # Create students - 30 per class (approx 180 total)
    first_names = ["Alice", "Bob", "Carol", "David", "Emma", "Frank", "Grace", "Henry", "Ivy", "Jack",
                   "Kate", "Liam", "Mia", "Noah", "Olivia", "Peter", "Quinn", "Rachel", "Sam", "Tina",
                   "Uma", "Victor", "Wendy", "Xavier", "Yara", "Zach", "Anna", "Ben", "Chloe", "Derek"]
    last_names = ["Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez",
                  "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas",
                  "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson", "White",
                  "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson", "Walker"]
    
    student_counter = 1
    for cls in classes_data:
        for i in range(30):
            student_id = f"STU{student_counter:03d}"
            fname = first_names[i % len(first_names)]
            lname = last_names[(i + int(cls["id"][1])) % len(last_names)]
            gender = random.choice(["male", "female", "other"])
            dob = date(2008 + random.randint(0, 2), random.randint(1, 12), random.randint(1, 28))
            
            internal_id = _generate_id()
            _store["students"][internal_id] = {
                "id": internal_id,
                "student_id": student_id,
                "first_name": fname,
                "last_name": lname,
                "email": f"{fname.lower()}.{lname.lower()}@student.school.edu",
                "phone": f"555-{random.randint(100, 999)}-{random.randint(1000, 9999)}",
                "class_id": cls["id"],
                "date_of_birth": dob,
                "gender": gender,
                "address": f"{random.randint(100, 9999)} Main St, City",
                "guardian_name": f"Mr/Mrs {lname}",
                "guardian_phone": f"555-{random.randint(100, 999)}-{random.randint(1000, 9999)}",
                "photo_url": None,
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            }
            student_counter += 1
    
    # Generate attendance for past 30 days
    # Distribution: ~85% present, 8% absent, 5% late, 2% excused
    status_weights = [("present", 85), ("absent", 8), ("late", 5), ("excused", 2)]
    
    today = date.today()
    for days_ago in range(30):
        att_date = today - timedelta(days=days_ago)
        # Skip weekends
        if att_date.weekday() >= 5:
            continue
        
        for student_data in _store["students"].values():
            # Randomly decide status based on weights
            rand_val = random.randint(1, 100)
            cumulative = 0
            chosen_status = "present"
            for status, weight in status_weights:
                cumulative += weight
                if rand_val <= cumulative:
                    chosen_status = status
                    break
            
            att_id = _generate_id()
            # Random teacher as marker
            marker = random.choice(["u2", "u3", "u4", "u5"])
            
            _store["attendance"][att_id] = {
                "id": att_id,
                "student_id": student_data["id"],
                "class_id": student_data["class_id"],
                "date": att_date,
                "status": chosen_status,
                "notes": None,
                "marked_by": marker,
                "created_at": now,
                "updated_at": now,
            }
    
    # Create default settings
    settings_data = [
        {"key": "school_name", "value": "Springfield High School", "description": "Name of the school"},
        {"key": "academic_year", "value": "2024-2025", "description": "Current academic year"},
        {"key": "attendance_statuses", "value": "present,absent,late,excused", "description": "Available attendance statuses"},
        {"key": "late_threshold_minutes", "value": "15", "description": "Minutes after start to mark as late"},
    ]
    
    for s in settings_data:
        s_id = _generate_id()
        _store["settings"][s_id] = {
            "id": s_id,
            "key": s["key"],
            "value": s["value"],
            "description": s["description"],
            "updated_by": "u1",
            "updated_at": now,
        }


# Seed on module load
_seed()
