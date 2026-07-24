import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    LoginResponse, UserResponse,
    StudentCreateRequest, StudentUpdateRequest,
    AttendanceCreateRequest, AttendanceUpdateRequest,
    BulkAttendanceRequest, BulkAttendanceResponse, BulkAttendanceError,
    AbsenceRequestCreateRequest, AbsenceRequestUpdateRequest
)
from src.database import get_store

# Collection keys
USERS_COLLECTION = "users"
STUDENTS_COLLECTION = "students"
CLASSES_COLLECTION = "classes"
ATTENDANCE_COLLECTION = "attendance"
ABSENCE_REQUESTS_COLLECTION = "absence_requests"

# User Management
def create_user(store: dict[str, Any], email: str, password: str, name: str, role: str = "parent") -> dict:
    # Check for existing email
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "email": email,
        "password_hash": password_hash,
        "name": name,
        "role": role,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    return record

def authenticate_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == email and user.get("password_hash") == password_hash and user.get("is_active"):
            # Generate a simple token (in production, use JWT)
            token = str(uuid.uuid4())
            user_response = UserResponse(
                id=user["id"],
                email=user["email"],
                name=user["name"],
                role=user["role"]
            )
            return LoginResponse(token=token, user=user_response).model_dump()
    
    return None

# Student Management
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    # Validate class exists
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise ValueError("Class not found")
    
    # Check for unique student_id
    for student in store[STUDENTS_COLLECTION].values():
        if student.get("student_id") == data.student_id and student.get("is_active"):
            raise ValueError("Student ID already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][record_id] = record
    return _enrich_student(store, record)

def get_students(store: dict[str, Any], class_id: str = None, search: str = None, 
                page: int = 1, page_size: int = 20) -> dict:
    items = [s for s in store[STUDENTS_COLLECTION].values() if s.get("is_active")]
    
    # Filter by class
    if class_id:
        items = [s for s in items if s.get("class_id") == class_id]
    
    # Search by name or student_id
    if search:
        search_lower = search.lower()
        items = [s for s in items if (
            search_lower in s.get("first_name", "").lower() or
            search_lower in s.get("last_name", "").lower() or
            search_lower in s.get("student_id", "").lower()
        )]
    
    # Sort by name
    items.sort(key=lambda s: f"{s.get('first_name', '')} {s.get('last_name', '')}")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with class info and attendance percentage
    enriched = [_enrich_student(store, s) for s in paginated]
    
    return {
        "students": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record or not record.get("is_active"):
        return None
    return _enrich_student(store, record)

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record or not record.get("is_active"):
        return None
    
    # Validate class exists if changing class_id
    update_data = data.model_dump(exclude_unset=True)
    if "class_id" in update_data and update_data["class_id"] not in store[CLASSES_COLLECTION]:
        raise ValueError("Class not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_student(store, record)

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record or not record.get("is_active"):
        return False
    
    # Soft delete
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    
    # Mark related attendance as inactive
    for attendance in store[ATTENDANCE_COLLECTION].values():
        if attendance.get("student_id") == student_id:
            attendance["is_active"] = False
    
    return True

def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    # Add class name
    class_record = store[CLASSES_COLLECTION].get(student.get("class_id"))
    student["class_name"] = class_record.get("name") if class_record else None
    
    # Calculate attendance percentage
    student["attendance_percentage"] = _calculate_attendance_percentage(store, student["id"])
    
    return student

def _calculate_attendance_percentage(store: dict[str, Any], student_id: str) -> float:
    attendance_records = [
        a for a in store[ATTENDANCE_COLLECTION].values() 
        if a.get("student_id") == student_id and a.get("is_active", True)
    ]
    
    if not attendance_records:
        return 0.0
    
    total = len(attendance_records)
    present_count = sum(1 for a in attendance_records if a.get("status") in ["present", "late", "excused"])
    
    return round((present_count / total) * 100, 2)

# Class Management
def get_classes(store: dict[str, Any], teacher_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store[CLASSES_COLLECTION].values() if c.get("is_active", True)]
    
    # Filter by teacher
    if teacher_id:
        items = [c for c in items if c.get("teacher_id") == teacher_id]
    
    # Sort by name
    items.sort(key=lambda c: c.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with teacher name and student count
    enriched = [_enrich_class(store, c) for c in paginated]
    
    return {
        "classes": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def _enrich_class(store: dict[str, Any], class_record: dict) -> dict:
    # Add teacher name
    teacher = store[USERS_COLLECTION].get(class_record.get("teacher_id"))
    class_record["teacher_name"] = teacher.get("name") if teacher else None
    
    # Count active students
    student_count = sum(
        1 for s in store[STUDENTS_COLLECTION].values()
        if s.get("class_id") == class_record["id"] and s.get("is_active")
    )
    class_record["student_count"] = student_count
    
    return class_record

# Attendance Management
def mark_attendance(store: dict[str, Any], data: AttendanceCreateRequest) -> dict:
    # Validate student and class exist
    if data.student_id not in store[STUDENTS_COLLECTION]:
        raise ValueError("Student not found")
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise ValueError("Class not found")
    
    # Check for duplicate (same student and date)
    for attendance in store[ATTENDANCE_COLLECTION].values():
        if (attendance.get("student_id") == data.student_id and 
            attendance.get("date") == data.date and
            attendance.get("is_active", True)):
            raise ValueError("Attendance already marked for this student on this date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "marked_by_id": "system",  # In real app, get from auth context
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_COLLECTION][record_id] = record
    return _enrich_attendance(store, record)

def get_attendance_records(store: dict[str, Any], student_id: str = None, class_id: str = None,
                          date_from: date = None, date_to: date = None, status: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = [a for a in store[ATTENDANCE_COLLECTION].values() if a.get("is_active", True)]
    
    # Apply filters
    if student_id:
        items = [a for a in items if a.get("student_id") == student_id]
    if class_id:
        items = [a for a in items if a.get("class_id") == class_id]
    if date_from:
        items = [a for a in items if a.get("date") >= date_from]
    if date_to:
        items = [a for a in items if a.get("date") <= date_to]
    if status:
        items = [a for a in items if a.get("status") == status]
    
    # Sort by date descending
    items.sort(key=lambda a: a.get("date"), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with student and class names
    enriched = [_enrich_attendance(store, a) for a in paginated]
    
    return {
        "attendance": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(attendance_id)
    if not record or not record.get("is_active", True):
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance(store, record)

def bulk_mark_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    success_count = 0
    error_count = 0
    errors = []
    
    # Validate class exists
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise ValueError("Class not found")
    
    for record in data.attendance_records:
        try:
            # Validate student exists and belongs to class
            student = store[STUDENTS_COLLECTION].get(record.student_id)
            if not student or not student.get("is_active"):
                errors.append(BulkAttendanceError(student_id=record.student_id, error="Student not found"))
                error_count += 1
                continue
            
            if student.get("class_id") != data.class_id:
                errors.append(BulkAttendanceError(student_id=record.student_id, error="Student not in this class"))
                error_count += 1
                continue
            
            # Check for duplicate
            duplicate_found = False
            for attendance in store[ATTENDANCE_COLLECTION].values():
                if (attendance.get("student_id") == record.student_id and 
                    attendance.get("date") == data.date and
                    attendance.get("is_active", True)):
                    errors.append(BulkAttendanceError(student_id=record.student_id, error="Attendance already marked"))
                    error_count += 1
                    duplicate_found = True
                    break
            
            if duplicate_found:
                continue
            
            # Create attendance record
            attendance_data = AttendanceCreateRequest(
                student_id=record.student_id,
                class_id=data.class_id,
                date=data.date,
                status=record.status,
                notes=record.notes
            )
            mark_attendance(store, attendance_data)
            success_count += 1
            
        except Exception as e:
            errors.append(BulkAttendanceError(student_id=record.student_id, error=str(e)))
            error_count += 1
    
    return BulkAttendanceResponse(
        success_count=success_count,
        error_count=error_count,
        errors=errors
    ).model_dump()

def _enrich_attendance(store: dict[str, Any], attendance: dict) -> dict:
    # Add student name
    student = store[STUDENTS_COLLECTION].get(attendance.get("student_id"))
    if student:
        attendance["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
    
    # Add class name
    class_record = store[CLASSES_COLLECTION].get(attendance.get("class_id"))
    attendance["class_name"] = class_record.get("name") if class_record else None
    
    # Add marked_by name
    marked_by_user = store[USERS_COLLECTION].get(attendance.get("marked_by_id"))
    attendance["marked_by"] = marked_by_user.get("name") if marked_by_user else None
    
    return attendance

# Absence Request Management
def create_absence_request(store: dict[str, Any], data: AbsenceRequestCreateRequest) -> dict:
    # Validate student exists
    if data.student_id not in store[STUDENTS_COLLECTION]:
        raise ValueError("Student not found")
    
    # Validate date range
    if data.date_to < data.date_from:
        raise ValueError("End date must be after start date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "submitted_by_id": "system",  # In real app, get from auth context
        "created_at": now,
        "updated_at": now,
    }
    store[ABSENCE_REQUESTS_COLLECTION][record_id] = record
    return _enrich_absence_request(store, record)

def get_absence_requests(store: dict[str, Any], student_id: str = None, status: str = None,
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ABSENCE_REQUESTS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [r for r in items if r.get("student_id") == student_id]
    if status:
        items = [r for r in items if r.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda r: r.get("created_at"), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with student names
    enriched = [_enrich_absence_request(store, r) for r in paginated]
    
    return {
        "absence_requests": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_absence_request(store: dict[str, Any], request_id: str, data: AbsenceRequestUpdateRequest) -> Optional[dict]:
    record = store[ABSENCE_REQUESTS_COLLECTION].get(request_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_absence_request(store, record)

def _enrich_absence_request(store: dict[str, Any], request: dict) -> dict:
    # Add student name
    student = store[STUDENTS_COLLECTION].get(request.get("student_id"))
    if student:
        request["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
    
    # Add submitted_by name
    submitted_by_user = store[USERS_COLLECTION].get(request.get("submitted_by_id"))
    request["submitted_by"] = submitted_by_user.get("name") if submitted_by_user else None
    
    return request

# Report Management
def get_attendance_summary(store: dict[str, Any], student_id: str = None, class_id: str = None,
                          date_from: date = None, date_to: date = None) -> dict:
    # Default date range to current academic year if not specified
    if not date_from:
        date_from = date.today().replace(month=9, day=1)  # September 1st
        if date.today() < date_from:
            date_from = date_from.replace(year=date.today().year - 1)
    
    if not date_to:
        date_to = date.today()
    
    # Get attendance records in date range
    attendance_records = []
    for attendance in store[ATTENDANCE_COLLECTION].values():
        if not attendance.get("is_active", True):
            continue
        
        record_date = attendance.get("date")
        if record_date < date_from or record_date > date_to:
            continue
        
        if student_id and attendance.get("student_id") != student_id:
            continue
        
        if class_id and attendance.get("class_id") != class_id:
            continue
        
        attendance_records.append(attendance)
    
    # Calculate summary statistics
    total_days = len(attendance_records)
    present_days = sum(1 for r in attendance_records if r.get("status") == "present")
    absent_days = sum(1 for r in attendance_records if r.get("status") == "absent")
    late_days = sum(1 for r in attendance_records if r.get("status") == "late")
    excused_days = sum(1 for r in attendance_records if r.get("status") == "excused")
    
    attendance_percentage = 0.0
    if total_days > 0:
        attendance_percentage = round(((present_days + late_days + excused_days) / total_days) * 100, 2)
    
    return {
        "total_days": total_days,
        "present_days": present_days,
        "absent_days": absent_days,
        "late_days": late_days,
        "excused_days": excused_days,
        "attendance_percentage": attendance_percentage,
        "period_from": date_from,
        "period_to": date_to
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed Users (Teachers, Parents, Admin)
    if not store[USERS_COLLECTION]:
        # Create admin user
        admin_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store[USERS_COLLECTION][admin_id] = {
            "id": admin_id,
            "email": "admin@school.edu",
            "password_hash": hashlib.sha256("admin123".encode()).hexdigest(),
            "name": "School Administrator",
            "role": "admin",
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
        
        # Create teachers
        teachers = [
            {"email": "sarah.johnson@school.edu", "name": "Sarah Johnson", "password": "teacher123"},
            {"email": "mike.davis@school.edu", "name": "Mike Davis", "password": "teacher123"},
            {"email": "lisa.brown@school.edu", "name": "Lisa Brown", "password": "teacher123"}
        ]
        
        teacher_ids = []
        for teacher_data in teachers:
            teacher_id = str(uuid.uuid4())
            teacher_ids.append(teacher_id)
            store[USERS_COLLECTION][teacher_id] = {
                "id": teacher_id,
                "email": teacher_data["email"],
                "password_hash": hashlib.sha256(teacher_data["password"].encode()).hexdigest(),
                "name": teacher_data["name"],
                "role": "teacher",
                "is_active": True,
                "created_at": now,
                "updated_at": now
            }
        
        # Create parents
        parents = [
            {"email": "john.smith@email.com", "name": "John Smith", "password": "parent123"},
            {"email": "mary.wilson@email.com", "name": "Mary Wilson", "password": "parent123"},
            {"email": "david.lee@email.com", "name": "David Lee", "password": "parent123"},
            {"email": "susan.taylor@email.com", "name": "Susan Taylor", "password": "parent123"}
        ]
        
        for parent_data in parents:
            parent_id = str(uuid.uuid4())
            store[USERS_COLLECTION][parent_id] = {
                "id": parent_id,
                "email": parent_data["email"],
                "password_hash": hashlib.sha256(parent_data["password"].encode()).hexdigest(),
                "name": parent_data["name"],
                "role": "parent",
                "is_active": True,
                "created_at": now,
                "updated_at": now
            }
    
    # Seed Classes
    if not store[CLASSES_COLLECTION]:
        teacher_ids = [u["id"] for u in store[USERS_COLLECTION].values() if u.get("role") == "teacher"]
        
        classes = [
            {"name": "Mathematics 5A", "grade": "5th Grade", "teacher_id": teacher_ids[0]},
            {"name": "Science 4B", "grade": "4th Grade", "teacher_id": teacher_ids[1]},
            {"name": "English 6C", "grade": "6th Grade", "teacher_id": teacher_ids[2]},
            {"name": "History 5B", "grade": "5th Grade", "teacher_id": teacher_ids[0]}
        ]
        
        class_ids = []
        for class_data in classes:
            class_id = str(uuid.uuid4())
            class_ids.append(class_id)
            store[CLASSES_COLLECTION][class_id] = {
                "id": class_id,
                **class_data,
                "is_active": True,
                "created_at": now,
                "updated_at": now
            }
    
    # Seed Students
    if not store[STUDENTS_COLLECTION]:
        class_ids = list(store[CLASSES_COLLECTION].keys())
        parent_emails = [u["email"] for u in store[USERS_COLLECTION].values() if u.get("role") == "parent"]
        
        students = [
            {"first_name": "Emma", "last_name": "Smith", "student_id": "STU001", "class_id": class_ids[0], 
             "date_of_birth": date(2014, 3, 15), "parent_email": parent_emails[0], "phone": "555-0101"},
            {"first_name": "Liam", "last_name": "Wilson", "student_id": "STU002", "class_id": class_ids[0],
             "date_of_birth": date(2014, 7, 22), "parent_email": parent_emails[1], "phone": "555-0102"},
            {"first_name": "Olivia", "last_name": "Lee", "student_id": "STU003", "class_id": class_ids[1],
             "date_of_birth": date(2015, 1, 10), "parent_email": parent_emails[2], "phone": "555-0103"},
            {"first_name": "Noah", "last_name": "Taylor", "student_id": "STU004", "class_id": class_ids[1],
             "date_of_birth": date(2015, 5, 18), "parent_email": parent_emails[3], "phone": "555-0104"},
            {"first_name": "Ava", "last_name": "Johnson", "student_id": "STU005", "class_id": class_ids[2],
             "date_of_birth": date(2013, 9, 8), "parent_email": parent_emails[0], "phone": "555-0105"}
        ]
        
        student_ids = []
        for student_data in students:
            student_id = str(uuid.uuid4())
            student_ids.append(student_id)
            store[STUDENTS_COLLECTION][student_id] = {
                "id": student_id,
                **student_data,
                "is_active": True,
                "created_at": now,
                "updated_at": now
            }
    
    # Seed Attendance Records
    if not store[ATTENDANCE_COLLECTION]:
        student_ids = list(store[STUDENTS_COLLECTION].keys())
        teacher_ids = [u["id"] for u in store[USERS_COLLECTION].values() if u.get("role") == "teacher"]
        
        # Create attendance for last 30 days
        base_date = date.today() - timedelta(days=30)
        statuses = ["present", "present", "present", "present", "absent", "late", "excused"]  # Weighted towards present
        
        for day in range(30):
            current_date = base_date + timedelta(days=day)
            # Skip weekends
            if current_date.weekday() >= 5:
                continue
                
            for student_id in student_ids:
                student = store[STUDENTS_COLLECTION][student_id]
                attendance_id = str(uuid.uuid4())
                
                import random
                status = random.choice(statuses)
                notes = None
                if status == "late":
                    notes = "Arrived 15 minutes late"
                elif status == "absent":
                    notes = "Unexcused absence"
                elif status == "excused":
                    notes = "Medical appointment"
                
                store[ATTENDANCE_COLLECTION][attendance_id] = {
                    "id": attendance_id,
                    "student_id": student_id,
                    "class_id": student["class_id"],
                    "date": current_date,
                    "status": status,
                    "notes": notes,
                    "marked_by_id": teacher_ids[0],
                    "is_active": True,
                    "created_at": now,
                    "updated_at": now
                }
    
    # Seed Absence Requests
    if not store[ABSENCE_REQUESTS_COLLECTION]:
        student_ids = list(store[STUDENTS_COLLECTION].keys())
        parent_ids = [u["id"] for u in store[USERS_COLLECTION].values() if u.get("role") == "parent"]
        
        requests = [
            {
                "student_id": student_ids[0],
                "date_from": date.today() + timedelta(days=5),
                "date_to": date.today() + timedelta(days=7),
                "reason": "Family vacation",
                "status": "pending",
                "submitted_by_id": parent_ids[0]
            },
            {
                "student_id": student_ids[1],
                "date_from": date.today() - timedelta(days=10),
                "date_to": date.today() - timedelta(days=8),
                "reason": "Medical treatment",
                "status": "approved",
                "admin_notes": "Medical certificate provided",
                "submitted_by_id": parent_ids[1]
            },
            {
                "student_id": student_ids[2],
                "date_from": date.today() + timedelta(days=15),
                "date_to": date.today() + timedelta(days=15),
                "reason": "Religious holiday",
                "status": "approved",
                "submitted_by_id": parent_ids[2]
            }
        ]
        
        for request_data in requests:
            request_id = str(uuid.uuid4())
            store[ABSENCE_REQUESTS_COLLECTION][request_id] = {
                "id": request_id,
                **request_data,
                "created_at": now,
                "updated_at": now
            }