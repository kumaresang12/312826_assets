"""In-memory storage and CRUD operations for the Student Attendance Tracking System."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    AttendanceRecord,
    AttendanceStatus,
    AttendanceSummary,
    ClassModel,
    ClassSchedule,
    ClassEnrollment,
    ScheduleSession,
    Student,
    StudentStatus,
    User,
    UserRole,
)

# In-memory storage
_store: dict = {
    "users": {},
    "students": {},
    "classes": {},
    "enrollments": {},
    "attendance": {},
}


def _generate_id() -> str:
    """Generate a unique ID."""
    return str(uuid.uuid4())


def _now() -> datetime:
    """Get current datetime."""
    return datetime.utcnow()


# User operations
def create_user(data: dict) -> User:
    """Create a new user."""
    user_id = _generate_id()
    now = _now()
    user = User(
        id=user_id,
        email=data["email"],
        first_name=data["first_name"],
        last_name=data["last_name"],
        role=data["role"],
        is_active=True,
        created_at=now,
        updated_at=now,
    )
    _store["users"][user_id] = user.model_dump()
    return user


def get_user(user_id: str) -> Optional[User]:
    """Get a user by ID."""
    data = _store["users"].get(user_id)
    return User(**data) if data else None


def get_users(role: Optional[UserRole] = None) -> list[User]:
    """Get all users, optionally filtered by role."""
    users = []
    for data in _store["users"].values():
        if role is None or data["role"] == role:
            users.append(User(**data))
    return users


def update_user(user_id: str, data: dict) -> Optional[User]:
    """Update a user."""
    if user_id not in _store["users"]:
        return None
    user_data = _store["users"][user_id]
    for key, value in data.items():
        if value is not None:
            user_data[key] = value
    user_data["updated_at"] = _now()
    _store["users"][user_id] = user_data
    return User(**user_data)


def delete_user(user_id: str) -> bool:
    """Soft delete a user."""
    if user_id not in _store["users"]:
        return False
    _store["users"][user_id]["is_active"] = False
    return True


# Student operations
def create_student(data: dict) -> Student:
    """Create a new student."""
    student_id = _generate_id()
    now = _now()
    student = Student(
        id=student_id,
        student_id=data["student_id"],
        first_name=data["first_name"],
        last_name=data["last_name"],
        email=data["email"],
        grade=data.get("grade"),
        date_of_birth=data.get("date_of_birth"),
        enrollment_date=data["enrollment_date"],
        status=data.get("status", StudentStatus.ACTIVE),
        user_id=data.get("user_id"),
        created_at=now,
        updated_at=now,
    )
    _store["students"][student_id] = student.model_dump()
    return student


def get_student(student_id: str) -> Optional[Student]:
    """Get a student by ID."""
    data = _store["students"].get(student_id)
    return Student(**data) if data else None


def get_students(
    status: Optional[StudentStatus] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
) -> list[Student]:
    """Get all students with optional filters."""
    students = []
    for data in _store["students"].values():
        if status and data["status"] != status:
            continue
        if grade and data.get("grade") != grade:
            continue
        if search:
            search_lower = search.lower()
            name = f"{data['first_name']} {data['last_name']}".lower()
            if search_lower not in name and search_lower not in data["student_id"].lower():
                continue
        students.append(Student(**data))
    return students


def update_student(student_id: str, data: dict) -> Optional[Student]:
    """Update a student."""
    if student_id not in _store["students"]:
        return None
    student_data = _store["students"][student_id]
    for key, value in data.items():
        if value is not None:
            student_data[key] = value
    student_data["updated_at"] = _now()
    _store["students"][student_id] = student_data
    return Student(**student_data)


def delete_student(student_id: str) -> bool:
    """Soft delete a student (set status to INACTIVE)."""
    if student_id not in _store["students"]:
        return False
    _store["students"][student_id]["status"] = StudentStatus.INACTIVE
    _store["students"][student_id]["updated_at"] = _now()
    return True


# Class operations
def create_class(data: dict) -> ClassModel:
    """Create a new class."""
    class_id = _generate_id()
    now = _now()
    class_model = ClassModel(
        id=class_id,
        class_code=data["class_code"],
        name=data["name"],
        subject=data.get("subject"),
        description=data.get("description"),
        room=data.get("room"),
        schedule=data.get("schedule"),
        teacher_id=data.get("teacher_id"),
        max_students=data.get("max_students", 30),
        is_active=True,
        created_at=now,
        updated_at=now,
    )
    _store["classes"][class_id] = class_model.model_dump()
    return class_model


def get_class(class_id: str) -> Optional[ClassModel]:
    """Get a class by ID."""
    data = _store["classes"].get(class_id)
    return ClassModel(**data) if data else None


def get_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
) -> list[ClassModel]:
    """Get all classes with optional filters."""
    classes = []
    for data in _store["classes"].values():
        if teacher_id and data.get("teacher_id") != teacher_id:
            continue
        if is_active is not None and data.get("is_active") != is_active:
            continue
        if search:
            search_lower = search.lower()
            if (
                search_lower not in data["name"].lower()
                and search_lower not in data["class_code"].lower()
                and (not data.get("subject") or search_lower not in data["subject"].lower())
            ):
                continue
        classes.append(ClassModel(**data))
    return classes


def update_class(class_id: str, data: dict) -> Optional[ClassModel]:
    """Update a class."""
    if class_id not in _store["classes"]:
        return None
    class_data = _store["classes"][class_id]
    for key, value in data.items():
        if value is not None:
            class_data[key] = value
    class_data["updated_at"] = _now()
    _store["classes"][class_id] = class_data
    return ClassModel(**class_data)


def delete_class(class_id: str) -> bool:
    """Soft delete a class."""
    if class_id not in _store["classes"]:
        return False
    _store["classes"][class_id]["is_active"] = False
    _store["classes"][class_id]["updated_at"] = _now()
    return True


# Enrollment operations
def enroll_student(student_id: str, class_id: str) -> Optional[ClassEnrollment]:
    """Enroll a student in a class."""
    if student_id not in _store["students"]:
        return None
    if class_id not in _store["classes"]:
        return None
    
    # Check if already enrolled
    for enrollment in _store["enrollments"].values():
        if enrollment["student_id"] == student_id and enrollment["class_id"] == class_id:
            if enrollment["status"] == "ACTIVE":
                return ClassEnrollment(**enrollment)
    
    enrollment_id = _generate_id()
    enrollment = ClassEnrollment(
        id=enrollment_id,
        student_id=student_id,
        class_id=class_id,
        enrolled_at=_now(),
        status="ACTIVE",
    )
    _store["enrollments"][enrollment_id] = enrollment.model_dump()
    return enrollment


def get_class_students(class_id: str) -> list[Student]:
    """Get all students enrolled in a class."""
    students = []
    for enrollment in _store["enrollments"].values():
        if enrollment["class_id"] == class_id and enrollment["status"] == "ACTIVE":
            student = get_student(enrollment["student_id"])
            if student:
                students.append(student)
    return students


def get_student_classes(student_id: str) -> list[ClassModel]:
    """Get all classes a student is enrolled in."""
    classes = []
    for enrollment in _store["enrollments"].values():
        if enrollment["student_id"] == student_id and enrollment["status"] == "ACTIVE":
            class_model = get_class(enrollment["class_id"])
            if class_model:
                classes.append(class_model)
    return classes


def remove_student_from_class(student_id: str, class_id: str) -> bool:
    """Remove a student from a class."""
    for enrollment_id, enrollment in _store["enrollments"].items():
        if enrollment["student_id"] == student_id and enrollment["class_id"] == class_id:
            _store["enrollments"][enrollment_id]["status"] = "REMOVED"
            return True
    return False


# Attendance operations
def create_attendance(data: dict) -> AttendanceRecord:
    """Create an attendance record."""
    attendance_id = _generate_id()
    now = _now()
    record = AttendanceRecord(
        id=attendance_id,
        student_id=data["student_id"],
        class_id=data["class_id"],
        date=data["date"],
        status=data["status"],
        arrival_time=data.get("arrival_time"),
        notes=data.get("notes"),
        marked_by=data["marked_by"],
        marked_at=now,
    )
    _store["attendance"][attendance_id] = record.model_dump()
    return record


def get_attendance(attendance_id: str) -> Optional[AttendanceRecord]:
    """Get an attendance record by ID."""
    data = _store["attendance"].get(attendance_id)
    return AttendanceRecord(**data) if data else None


def get_attendance_records(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[AttendanceStatus] = None,
) -> list[AttendanceRecord]:
    """Get attendance records with optional filters."""
    records = []
    for data in _store["attendance"].values():
        record_date = data["date"]
        if isinstance(record_date, str):
            record_date = date.fromisoformat(record_date)
        
        if student_id and data["student_id"] != student_id:
            continue
        if class_id and data["class_id"] != class_id:
            continue
        if date_from and record_date < date_from:
            continue
        if date_to and record_date > date_to:
            continue
        if status and data["status"] != status:
            continue
        records.append(AttendanceRecord(**data))
    return sorted(records, key=lambda r: r.date, reverse=True)


def get_attendance_by_class_date(class_id: str, attendance_date: date) -> list[AttendanceRecord]:
    """Get attendance records for a specific class and date."""
    records = []
    for data in _store["attendance"].values():
        record_date = data["date"]
        if isinstance(record_date, str):
            record_date = date.fromisoformat(record_date)
        
        if data["class_id"] == class_id and record_date == attendance_date:
            records.append(AttendanceRecord(**data))
    return records


def update_attendance(attendance_id: str, data: dict, updated_by: str) -> Optional[AttendanceRecord]:
    """Update an attendance record."""
    if attendance_id not in _store["attendance"]:
        return None
    attendance_data = _store["attendance"][attendance_id]
    for key, value in data.items():
        if value is not None:
            attendance_data[key] = value
    attendance_data["updated_by"] = updated_by
    attendance_data["updated_at"] = _now()
    _store["attendance"][attendance_id] = attendance_data
    return AttendanceRecord(**attendance_data)


def calculate_attendance_summary(records: list[AttendanceRecord]) -> AttendanceSummary:
    """Calculate attendance summary from records."""
    total = len(records)
    if total == 0:
        return AttendanceSummary(
            total_classes=0,
            present=0,
            absent=0,
            late=0,
            excused=0,
            attendance_rate=0.0,
        )
    
    present = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
    absent = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
    late = sum(1 for r in records if r.status == AttendanceStatus.LATE)
    excused = sum(1 for r in records if r.status == AttendanceStatus.EXCUSED)
    
    # Attendance rate: Present + Late count as "attended"
    attended = present + late
    attendance_rate = (attended / total) * 100 if total > 0 else 0.0
    
    return AttendanceSummary(
        total_classes=total,
        present=present,
        absent=absent,
        late=late,
        excused=excused,
        attendance_rate=round(attendance_rate, 2),
    )


def get_students_below_threshold(threshold: float = 85.0) -> list[dict]:
    """Get students with attendance rate below threshold."""
    students_below = []
    for student_id, student_data in _store["students"].items():
        if student_data.get("status") != StudentStatus.ACTIVE:
            continue
        records = get_attendance_records(student_id=student_id)
        if len(records) > 0:
            summary = calculate_attendance_summary(records)
            if summary.attendance_rate < threshold:
                students_below.append({
                    "student": Student(**student_data),
                    "attendance_rate": summary.attendance_rate,
                    "total_records": summary.total_classes,
                })
    return students_below


# Seed data
def _seed() -> None:
    """Seed the database with initial data."""
    if _store["users"]:
        return  # Already seeded
    
    # Create admin user
    admin = create_user({
        "email": "admin@school.edu",
        "first_name": "System",
        "last_name": "Administrator",
        "role": UserRole.ADMIN,
    })
    
    # Create teachers
    teacher1 = create_user({
        "email": "johnson@school.edu",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "role": UserRole.TEACHER,
    })
    
    teacher2 = create_user({
        "email": "smith@school.edu",
        "first_name": "Michael",
        "last_name": "Smith",
        "role": UserRole.TEACHER,
    })
    
    teacher3 = create_user({
        "email": "davis@school.edu",
        "first_name": "Emily",
        "last_name": "Davis",
        "role": UserRole.TEACHER,
    })
    
    # Create students
    students_data = [
        {"student_id": "STU001", "first_name": "John", "last_name": "Doe", "email": "john.doe@student.school.edu", "grade": "10"},
        {"student_id": "STU002", "first_name": "Jane", "last_name": "Smith", "email": "jane.smith@student.school.edu", "grade": "10"},
        {"student_id": "STU003", "first_name": "Michael", "last_name": "Brown", "email": "michael.brown@student.school.edu", "grade": "10"},
        {"student_id": "STU004", "first_name": "Emily", "last_name": "Wilson", "email": "emily.wilson@student.school.edu", "grade": "10"},
        {"student_id": "STU005", "first_name": "David", "last_name": "Taylor", "email": "david.taylor@student.school.edu", "grade": "11"},
        {"student_id": "STU006", "first_name": "Sarah", "last_name": "Anderson", "email": "sarah.anderson@student.school.edu", "grade": "11"},
        {"student_id": "STU007", "first_name": "James", "last_name": "Thomas", "email": "james.thomas@student.school.edu", "grade": "11"},
        {"student_id": "STU008", "first_name": "Emma", "last_name": "Jackson", "email": "emma.jackson@student.school.edu", "grade": "11"},
        {"student_id": "STU009", "first_name": "Daniel", "last_name": "White", "email": "daniel.white@student.school.edu", "grade": "12"},
        {"student_id": "STU010", "first_name": "Olivia", "last_name": "Harris", "email": "olivia.harris@student.school.edu", "grade": "12"},
        {"student_id": "STU011", "first_name": "William", "last_name": "Martin", "email": "william.martin@student.school.edu", "grade": "12"},
        {"student_id": "STU012", "first_name": "Sophia", "last_name": "Garcia", "email": "sophia.garcia@student.school.edu", "grade": "12"},
    ]
    
    students = []
    for sdata in students_data:
        student = create_student({
            **sdata,
            "enrollment_date": date.today() - timedelta(days=180),
            "status": StudentStatus.ACTIVE,
        })
        students.append(student)
    
    # Create classes
    class1 = create_class({
        "class_code": "MATH101",
        "name": "Mathematics 101",
        "subject": "Mathematics",
        "description": "Introduction to Algebra and Geometry",
        "room": "Room 201",
        "teacher_id": teacher1.id,
        "schedule": ClassSchedule(
            timezone="America/New_York",
            sessions=[
                ScheduleSession(day_of_week=1, start_time="09:00", end_time="10:30"),
                ScheduleSession(day_of_week=3, start_time="09:00", end_time="10:30"),
                ScheduleSession(day_of_week=5, start_time="09:00", end_time="10:30"),
            ],
        ),
        "max_students": 30,
    })
    
    class2 = create_class({
        "class_code": "ENG101",
        "name": "English Literature",
        "subject": "English",
        "description": "Introduction to English Literature",
        "room": "Room 105",
        "teacher_id": teacher2.id,
        "schedule": ClassSchedule(
            timezone="America/New_York",
            sessions=[
                ScheduleSession(day_of_week=2, start_time="10:00", end_time="11:30"),
                ScheduleSession(day_of_week=4, start_time="10:00", end_time="11:30"),
            ],
        ),
        "max_students": 25,
    })
    
    class3 = create_class({
        "class_code": "SCI101",
        "name": "Biology 101",
        "subject": "Science",
        "description": "Introduction to Biology",
        "room": "Lab 301",
        "teacher_id": teacher3.id,
        "schedule": ClassSchedule(
            timezone="America/New_York",
            sessions=[
                ScheduleSession(day_of_week=1, start_time="14:00", end_time="15:30"),
                ScheduleSession(day_of_week=3, start_time="14:00", end_time="15:30"),
            ],
        ),
        "max_students": 20,
    })
    
    class4 = create_class({
        "class_code": "HIST101",
        "name": "World History",
        "subject": "History",
        "description": "Survey of World History",
        "room": "Room 110",
        "teacher_id": teacher1.id,
        "schedule": ClassSchedule(
            timezone="America/New_York",
            sessions=[
                ScheduleSession(day_of_week=2, start_time="13:00", end_time="14:30"),
                ScheduleSession(day_of_week=4, start_time="13:00", end_time="14:30"),
            ],
        ),
        "max_students": 30,
    })
    
    # Enroll students in classes
    # Grade 10 students in Math and English
    for student in students[:4]:
        enroll_student(student.id, class1.id)
        enroll_student(student.id, class2.id)
    
    # Grade 11 students in Math and Science
    for student in students[4:8]:
        enroll_student(student.id, class1.id)
        enroll_student(student.id, class3.id)
    
    # Grade 12 students in History and Science
    for student in students[8:]:
        enroll_student(student.id, class4.id)
        enroll_student(student.id, class3.id)
    
    # Create some attendance records for the past week
    today = date.today()
    statuses = [AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, 
                AttendanceStatus.LATE, AttendanceStatus.ABSENT, AttendanceStatus.EXCUSED]
    
    # Attendance for Math class
    for i in range(7):
        attendance_date = today - timedelta(days=i)
        if attendance_date.weekday() in [5, 6]:  # Skip weekends
            continue
        
        class_students = get_class_students(class1.id)
        for idx, student in enumerate(class_students):
            status = statuses[(idx + i) % len(statuses)]
            arrival_time = "09:15" if status == AttendanceStatus.LATE else None
            notes = "Traffic delay" if status == AttendanceStatus.LATE else None
            if status == AttendanceStatus.EXCUSED:
                notes = "Medical appointment"
            
            create_attendance({
                "student_id": student.id,
                "class_id": class1.id,
                "date": attendance_date,
                "status": status,
                "arrival_time": arrival_time,
                "notes": notes,
                "marked_by": teacher1.id,
            })
    
    # Attendance for English class
    for i in range(7):
        attendance_date = today - timedelta(days=i)
        if attendance_date.weekday() in [5, 6]:  # Skip weekends
            continue
        
        class_students = get_class_students(class2.id)
        for idx, student in enumerate(class_students):
            status = statuses[(idx + i + 1) % len(statuses)]
            create_attendance({
                "student_id": student.id,
                "class_id": class2.id,
                "date": attendance_date,
                "status": status,
                "marked_by": teacher2.id,
            })


# Run seed on module load
_seed()
