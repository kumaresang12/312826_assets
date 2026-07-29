"""In-memory storage and CRUD operations for the attendance system."""

import hashlib
import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceStatus,
    UserRole,
)

# In-memory storage
_store: dict = {
    "users": {},
    "students": {},
    "classes": {},
    "attendance": {},
    "teacher_classes": {},  # user_id -> set of class_ids
    "class_students": {},   # class_id -> set of student_ids
    "sessions": {},         # token -> user_id
}


def _hash_password(password: str) -> str:
    """Simple password hashing for demo purposes."""
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed


def _generate_token() -> str:
    """Generate a simple session token."""
    return str(uuid.uuid4())


# User operations
def create_user(
    username: str,
    password: str,
    email: str,
    first_name: str,
    last_name: str,
    role: UserRole,
) -> dict:
    """Create a new user."""
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "username": username,
        "password_hash": _hash_password(password),
        "email": email,
        "first_name": first_name,
        "last_name": last_name,
        "role": role,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    return user


def get_user_by_id(user_id: str) -> Optional[dict]:
    """Get user by ID."""
    return _store["users"].get(user_id)


def get_user_by_username(username: str) -> Optional[dict]:
    """Get user by username."""
    for user in _store["users"].values():
        if user["username"] == username:
            return user
    return None


def authenticate_user(username: str, password: str) -> Optional[dict]:
    """Authenticate user and return user dict if valid."""
    user = get_user_by_username(username)
    if user and user["is_active"] and _verify_password(password, user["password_hash"]):
        return user
    return None


def create_session(user_id: str) -> str:
    """Create a session token for user."""
    token = _generate_token()
    _store["sessions"][token] = {
        "user_id": user_id,
        "created_at": datetime.utcnow(),
    }
    return token


def get_session_user(token: str) -> Optional[dict]:
    """Get user from session token."""
    session = _store["sessions"].get(token)
    if session:
        # Check 8-hour expiry
        if datetime.utcnow() - session["created_at"] < timedelta(hours=8):
            return get_user_by_id(session["user_id"])
        # Expired, remove session
        del _store["sessions"][token]
    return None


def delete_session(token: str) -> bool:
    """Delete a session."""
    if token in _store["sessions"]:
        del _store["sessions"][token]
        return True
    return False


# Student operations
def create_student(
    student_id: str,
    first_name: str,
    last_name: str,
    email: Optional[str] = None,
) -> dict:
    """Create a new student."""
    id_ = str(uuid.uuid4())
    now = datetime.utcnow()
    student = {
        "id": id_,
        "student_id": student_id,
        "first_name": first_name,
        "last_name": last_name,
        "email": email,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][id_] = student
    return student


def get_student_by_id(student_id: str) -> Optional[dict]:
    """Get student by internal ID."""
    return _store["students"].get(student_id)


def get_student_by_school_id(school_id: str) -> Optional[dict]:
    """Get student by school-assigned ID."""
    for student in _store["students"].values():
        if student["student_id"] == school_id:
            return student
    return None


def get_all_students(active_only: bool = True) -> list[dict]:
    """Get all students."""
    students = list(_store["students"].values())
    if active_only:
        students = [s for s in students if s["is_active"]]
    return sorted(students, key=lambda x: (x["last_name"], x["first_name"]))


def update_student(student_id: str, updates: dict) -> Optional[dict]:
    """Update a student."""
    student = _store["students"].get(student_id)
    if student:
        for key, value in updates.items():
            if value is not None and key in student:
                student[key] = value
        student["updated_at"] = datetime.utcnow()
        return student
    return None


def delete_student(student_id: str) -> bool:
    """Soft delete a student."""
    student = _store["students"].get(student_id)
    if student:
        student["is_active"] = False
        student["updated_at"] = datetime.utcnow()
        return True
    return False


# Class operations
def create_class(
    name: str,
    grade: str,
    section: Optional[str],
    academic_year: str,
) -> dict:
    """Create a new class."""
    id_ = str(uuid.uuid4())
    now = datetime.utcnow()
    cls = {
        "id": id_,
        "name": name,
        "grade": grade,
        "section": section,
        "academic_year": academic_year,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["classes"][id_] = cls
    _store["class_students"][id_] = set()
    return cls


def get_class_by_id(class_id: str) -> Optional[dict]:
    """Get class by ID."""
    return _store["classes"].get(class_id)


def get_all_classes(active_only: bool = True) -> list[dict]:
    """Get all classes."""
    classes = list(_store["classes"].values())
    if active_only:
        classes = [c for c in classes if c["is_active"]]
    return sorted(classes, key=lambda x: (x["grade"], x["name"]))


def update_class(class_id: str, updates: dict) -> Optional[dict]:
    """Update a class."""
    cls = _store["classes"].get(class_id)
    if cls:
        for key, value in updates.items():
            if value is not None and key in cls:
                cls[key] = value
        cls["updated_at"] = datetime.utcnow()
        return cls
    return None


def delete_class(class_id: str) -> bool:
    """Soft delete a class."""
    cls = _store["classes"].get(class_id)
    if cls:
        cls["is_active"] = False
        cls["updated_at"] = datetime.utcnow()
        return True
    return False


# Class-Student assignment
def assign_students_to_class(class_id: str, student_ids: list[str]) -> bool:
    """Assign students to a class."""
    if class_id not in _store["classes"]:
        return False
    if class_id not in _store["class_students"]:
        _store["class_students"][class_id] = set()
    for sid in student_ids:
        if sid in _store["students"]:
            _store["class_students"][class_id].add(sid)
    return True


def remove_student_from_class(class_id: str, student_id: str) -> bool:
    """Remove a student from a class."""
    if class_id in _store["class_students"]:
        _store["class_students"][class_id].discard(student_id)
        return True
    return False


def get_students_in_class(class_id: str) -> list[dict]:
    """Get all students in a class."""
    student_ids = _store["class_students"].get(class_id, set())
    students = []
    for sid in student_ids:
        student = _store["students"].get(sid)
        if student and student["is_active"]:
            students.append(student)
    return sorted(students, key=lambda x: (x["last_name"], x["first_name"]))


# Teacher-Class assignment
def assign_teacher_to_class(user_id: str, class_id: str) -> bool:
    """Assign a teacher to a class."""
    user = _store["users"].get(user_id)
    if not user or user["role"] != UserRole.TEACHER:
        return False
    if class_id not in _store["classes"]:
        return False
    if user_id not in _store["teacher_classes"]:
        _store["teacher_classes"][user_id] = set()
    _store["teacher_classes"][user_id].add(class_id)
    return True


def remove_teacher_from_class(user_id: str, class_id: str) -> bool:
    """Remove a teacher from a class."""
    if user_id in _store["teacher_classes"]:
        _store["teacher_classes"][user_id].discard(class_id)
        return True
    return False


def get_teacher_classes(user_id: str) -> list[dict]:
    """Get all classes assigned to a teacher."""
    class_ids = _store["teacher_classes"].get(user_id, set())
    classes = []
    for cid in class_ids:
        cls = _store["classes"].get(cid)
        if cls and cls["is_active"]:
            classes.append(cls)
    return sorted(classes, key=lambda x: (x["grade"], x["name"]))


# Attendance operations
def create_or_update_attendance(
    class_id: str,
    attendance_date: date,
    records: list[dict],
    marked_by: str,
) -> list[dict]:
    """Create or update attendance records."""
    now = datetime.utcnow()
    results = []
    
    for record in records:
        student_id = record["student_id"]
        status = record["status"]
        notes = record.get("notes")
        
        # Find existing record
        existing_id = None
        for att_id, att in _store["attendance"].items():
            if (att["student_id"] == student_id and 
                att["class_id"] == class_id and 
                att["date"] == attendance_date):
                existing_id = att_id
                break
        
        if existing_id:
            # Update existing
            _store["attendance"][existing_id].update({
                "status": status,
                "notes": notes,
                "marked_by": marked_by,
                "updated_at": now,
            })
            results.append(_store["attendance"][existing_id])
        else:
            # Create new
            att_id = str(uuid.uuid4())
            attendance = {
                "id": att_id,
                "student_id": student_id,
                "class_id": class_id,
                "date": attendance_date,
                "status": status,
                "marked_by": marked_by,
                "notes": notes,
                "created_at": now,
                "updated_at": now,
            }
            _store["attendance"][att_id] = attendance
            results.append(attendance)
    
    return results


def get_attendance_for_class_date(class_id: str, attendance_date: date) -> list[dict]:
    """Get attendance records for a class on a specific date."""
    records = []
    for att in _store["attendance"].values():
        if att["class_id"] == class_id and att["date"] == attendance_date:
            records.append(att)
    return records


def get_attendance_by_filters(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    class_ids: Optional[list[str]] = None,
    student_id: Optional[str] = None,
) -> list[dict]:
    """Get attendance records with filters."""
    records = []
    for att in _store["attendance"].values():
        if start_date and att["date"] < start_date:
            continue
        if end_date and att["date"] > end_date:
            continue
        if class_ids and att["class_id"] not in class_ids:
            continue
        if student_id and att["student_id"] != student_id:
            continue
        records.append(att)
    return sorted(records, key=lambda x: x["date"], reverse=True)


def get_attendance_summary() -> dict:
    """Get summary statistics for attendance."""
    today = date.today()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    
    total_students = len([s for s in _store["students"].values() if s["is_active"]])
    
    # Today's attendance
    today_records = [a for a in _store["attendance"].values() if a["date"] == today]
    today_present = len([a for a in today_records if a["status"] in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]])
    today_pct = (today_present / len(today_records) * 100) if today_records else 0
    
    # Weekly average
    week_records = [a for a in _store["attendance"].values() if a["date"] >= week_ago]
    week_present = len([a for a in week_records if a["status"] in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]])
    week_pct = (week_present / len(week_records) * 100) if week_records else 0
    
    # Monthly average
    month_records = [a for a in _store["attendance"].values() if a["date"] >= month_ago]
    month_present = len([a for a in month_records if a["status"] in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]])
    month_pct = (month_present / len(month_records) * 100) if month_records else 0
    
    return {
        "total_students": total_students,
        "todays_attendance_pct": round(today_pct, 1),
        "weekly_average_pct": round(week_pct, 1),
        "monthly_average_pct": round(month_pct, 1),
    }


def get_attendance_trends(
    start_date: date,
    end_date: date,
    class_ids: Optional[list[str]] = None,
) -> list[dict]:
    """Get attendance trends over a date range."""
    records = get_attendance_by_filters(start_date, end_date, class_ids)
    
    # Group by date
    by_date: dict[date, list] = {}
    for r in records:
        d = r["date"]
        if d not in by_date:
            by_date[d] = []
        by_date[d].append(r)
    
    trends = []
    current = start_date
    while current <= end_date:
        day_records = by_date.get(current, [])
        total = len(day_records)
        present = len([r for r in day_records if r["status"] in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]])
        pct = (present / total * 100) if total > 0 else 0
        
        trends.append({
            "date": current,
            "attendance_pct": round(pct, 1),
            "total_students": total,
            "present_count": present,
        })
        current += timedelta(days=1)
    
    return trends


def get_class_comparison(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> list[dict]:
    """Get attendance comparison across classes."""
    classes = get_all_classes(active_only=True)
    comparison = []
    
    for cls in classes:
        records = get_attendance_by_filters(start_date, end_date, [cls["id"]])
        total = len(records)
        present = len([r for r in records if r["status"] in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]])
        pct = (present / total * 100) if total > 0 else 0
        
        comparison.append({
            "class_id": cls["id"],
            "class_name": f"{cls['name']} ({cls['grade']})",
            "attendance_pct": round(pct, 1),
            "total_students": len(get_students_in_class(cls["id"])),
        })
    
    return sorted(comparison, key=lambda x: x["attendance_pct"], reverse=True)


def get_low_attendance_students(threshold: float = 75.0) -> list[dict]:
    """Get students with attendance below threshold."""
    students = get_all_students(active_only=True)
    low_attendance = []
    
    for student in students:
        records = get_attendance_by_filters(student_id=student["id"])
        total = len(records)
        if total == 0:
            # No records means 0% attendance
            low_attendance.append({
                "student_id": student["id"],
                "student_school_id": student["student_id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "attendance_pct": 0.0,
                "total_days": 0,
                "present_days": 0,
            })
            continue
            
        present = len([r for r in records if r["status"] in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]])
        # Excused doesn't count against
        excused = len([r for r in records if r["status"] == AttendanceStatus.EXCUSED])
        effective_total = total - excused
        
        if effective_total > 0:
            pct = (present / effective_total * 100)
        else:
            pct = 100.0  # All excused
        
        if pct < threshold:
            low_attendance.append({
                "student_id": student["id"],
                "student_school_id": student["student_id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "attendance_pct": round(pct, 1),
                "total_days": total,
                "present_days": present,
            })
    
    return sorted(low_attendance, key=lambda x: x["attendance_pct"])


def search_students(query: str) -> list[dict]:
    """Search students by name or ID."""
    query = query.lower()
    results = []
    for student in _store["students"].values():
        if not student["is_active"]:
            continue
        if (query in student["first_name"].lower() or 
            query in student["last_name"].lower() or
            query in student["student_id"].lower()):
            results.append(student)
    return sorted(results, key=lambda x: (x["last_name"], x["first_name"]))


def _seed():
    """Seed the database with initial data."""
    if _store["users"]:
        return  # Already seeded
    
    # Create admin user
    admin = create_user(
        username="admin",
        password="admin123",
        email="admin@school.edu",
        first_name="System",
        last_name="Administrator",
        role=UserRole.ADMIN,
    )
    
    # Create teacher users
    teacher1 = create_user(
        username="jsmith",
        password="teacher123",
        email="jsmith@school.edu",
        first_name="John",
        last_name="Smith",
        role=UserRole.TEACHER,
    )
    
    teacher2 = create_user(
        username="mjohnson",
        password="teacher123",
        email="mjohnson@school.edu",
        first_name="Mary",
        last_name="Johnson",
        role=UserRole.TEACHER,
    )
    
    # Create classes
    class1 = create_class(
        name="Mathematics",
        grade="10th Grade",
        section="A",
        academic_year="2024-25",
    )
    
    class2 = create_class(
        name="English",
        grade="10th Grade",
        section="A",
        academic_year="2024-25",
    )
    
    class3 = create_class(
        name="Science",
        grade="9th Grade",
        section="B",
        academic_year="2024-25",
    )
    
    class4 = create_class(
        name="History",
        grade="11th Grade",
        section="A",
        academic_year="2024-25",
    )
    
    # Create students
    students = []
    student_data = [
        ("S001", "Alice", "Anderson"),
        ("S002", "Bob", "Brown"),
        ("S003", "Carol", "Chen"),
        ("S004", "David", "Davis"),
        ("S005", "Emma", "Evans"),
        ("S006", "Frank", "Foster"),
        ("S007", "Grace", "Garcia"),
        ("S008", "Henry", "Hill"),
        ("S009", "Ivy", "Irwin"),
        ("S010", "Jack", "Jones"),
        ("S011", "Katie", "King"),
        ("S012", "Leo", "Lee"),
        ("S013", "Mia", "Miller"),
        ("S014", "Noah", "Nelson"),
        ("S015", "Olivia", "O'Brien"),
    ]
    
    for sid, fname, lname in student_data:
        student = create_student(
            student_id=sid,
            first_name=fname,
            last_name=lname,
            email=f"{fname.lower()}.{lname.lower()}@student.school.edu",
        )
        students.append(student)
    
    # Assign students to classes
    assign_students_to_class(class1["id"], [s["id"] for s in students[:10]])
    assign_students_to_class(class2["id"], [s["id"] for s in students[:10]])
    assign_students_to_class(class3["id"], [s["id"] for s in students[5:15]])
    assign_students_to_class(class4["id"], [s["id"] for s in students[3:12]])
    
    # Assign teachers to classes
    assign_teacher_to_class(teacher1["id"], class1["id"])
    assign_teacher_to_class(teacher1["id"], class2["id"])
    assign_teacher_to_class(teacher2["id"], class3["id"])
    assign_teacher_to_class(teacher2["id"], class4["id"])
    
    # Create some historical attendance data
    today = date.today()
    statuses = [AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, 
                AttendanceStatus.PRESENT, AttendanceStatus.ABSENT, AttendanceStatus.LATE,
                AttendanceStatus.EXCUSED, AttendanceStatus.PRESENT]
    
    for days_ago in range(14):
        att_date = today - timedelta(days=days_ago)
        # Skip weekends
        if att_date.weekday() >= 5:
            continue
            
        # Class 1
        class1_students = get_students_in_class(class1["id"])
        records1 = []
        for i, s in enumerate(class1_students):
            records1.append({
                "student_id": s["id"],
                "status": statuses[(i + days_ago) % len(statuses)],
            })
        create_or_update_attendance(class1["id"], att_date, records1, teacher1["id"])
        
        # Class 2
        class2_students = get_students_in_class(class2["id"])
        records2 = []
        for i, s in enumerate(class2_students):
            records2.append({
                "student_id": s["id"],
                "status": statuses[(i + days_ago + 2) % len(statuses)],
            })
        create_or_update_attendance(class2["id"], att_date, records2, teacher1["id"])
        
        # Class 3
        class3_students = get_students_in_class(class3["id"])
        records3 = []
        for i, s in enumerate(class3_students):
            records3.append({
                "student_id": s["id"],
                "status": statuses[(i + days_ago + 1) % len(statuses)],
            })
        create_or_update_attendance(class3["id"], att_date, records3, teacher2["id"])
        
        # Class 4
        class4_students = get_students_in_class(class4["id"])
        records4 = []
        for i, s in enumerate(class4_students):
            records4.append({
                "student_id": s["id"],
                "status": statuses[(i + days_ago + 3) % len(statuses)],
            })
        create_or_update_attendance(class4["id"], att_date, records4, teacher2["id"])


# Run seed on module load
_seed()
