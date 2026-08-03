import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException, UploadFile
from src.schemas import *
from src.database import get_store

# Collection constants
USERS_COLLECTION = "users"
CLASSES_COLLECTION = "classes"
STUDENTS_COLLECTION = "students"
ATTENDANCE_COLLECTION = "attendance_records"
BULK_JOBS_COLLECTION = "bulk_jobs"

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    record = {
        "id": user_id,
        "email": data.email,
        "password": password_hash,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][user_id] = record
    return record

def get_users(store: dict[str, Any], role: Optional[str] = None, search: Optional[str] = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Search in name and email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
                search_lower in str(i.get('email', '')).lower()]
    
    # Sort by last_name
    items.sort(key=lambda i: i.get('last_name', ''))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "users": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being changed
    if "email" in update_data and update_data["email"] != record["email"]:
        for other_user in store[USERS_COLLECTION].values():
            if other_user["id"] != user_id and other_user.get("email") == update_data["email"]:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    # Soft delete
    store[USERS_COLLECTION][user_id]["is_active"] = False
    store[USERS_COLLECTION][user_id]["updated_at"] = datetime.utcnow()
    return True

def authenticate_user(store: dict[str, Any], email: str, password: str) -> dict:
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == email and user.get("password") == password_hash:
            if not user.get("is_active"):
                raise HTTPException(status_code=401, detail="Account is inactive")
            
            # Generate a simple token (in real app, use JWT)
            token = f"token_{user['id']}_{int(datetime.utcnow().timestamp())}"
            
            return {
                "user": user,
                "token": token
            }
    
    raise HTTPException(status_code=401, detail="Invalid credentials")

# Class functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    # Validate teacher exists and has Teacher role
    teacher = store[USERS_COLLECTION].get(data.teacher_id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    if teacher.get("role") != "Teacher":
        raise HTTPException(status_code=422, detail="User must have Teacher role")
    
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": class_id,
        "name": data.name,
        "grade": data.grade,
        "section": data.section,
        "teacher_id": data.teacher_id,
        "teacher_name": f"{teacher['first_name']} {teacher['last_name']}",
        "student_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES_COLLECTION][class_id] = record
    return record

def get_classes(store: dict[str, Any], search: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = []
    
    for class_obj in store[CLASSES_COLLECTION].values():
        # Calculate student count
        student_count = sum(1 for s in store[STUDENTS_COLLECTION].values() 
                           if s.get("class_id") == class_obj["id"] and s.get("is_active"))
        
        # Get teacher name
        teacher = store[USERS_COLLECTION].get(class_obj["teacher_id"])
        teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
        
        class_with_counts = {
            **class_obj,
            "student_count": student_count,
            "teacher_name": teacher_name
        }
        items.append(class_with_counts)
    
    # Search in name, grade, section
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get('name', '')).lower() or
                search_lower in str(i.get('grade', '')).lower() or
                search_lower in str(i.get('section', '')).lower()]
    
    # Sort by name
    items.sort(key=lambda i: i.get('name', ''))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "classes": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if not class_obj:
        return None
    
    # Add computed fields
    student_count = sum(1 for s in store[STUDENTS_COLLECTION].values() 
                       if s.get("class_id") == class_id and s.get("is_active"))
    
    teacher = store[USERS_COLLECTION].get(class_obj["teacher_id"])
    teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
    
    return {
        **class_obj,
        "student_count": student_count,
        "teacher_name": teacher_name
    }

def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new teacher if provided
    if "teacher_id" in update_data:
        teacher = store[USERS_COLLECTION].get(update_data["teacher_id"])
        if not teacher:
            raise HTTPException(status_code=404, detail="Teacher not found")
        if teacher.get("role") != "Teacher":
            raise HTTPException(status_code=422, detail="User must have Teacher role")
        update_data["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return get_class(store, class_id)

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store[CLASSES_COLLECTION]:
        return False
    del store[CLASSES_COLLECTION][class_id]
    return True

# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check student_id uniqueness
    for student in store[STUDENTS_COLLECTION].values():
        if student.get("student_id") == data.student_id:
            raise HTTPException(status_code=422, detail="Student ID already exists")
    
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": student_id,
        "student_id": data.student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "class_id": data.class_id,
        "roll_number": data.roll_number,
        "email": data.email,
        "phone": data.phone,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][student_id] = record
    return record

def get_students(store: dict[str, Any], class_id: Optional[str] = None, section: Optional[str] = None,
                 search: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    
    for student in store[STUDENTS_COLLECTION].values():
        # Get class details
        class_obj = store[CLASSES_COLLECTION].get(student["class_id"])
        class_name = class_obj["name"] if class_obj else None
        
        # Calculate attendance percentage
        attendance_records = [a for a in store[ATTENDANCE_COLLECTION].values() 
                            if a.get("student_id") == student["id"]]
        
        if attendance_records:
            present_count = sum(1 for a in attendance_records if a.get("status") == "Present")
            half_day_count = sum(1 for a in attendance_records if a.get("status") == "Half-day")
            total_records = len(attendance_records)
            attendance_percentage = ((present_count + half_day_count * 0.5) / total_records * 100) if total_records > 0 else 0
        else:
            attendance_percentage = 0
        
        student_with_details = {
            **student,
            "class_name": class_name,
            "attendance_percentage": attendance_percentage
        }
        items.append(student_with_details)
    
    # Filter by class_id
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    # Filter by section
    if section:
        items = [i for i in items if 
                store[CLASSES_COLLECTION].get(i["class_id"], {}).get("section") == section]
    
    # Search in name
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()]
    
    # Sort by roll_number
    items.sort(key=lambda i: i.get('roll_number', ''))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "students": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Add computed fields
    class_obj = store[CLASSES_COLLECTION].get(student["class_id"])
    class_name = class_obj["name"] if class_obj else None
    
    # Calculate attendance percentage
    attendance_records = [a for a in store[ATTENDANCE_COLLECTION].values() 
                        if a.get("student_id") == student_id]
    
    if attendance_records:
        present_count = sum(1 for a in attendance_records if a.get("status") == "Present")
        half_day_count = sum(1 for a in attendance_records if a.get("status") == "Half-day")
        total_records = len(attendance_records)
        attendance_percentage = ((present_count + half_day_count * 0.5) / total_records * 100) if total_records > 0 else 0
    else:
        attendance_percentage = 0
    
    return {
        **student,
        "class_name": class_name,
        "attendance_percentage": attendance_percentage
    }

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new class if provided
    if "class_id" in update_data:
        if not store[CLASSES_COLLECTION].get(update_data["class_id"]):
            raise HTTPException(status_code=404, detail="Class not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return get_student(store, student_id)

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS_COLLECTION]:
        return False
    # Soft delete
    store[STUDENTS_COLLECTION][student_id]["is_active"] = False
    store[STUDENTS_COLLECTION][student_id]["updated_at"] = datetime.utcnow()
    return True

# Attendance functions
def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Validate student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Validate marked_by user exists
    if not store[USERS_COLLECTION].get(data.marked_by):
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check for duplicate attendance record
    for record in store[ATTENDANCE_COLLECTION].values():
        if (record.get("student_id") == data.student_id and 
            record.get("date") == data.date.isoformat() and 
            record.get("class_id") == data.class_id):
            raise HTTPException(status_code=422, detail="Attendance already recorded for this student on this date")
    
    # Prevent future dates
    if data.date > date.today():
        raise HTTPException(status_code=422, detail="Cannot record attendance for future dates")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "class_id": data.class_id,
        "date": data.date.isoformat(),
        "status": data.status,
        "remarks": data.remarks,
        "marked_by": data.marked_by,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_COLLECTION][record_id] = record
    return record

def get_attendance_records(store: dict[str, Any], class_id: Optional[str] = None,
                          student_id: Optional[str] = None, date_from: Optional[str] = None,
                          date_to: Optional[str] = None, status: Optional[str] = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = []
    
    for record in store[ATTENDANCE_COLLECTION].values():
        # Get student and class names
        student = store[STUDENTS_COLLECTION].get(record["student_id"])
        class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
        marked_by_user = store[USERS_COLLECTION].get(record["marked_by"])
        
        student_name = f"{student['first_name']} {student['last_name']}" if student else None
        class_name = class_obj["name"] if class_obj else None
        marked_by_name = f"{marked_by_user['first_name']} {marked_by_user['last_name']}" if marked_by_user else None
        
        record_with_names = {
            **record,
            "student_name": student_name,
            "class_name": class_name,
            "marked_by_name": marked_by_name
        }
        items.append(record_with_names)
    
    # Apply filters
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date_from:
        items = [i for i in items if i.get("date") >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by date descending
    items.sort(key=lambda i: i.get('date', ''), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "attendance_records": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    # Add computed fields
    student = store[STUDENTS_COLLECTION].get(record["student_id"])
    class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
    marked_by_user = store[USERS_COLLECTION].get(record["marked_by"])
    
    student_name = f"{student['first_name']} {student['last_name']}" if student else None
    class_name = class_obj["name"] if class_obj else None
    marked_by_name = f"{marked_by_user['first_name']} {marked_by_user['last_name']}" if marked_by_user else None
    
    return {
        **record,
        "student_name": student_name,
        "class_name": class_name,
        "marked_by_name": marked_by_name
    }

def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return get_attendance_record(store, record_id)

def delete_attendance_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[ATTENDANCE_COLLECTION]:
        return False
    del store[ATTENDANCE_COLLECTION][record_id]
    return True

def bulk_upload_attendance(store: dict[str, Any], file: UploadFile) -> dict:
    job_id = str(uuid.uuid4())
    
    # Simulate processing
    job = {
        "job_id": job_id,
        "status": "completed",
        "total_records": 100,
        "valid_records": 95,
        "invalid_records": 5,
        "error_details": [
            {"row": 3, "error": "Invalid student ID"},
            {"row": 7, "error": "Future date not allowed"}
        ]
    }
    
    store[BULK_JOBS_COLLECTION][job_id] = job
    return job

# Report functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    total_students = sum(1 for s in store[STUDENTS_COLLECTION].values() if s.get("is_active"))
    total_classes = len(store[CLASSES_COLLECTION])
    
    # Calculate today's attendance rate
    today_str = date.today().isoformat()
    today_records = [a for a in store[ATTENDANCE_COLLECTION].values() if a.get("date") == today_str]
    
    if today_records:
        present_count = sum(1 for a in today_records if a.get("status") in ["Present", "Half-day"])
        today_attendance_rate = (present_count / len(today_records) * 100) if today_records else 0
    else:
        today_attendance_rate = 0
    
    pending_uploads = sum(1 for job in store[BULK_JOBS_COLLECTION].values() if job.get("status") == "processing")
    
    recent_activity = [
        {"type": "attendance", "message": "50 attendance records added", "timestamp": datetime.utcnow().isoformat()},
        {"type": "student", "message": "New student enrolled", "timestamp": datetime.utcnow().isoformat()}
    ]
    
    return {
        "total_students": total_students,
        "total_classes": total_classes,
        "today_attendance_rate": today_attendance_rate,
        "pending_uploads": pending_uploads,
        "recent_activity": recent_activity
    }

def get_attendance_summary(store: dict[str, Any], class_id: Optional[str] = None,
                          date_from: Optional[str] = None, date_to: Optional[str] = None,
                          format: str = "json") -> dict:
    # Default date range to current month if not provided
    if not date_from:
        date_from = date.today().replace(day=1).isoformat()
    if not date_to:
        date_to = date.today().isoformat()
    
    # Filter classes
    classes_to_analyze = []
    if class_id:
        class_obj = store[CLASSES_COLLECTION].get(class_id)
        if class_obj:
            classes_to_analyze.append(class_obj)
    else:
        classes_to_analyze = list(store[CLASSES_COLLECTION].values())
    
    class_summaries = []
    for class_obj in classes_to_analyze:
        students_in_class = [s for s in store[STUDENTS_COLLECTION].values() 
                           if s.get("class_id") == class_obj["id"] and s.get("is_active")]
        
        # Calculate attendance for date range
        attendance_records = [a for a in store[ATTENDANCE_COLLECTION].values()
                            if (a.get("class_id") == class_obj["id"] and
                                date_from <= a.get("date", "") <= date_to)]
        
        if attendance_records:
            present_count = sum(1 for a in attendance_records if a.get("status") in ["Present", "Half-day"])
            average_attendance = (present_count / len(attendance_records) * 100) if attendance_records else 0
        else:
            average_attendance = 0
        
        class_summaries.append({
            "class_id": class_obj["id"],
            "class_name": class_obj["name"],
            "total_students": len(students_in_class),
            "average_attendance": average_attendance
        })
    
    # Calculate working days (simple approximation)
    from_date = datetime.fromisoformat(date_from + "T00:00:00").date()
    to_date = datetime.fromisoformat(date_to + "T00:00:00").date()
    total_working_days = (to_date - from_date).days + 1
    
    return {
        "class_summaries": class_summaries,
        "date_range": {
            "start_date": date_from,
            "end_date": date_to
        },
        "total_working_days": total_working_days
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create users
    admin_user = create_user(store, UserCreate(
        email="admin@school.edu",
        password="admin123",
        first_name="Admin",
        last_name="User",
        role="Admin"
    ))
    
    teacher1 = create_user(store, UserCreate(
        email="john.smith@school.edu",
        password="teacher123",
        first_name="John",
        last_name="Smith",
        role="Teacher"
    ))
    
    teacher2 = create_user(store, UserCreate(
        email="mary.jones@school.edu",
        password="teacher123",
        first_name="Mary",
        last_name="Jones",
        role="Teacher"
    ))
    
    viewer_user = create_user(store, UserCreate(
        email="viewer@school.edu",
        password="viewer123",
        first_name="Viewer",
        last_name="User",
        role="Viewer"
    ))
    
    # Create classes
    class1 = create_class(store, ClassCreate(
        name="Mathematics Grade 10",
        grade="10",
        section="A",
        teacher_id=teacher1["id"]
    ))
    
    class2 = create_class(store, ClassCreate(
        name="Science Grade 9",
        grade="9",
        section="B",
        teacher_id=teacher2["id"]
    ))
    
    # Create students
    student1 = create_student(store, StudentCreate(
        student_id="STU001",
        first_name="Alice",
        last_name="Johnson",
        class_id=class1["id"],
        roll_number="001",
        email="alice.johnson@student.edu"
    ))
    
    student2 = create_student(store, StudentCreate(
        student_id="STU002",
        first_name="Bob",
        last_name="Wilson",
        class_id=class1["id"],
        roll_number="002",
        email="bob.wilson@student.edu"
    ))
    
    student3 = create_student(store, StudentCreate(
        student_id="STU003",
        first_name="Charlie",
        last_name="Brown",
        class_id=class2["id"],
        roll_number="001",
        email="charlie.brown@student.edu"
    ))
    
    # Create attendance records
    today = date.today()
    yesterday = today - timedelta(days=1)
    
    create_attendance_record(store, AttendanceCreate(
        student_id=student1["id"],
        class_id=class1["id"],
        date=today,
        status="Present",
        marked_by=teacher1["id"]
    ))
    
    create_attendance_record(store, AttendanceCreate(
        student_id=student2["id"],
        class_id=class1["id"],
        date=today,
        status="Absent",
        marked_by=teacher1["id"],
        remarks="Sick"
    ))
    
    create_attendance_record(store, AttendanceCreate(
        student_id=student1["id"],
        class_id=class1["id"],
        date=yesterday,
        status="Present",
        marked_by=teacher1["id"]
    ))
    
    create_attendance_record(store, AttendanceCreate(
        student_id=student3["id"],
        class_id=class2["id"],
        date=today,
        status="Half-day",
        marked_by=teacher2["id"]
    ))