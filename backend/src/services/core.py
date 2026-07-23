"""In-memory data store and CRUD operations for Student Attendance Tracking System."""
import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceRecord,
    AttendanceStatus,
    Class,
    Student,
    TeacherClassAssignment,
    User,
    UserRole,
)

# ============== In-Memory Store ==============

_store: dict = {
    "users": {},
    "classes": {},
    "students": {},
    "teacher_classes": {},
    "attendance": {},
}


def _now() -> datetime:
    return datetime.utcnow()


def _uuid() -> str:
    return str(uuid.uuid4())


# ============== User CRUD ==============

def get_users() -> list[User]:
    return [User(**u) for u in _store["users"].values()]


def get_user_by_id(user_id: str) -> Optional[User]:
    data = _store["users"].get(user_id)
    return User(**data) if data else None


def get_user_by_email(email: str) -> Optional[dict]:
    for u in _store["users"].values():
        if u["email"] == email:
            return u
    return None


def create_user(email: str, name: str, role: UserRole, password: str) -> User:
    user_id = _uuid()
    now = _now()
    user_data = {
        "id": user_id,
        "email": email,
        "name": name,
        "role": role.value,
        "password": password,  # In production, this would be hashed
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user_data
    return User(**{k: v for k, v in user_data.items() if k != "password"})


def get_teachers() -> list[User]:
    return [User(**u) for u in _store["users"].values() if u["role"] == "teacher"]


# ============== Class CRUD ==============

def get_classes(is_active: Optional[bool] = None) -> list[Class]:
    classes = list(_store["classes"].values())
    if is_active is not None:
        classes = [c for c in classes if c["is_active"] == is_active]
    return [Class(**c) for c in classes]


def get_class_by_id(class_id: str) -> Optional[Class]:
    data = _store["classes"].get(class_id)
    return Class(**data) if data else None


def create_class(name: str, grade: Optional[str], section: Optional[str], academic_year: str) -> Class:
    class_id = _uuid()
    now = _now()
    class_data = {
        "id": class_id,
        "name": name,
        "grade": grade,
        "section": section,
        "academic_year": academic_year,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["classes"][class_id] = class_data
    return Class(**class_data)


def update_class(class_id: str, **kwargs) -> Optional[Class]:
    if class_id not in _store["classes"]:
        return None
    class_data = _store["classes"][class_id]
    for key, value in kwargs.items():
        if value is not None and key in class_data:
            class_data[key] = value
    class_data["updated_at"] = _now()
    _store["classes"][class_id] = class_data
    return Class(**class_data)


def delete_class(class_id: str) -> bool:
    if class_id in _store["classes"]:
        _store["classes"][class_id]["is_active"] = False
        _store["classes"][class_id]["updated_at"] = _now()
        return True
    return False


# ============== Student CRUD ==============

def get_students(
    class_id: Optional[str] = None,
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 50,
) -> tuple[list[Student], int]:
    students = list(_store["students"].values())
    
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    if is_active is not None:
        students = [s for s in students if s["is_active"] == is_active]
    
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s["first_name"].lower()
            or search_lower in s["last_name"].lower()
            or search_lower in s["student_id"].lower()
        ]
    
    total = len(students)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = students[start:end]
    
    return [Student(**s) for s in paginated], total


def get_student_by_id(student_id: str) -> Optional[Student]:
    data = _store["students"].get(student_id)
    return Student(**data) if data else None


def get_student_by_student_id(student_id: str) -> Optional[Student]:
    for s in _store["students"].values():
        if s["student_id"] == student_id:
            return Student(**s)
    return None


def create_student(
    student_id: str,
    first_name: str,
    last_name: str,
    email: Optional[str] = None,
    class_id: Optional[str] = None,
    parent_phone: Optional[str] = None,
    parent_email: Optional[str] = None,
) -> Student:
    id_ = _uuid()
    now = _now()
    student_data = {
        "id": id_,
        "student_id": student_id,
        "first_name": first_name,
        "last_name": last_name,
        "email": email,
        "class_id": class_id,
        "parent_phone": parent_phone,
        "parent_email": parent_email,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][id_] = student_data
    return Student(**student_data)


def update_student(id_: str, **kwargs) -> Optional[Student]:
    if id_ not in _store["students"]:
        return None
    student_data = _store["students"][id_]
    for key, value in kwargs.items():
        if value is not None and key in student_data:
            student_data[key] = value
    student_data["updated_at"] = _now()
    _store["students"][id_] = student_data
    return Student(**student_data)


def delete_student(id_: str) -> bool:
    if id_ in _store["students"]:
        _store["students"][id_]["is_active"] = False
        _store["students"][id_]["updated_at"] = _now()
        return True
    return False


# ============== Teacher-Class Assignment CRUD ==============

def get_teacher_classes(user_id: str) -> list[Class]:
    assignments = [tc for tc in _store["teacher_classes"].values() if tc["user_id"] == user_id]
    class_ids = [tc["class_id"] for tc in assignments]
    return [Class(**_store["classes"][cid]) for cid in class_ids if cid in _store["classes"]]


def get_class_teachers(class_id: str) -> list[User]:
    assignments = [tc for tc in _store["teacher_classes"].values() if tc["class_id"] == class_id]
    user_ids = [tc["user_id"] for tc in assignments]
    return [User(**_store["users"][uid]) for uid in user_ids if uid in _store["users"]]


def assign_teacher_to_class(user_id: str, class_id: str) -> Optional[TeacherClassAssignment]:
    # Check if assignment already exists
    for tc in _store["teacher_classes"].values():
        if tc["user_id"] == user_id and tc["class_id"] == class_id:
            return TeacherClassAssignment(**tc)
    
    tc_id = _uuid()
    now = _now()
    tc_data = {
        "id": tc_id,
        "user_id": user_id,
        "class_id": class_id,
        "created_at": now,
    }
    _store["teacher_classes"][tc_id] = tc_data
    return TeacherClassAssignment(**tc_data)


def remove_teacher_from_class(user_id: str, class_id: str) -> bool:
    for tc_id, tc in list(_store["teacher_classes"].items()):
        if tc["user_id"] == user_id and tc["class_id"] == class_id:
            del _store["teacher_classes"][tc_id]
            return True
    return False


# ============== Attendance CRUD ==============

def get_attendance_by_class_date(class_id: str, attendance_date: date) -> list[AttendanceRecord]:
    records = [
        AttendanceRecord(**r) for r in _store["attendance"].values()
        if r["class_id"] == class_id and r["date"] == attendance_date
    ]
    return records


def get_attendance_by_student(student_id: str, start_date: Optional[date] = None, end_date: Optional[date] = None) -> list[AttendanceRecord]:
    records = [r for r in _store["attendance"].values() if r["student_id"] == student_id]
    
    if start_date:
        records = [r for r in records if r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r["date"] <= end_date]
    
    return [AttendanceRecord(**r) for r in sorted(records, key=lambda x: x["date"], reverse=True)]


def submit_attendance(
    class_id: str,
    attendance_date: date,
    records: list[dict],
    marked_by: str,
) -> list[AttendanceRecord]:
    now = _now()
    result = []
    
    for record in records:
        student_id = record["student_id"]
        status = record["status"]
        notes = record.get("notes")
        
        # Check if record already exists
        existing_key = None
        for key, existing in _store["attendance"].items():
            if (existing["student_id"] == student_id 
                and existing["class_id"] == class_id 
                and existing["date"] == attendance_date):
                existing_key = key
                break
        
        if existing_key:
            # Update existing record
            _store["attendance"][existing_key]["status"] = status
            _store["attendance"][existing_key]["notes"] = notes
            _store["attendance"][existing_key]["marked_by"] = marked_by
            _store["attendance"][existing_key]["updated_at"] = now
            result.append(AttendanceRecord(**_store["attendance"][existing_key]))
        else:
            # Create new record
            attendance_id = _uuid()
            attendance_data = {
                "id": attendance_id,
                "student_id": student_id,
                "class_id": class_id,
                "date": attendance_date,
                "status": status,
                "notes": notes,
                "marked_by": marked_by,
                "created_at": now,
                "updated_at": now,
            }
            _store["attendance"][attendance_id] = attendance_data
            result.append(AttendanceRecord(**attendance_data))
    
    return result


def get_class_attendance_summary(class_id: str, start_date: date, end_date: date) -> dict:
    records = [
        r for r in _store["attendance"].values()
        if r["class_id"] == class_id
        and r["date"] >= start_date
        and r["date"] <= end_date
    ]
    
    total = len(records)
    present = len([r for r in records if r["status"] == "P"])
    absent = len([r for r in records if r["status"] == "A"])
    late = len([r for r in records if r["status"] == "L"])
    excused = len([r for r in records if r["status"] == "E"])
    
    return {
        "total_records": total,
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "attendance_percentage": (present + late) / total * 100 if total > 0 else 0,
    }


# ============== Seed Data ==============

def _seed():
    """Seed the database with initial data. Idempotent."""
    if _store["users"]:
        return  # Already seeded
    
    # Create admin user
    admin = create_user(
        email="admin@school.com",
        name="Admin User",
        role=UserRole.ADMIN,
        password="admin123",
    )
    
    # Create teachers
    teacher1 = create_user(
        email="john.smith@school.com",
        name="John Smith",
        role=UserRole.TEACHER,
        password="teacher123",
    )
    
    teacher2 = create_user(
        email="sarah.johnson@school.com",
        name="Sarah Johnson",
        role=UserRole.TEACHER,
        password="teacher123",
    )
    
    teacher3 = create_user(
        email="michael.brown@school.com",
        name="Michael Brown",
        role=UserRole.TEACHER,
        password="teacher123",
    )
    
    # Create classes
    class_10a = create_class(
        name="Class 10-A",
        grade="10",
        section="A",
        academic_year="2024-2025",
    )
    
    class_10b = create_class(
        name="Class 10-B",
        grade="10",
        section="B",
        academic_year="2024-2025",
    )
    
    class_9a = create_class(
        name="Class 9-A",
        grade="9",
        section="A",
        academic_year="2024-2025",
    )
    
    class_9b = create_class(
        name="Class 9-B",
        grade="9",
        section="B",
        academic_year="2024-2025",
    )
    
    # Assign teachers to classes
    assign_teacher_to_class(teacher1.id, class_10a.id)
    assign_teacher_to_class(teacher1.id, class_10b.id)
    assign_teacher_to_class(teacher2.id, class_9a.id)
    assign_teacher_to_class(teacher2.id, class_9b.id)
    assign_teacher_to_class(teacher3.id, class_10a.id)
    assign_teacher_to_class(teacher3.id, class_9a.id)
    
    # Create students for Class 10-A
    students_10a = [
        ("STU001", "Alice", "Anderson"),
        ("STU002", "Bob", "Baker"),
        ("STU003", "Charlie", "Clark"),
        ("STU004", "Diana", "Davis"),
        ("STU005", "Edward", "Evans"),
        ("STU006", "Fiona", "Fisher"),
        ("STU007", "George", "Green"),
        ("STU008", "Hannah", "Hill"),
    ]
    
    for sid, fname, lname in students_10a:
        create_student(
            student_id=sid,
            first_name=fname,
            last_name=lname,
            email=f"{fname.lower()}.{lname.lower()}@student.school.com",
            class_id=class_10a.id,
            parent_phone="555-0100",
            parent_email=f"parent.{lname.lower()}@email.com",
        )
    
    # Create students for Class 10-B
    students_10b = [
        ("STU011", "Ivan", "Irving"),
        ("STU012", "Julia", "Jackson"),
        ("STU013", "Kevin", "King"),
        ("STU014", "Laura", "Lee"),
        ("STU015", "Mike", "Miller"),
        ("STU016", "Nancy", "Nelson"),
    ]
    
    for sid, fname, lname in students_10b:
        create_student(
            student_id=sid,
            first_name=fname,
            last_name=lname,
            email=f"{fname.lower()}.{lname.lower()}@student.school.com",
            class_id=class_10b.id,
            parent_phone="555-0200",
            parent_email=f"parent.{lname.lower()}@email.com",
        )
    
    # Create students for Class 9-A
    students_9a = [
        ("STU021", "Oscar", "Owens"),
        ("STU022", "Penny", "Parker"),
        ("STU023", "Quinn", "Quinn"),
        ("STU024", "Rachel", "Roberts"),
        ("STU025", "Sam", "Smith"),
        ("STU026", "Tina", "Taylor"),
        ("STU027", "Uma", "Underwood"),
    ]
    
    for sid, fname, lname in students_9a:
        create_student(
            student_id=sid,
            first_name=fname,
            last_name=lname,
            email=f"{fname.lower()}.{lname.lower()}@student.school.com",
            class_id=class_9a.id,
            parent_phone="555-0300",
            parent_email=f"parent.{lname.lower()}@email.com",
        )
    
    # Create students for Class 9-B
    students_9b = [
        ("STU031", "Victor", "Vaughn"),
        ("STU032", "Wendy", "Williams"),
        ("STU033", "Xavier", "Xavier"),
        ("STU034", "Yolanda", "Young"),
        ("STU035", "Zach", "Zimmerman"),
    ]
    
    for sid, fname, lname in students_9b:
        create_student(
            student_id=sid,
            first_name=fname,
            last_name=lname,
            email=f"{fname.lower()}.{lname.lower()}@student.school.com",
            class_id=class_9b.id,
            parent_phone="555-0400",
            parent_email=f"parent.{lname.lower()}@email.com",
        )
    
    # Create some attendance records for the past week
    today = date.today()
    students_list, _ = get_students()
    
    for days_ago in range(7, 0, -1):
        attendance_date = today - timedelta(days=days_ago)
        if attendance_date.weekday() >= 5:  # Skip weekends
            continue
        
        for student in students_list:
            if not student.class_id:
                continue
            
            # Generate random-ish attendance
            status_options = ["P", "P", "P", "P", "P", "P", "A", "L", "E"]  # Mostly present
            import random
            random.seed(hash(f"{student.id}{attendance_date}"))
            status = random.choice(status_options)
            
            notes = None
            if status == "A":
                notes = "Absent - no notification"
            elif status == "E":
                notes = "Excused - medical appointment"
            
            submit_attendance(
                class_id=student.class_id,
                attendance_date=attendance_date,
                records=[{"student_id": student.id, "status": status, "notes": notes}],
                marked_by=teacher1.id,
            )


# Seed data on module load
_seed()
