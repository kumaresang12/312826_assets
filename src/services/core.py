import uuid
import hashlib
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from collections import defaultdict

from src.schemas import (
    StudentRequest, StudentUpdate, AttendanceRequest, LoginResponse, UserResponse
)
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
STUDENTS_COLLECTION = "students" 
ATTENDANCE_COLLECTION = "attendance"

# User functions
def create_user(store: dict[str, Any], username: str, password: str, role: str = "teacher") -> dict:
    """Create a new user with hashed password"""
    # Check if username already exists
    for user in store[USERS_COLLECTION].values():
        if user["username"] == username:
            raise ValueError("Username already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simple password hashing (in production, use bcrypt or similar)
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    user = {
        "id": user_id,
        "username": username,
        "password_hash": password_hash,
        "role": role,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    return user

def authenticate_user(store: dict[str, Any], username: str, password: str) -> Optional[LoginResponse]:
    """Authenticate user and return token with user data"""
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    for user in store[USERS_COLLECTION].values():
        if user["username"] == username and user["password_hash"] == password_hash:
            # Generate simple token (in production, use JWT)
            token = f"token_{user['id']}_{int(datetime.utcnow().timestamp())}"
            
            user_response = UserResponse(
                id=user["id"],
                username=user["username"],
                role=user["role"],
                created_at=user["created_at"],
                updated_at=user["updated_at"]
            )
            
            return LoginResponse(token=token, user=user_response)
    
    return None

# Student functions
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    """Create a new student"""
    # Check if student_id already exists
    for student in store[STUDENTS_COLLECTION].values():
        if student["student_id"] == data.student_id:
            raise ValueError("Student ID already exists")
    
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

def get_students(store: dict[str, Any], class_section: str = None, is_active: bool = None, 
                search: str = None, page: int = 1, page_size: int = 50) -> dict:
    """Get filtered and paginated list of students"""
    students = list(store[STUDENTS_COLLECTION].values())
    
    # Filter by class_section
    if class_section:
        students = [s for s in students if s.get("class_section") == class_section]
    
    # Filter by active status
    if is_active is not None:
        students = [s for s in students if s.get("is_active") == is_active]
    
    # Search by name or student_id
    if search:
        search_lower = search.lower()
        students = [s for s in students if 
                   search_lower in s.get("name", "").lower() or 
                   search_lower in s.get("student_id", "").lower()]
    
    # Sort by name
    students.sort(key=lambda s: s.get("name", ""))
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID"""
    return store[STUDENTS_COLLECTION].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    """Update student"""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Check if new student_id conflicts with existing ones (if changed)
    if data.student_id != student["student_id"]:
        for sid, s in store[STUDENTS_COLLECTION].items():
            if sid != student_id and s["student_id"] == data.student_id:
                raise ValueError("Student ID already exists")
    
    # Update fields
    for field, value in data.model_dump().items():
        student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    return student

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Soft delete student by setting is_active=False"""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return False
    
    student["is_active"] = False
    student["updated_at"] = datetime.utcnow()
    return True

# Attendance functions
def mark_attendance(store: dict[str, Any], attendance_date: date, records: List[AttendanceRequest]) -> List[dict]:
    """Mark attendance for multiple students"""
    if attendance_date > date.today():
        raise ValueError("Cannot mark attendance for future dates")
    
    results = []
    
    for record in records:
        # Check if student exists
        student = store[STUDENTS_COLLECTION].get(record.student_id)
        if not student:
            raise ValueError(f"Student not found: {record.student_id}")
        
        # Check for existing attendance on this date
        existing = None
        for att in store[ATTENDANCE_COLLECTION].values():
            if (att["student_id"] == record.student_id and 
                att["attendance_date"] == attendance_date.isoformat()):
                existing = att
                break
        
        if existing:
            # Update existing record
            existing["status"] = record.status
            existing["notes"] = record.notes
            existing["marked_at"] = datetime.utcnow()
            existing["updated_at"] = datetime.utcnow()
            
            # Add student info for response
            result = {**existing}
            result["student_name"] = student["name"]
            result["student_class_section"] = student["class_section"]
            result["attendance_date"] = attendance_date
            results.append(result)
        else:
            # Create new record
            attendance_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            attendance = {
                "id": attendance_id,
                "student_id": record.student_id,
                "attendance_date": attendance_date.isoformat(),
                "status": record.status,
                "marked_by": "system",  # In real app, get from auth
                "marked_at": now,
                "notes": record.notes,
                "created_at": now,
                "updated_at": now
            }
            
            store[ATTENDANCE_COLLECTION][attendance_id] = attendance
            
            # Add student info for response
            result = {**attendance}
            result["student_name"] = student["name"] 
            result["student_class_section"] = student["class_section"]
            result["attendance_date"] = attendance_date
            results.append(result)
    
    return results

def get_attendance(store: dict[str, Any], date: date = None, date_from: date = None, 
                  date_to: date = None, student_id: str = None, 
                  class_section: str = None, status: str = None) -> List[dict]:
    """Get filtered attendance records"""
    attendance = list(store[ATTENDANCE_COLLECTION].values())
    
    # Filter by specific date
    if date:
        attendance = [a for a in attendance if a["attendance_date"] == date.isoformat()]
    
    # Filter by date range
    if date_from:
        attendance = [a for a in attendance if a["attendance_date"] >= date_from.isoformat()]
    if date_to:
        attendance = [a for a in attendance if a["attendance_date"] <= date_to.isoformat()]
    
    # Filter by student
    if student_id:
        attendance = [a for a in attendance if a["student_id"] == student_id]
    
    # Filter by status
    if status:
        attendance = [a for a in attendance if a["status"] == status]
    
    # Join with student data and filter by class_section if needed
    results = []
    for att in attendance:
        student = store[STUDENTS_COLLECTION].get(att["student_id"])
        if student:
            if class_section and student["class_section"] != class_section:
                continue
                
            result = {**att}
            result["student_name"] = student["name"]
            result["student_class_section"] = student["class_section"]
            # Convert date string back to date object for response
            result["attendance_date"] = datetime.fromisoformat(att["attendance_date"]).date()
            results.append(result)
    
    # Sort by date and student name
    results.sort(key=lambda x: (x["attendance_date"], x["student_name"]))
    return results

def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceRequest) -> Optional[dict]:
    """Update attendance record"""
    attendance = store[ATTENDANCE_COLLECTION].get(attendance_id)
    if not attendance:
        return None
    
    # Verify student exists
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    if not student:
        raise ValueError("Student not found")
    
    # Update fields
    attendance["student_id"] = data.student_id
    attendance["status"] = data.status
    attendance["notes"] = data.notes
    attendance["updated_at"] = datetime.utcnow()
    
    # Add student info for response
    result = {**attendance}
    result["student_name"] = student["name"]
    result["student_class_section"] = student["class_section"]
    result["attendance_date"] = datetime.fromisoformat(attendance["attendance_date"]).date()
    
    return result

def get_attendance_summary(store: dict[str, Any], date_from: date, date_to: date, 
                          class_section: str = None) -> List[dict]:
    """Get attendance summary report"""
    if date_from > date_to:
        raise ValueError("date_from must be <= date_to")
    
    # Get all students (optionally filtered by class)
    students = list(store[STUDENTS_COLLECTION].values())
    if class_section:
        students = [s for s in students if s["class_section"] == class_section]
    
    # Get attendance records in date range
    attendance = [a for a in store[ATTENDANCE_COLLECTION].values() 
                 if date_from.isoformat() <= a["attendance_date"] <= date_to.isoformat()]
    
    # Calculate total school days in range
    total_days = (date_to - date_from).days + 1
    
    results = []
    for student in students:
        student_attendance = [a for a in attendance if a["student_id"] == student["id"]]
        
        present_days = len([a for a in student_attendance if a["status"] == "present"])
        absent_days = len([a for a in student_attendance if a["status"] == "absent"])
        late_days = len([a for a in student_attendance if a["status"] == "late"])
        
        # Calculate attendance rate (present + late as "attended")
        attended_days = present_days + late_days
        attendance_rate = (attended_days / total_days * 100) if total_days > 0 else 0
        
        results.append({
            "student_id": student["id"],
            "student_name": student["name"],
            "class_section": student["class_section"],
            "total_days": total_days,
            "present_days": present_days,
            "absent_days": absent_days,
            "late_days": late_days,
            "attendance_rate": round(attendance_rate, 2)
        })
    
    # Sort by student name
    results.sort(key=lambda x: x["student_name"])
    return results

def export_attendance_csv(store: dict[str, Any], date_from: date, date_to: date, 
                         class_section: str = None) -> str:
    """Export attendance data to CSV"""
    if date_from > date_to:
        raise ValueError("date_from must be <= date_to")
    
    # Get attendance records
    attendance_records = get_attendance(
        store, 
        date_from=date_from, 
        date_to=date_to, 
        class_section=class_section
    )
    
    # Create CSV content
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        "Student ID", "Student Name", "Class Section", 
        "Date", "Status", "Notes", "Marked At"
    ])
    
    # Write data rows
    for record in attendance_records:
        writer.writerow([
            record.get("student_id", ""),
            record.get("student_name", ""),
            record.get("student_class_section", ""),
            record.get("attendance_date", ""),
            record.get("status", ""),
            record.get("notes", "") or "",
            record.get("marked_at", "")
        ])
    
    return output.getvalue()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        create_user(store, "admin", "admin123", "admin")
        create_user(store, "teacher1", "teacher123", "teacher")
        create_user(store, "teacher2", "teacher456", "teacher")
    
    # Seed students
    if not store[STUDENTS_COLLECTION]:
        students_data = [
            {"student_id": "STU001", "name": "Alice Johnson", "class_section": "10A", "email": "alice@school.edu", "phone": "555-0101"},
            {"student_id": "STU002", "name": "Bob Smith", "class_section": "10A", "email": "bob@school.edu", "phone": "555-0102"},
            {"student_id": "STU003", "name": "Carol Davis", "class_section": "10B", "email": "carol@school.edu", "phone": "555-0103"},
            {"student_id": "STU004", "name": "David Wilson", "class_section": "10B", "email": "david@school.edu", "phone": "555-0104"},
            {"student_id": "STU005", "name": "Emma Brown", "class_section": "11A", "email": "emma@school.edu", "phone": "555-0105"},
        ]
        
        for data in students_data:
            from src.schemas import StudentRequest
            student_req = StudentRequest(**data)
            create_student(store, student_req)
    
    # Seed attendance data
    if not store[ATTENDANCE_COLLECTION]:
        # Get student IDs
        student_ids = list(store[STUDENTS_COLLECTION].keys())
        
        # Create attendance for last 5 days
        today = date.today()
        for i in range(5):
            attendance_date = today - timedelta(days=i)
            
            records = []
            for student_id in student_ids:
                # Randomly assign status (mostly present)
                status = "present"
                if i == 1 and student_id == student_ids[0]:  # Alice absent yesterday
                    status = "absent"
                elif i == 2 and student_id == student_ids[1]:  # Bob late 2 days ago
                    status = "late"
                
                records.append(AttendanceRequest(
                    student_id=student_id,
                    status=status,
                    notes=f"Auto-generated seed data" if status != "present" else None
                ))
            
            mark_attendance(store, attendance_date, records)