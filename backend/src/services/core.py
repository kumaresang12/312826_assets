import uuid
from datetime import datetime, date, timedelta
from typing import Dict, List, Optional, Any
from src.schemas import (
    UserRole, AttendanceStatus, StudentStatus, EnrollmentStatus,
    ClassSchedule, ScheduleSession
)

# In-memory data store
_store: Dict[str, Dict[str, Any]] = {
    "users": {},
    "students": {},
    "classes": {},
    "enrollments": {},
    "attendance": {},
    "audit_logs": {},
}


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ============ USER CRUD ============

def create_user(
    email: str,
    password: str,
    first_name: str,
    last_name: str,
    role: UserRole
) -> dict:
    user_id = str(uuid.uuid4())
    now = _now()
    user = {
        "id": user_id,
        "email": email,
        "password_hash": password,  # In production, hash this
        "first_name": first_name,
        "last_name": last_name,
        "role": role,
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    return user


def get_user(user_id: str) -> Optional[dict]:
    return _store["users"].get(user_id)


def get_users(role: Optional[UserRole] = None) -> List[dict]:
    users = list(_store["users"].values())
    if role:
        users = [u for u in users if u["role"] == role]
    return users


def get_user_by_email(email: str) -> Optional[dict]:
    for user in _store["users"].values():
        if user["email"] == email:
            return user
    return None


# ============ STUDENT CRUD ============

def create_student(
    student_id: str,
    first_name: str,
    last_name: str,
    email: str,
    phone: Optional[str] = None,
    grade: Optional[str] = None,
    date_of_birth: Optional[date] = None,
    enrollment_date: Optional[date] = None
) -> dict:
    id = str(uuid.uuid4())
    now = _now()
    student = {
        "id": id,
        "user_id": None,
        "student_id": student_id,
        "first_name": first_name,
        "last_name": last_name,
        "email": email,
        "phone": phone,
        "grade": grade,
        "date_of_birth": date_of_birth,
        "enrollment_date": enrollment_date or _today(),
        "status": StudentStatus.ACTIVE,
        "created_at": now,
        "updated_at": now,
    }
    _store["students"][id] = student
    return student


def get_student(id: str) -> Optional[dict]:
    return _store["students"].get(id)


def get_student_by_student_id(student_id: str) -> Optional[dict]:
    for student in _store["students"].values():
        if student["student_id"] == student_id:
            return student
    return None


def get_students(
    status: Optional[StudentStatus] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> tuple[List[dict], int]:
    students = list(_store["students"].values())
    
    if status:
        students = [s for s in students if s["status"] == status]
    if grade:
        students = [s for s in students if s["grade"] == grade]
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s["first_name"].lower()
            or search_lower in s["last_name"].lower()
            or search_lower in s["student_id"].lower()
            or search_lower in s["email"].lower()
        ]
    
    total = len(students)
    start = (page - 1) * page_size
    end = start + page_size
    return students[start:end], total


def update_student(id: str, updates: dict) -> Optional[dict]:
    student = _store["students"].get(id)
    if not student:
        return None
    
    for key, value in updates.items():
        if value is not None and key in student:
            student[key] = value
    student["updated_at"] = _now()
    return student


def delete_student(id: str) -> bool:
    if id in _store["students"]:
        _store["students"][id]["status"] = StudentStatus.INACTIVE
        _store["students"][id]["updated_at"] = _now()
        return True
    return False


# ============ CLASS CRUD ============

def create_class(
    class_code: str,
    name: str,
    subject: Optional[str] = None,
    description: Optional[str] = None,
    room: Optional[str] = None,
    teacher_id: Optional[str] = None,
    schedule: Optional[dict] = None,
    max_students: int = 30
) -> dict:
    id = str(uuid.uuid4())
    now = _now()
    cls = {
        "id": id,
        "class_code": class_code,
        "name": name,
        "subject": subject,
        "description": description,
        "room": room,
        "teacher_id": teacher_id,
        "schedule": schedule,
        "max_students": max_students,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["classes"][id] = cls
    return cls


def get_class(id: str) -> Optional[dict]:
    return _store["classes"].get(id)


def get_class_by_code(class_code: str) -> Optional[dict]:
    for cls in _store["classes"].values():
        if cls["class_code"] == class_code:
            return cls
    return None


def get_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> tuple[List[dict], int]:
    classes = list(_store["classes"].values())
    
    if teacher_id:
        classes = [c for c in classes if c["teacher_id"] == teacher_id]
    if is_active is not None:
        classes = [c for c in classes if c["is_active"] == is_active]
    if search:
        search_lower = search.lower()
        classes = [
            c for c in classes
            if search_lower in c["name"].lower()
            or search_lower in c["class_code"].lower()
            or (c["subject"] and search_lower in c["subject"].lower())
        ]
    
    # Add enrolled count and teacher name to each class
    for cls in classes:
        cls["enrolled_count"] = len([
            e for e in _store["enrollments"].values()
            if e["class_id"] == cls["id"] and e["status"] == EnrollmentStatus.ACTIVE
        ])
        if cls["teacher_id"]:
            teacher = get_user(cls["teacher_id"])
            cls["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
        else:
            cls["teacher_name"] = None
    
    total = len(classes)
    start = (page - 1) * page_size
    end = start + page_size
    return classes[start:end], total


def update_class(id: str, updates: dict) -> Optional[dict]:
    cls = _store["classes"].get(id)
    if not cls:
        return None
    
    for key, value in updates.items():
        if value is not None and key in cls:
            cls[key] = value
    cls["updated_at"] = _now()
    return cls


def delete_class(id: str) -> bool:
    if id in _store["classes"]:
        _store["classes"][id]["is_active"] = False
        _store["classes"][id]["updated_at"] = _now()
        return True
    return False


# ============ ENROLLMENT CRUD ============

def create_enrollment(student_id: str, class_id: str) -> Optional[dict]:
    # Check for duplicate
    for enrollment in _store["enrollments"].values():
        if (enrollment["student_id"] == student_id 
            and enrollment["class_id"] == class_id 
            and enrollment["status"] == EnrollmentStatus.ACTIVE):
            return None
    
    id = str(uuid.uuid4())
    now = _now()
    enrollment = {
        "id": id,
        "student_id": student_id,
        "class_id": class_id,
        "enrolled_at": now,
        "status": EnrollmentStatus.ACTIVE,
    }
    _store["enrollments"][id] = enrollment
    return enrollment


def get_enrollment(id: str) -> Optional[dict]:
    return _store["enrollments"].get(id)


def get_enrollments_by_class(class_id: str) -> List[dict]:
    enrollments = [
        e for e in _store["enrollments"].values()
        if e["class_id"] == class_id and e["status"] == EnrollmentStatus.ACTIVE
    ]
    
    result = []
    for enrollment in enrollments:
        student = get_student(enrollment["student_id"])
        if student:
            result.append({
                "enrollment_id": enrollment["id"],
                "student_id": student["id"],
                "student_code": student["student_id"],
                "first_name": student["first_name"],
                "last_name": student["last_name"],
                "email": student["email"],
                "grade": student["grade"],
                "enrolled_at": enrollment["enrolled_at"],
            })
    return result


def get_enrollments_by_student(student_id: str) -> List[dict]:
    return [
        e for e in _store["enrollments"].values()
        if e["student_id"] == student_id and e["status"] == EnrollmentStatus.ACTIVE
    ]


def remove_enrollment(student_id: str, class_id: str) -> bool:
    for eid, enrollment in _store["enrollments"].items():
        if (enrollment["student_id"] == student_id 
            and enrollment["class_id"] == class_id 
            and enrollment["status"] == EnrollmentStatus.ACTIVE):
            enrollment["status"] = EnrollmentStatus.DROPPED
            return True
    return False


# ============ ATTENDANCE CRUD ============

def create_attendance_record(
    student_id: str,
    class_id: str,
    date_val: date,
    status: AttendanceStatus,
    marked_by: str,
    arrival_time: Optional[str] = None,
    notes: Optional[str] = None
) -> dict:
    # Check for existing record
    existing = get_attendance_by_student_class_date(student_id, class_id, date_val)
    if existing:
        return update_attendance(
            existing["id"],
            {"status": status, "arrival_time": arrival_time, "notes": notes},
            marked_by
        )
    
    id = str(uuid.uuid4())
    now = _now()
    
    student = get_student(student_id)
    cls = get_class(class_id)
    
    record = {
        "id": id,
        "student_id": student_id,
        "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown",
        "class_id": class_id,
        "class_name": cls["name"] if cls else "Unknown",
        "date": date_val,
        "status": status,
        "arrival_time": arrival_time,
        "notes": notes,
        "marked_by": marked_by,
        "marked_at": now,
        "updated_by": None,
        "updated_at": None,
    }
    _store["attendance"][id] = record
    return record


def get_attendance(id: str) -> Optional[dict]:
    return _store["attendance"].get(id)


def get_attendance_by_student_class_date(
    student_id: str, 
    class_id: str, 
    date_val: date
) -> Optional[dict]:
    for record in _store["attendance"].values():
        if (record["student_id"] == student_id 
            and record["class_id"] == class_id 
            and record["date"] == date_val):
            return record
    return None


def get_attendance_records(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[AttendanceStatus] = None,
    page: int = 1,
    page_size: int = 50
) -> tuple[List[dict], int]:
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
    
    # Sort by date descending
    records.sort(key=lambda x: x["date"], reverse=True)
    
    total = len(records)
    start = (page - 1) * page_size
    end = start + page_size
    return records[start:end], total


def update_attendance(id: str, updates: dict, updated_by: str) -> Optional[dict]:
    record = _store["attendance"].get(id)
    if not record:
        return None
    
    # Create audit log
    create_audit_log(
        attendance_id=id,
        previous_status=record["status"],
        new_status=updates.get("status", record["status"]),
        previous_notes=record["notes"],
        new_notes=updates.get("notes"),
        changed_by=updated_by
    )
    
    for key, value in updates.items():
        if key in record:
            record[key] = value
    record["updated_by"] = updated_by
    record["updated_at"] = _now()
    return record


def bulk_create_attendance(
    class_id: str,
    date_val: date,
    records: List[dict],
    marked_by: str
) -> dict:
    cls = get_class(class_id)
    created_records = []
    
    for rec in records:
        record = create_attendance_record(
            student_id=rec["student_id"],
            class_id=class_id,
            date_val=date_val,
            status=rec["status"],
            marked_by=marked_by,
            arrival_time=rec.get("arrival_time"),
            notes=rec.get("notes")
        )
        created_records.append(record)
    
    # Calculate summary
    present = sum(1 for r in created_records if r["status"] == AttendanceStatus.PRESENT)
    absent = sum(1 for r in created_records if r["status"] == AttendanceStatus.ABSENT)
    late = sum(1 for r in created_records if r["status"] == AttendanceStatus.LATE)
    excused = sum(1 for r in created_records if r["status"] == AttendanceStatus.EXCUSED)
    total = len(created_records)
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0
    
    return {
        "class_id": class_id,
        "date": date_val,
        "total_students": total,
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "attendance_rate": round(attendance_rate, 1),
        "records": created_records,
    }


# ============ AUDIT LOGS ============

def create_audit_log(
    attendance_id: str,
    previous_status: Optional[AttendanceStatus],
    new_status: AttendanceStatus,
    previous_notes: Optional[str],
    new_notes: Optional[str],
    changed_by: str,
    change_reason: Optional[str] = None
) -> dict:
    id = str(uuid.uuid4())
    log = {
        "id": id,
        "attendance_id": attendance_id,
        "previous_status": previous_status,
        "new_status": new_status,
        "previous_notes": previous_notes,
        "new_notes": new_notes,
        "changed_by": changed_by,
        "changed_at": _now(),
        "change_reason": change_reason,
    }
    _store["audit_logs"][id] = log
    return log


def get_audit_logs(attendance_id: str) -> List[dict]:
    return [
        log for log in _store["audit_logs"].values()
        if log["attendance_id"] == attendance_id
    ]


# ============ REPORTING ============

def get_attendance_summary(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> dict:
    records, _ = get_attendance_records(
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
        page_size=10000
    )
    
    total = len(records)
    present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT)
    absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT)
    late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE)
    excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED)
    
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0
    
    return {
        "total_records": total,
        "present_count": present,
        "absent_count": absent,
        "late_count": late,
        "excused_count": excused,
        "attendance_rate": round(attendance_rate, 1),
    }


def get_daily_report(report_date: date) -> dict:
    records, _ = get_attendance_records(
        date_from=report_date,
        date_to=report_date,
        page_size=10000
    )
    
    # Group by class
    class_breakdown = {}
    for r in records:
        if r["class_id"] not in class_breakdown:
            cls = get_class(r["class_id"])
            class_breakdown[r["class_id"]] = {
                "class_id": r["class_id"],
                "class_name": cls["name"] if cls else "Unknown",
                "present": 0,
                "absent": 0,
                "late": 0,
                "excused": 0,
                "total": 0,
            }
        class_breakdown[r["class_id"]]["total"] += 1
        if r["status"] == AttendanceStatus.PRESENT:
            class_breakdown[r["class_id"]]["present"] += 1
        elif r["status"] == AttendanceStatus.ABSENT:
            class_breakdown[r["class_id"]]["absent"] += 1
        elif r["status"] == AttendanceStatus.LATE:
            class_breakdown[r["class_id"]]["late"] += 1
        elif r["status"] == AttendanceStatus.EXCUSED:
            class_breakdown[r["class_id"]]["excused"] += 1
    
    total = len(records)
    present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT)
    absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT)
    late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE)
    excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED)
    
    # Get unique students
    unique_students = set(r["student_id"] for r in records)
    
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0
    
    return {
        "date": report_date,
        "total_classes": len(class_breakdown),
        "total_students": len(unique_students),
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "attendance_rate": round(attendance_rate, 1),
        "class_breakdown": list(class_breakdown.values()),
    }


def get_student_report(student_id: str, date_from: Optional[date] = None, date_to: Optional[date] = None) -> dict:
    student = get_student(student_id)
    if not student:
        return None
    
    summary = get_attendance_summary(student_id=student_id, date_from=date_from, date_to=date_to)
    records, _ = get_attendance_records(student_id=student_id, date_from=date_from, date_to=date_to, page_size=1000)
    
    return {
        "student": student,
        "summary": summary,
        "records": records,
    }


def get_class_report(class_id: str, date_from: Optional[date] = None, date_to: Optional[date] = None) -> dict:
    cls = get_class(class_id)
    if not cls:
        return None
    
    summary = get_attendance_summary(class_id=class_id, date_from=date_from, date_to=date_to)
    records, _ = get_attendance_records(class_id=class_id, date_from=date_from, date_to=date_to, page_size=10000)
    
    # Daily breakdown
    daily_breakdown = {}
    for r in records:
        date_key = r["date"].isoformat() if isinstance(r["date"], date) else str(r["date"])
        if date_key not in daily_breakdown:
            daily_breakdown[date_key] = {
                "date": r["date"],
                "present": 0,
                "absent": 0,
                "late": 0,
                "excused": 0,
                "total": 0,
            }
        daily_breakdown[date_key]["total"] += 1
        if r["status"] == AttendanceStatus.PRESENT:
            daily_breakdown[date_key]["present"] += 1
        elif r["status"] == AttendanceStatus.ABSENT:
            daily_breakdown[date_key]["absent"] += 1
        elif r["status"] == AttendanceStatus.LATE:
            daily_breakdown[date_key]["late"] += 1
        elif r["status"] == AttendanceStatus.EXCUSED:
            daily_breakdown[date_key]["excused"] += 1
    
    # Student breakdown
    student_breakdown = {}
    for r in records:
        if r["student_id"] not in student_breakdown:
            student = get_student(r["student_id"])
            student_breakdown[r["student_id"]] = {
                "student_id": r["student_id"],
                "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown",
                "present": 0,
                "absent": 0,
                "late": 0,
                "excused": 0,
                "total": 0,
            }
        student_breakdown[r["student_id"]]["total"] += 1
        if r["status"] == AttendanceStatus.PRESENT:
            student_breakdown[r["student_id"]]["present"] += 1
        elif r["status"] == AttendanceStatus.ABSENT:
            student_breakdown[r["student_id"]]["absent"] += 1
        elif r["status"] == AttendanceStatus.LATE:
            student_breakdown[r["student_id"]]["late"] += 1
        elif r["status"] == AttendanceStatus.EXCUSED:
            student_breakdown[r["student_id"]]["excused"] += 1
    
    # Add teacher name to class
    if cls["teacher_id"]:
        teacher = get_user(cls["teacher_id"])
        cls["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
    
    return {
        "class_info": cls,
        "summary": summary,
        "daily_breakdown": list(daily_breakdown.values()),
        "student_breakdown": list(student_breakdown.values()),
    }


# ============ DASHBOARD ============

def get_dashboard_stats() -> dict:
    today = _today()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    
    total_students = len([s for s in _store["students"].values() if s["status"] == StudentStatus.ACTIVE])
    total_classes = len([c for c in _store["classes"].values() if c["is_active"]])
    total_teachers = len([u for u in _store["users"].values() if u["role"] == UserRole.TEACHER])
    
    today_summary = get_attendance_summary(date_from=today, date_to=today)
    week_summary = get_attendance_summary(date_from=week_ago, date_to=today)
    month_summary = get_attendance_summary(date_from=month_ago, date_to=today)
    
    # Count classes with attendance today
    today_records, _ = get_attendance_records(date_from=today, date_to=today, page_size=10000)
    classes_with_attendance = len(set(r["class_id"] for r in today_records))
    
    # Get students below threshold (85%)
    students_below = 0
    for student in _store["students"].values():
        if student["status"] != StudentStatus.ACTIVE:
            continue
        summary = get_attendance_summary(student_id=student["id"])
        if summary["total_records"] > 0 and summary["attendance_rate"] < 85:
            students_below += 1
    
    return {
        "total_students": total_students,
        "total_classes": total_classes,
        "total_teachers": total_teachers,
        "today_attendance_rate": today_summary["attendance_rate"],
        "week_attendance_rate": week_summary["attendance_rate"],
        "month_attendance_rate": month_summary["attendance_rate"],
        "classes_with_attendance_today": classes_with_attendance,
        "total_classes_today": total_classes,
        "students_below_threshold": students_below,
        "threshold_percentage": 85.0,
    }


def get_teacher_dashboard(teacher_id: str) -> dict:
    teacher = get_user(teacher_id)
    if not teacher:
        return None
    
    today = _today()
    
    # Get teacher's classes
    teacher_classes, _ = get_classes(teacher_id=teacher_id, is_active=True, page_size=100)
    
    # Determine pending attendance (classes without attendance today)
    pending = []
    today_classes = []
    for cls in teacher_classes:
        today_classes.append({
            "class_id": cls["id"],
            "class_name": cls["name"],
            "subject": cls["subject"],
            "room": cls["room"],
            "enrolled_count": cls["enrolled_count"],
        })
        
        # Check if attendance marked today
        records, count = get_attendance_records(class_id=cls["id"], date_from=today, date_to=today, page_size=1)
        if count == 0:
            pending.append({
                "class_id": cls["id"],
                "class_name": cls["name"],
                "subject": cls["subject"],
                "enrolled_count": cls["enrolled_count"],
            })
    
    # Recent attendance marked by this teacher
    recent_records, _ = get_attendance_records(page_size=10)
    recent = [r for r in recent_records if r["marked_by"] == teacher_id][:5]
    
    return {
        "teacher_id": teacher_id,
        "teacher_name": f"{teacher['first_name']} {teacher['last_name']}",
        "today_classes": today_classes,
        "pending_attendance": pending,
        "recent_attendance": recent,
    }


def get_student_dashboard(student_id: str) -> dict:
    student = get_student(student_id)
    if not student:
        return None
    
    summary = get_attendance_summary(student_id=student_id)
    records, _ = get_attendance_records(student_id=student_id, page_size=10)
    
    # Get enrolled classes
    enrollments = get_enrollments_by_student(student_id)
    classes = []
    for e in enrollments:
        cls = get_class(e["class_id"])
        if cls:
            classes.append({
                "class_id": cls["id"],
                "class_name": cls["name"],
                "subject": cls["subject"],
                "teacher_name": cls.get("teacher_name"),
            })
    
    return {
        "student_id": student_id,
        "student_name": f"{student['first_name']} {student['last_name']}",
        "attendance_summary": summary,
        "recent_records": records,
        "classes": classes,
    }


# ============ SEED DATA ============

def _seed():
    """Seed initial data for development/testing."""
    if _store["users"]:
        return  # Already seeded
    
    # Create admin user
    admin = create_user(
        email="admin@school.edu",
        password="admin123",
        first_name="Admin",
        last_name="User",
        role=UserRole.ADMIN
    )
    
    # Create teachers
    teacher1 = create_user(
        email="john.smith@school.edu",
        password="teacher123",
        first_name="John",
        last_name="Smith",
        role=UserRole.TEACHER
    )
    
    teacher2 = create_user(
        email="sarah.johnson@school.edu",
        password="teacher123",
        first_name="Sarah",
        last_name="Johnson",
        role=UserRole.TEACHER
    )
    
    teacher3 = create_user(
        email="michael.brown@school.edu",
        password="teacher123",
        first_name="Michael",
        last_name="Brown",
        role=UserRole.TEACHER
    )
    
    # Create classes
    math101 = create_class(
        class_code="MATH101",
        name="Mathematics 101",
        subject="Mathematics",
        description="Introduction to Algebra and Geometry",
        room="Room 201",
        teacher_id=teacher1["id"],
        schedule={
            "timezone": "America/New_York",
            "sessions": [
                {"day_of_week": 1, "start_time": "09:00", "end_time": "10:30"},
                {"day_of_week": 3, "start_time": "09:00", "end_time": "10:30"},
                {"day_of_week": 5, "start_time": "09:00", "end_time": "10:30"},
            ]
        }
    )
    
    eng102 = create_class(
        class_code="ENG102",
        name="English Literature",
        subject="English",
        description="Survey of English Literature",
        room="Room 305",
        teacher_id=teacher2["id"],
        schedule={
            "timezone": "America/New_York",
            "sessions": [
                {"day_of_week": 2, "start_time": "11:00", "end_time": "12:30"},
                {"day_of_week": 4, "start_time": "11:00", "end_time": "12:30"},
            ]
        }
    )
    
    sci103 = create_class(
        class_code="SCI103",
        name="General Science",
        subject="Science",
        description="Introduction to Physics, Chemistry, and Biology",
        room="Lab 102",
        teacher_id=teacher3["id"],
        schedule={
            "timezone": "America/New_York",
            "sessions": [
                {"day_of_week": 1, "start_time": "14:00", "end_time": "15:30"},
                {"day_of_week": 3, "start_time": "14:00", "end_time": "15:30"},
            ]
        }
    )
    
    hist104 = create_class(
        class_code="HIST104",
        name="World History",
        subject="History",
        description="Survey of World History from Ancient to Modern",
        room="Room 410",
        teacher_id=teacher1["id"],
        schedule={
            "timezone": "America/New_York",
            "sessions": [
                {"day_of_week": 2, "start_time": "09:00", "end_time": "10:30"},
                {"day_of_week": 4, "start_time": "09:00", "end_time": "10:30"},
            ]
        }
    )
    
    # Create students
    students_data = [
        ("STU001", "Emma", "Wilson", "emma.wilson@student.edu", "10th Grade"),
        ("STU002", "James", "Anderson", "james.anderson@student.edu", "10th Grade"),
        ("STU003", "Olivia", "Taylor", "olivia.taylor@student.edu", "10th Grade"),
        ("STU004", "William", "Thomas", "william.thomas@student.edu", "10th Grade"),
        ("STU005", "Sophia", "Martinez", "sophia.martinez@student.edu", "10th Grade"),
        ("STU006", "Benjamin", "Garcia", "benjamin.garcia@student.edu", "11th Grade"),
        ("STU007", "Isabella", "Rodriguez", "isabella.rodriguez@student.edu", "11th Grade"),
        ("STU008", "Lucas", "Lee", "lucas.lee@student.edu", "11th Grade"),
        ("STU009", "Mia", "Walker", "mia.walker@student.edu", "11th Grade"),
        ("STU010", "Henry", "Hall", "henry.hall@student.edu", "11th Grade"),
        ("STU011", "Charlotte", "Allen", "charlotte.allen@student.edu", "9th Grade"),
        ("STU012", "Alexander", "Young", "alexander.young@student.edu", "9th Grade"),
        ("STU013", "Amelia", "King", "amelia.king@student.edu", "9th Grade"),
        ("STU014", "Daniel", "Wright", "daniel.wright@student.edu", "9th Grade"),
        ("STU015", "Harper", "Scott", "harper.scott@student.edu", "9th Grade"),
        ("STU016", "Sebastian", "Green", "sebastian.green@student.edu", "12th Grade"),
        ("STU017", "Evelyn", "Baker", "evelyn.baker@student.edu", "12th Grade"),
        ("STU018", "Jack", "Adams", "jack.adams@student.edu", "12th Grade"),
        ("STU019", "Aria", "Nelson", "aria.nelson@student.edu", "12th Grade"),
        ("STU020", "Owen", "Hill", "owen.hill@student.edu", "12th Grade"),
    ]
    
    created_students = []
    for sid, fname, lname, email, grade in students_data:
        student = create_student(
            student_id=sid,
            first_name=fname,
            last_name=lname,
            email=email,
            phone="555-0100",
            grade=grade,
            enrollment_date=date(2023, 9, 1)
        )
        created_students.append(student)
    
    # Enroll students in classes
    # All 10th graders in Math101 and Eng102
    for student in created_students[:5]:
        create_enrollment(student["id"], math101["id"])
        create_enrollment(student["id"], eng102["id"])
    
    # All 11th graders in Sci103 and Hist104
    for student in created_students[5:10]:
        create_enrollment(student["id"], sci103["id"])
        create_enrollment(student["id"], hist104["id"])
    
    # 9th graders in Math101 and Sci103
    for student in created_students[10:15]:
        create_enrollment(student["id"], math101["id"])
        create_enrollment(student["id"], sci103["id"])
    
    # 12th graders in Eng102 and Hist104
    for student in created_students[15:20]:
        create_enrollment(student["id"], eng102["id"])
        create_enrollment(student["id"], hist104["id"])
    
    # Create some historical attendance records
    today = _today()
    statuses = [AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, 
                AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.ABSENT]
    
    # Create attendance for past 5 days for Math101
    math_students = get_enrollments_by_class(math101["id"])
    for i in range(5):
        record_date = today - timedelta(days=i+1)
        for j, student in enumerate(math_students):
            status = statuses[j % len(statuses)]
            create_attendance_record(
                student_id=student["student_id"],
                class_id=math101["id"],
                date_val=record_date,
                status=status,
                marked_by=teacher1["id"],
                arrival_time="09:15" if status == AttendanceStatus.LATE else None,
                notes="Bus delay" if status == AttendanceStatus.LATE else None
            )
    
    # Create attendance for past 3 days for Eng102
    eng_students = get_enrollments_by_class(eng102["id"])
    for i in range(3):
        record_date = today - timedelta(days=i+1)
        for j, student in enumerate(eng_students):
            status = statuses[(j+1) % len(statuses)]
            create_attendance_record(
                student_id=student["student_id"],
                class_id=eng102["id"],
                date_val=record_date,
                status=status,
                marked_by=teacher2["id"]
            )


# Run seed on module load
_seed()
