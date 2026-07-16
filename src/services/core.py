import uuid
import hashlib
import secrets
import io
import csv
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    StudentRequest, ClassRequest, TeacherRequest, BulkAttendanceRequest,
    AttendanceUpdateRequest, ExportRequest, AuthResponse, AuthUser,
    TeacherDashboard, TeacherClassSummary, AdminDashboard, AdminStats,
    ClassAttendanceSummary
)
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
STUDENTS_COLLECTION = "students"
TEACHERS_COLLECTION = "teachers"
CLASSES_COLLECTION = "classes"
CLASS_ENROLLMENTS_COLLECTION = "class_enrollments"
ATTENDANCE_RECORDS_COLLECTION = "attendance_records"
SESSIONS_COLLECTION = "sessions"
AUDIT_LOGS_COLLECTION = "audit_logs"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (simplified for demo)."""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed

def _generate_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(32)

# Authentication Functions
def authenticate_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate user and return auth response."""
    users = store[USERS_COLLECTION]
    user = None
    for user_data in users.values():
        if user_data.get("email") == email:
            user = user_data
            break
    
    if not user or not _verify_password(password, user["password_hash"]):
        from fastapi import HTTPException
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create session
    token = _generate_token()
    session_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    session = {
        "id": session_id,
        "user_id": user["id"],
        "token_hash": _hash_password(token),
        "expires_at": now + timedelta(hours=8),
        "last_activity_at": now,
        "created_at": now
    }
    store[SESSIONS_COLLECTION][session_id] = session
    
    # Get user details based on role
    auth_user = AuthUser(
        id=user["id"],
        email=user["email"],
        role=user["role"]
    )
    
    return AuthResponse(
        user=auth_user,
        role=user["role"],
        token=token
    )

# Student Functions
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    """Create a new student."""
    # Check for duplicate student_id
    students = store[STUDENTS_COLLECTION]
    for existing in students.values():
        if existing.get("student_id") == data.student_id:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Student ID already exists")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[STUDENTS_COLLECTION][student_id] = student
    return student

def get_students(store: dict[str, Any], grade_level: str = None, enrollment_status: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of students with filters."""
    students = list(store[STUDENTS_COLLECTION].values())
    
    # Apply filters
    if grade_level:
        students = [s for s in students if s.get("grade_level") == grade_level]
    
    if enrollment_status:
        students = [s for s in students if s.get("enrollment_status") == enrollment_status]
    
    if search:
        search_lower = search.lower()
        students = [s for s in students if 
                   search_lower in s.get("first_name", "").lower() or
                   search_lower in s.get("last_name", "").lower() or
                   search_lower in s.get("student_id", "").lower()]
    
    # Sort by created_at desc
    students.sort(key=lambda s: s.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID."""
    return store[STUDENTS_COLLECTION].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    """Update student."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Check for duplicate student_id if changed
    if data.student_id != student["student_id"]:
        for existing_id, existing in store[STUDENTS_COLLECTION].items():
            if existing_id != student_id and existing.get("student_id") == data.student_id:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Student ID already exists")
    
    # Update fields
    for field, value in data.model_dump().items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    return student

# Teacher Functions
def create_teacher(store: dict[str, Any], data: TeacherRequest) -> dict:
    """Create a new teacher."""
    # Check for duplicate email
    users = store[USERS_COLLECTION]
    for existing in users.values():
        if existing.get("email") == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already exists")
    
    teacher_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Create user record
    user = {
        "id": teacher_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "role": "teacher",
        "mfa_enabled": False,
        "created_at": now,
        "updated_at": now
    }
    store[USERS_COLLECTION][teacher_id] = user
    
    # Create teacher profile
    teacher = {
        "id": teacher_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "department": data.department,
        "qualification": data.qualification,
        "class_count": 0,
        "created_at": now,
        "updated_at": now
    }
    store[TEACHERS_COLLECTION][teacher_id] = teacher
    return teacher

def get_teachers(store: dict[str, Any], department: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of teachers."""
    teachers = list(store[TEACHERS_COLLECTION].values())
    
    # Apply filters
    if department:
        teachers = [t for t in teachers if t.get("department") == department]
    
    # Calculate class counts
    classes = store[CLASSES_COLLECTION]
    for teacher in teachers:
        teacher["class_count"] = sum(1 for c in classes.values() if c.get("teacher_id") == teacher["id"])
    
    # Sort by created_at desc
    teachers.sort(key=lambda t: t.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(teachers)
    start = (page - 1) * page_size
    paginated = teachers[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_teacher(store: dict[str, Any], teacher_id: str) -> Optional[dict]:
    """Get teacher by ID."""
    teacher = store[TEACHERS_COLLECTION].get(teacher_id)
    if teacher:
        # Add class count
        classes = store[CLASSES_COLLECTION]
        teacher["class_count"] = sum(1 for c in classes.values() if c.get("teacher_id") == teacher_id)
    return teacher

def update_teacher(store: dict[str, Any], teacher_id: str, data: TeacherRequest) -> Optional[dict]:
    """Update teacher."""
    teacher = store[TEACHERS_COLLECTION].get(teacher_id)
    user = store[USERS_COLLECTION].get(teacher_id)
    
    if not teacher or not user:
        return None
    
    # Check for duplicate email if changed
    if data.email != teacher["email"]:
        for existing_id, existing in store[USERS_COLLECTION].items():
            if existing_id != teacher_id and existing.get("email") == data.email:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update user record
    user["email"] = data.email
    if data.password:
        user["password_hash"] = _hash_password(data.password)
    user["updated_at"] = datetime.utcnow()
    
    # Update teacher record
    teacher.update({
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "department": data.department,
        "qualification": data.qualification,
        "updated_at": datetime.utcnow()
    })
    
    # Add class count
    classes = store[CLASSES_COLLECTION]
    teacher["class_count"] = sum(1 for c in classes.values() if c.get("teacher_id") == teacher_id)
    
    return teacher

# Class Functions
def create_class(store: dict[str, Any], data: ClassRequest) -> dict:
    """Create a new class."""
    # Check if teacher exists
    if not store[USERS_COLLECTION].get(data.teacher_id) or not store[TEACHERS_COLLECTION].get(data.teacher_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Check for duplicate class_code
    classes = store[CLASSES_COLLECTION]
    for existing in classes.values():
        if existing.get("class_code") == data.class_code:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Class code already exists")
    
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get teacher name
    teacher = store[TEACHERS_COLLECTION].get(data.teacher_id)
    teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
    
    class_obj = {
        "id": class_id,
        **data.model_dump(),
        "teacher_name": teacher_name,
        "enrollment_count": 0,
        "created_at": now,
        "updated_at": now
    }
    store[CLASSES_COLLECTION][class_id] = class_obj
    return class_obj

def get_classes(store: dict[str, Any], teacher_id: str = None, grade_level: str = None, 
               page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of classes."""
    classes = list(store[CLASSES_COLLECTION].values())
    
    # Apply filters
    if teacher_id:
        classes = [c for c in classes if c.get("teacher_id") == teacher_id]
    
    if grade_level:
        classes = [c for c in classes if c.get("grade_level") == grade_level]
    
    # Enrich with teacher names and enrollment counts
    teachers = store[TEACHERS_COLLECTION]
    enrollments = store[CLASS_ENROLLMENTS_COLLECTION]
    
    for class_obj in classes:
        teacher = teachers.get(class_obj["teacher_id"])
        if teacher:
            class_obj["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}"
        
        # Count active enrollments
        class_obj["enrollment_count"] = sum(
            1 for e in enrollments.values() 
            if e.get("class_id") == class_obj["id"] and e.get("status") == "active"
        )
    
    # Sort by created_at desc
    classes.sort(key=lambda c: c.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(classes)
    start = (page - 1) * page_size
    paginated = classes[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    """Get class by ID."""
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if class_obj:
        # Enrich with teacher name and enrollment count
        teacher = store[TEACHERS_COLLECTION].get(class_obj["teacher_id"])
        if teacher:
            class_obj["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}"
        
        enrollments = store[CLASS_ENROLLMENTS_COLLECTION]
        class_obj["enrollment_count"] = sum(
            1 for e in enrollments.values() 
            if e.get("class_id") == class_id and e.get("status") == "active"
        )
    return class_obj

def update_class(store: dict[str, Any], class_id: str, data: ClassRequest) -> Optional[dict]:
    """Update class."""
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if not class_obj:
        return None
    
    # Check if teacher exists
    if not store[USERS_COLLECTION].get(data.teacher_id) or not store[TEACHERS_COLLECTION].get(data.teacher_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Teacher not found")
    
    # Check for duplicate class_code if changed
    if data.class_code != class_obj["class_code"]:
        for existing_id, existing in store[CLASSES_COLLECTION].items():
            if existing_id != class_id and existing.get("class_code") == data.class_code:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Class code already exists")
    
    # Update fields
    for field, value in data.model_dump().items():
        class_obj[field] = value
    class_obj["updated_at"] = datetime.utcnow()
    
    # Update teacher name
    teacher = store[TEACHERS_COLLECTION].get(data.teacher_id)
    if teacher:
        class_obj["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}"
    
    # Update enrollment count
    enrollments = store[CLASS_ENROLLMENTS_COLLECTION]
    class_obj["enrollment_count"] = sum(
        1 for e in enrollments.values() 
        if e.get("class_id") == class_id and e.get("status") == "active"
    )
    
    return class_obj

def get_class_students(store: dict[str, Any], class_id: str, enrollment_status: str = None) -> Optional[List[dict]]:
    """Get students enrolled in a class."""
    if not store[CLASSES_COLLECTION].get(class_id):
        return None
    
    enrollments = store[CLASS_ENROLLMENTS_COLLECTION]
    students = store[STUDENTS_COLLECTION]
    
    # Get enrolled student IDs
    enrolled_student_ids = []
    for enrollment in enrollments.values():
        if enrollment.get("class_id") == class_id:
            if not enrollment_status or enrollment.get("status") == enrollment_status:
                enrolled_student_ids.append(enrollment["student_id"])
    
    # Get student details
    result = []
    for student_id in enrolled_student_ids:
        student = students.get(student_id)
        if student:
            result.append(student)
    
    return result

# Attendance Functions
def mark_attendance_bulk(store: dict[str, Any], data: BulkAttendanceRequest) -> List[dict]:
    """Mark attendance for multiple students."""
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(data.class_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Class not found")
    
    # Validate date is within 30 days
    today = date.today()
    if data.attendance_date > today or data.attendance_date < today - timedelta(days=30):
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Attendance date must be within the last 30 days")
    
    results = []
    attendance_records = store[ATTENDANCE_RECORDS_COLLECTION]
    students = store[STUDENTS_COLLECTION]
    classes = store[CLASSES_COLLECTION]
    
    for record_data in data.records:
        # Check for duplicate
        duplicate_found = False
        for existing in attendance_records.values():
            if (existing.get("student_id") == record_data.student_id and
                existing.get("class_id") == data.class_id and
                existing.get("attendance_date") == data.attendance_date):
                duplicate_found = True
                break
        
        if duplicate_found:
            continue
        
        # Create attendance record
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        # Get student and class names
        student = students.get(record_data.student_id)
        student_name = f"{student['first_name']} {student['last_name']}" if student else None
        
        class_obj = classes.get(data.class_id)
        class_name = class_obj.get("name") if class_obj else None
        
        attendance_record = {
            "id": record_id,
            "student_id": record_data.student_id,
            "student_name": student_name,
            "class_id": data.class_id,
            "class_name": class_name,
            "attendance_date": data.attendance_date,
            "status": record_data.status,
            "marked_by_name": "System",  # Would be current user in real implementation
            "marked_at": now,
            "edited_at": None,
            "notes": record_data.notes,
            "can_edit": True,
            "created_at": now,
            "updated_at": now
        }
        
        attendance_records[record_id] = attendance_record
        results.append(attendance_record)
    
    return results

def get_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                          date_from: date = None, date_to: date = None, status: str = None,
                          page: int = 1, page_size: int = 50) -> dict:
    """Get attendance records with filters."""
    records = list(store[ATTENDANCE_RECORDS_COLLECTION].values())
    
    # Apply filters
    if class_id:
        records = [r for r in records if r.get("class_id") == class_id]
    
    if student_id:
        records = [r for r in records if r.get("student_id") == student_id]
    
    if date_from:
        records = [r for r in records if r.get("attendance_date") >= date_from]
    
    if date_to:
        records = [r for r in records if r.get("attendance_date") <= date_to]
    
    if status:
        records = [r for r in records if r.get("status") == status]
    
    # Enrich with student and class names
    students = store[STUDENTS_COLLECTION]
    classes = store[CLASSES_COLLECTION]
    
    for record in records:
        if not record.get("student_name"):
            student = students.get(record["student_id"])
            if student:
                record["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        if not record.get("class_name"):
            class_obj = classes.get(record["class_id"])
            if class_obj:
                record["class_name"] = class_obj.get("name")
        
        # Check if can edit (24 hours window)
        if record.get("marked_at"):
            marked_at = record["marked_at"]
            if isinstance(marked_at, str):
                marked_at = datetime.fromisoformat(marked_at.replace("Z", "+00:00"))
            record["can_edit"] = datetime.utcnow() - marked_at < timedelta(hours=24)
    
    # Sort by attendance_date desc, then marked_at desc
    records.sort(key=lambda r: (r.get("attendance_date", date.min), r.get("marked_at", datetime.min)), reverse=True)
    
    # Paginate
    total = len(records)
    start = (page - 1) * page_size
    paginated = records[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    """Update attendance record."""
    record = store[ATTENDANCE_RECORDS_COLLECTION].get(record_id)
    if not record:
        return None
    
    # Check edit window (24 hours)
    marked_at = record.get("marked_at")
    if isinstance(marked_at, str):
        marked_at = datetime.fromisoformat(marked_at.replace("Z", "+00:00"))
    
    if datetime.utcnow() - marked_at > timedelta(hours=24):
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Edit window has expired")
    
    # Update record
    record["status"] = data.status
    if data.notes is not None:
        record["notes"] = data.notes
    record["edited_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return record

# Dashboard Functions
def get_teacher_dashboard(store: dict[str, Any]) -> dict:
    """Get teacher dashboard data."""
    # For demo, use first teacher
    teachers = list(store[TEACHERS_COLLECTION].values())
    if not teachers:
        return {"assigned_classes": [], "recent_attendance": []}
    
    teacher_id = teachers[0]["id"]
    
    # Get assigned classes
    classes = store[CLASSES_COLLECTION]
    assigned_classes = [c for c in classes.values() if c.get("teacher_id") == teacher_id]
    
    # Get enrollment counts and attendance status
    enrollments = store[CLASS_ENROLLMENTS_COLLECTION]
    attendance_records = store[ATTENDANCE_RECORDS_COLLECTION]
    today = date.today()
    
    class_summaries = []
    for class_obj in assigned_classes:
        # Count enrolled students
        student_count = sum(
            1 for e in enrollments.values()
            if e.get("class_id") == class_obj["id"] and e.get("status") == "active"
        )
        
        # Check if attendance marked today
        attendance_marked_today = any(
            r.get("class_id") == class_obj["id"] and r.get("attendance_date") == today
            for r in attendance_records.values()
        )
        
        # Get last attendance date
        class_attendance_dates = [
            r["attendance_date"] for r in attendance_records.values()
            if r.get("class_id") == class_obj["id"]
        ]
        last_attendance_date = max(class_attendance_dates) if class_attendance_dates else None
        
        class_summaries.append(TeacherClassSummary(
            class_id=class_obj["id"],
            class_name=class_obj["name"],
            student_count=student_count,
            attendance_marked_today=attendance_marked_today,
            last_attendance_date=last_attendance_date
        ))
    
    # Get recent attendance (last 10 records)
    teacher_class_ids = [c["id"] for c in assigned_classes]
    recent_attendance = [
        r for r in attendance_records.values()
        if r.get("class_id") in teacher_class_ids
    ]
    recent_attendance.sort(key=lambda r: r.get("marked_at", datetime.min), reverse=True)
    recent_attendance = recent_attendance[:10]
    
    return TeacherDashboard(
        assigned_classes=class_summaries,
        recent_attendance=recent_attendance
    )

def get_admin_dashboard(store: dict[str, Any]) -> dict:
    """Get admin dashboard data."""
    students = store[STUDENTS_COLLECTION]
    teachers = store[TEACHERS_COLLECTION]
    classes = store[CLASSES_COLLECTION]
    attendance_records = store[ATTENDANCE_RECORDS_COLLECTION]
    
    # Calculate stats
    total_students = len(students)
    total_teachers = len(teachers)
    total_classes = len(classes)
    
    # Calculate today's attendance rate
    today = date.today()
    today_records = [r for r in attendance_records.values() if r.get("attendance_date") == today]
    present_today = sum(1 for r in today_records if r.get("status") == "present")
    total_today = len(today_records)
    attendance_rate_today = (present_today / total_today * 100) if total_today > 0 else 0.0
    
    stats = AdminStats(
        total_students=total_students,
        total_teachers=total_teachers,
        total_classes=total_classes,
        attendance_rate_today=round(attendance_rate_today, 2)
    )
    
    # Calculate attendance summary by class for today
    class_summaries = []
    for class_obj in classes.values():
        class_id = class_obj["id"]
        class_records_today = [r for r in today_records if r.get("class_id") == class_id]
        
        present_count = sum(1 for r in class_records_today if r.get("status") == "present")
        absent_count = sum(1 for r in class_records_today if r.get("status") == "absent")
        late_count = sum(1 for r in class_records_today if r.get("status") == "late")
        excused_count = sum(1 for r in class_records_today if r.get("status") == "excused")
        
        if class_records_today:  # Only include classes with attendance data today
            class_summaries.append(ClassAttendanceSummary(
                class_id=class_id,
                class_name=class_obj["name"],
                present_count=present_count,
                absent_count=absent_count,
                late_count=late_count,
                excused_count=excused_count
            ))
    
    return AdminDashboard(
        stats=stats,
        attendance_summary=class_summaries
    )

# Export Functions
def export_attendance_csv(store: dict[str, Any], data: ExportRequest) -> str:
    """Export attendance data as CSV."""
    records = list(store[ATTENDANCE_RECORDS_COLLECTION].values())
    
    # Apply filters
    if data.class_id:
        records = [r for r in records if r.get("class_id") == data.class_id]
    
    if data.student_id:
        records = [r for r in records if r.get("student_id") == data.student_id]
    
    if data.date_from:
        records = [r for r in records if r.get("attendance_date") >= data.date_from]
    
    if data.date_to:
        records = [r for r in records if r.get("attendance_date") <= data.date_to]
    
    if data.status:
        records = [r for r in records if r.get("status") == data.status]
    
    # Generate CSV
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow([
        "Date", "Student Name", "Class Name", "Status", "Notes", "Marked At"
    ])
    
    # Data rows
    for record in records:
        writer.writerow([
            record.get("attendance_date", ""),
            record.get("student_name", ""),
            record.get("class_name", ""),
            record.get("status", ""),
            record.get("notes", ""),
            record.get("marked_at", "")
        ])
    
    return output.getvalue()

def export_attendance_pdf(store: dict[str, Any], data: ExportRequest) -> bytes:
    """Export attendance data as PDF (simplified - returns dummy PDF content)."""
    # In a real implementation, you'd use a library like reportlab
    # For demo purposes, return a simple text-based "PDF"
    content = "PDF Export - Attendance Report\n\n"
    content += f"Date Range: {data.date_from} to {data.date_to}\n"
    content += "This would be a formatted PDF report in a real implementation.\n"
    
    return content.encode('utf-8')

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create admin user
    admin_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    admin_user = {
        "id": admin_id,
        "email": "admin@school.edu",
        "password_hash": _hash_password("admin123456789"),
        "role": "admin",
        "mfa_enabled": False,
        "created_at": now,
        "updated_at": now
    }
    store[USERS_COLLECTION][admin_id] = admin_user
    
    # Create sample teachers
    teachers_data = [
        {"email": "john.smith@school.edu", "first_name": "John", "last_name": "Smith", "department": "Mathematics"},
        {"email": "sarah.johnson@school.edu", "first_name": "Sarah", "last_name": "Johnson", "department": "English"},
        {"email": "mike.brown@school.edu", "first_name": "Mike", "last_name": "Brown", "department": "Science"},
    ]
    
    teacher_ids = []
    for teacher_data in teachers_data:
        teacher_id = str(uuid.uuid4())
        teacher_ids.append(teacher_id)
        
        # Create user
        user = {
            "id": teacher_id,
            "email": teacher_data["email"],
            "password_hash": _hash_password("teacher123456789"),
            "role": "teacher",
            "mfa_enabled": False,
            "created_at": now,
            "updated_at": now
        }
        store[USERS_COLLECTION][teacher_id] = user
        
        # Create teacher profile
        teacher = {
            "id": teacher_id,
            "email": teacher_data["email"],
            "first_name": teacher_data["first_name"],
            "last_name": teacher_data["last_name"],
            "department": teacher_data["department"],
            "qualification": "Bachelor's Degree in Education",
            "class_count": 0,
            "created_at": now,
            "updated_at": now
        }
        store[TEACHERS_COLLECTION][teacher_id] = teacher
    
    # Create sample students
    students_data = [
        {"student_id": "STU001", "first_name": "Alice", "last_name": "Wilson", "grade_level": "10"},
        {"student_id": "STU002", "first_name": "Bob", "last_name": "Davis", "grade_level": "10"},
        {"student_id": "STU003", "first_name": "Charlie", "last_name": "Miller", "grade_level": "11"},
        {"student_id": "STU004", "first_name": "Diana", "last_name": "Garcia", "grade_level": "11"},
        {"student_id": "STU005", "first_name": "Emma", "last_name": "Martinez", "grade_level": "12"},
    ]
    
    student_ids = []
    for student_data in students_data:
        student_id = str(uuid.uuid4())
        student_ids.append(student_id)
        
        student = {
            "id": student_id,
            **student_data,
            "date_of_birth": date(2006, 1, 15),  # Sample birth date
            "enrollment_status": "active",
            "created_at": now,
            "updated_at": now
        }
        store[STUDENTS_COLLECTION][student_id] = student
    
    # Create sample classes
    classes_data = [
        {"class_code": "MATH101", "name": "Algebra I", "grade_level": "10", "teacher_id": teacher_ids[0]},
        {"class_code": "ENG101", "name": "English Literature", "grade_level": "11", "teacher_id": teacher_ids[1]},
        {"class_code": "SCI101", "name": "Biology", "grade_level": "12", "teacher_id": teacher_ids[2]},
    ]
    
    class_ids = []
    for class_data in classes_data:
        class_id = str(uuid.uuid4())
        class_ids.append(class_id)
        
        teacher = store[TEACHERS_COLLECTION].get(class_data["teacher_id"])
        teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
        
        class_obj = {
            "id": class_id,
            **class_data,
            "capacity": 30,
            "schedule": "MWF 9:00-10:00 AM",
            "teacher_name": teacher_name,
            "enrollment_count": 0,
            "created_at": now,
            "updated_at": now
        }
        store[CLASSES_COLLECTION][class_id] = class_obj
    
    # Create sample enrollments
    for i, student_id in enumerate(student_ids[:3]):  # First 3 students in first class
        enrollment_id = str(uuid.uuid4())
        enrollment = {
            "id": enrollment_id,
            "student_id": student_id,
            "class_id": class_ids[0],
            "enrollment_date": date.today(),
            "status": "active",
            "created_at": now,
            "updated_at": now
        }
        store[CLASS_ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    
    # Create sample attendance records
    today = date.today()
    yesterday = today - timedelta(days=1)
    
    for i, student_id in enumerate(student_ids[:3]):
        # Yesterday's attendance
        record_id = str(uuid.uuid4())
        student = store[STUDENTS_COLLECTION][student_id]
        class_obj = store[CLASSES_COLLECTION][class_ids[0]]
        
        attendance = {
            "id": record_id,
            "student_id": student_id,
            "student_name": f"{student['first_name']} {student['last_name']}",
            "class_id": class_ids[0],
            "class_name": class_obj["name"],
            "attendance_date": yesterday,
            "status": "present" if i < 2 else "absent",
            "marked_by_name": "John Smith",
            "marked_at": datetime.combine(yesterday, datetime.min.time().replace(hour=9)),
            "edited_at": None,
            "notes": None,
            "can_edit": False,
            "created_at": now,
            "updated_at": now
        }
        store[ATTENDANCE_RECORDS_COLLECTION][record_id] = attendance
    
    # Update enrollment counts in classes
    for class_id in class_ids:
        class_obj = store[CLASSES_COLLECTION][class_id]
        enrollment_count = sum(
            1 for e in store[CLASS_ENROLLMENTS_COLLECTION].values()
            if e.get("class_id") == class_id and e.get("status") == "active"
        )
        class_obj["enrollment_count"] = enrollment_count