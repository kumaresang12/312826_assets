import uuid
import bcrypt
import jwt
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import StudentCreateRequest, StudentUpdateRequest

_STUDENTS_COLLECTION = "students"
_CHECKINS_COLLECTION = "checkins"
_AUDIT_LOGS_COLLECTION = "audit_logs"

SECRET_KEY = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24

def _hash_password(password: str) -> str:
    """Hash password using bcrypt."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def _generate_jwt_token(student_id: str) -> str:
    """Generate JWT token for student."""
    expiry = datetime.utcnow() + timedelta(hours=JWT_EXPIRY_HOURS)
    payload = {
        "student_id": student_id,
        "exp": expiry
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=JWT_ALGORITHM)

def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    """Create a new student record."""
    # Check for duplicate student_id or email
    for student in store[_STUDENTS_COLLECTION].values():
        if student["student_id"] == data.student_id:
            raise ValueError("Student ID already exists")
        if student["email"] == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "phone": data.phone,
        "grade": data.grade,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS_COLLECTION][record_id] = record
    
    # Return record without password_hash
    response_record = record.copy()
    del response_record["password_hash"]
    return response_record

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID."""
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if record:
        response_record = record.copy()
        if "password_hash" in response_record:
            del response_record["password_hash"]
        return response_record
    return None

def get_students(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "last_name", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of students with filtering."""
    items = list(store[_STUDENTS_COLLECTION].values())
    
    # Remove password_hash from all items
    items = [{k: v for k, v in item.items() if k != "password_hash"} for item in items]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items 
            if (search_lower in item.get("first_name", "").lower() or
                search_lower in item.get("last_name", "").lower() or
                search_lower in item.get("student_id", "").lower())
        ]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["first_name", "last_name", "student_id"]:
        items.sort(key=lambda i: i.get(sort_by, "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    """Update student information."""
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Check for duplicate email if email is being updated
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        for other_id, other_student in store[_STUDENTS_COLLECTION].items():
            if other_id != student_id and other_student["email"] == update_data["email"]:
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Return record without password_hash
    response_record = record.copy()
    del response_record["password_hash"]
    return response_record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Delete student record."""
    if student_id not in store[_STUDENTS_COLLECTION]:
        return False
    del store[_STUDENTS_COLLECTION][student_id]
    return True

def login_student(store: dict[str, Any], student_id: str, password: str) -> Optional[dict]:
    """Authenticate student and return JWT token."""
    # Find student by student_id
    student_record = None
    for record in store[_STUDENTS_COLLECTION].values():
        if record["student_id"] == student_id:
            student_record = record
            break
    
    if not student_record or not _verify_password(password, student_record["password_hash"]):
        return None
    
    if student_record["status"] != "active":
        return None
    
    token = _generate_jwt_token(student_id)
    
    # Return student data without password_hash
    student_data = student_record.copy()
    del student_data["password_hash"]
    
    return {
        "token": token,
        "student": student_data
    }

def create_checkin(store: dict[str, Any], student_id: str, location: str = None) -> Optional[dict]:
    """Create a new check-in record."""
    # Verify student exists and is active
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student or student["status"] != "active":
        return None
    
    # Check for existing active check-in
    for checkin in store[_CHECKINS_COLLECTION].values():
        if checkin["student_id"] == student_id and checkin["status"] == "checked_in":
            return None  # Student already checked in
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_name = f"{student['first_name']} {student['last_name']}"
    
    record = {
        "id": record_id,
        "student_id": student_id,
        "student_name": student_name,
        "checkin_time": now,
        "checkout_time": None,
        "location": location,
        "status": "checked_in",
        "duration_minutes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_CHECKINS_COLLECTION][record_id] = record
    return record

def get_checkins(store: dict[str, Any], student_id: str = None, date_from: date = None,
                date_to: date = None, status: str = None, sort_by: str = "checkin_time",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of check-ins with filtering."""
    items = list(store[_CHECKINS_COLLECTION].values())
    
    # Student filter
    if student_id:
        items = [item for item in items if item["student_id"] == student_id]
    
    # Date range filter
    if date_from:
        items = [item for item in items if item["checkin_time"].date() >= date_from]
    if date_to:
        items = [item for item in items if item["checkin_time"].date() <= date_to]
    
    # Status filter
    if status:
        items = [item for item in items if item["status"] == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "checkin_time":
        items.sort(key=lambda i: i.get("checkin_time") or datetime.min, reverse=reverse)
    elif sort_by == "student_name":
        items.sort(key=lambda i: i.get("student_name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def checkout_student(store: dict[str, Any], checkin_id: str) -> Optional[dict]:
    """Update check-in record with checkout time."""
    record = store[_CHECKINS_COLLECTION].get(checkin_id)
    if not record or record["status"] != "checked_in":
        return None
    
    now = datetime.utcnow()
    duration = int((now - record["checkin_time"]).total_seconds() / 60)
    
    record["checkout_time"] = now
    record["status"] = "checked_out"
    record["duration_minutes"] = duration
    record["updated_at"] = now
    
    return record

def get_dashboard_stats(store: dict[str, Any], target_date: date = None) -> dict:
    """Get dashboard statistics for a specific date."""
    if target_date is None:
        target_date = date.today()
    
    checkins = list(store[_CHECKINS_COLLECTION].values())
    students = list(store[_STUDENTS_COLLECTION].values())
    
    # Current checked-in count
    current_checked_in = sum(1 for c in checkins if c["status"] == "checked_in")
    
    # Today's total check-ins
    today_checkins = [
        c for c in checkins 
        if c["checkin_time"].date() == target_date
    ]
    total_today = len(today_checkins)
    
    # Total students
    total_students = len(students)
    
    # Average session duration for completed sessions today
    completed_today = [
        c for c in today_checkins 
        if c["status"] == "checked_out" and c["duration_minutes"] is not None
    ]
    
    average_session_duration = None
    if completed_today:
        total_duration = sum(c["duration_minutes"] for c in completed_today)
        average_session_duration = int(total_duration / len(completed_today))
    
    return {
        "current_checked_in": current_checked_in,
        "total_today": total_today,
        "total_students": total_students,
        "average_session_duration": average_session_duration
    }

def get_current_status(store: dict[str, Any]) -> list:
    """Get list of currently checked-in students with duration."""
    checkins = list(store[_CHECKINS_COLLECTION].values())
    students = store[_STUDENTS_COLLECTION]
    
    current_checkins = [c for c in checkins if c["status"] == "checked_in"]
    
    result = []
    for checkin in current_checkins:
        student = students.get(checkin["student_id"])
        if student:
            duration = int((datetime.utcnow() - checkin["checkin_time"]).total_seconds() / 60)
            
            # Remove password_hash from student data
            student_data = student.copy()
            if "password_hash" in student_data:
                del student_data["password_hash"]
            
            result.append({
                "student": student_data,
                "checkin_time": checkin["checkin_time"],
                "duration_minutes": duration
            })
    
    # Sort by checkin_time descending
    result.sort(key=lambda x: x["checkin_time"], reverse=True)
    return result

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[_STUDENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample students
    sample_students = [
        {
            "student_id": "STU001",
            "first_name": "Alice",
            "last_name": "Johnson",
            "email": "alice.johnson@school.edu",
            "password": "password123",
            "phone": "555-0101",
            "grade": "10"
        },
        {
            "student_id": "STU002",
            "first_name": "Bob",
            "last_name": "Smith",
            "email": "bob.smith@school.edu",
            "password": "password123",
            "phone": "555-0102",
            "grade": "11"
        },
        {
            "student_id": "STU003",
            "first_name": "Carol",
            "last_name": "Davis",
            "email": "carol.davis@school.edu",
            "password": "password123",
            "phone": "555-0103",
            "grade": "12"
        },
        {
            "student_id": "STU004",
            "first_name": "David",
            "last_name": "Wilson",
            "email": "david.wilson@school.edu",
            "password": "password123",
            "phone": "555-0104",
            "grade": "9"
        },
        {
            "student_id": "STU005",
            "first_name": "Eva",
            "last_name": "Brown",
            "email": "eva.brown@school.edu",
            "password": "password123",
            "phone": "555-0105",
            "grade": "11"
        }
    ]
    
    for student_data in sample_students:
        try:
            create_student(store, StudentCreateRequest(**student_data))
        except ValueError:
            continue  # Skip if duplicate
    
    # Create some sample check-ins
    students = list(store[_STUDENTS_COLLECTION].values())
    if len(students) >= 2:
        # Current check-in
        create_checkin(store, students[0]["id"], "Library")
        
        # Historical check-in (checked out)
        yesterday = datetime.utcnow() - timedelta(days=1)
        checkin_id = str(uuid.uuid4())
        student_name = f"{students[1]['first_name']} {students[1]['last_name']}"
        
        historical_checkin = {
            "id": checkin_id,
            "student_id": students[1]["id"],
            "student_name": student_name,
            "checkin_time": yesterday.replace(hour=9, minute=0),
            "checkout_time": yesterday.replace(hour=15, minute=30),
            "location": "Computer Lab",
            "status": "checked_out",
            "duration_minutes": 390,  # 6.5 hours
            "created_at": yesterday.replace(hour=9, minute=0),
            "updated_at": yesterday.replace(hour=15, minute=30),
        }
        store[_CHECKINS_COLLECTION][checkin_id] = historical_checkin