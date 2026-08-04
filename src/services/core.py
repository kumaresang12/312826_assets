import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException
from fastapi.responses import StreamingResponse

from src.schemas import (
    ClassRequest, StudentRequest, AttendanceRequest,
    UserRequest, SettingsRequest, AuthResponse
)
from src.database import get_store

# Collection constants
USERS_COLLECTION = "users"
CLASSES_COLLECTION = "classes"
STUDENTS_COLLECTION = "students"
ATTENDANCE_COLLECTION = "attendance"
SETTINGS_COLLECTION = "settings"

# Auth functions
def login_user(store: dict[str, Any], email: str, password: str) -> dict:
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    users = store[USERS_COLLECTION].values()
    user = next((u for u in users if u["email"] == email and u["password_hash"] == password_hash), None)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Update last login
    user["last_login"] = datetime.utcnow()
    
    # Generate simple token (in production, use JWT)
    token = str(uuid.uuid4())
    
    # Remove password hash from response
    user_data = {k: v for k, v in user.items() if k != "password_hash"}
    
    return {"user": user_data, "token": token}

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], class_id: Optional[str] = None) -> dict:
    today = date.today()
    
    # Filter classes
    classes = list(store[CLASSES_COLLECTION].values())
    if class_id:
        classes = [c for c in classes if c["id"] == class_id]
    
    total_classes = len(classes)
    
    # Get today's attendance
    today_attendance = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a["date"] == today and (not class_id or a["class_id"] == class_id)
    ]
    
    present_today = sum(1 for a in today_attendance if a["status"] in ["present", "late"])
    absent_today = sum(1 for a in today_attendance if a["status"] == "absent")
    
    # Calculate average percentage across all students
    all_attendance = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if not class_id or a["class_id"] == class_id
    ]
    
    if all_attendance:
        present_count = sum(1 for a in all_attendance if a["status"] in ["present", "late"])
        total_count = len(all_attendance)
        average_percentage = round((present_count / total_count) * 100, 2) if total_count > 0 else 0.0
    else:
        average_percentage = 0.0
    
    return {
        "total_classes": total_classes,
        "present_today": present_today,
        "absent_today": absent_today,
        "average_percentage": average_percentage
    }

def get_recent_attendance(store: dict[str, Any], limit: int = 10) -> List[dict]:
    attendance_records = list(store[ATTENDANCE_COLLECTION].values())
    attendance_records.sort(key=lambda x: x["created_at"], reverse=True)
    
    recent_records = attendance_records[:limit]
    
    # Enrich with student and class names
    for record in recent_records:
        student = store[STUDENTS_COLLECTION].get(record["student_id"])
        class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
        marked_by_user = store[USERS_COLLECTION].get(record["marked_by"])
        
        record["student_name"] = student["name"] if student else None
        record["roll_number"] = student["roll_number"] if student else None
        record["class_name"] = class_obj["name"] if class_obj else None
        record["marked_by_name"] = marked_by_user["name"] if marked_by_user else None
    
    return recent_records

# Class functions
def get_classes(store: dict[str, Any]) -> List[dict]:
    classes = list(store[CLASSES_COLLECTION].values())
    
    # Enrich with teacher names and student counts
    for class_obj in classes:
        teacher = store[USERS_COLLECTION].get(class_obj.get("teacher_id"))
        class_obj["teacher_name"] = teacher["name"] if teacher else None
        
        # Count active students in this class
        active_students = [
            s for s in store[STUDENTS_COLLECTION].values()
            if s["class_id"] == class_obj["id"] and s["status"] == "active"
        ]
        class_obj["current_students"] = len(active_students)
    
    return classes

def create_class(store: dict[str, Any], data: ClassRequest) -> dict:
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate teacher_id if provided
    if data.teacher_id:
        teacher = store[USERS_COLLECTION].get(data.teacher_id)
        if not teacher or teacher["role"] != "teacher":
            raise HTTPException(status_code=404, detail="Teacher not found")
    
    class_record = {
        "id": class_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[CLASSES_COLLECTION][class_id] = class_record
    
    # Add computed fields
    teacher = store[USERS_COLLECTION].get(data.teacher_id) if data.teacher_id else None
    class_record["teacher_name"] = teacher["name"] if teacher else None
    class_record["current_students"] = 0
    
    return class_record

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if not class_obj:
        return None
    
    # Enrich with teacher name and student count
    teacher = store[USERS_COLLECTION].get(class_obj.get("teacher_id"))
    class_obj["teacher_name"] = teacher["name"] if teacher else None
    
    active_students = [
        s for s in store[STUDENTS_COLLECTION].values()
        if s["class_id"] == class_id and s["status"] == "active"
    ]
    class_obj["current_students"] = len(active_students)
    
    return class_obj

def update_class(store: dict[str, Any], class_id: str, data: ClassRequest) -> Optional[dict]:
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if not class_obj:
        return None
    
    # Validate teacher_id if provided
    if data.teacher_id:
        teacher = store[USERS_COLLECTION].get(data.teacher_id)
        if not teacher or teacher["role"] != "teacher":
            raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        class_obj[field] = value
    
    class_obj["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    teacher = store[USERS_COLLECTION].get(class_obj.get("teacher_id"))
    class_obj["teacher_name"] = teacher["name"] if teacher else None
    
    active_students = [
        s for s in store[STUDENTS_COLLECTION].values()
        if s["class_id"] == class_id and s["status"] == "active"
    ]
    class_obj["current_students"] = len(active_students)
    
    return class_obj

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store[CLASSES_COLLECTION]:
        return False
    
    # Check for active students
    active_students = [
        s for s in store[STUDENTS_COLLECTION].values()
        if s["class_id"] == class_id and s["status"] == "active"
    ]
    
    if active_students:
        raise HTTPException(status_code=400, detail="Cannot delete class with active students")
    
    # Delete class and cascade to students and attendance
    del store[CLASSES_COLLECTION][class_id]
    
    # Remove all students in this class
    students_to_remove = [
        s_id for s_id, s in store[STUDENTS_COLLECTION].items()
        if s["class_id"] == class_id
    ]
    for s_id in students_to_remove:
        del store[STUDENTS_COLLECTION][s_id]
    
    # Remove all attendance records for this class
    attendance_to_remove = [
        a_id for a_id, a in store[ATTENDANCE_COLLECTION].items()
        if a["class_id"] == class_id
    ]
    for a_id in attendance_to_remove:
        del store[ATTENDANCE_COLLECTION][a_id]
    
    return True

# Student functions
def calculate_attendance_percentage(store: dict[str, Any], student_id: str) -> float:
    student_attendance = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a["student_id"] == student_id
    ]
    
    if not student_attendance:
        return 0.0
    
    present_count = sum(1 for a in student_attendance if a["status"] in ["present", "late"])
    total_count = len(student_attendance)
    
    return round((present_count / total_count) * 100, 2) if total_count > 0 else 0.0

def get_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    class_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    students = list(store[STUDENTS_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if (search_lower in s["name"].lower() or
                (s.get("email") and search_lower in s["email"].lower()))
        ]
    
    if class_id:
        students = [s for s in students if s["class_id"] == class_id]
    
    if status:
        students = [s for s in students if s["status"] == status]
    
    # Enrich with computed fields
    for student in students:
        class_obj = store[CLASSES_COLLECTION].get(student["class_id"])
        student["class_name"] = class_obj["name"] if class_obj else None
        student["attendance_percentage"] = calculate_attendance_percentage(store, student["id"])
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "attendance_percentage":
        students.sort(key=lambda s: s.get("attendance_percentage", 0), reverse=reverse)
    else:
        students.sort(key=lambda s: s.get(sort_by, ""), reverse=reverse)
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check roll number uniqueness within class
    existing_student = next((
        s for s in store[STUDENTS_COLLECTION].values()
        if s["class_id"] == data.class_id and s["roll_number"] == data.roll_number
    ), None)
    
    if existing_student:
        raise HTTPException(status_code=400, detail="Roll number already exists in this class")
    
    # Check email uniqueness if provided
    if data.email:
        existing_email = next((
            s for s in store[STUDENTS_COLLECTION].values()
            if s.get("email") == data.email
        ), None)
        
        if existing_email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student_record = {
        "id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[STUDENTS_COLLECTION][student_id] = student_record
    
    # Add computed fields
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    student_record["class_name"] = class_obj["name"] if class_obj else None
    student_record["attendance_percentage"] = 0.0
    
    return student_record

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Enrich with computed fields
    class_obj = store[CLASSES_COLLECTION].get(student["class_id"])
    student["class_name"] = class_obj["name"] if class_obj else None
    student["attendance_percentage"] = calculate_attendance_percentage(store, student_id)
    
    return student

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Validate class exists if changing
    if data.class_id != student["class_id"]:
        if not store[CLASSES_COLLECTION].get(data.class_id):
            raise HTTPException(status_code=404, detail="Class not found")
        
        # Check roll number uniqueness in new class
        existing_student = next((
            s for s in store[STUDENTS_COLLECTION].values()
            if s["class_id"] == data.class_id and s["roll_number"] == data.roll_number and s["id"] != student_id
        ), None)
        
        if existing_student:
            raise HTTPException(status_code=400, detail="Roll number already exists in this class")
    
    # Check email uniqueness if provided
    if data.email and data.email != student.get("email"):
        existing_email = next((
            s for s in store[STUDENTS_COLLECTION].values()
            if s.get("email") == data.email and s["id"] != student_id
        ), None)
        
        if existing_email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    class_obj = store[CLASSES_COLLECTION].get(student["class_id"])
    student["class_name"] = class_obj["name"] if class_obj else None
    student["attendance_percentage"] = calculate_attendance_percentage(store, student_id)
    
    return student

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS_COLLECTION]:
        return False
    
    # Delete student and cascade attendance records
    del store[STUDENTS_COLLECTION][student_id]
    
    # Remove all attendance records for this student
    attendance_to_remove = [
        a_id for a_id, a in store[ATTENDANCE_COLLECTION].items()
        if a["student_id"] == student_id
    ]
    for a_id in attendance_to_remove:
        del store[ATTENDANCE_COLLECTION][a_id]
    
    return True

def get_student_attendance(
    store: dict[str, Any],
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    limit: int = 30
) -> List[dict]:
    # Verify student exists
    if not store[STUDENTS_COLLECTION].get(student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    
    attendance_records = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a["student_id"] == student_id
    ]
    
    # Apply date filters
    if start_date:
        attendance_records = [a for a in attendance_records if a["date"] >= start_date]
    
    if end_date:
        attendance_records = [a for a in attendance_records if a["date"] <= end_date]
    
    # Sort by date descending
    attendance_records.sort(key=lambda x: x["date"], reverse=True)
    
    # Apply limit
    attendance_records = attendance_records[:limit]
    
    # Enrich with names
    for record in attendance_records:
        student = store[STUDENTS_COLLECTION].get(record["student_id"])
        class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
        marked_by_user = store[USERS_COLLECTION].get(record["marked_by"])
        
        record["student_name"] = student["name"] if student else None
        record["roll_number"] = student["roll_number"] if student else None
        record["class_name"] = class_obj["name"] if class_obj else None
        record["marked_by_name"] = marked_by_user["name"] if marked_by_user else None
    
    return attendance_records

# Attendance functions
def get_attendance(
    store: dict[str, Any],
    class_id: Optional[str] = None,
    date: Optional[date] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> List[dict]:
    attendance_records = list(store[ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if class_id:
        attendance_records = [a for a in attendance_records if a["class_id"] == class_id]
    
    if date:
        attendance_records = [a for a in attendance_records if a["date"] == date]
    
    if start_date:
        attendance_records = [a for a in attendance_records if a["date"] >= start_date]
    
    if end_date:
        attendance_records = [a for a in attendance_records if a["date"] <= end_date]
    
    # Enrich with names
    for record in attendance_records:
        student = store[STUDENTS_COLLECTION].get(record["student_id"])
        class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
        marked_by_user = store[USERS_COLLECTION].get(record["marked_by"])
        
        record["student_name"] = student["name"] if student else None
        record["roll_number"] = student["roll_number"] if student else None
        record["class_name"] = class_obj["name"] if class_obj else None
        record["marked_by_name"] = marked_by_user["name"] if marked_by_user else None
    
    return attendance_records

def mark_attendance(store: dict[str, Any], data: AttendanceRequest) -> List[dict]:
    # Validate class exists
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Prevent marking attendance for future dates
    if data.date > date.today():
        raise HTTPException(status_code=400, detail="Cannot mark attendance for future dates")
    
    # Get default marked_by user (first admin)
    marked_by_user = next((u for u in store[USERS_COLLECTION].values() if u["role"] == "admin"), None)
    if not marked_by_user:
        raise HTTPException(status_code=400, detail="No admin user available to mark attendance")
    
    created_records = []
    
    for record_data in data.records:
        # Validate student exists and belongs to class
        student = store[STUDENTS_COLLECTION].get(record_data.student_id)
        if not student:
            raise HTTPException(status_code=404, detail=f"Student {record_data.student_id} not found")
        
        if student["class_id"] != data.class_id:
            raise HTTPException(status_code=400, detail=f"Student {record_data.student_id} does not belong to this class")
        
        # Check for existing attendance record
        existing_record = next((
            a for a in store[ATTENDANCE_COLLECTION].values()
            if a["student_id"] == record_data.student_id and a["date"] == data.date
        ), None)
        
        if existing_record:
            # Update existing record
            existing_record["status"] = record_data.status
            existing_record["notes"] = data.notes
            existing_record["updated_at"] = datetime.utcnow()
            
            # Enrich with names
            existing_record["student_name"] = student["name"]
            existing_record["roll_number"] = student["roll_number"]
            existing_record["class_name"] = class_obj["name"]
            existing_record["marked_by_name"] = marked_by_user["name"]
            
            created_records.append(existing_record)
        else:
            # Create new record
            attendance_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            attendance_record = {
                "id": attendance_id,
                "student_id": record_data.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": record_data.status,
                "notes": data.notes,
                "marked_by": marked_by_user["id"],
                "created_at": now,
                "updated_at": now,
            }
            
            store[ATTENDANCE_COLLECTION][attendance_id] = attendance_record
            
            # Enrich with names
            attendance_record["student_name"] = student["name"]
            attendance_record["roll_number"] = student["roll_number"]
            attendance_record["class_name"] = class_obj["name"]
            attendance_record["marked_by_name"] = marked_by_user["name"]
            
            created_records.append(attendance_record)
    
    return created_records

# Report functions
def get_attendance_report(
    store: dict[str, Any],
    class_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    report_type: str = "summary"
) -> dict:
    # Get attendance records
    attendance_records = list(store[ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if class_id:
        attendance_records = [a for a in attendance_records if a["class_id"] == class_id]
    
    if start_date:
        attendance_records = [a for a in attendance_records if a["date"] >= start_date]
    
    if end_date:
        attendance_records = [a for a in attendance_records if a["date"] <= end_date]
    
    # Get unique students and dates
    student_ids = list(set(a["student_id"] for a in attendance_records))
    unique_dates = list(set(a["date"] for a in attendance_records))
    
    total_students = len(student_ids)
    total_days = len(unique_dates)
    
    # Calculate summary stats
    present_count = sum(1 for a in attendance_records if a["status"] in ["present", "late"])
    absent_count = sum(1 for a in attendance_records if a["status"] == "absent")
    total_records = len(attendance_records)
    
    average_attendance = round((present_count / total_records) * 100, 2) if total_records > 0 else 0.0
    
    # Calculate per-student data
    student_data = []
    for student_id in student_ids:
        student = store[STUDENTS_COLLECTION].get(student_id)
        if not student:
            continue
        
        student_records = [a for a in attendance_records if a["student_id"] == student_id]
        present_days = sum(1 for a in student_records if a["status"] in ["present", "late"])
        absent_days = sum(1 for a in student_records if a["status"] == "absent")
        total_student_days = len(student_records)
        
        percentage = round((present_days / total_student_days) * 100, 2) if total_student_days > 0 else 0.0
        
        student_data.append({
            "student_id": student_id,
            "student_name": student["name"],
            "roll_number": student["roll_number"],
            "present_days": present_days,
            "absent_days": absent_days,
            "percentage": percentage
        })
    
    return {
        "summary": {
            "total_students": total_students,
            "total_days": total_days,
            "average_attendance": average_attendance,
            "present_count": present_count,
            "absent_count": absent_count
        },
        "data": student_data
    }

def export_attendance_report(
    store: dict[str, Any],
    class_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    format: str = "csv"
) -> StreamingResponse:
    # Get report data
    report = get_attendance_report(store, class_id, start_date, end_date)
    
    if format == "csv":
        # Generate CSV content
        import io
        
        output = io.StringIO()
        output.write("Student Name,Roll Number,Present Days,Absent Days,Percentage\n")
        
        for student in report["data"]:
            output.write(f"{student['student_name']},{student['roll_number']},{student['present_days']},{student['absent_days']},{student['percentage']}\n")
        
        content = output.getvalue()
        output.close()
        
        return StreamingResponse(
            io.BytesIO(content.encode()),
            media_type="application/csv",
            headers={"Content-Disposition": "attachment; filename=attendance_report.csv"}
        )
    
    elif format == "pdf":
        # Simple PDF generation (in production, use proper PDF library)
        content = f"Attendance Report\n\nSummary:\nTotal Students: {report['summary']['total_students']}\nTotal Days: {report['summary']['total_days']}\nAverage Attendance: {report['summary']['average_attendance']}%\n\n"
        
        for student in report["data"]:
            content += f"{student['student_name']} ({student['roll_number']}): {student['percentage']}%\n"
        
        return StreamingResponse(
            io.BytesIO(content.encode()),
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=attendance_report.pdf"}
        )
    
    raise HTTPException(status_code=400, detail="Unsupported format")

# User functions
def get_users(store: dict[str, Any]) -> List[dict]:
    users = list(store[USERS_COLLECTION].values())
    
    # Remove password hashes
    return [{k: v for k, v in user.items() if k != "password_hash"} for user in users]

def create_user(store: dict[str, Any], data: UserRequest) -> dict:
    # Check email uniqueness
    existing_user = next((
        u for u in store[USERS_COLLECTION].values()
        if u["email"] == data.email
    ), None)
    
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password = data.password or "password123"  # Default password
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    user_record = {
        "id": user_id,
        "name": data.name,
        "email": data.email,
        "password_hash": password_hash,
        "role": data.role,
        "phone": data.phone,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[USERS_COLLECTION][user_id] = user_record
    
    # Remove password hash from response
    return {k: v for k, v in user_record.items() if k != "password_hash"}

def update_user(store: dict[str, Any], user_id: str, data: UserRequest) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Check email uniqueness if changing
    if data.email != user["email"]:
        existing_user = next((
            u for u in store[USERS_COLLECTION].values()
            if u["email"] == data.email and u["id"] != user_id
        ), None)
        
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Update fields
    user["name"] = data.name
    user["email"] = data.email
    user["role"] = data.role
    user["phone"] = data.phone
    
    # Hash password if provided
    if data.password:
        user["password_hash"] = hashlib.sha256(data.password.encode()).hexdigest()
    
    user["updated_at"] = datetime.utcnow()
    
    # Remove password hash from response
    return {k: v for k, v in user.items() if k != "password_hash"}

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Check if user has marked any attendance
    marked_attendance = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a["marked_by"] == user_id
    ]
    
    if marked_attendance:
        raise HTTPException(status_code=400, detail="Cannot delete user who has marked attendance records")
    
    del store[USERS_COLLECTION][user_id]
    return True

# Settings functions
def get_settings(store: dict[str, Any]) -> dict:
    settings_list = list(store[SETTINGS_COLLECTION].values())
    
    if not settings_list:
        # Create default settings
        settings_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        default_settings = {
            "id": settings_id,
            "attendance_deadline": "18:00",
            "default_class_size": 45,
            "academic_year": "2024-2025",
            "school_name": None,
            "updated_at": now
        }
        
        store[SETTINGS_COLLECTION][settings_id] = default_settings
        return default_settings
    
    return settings_list[0]

def update_settings(store: dict[str, Any], data: SettingsRequest) -> dict:
    settings = get_settings(store)
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        settings[field] = value
    
    settings["updated_at"] = datetime.utcnow()
    
    return settings

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        admin_user = create_user(store, UserRequest(
            name="Admin User",
            email="admin@school.com",
            password="admin123",
            role="admin",
            phone="555-0001"
        ))
        
        teacher1 = create_user(store, UserRequest(
            name="Sarah Johnson",
            email="sarah@school.com",
            password="teacher123",
            role="teacher",
            phone="555-0002"
        ))
        
        teacher2 = create_user(store, UserRequest(
            name="Michael Brown",
            email="michael@school.com",
            password="teacher123",
            role="teacher",
            phone="555-0003"
        ))
    
    # Seed classes
    if not store[CLASSES_COLLECTION]:
        teacher_ids = [u["id"] for u in store[USERS_COLLECTION].values() if u["role"] == "teacher"]
        
        class1 = create_class(store, ClassRequest(
            name="Mathematics",
            section="A",
            teacher_id=teacher_ids[0] if teacher_ids else None,
            max_students=30
        ))
        
        class2 = create_class(store, ClassRequest(
            name="Science",
            section="B",
            teacher_id=teacher_ids[1] if len(teacher_ids) > 1 else teacher_ids[0] if teacher_ids else None,
            max_students=25
        ))
        
        class3 = create_class(store, ClassRequest(
            name="English",
            section="A",
            teacher_id=teacher_ids[0] if teacher_ids else None,
            max_students=35
        ))
    
    # Seed students
    if not store[STUDENTS_COLLECTION]:
        class_ids = list(store[CLASSES_COLLECTION].keys())
        
        students_data = [
            {"name": "Alice Smith", "roll_number": "001", "email": "alice@example.com"},
            {"name": "Bob Johnson", "roll_number": "002", "email": "bob@example.com"},
            {"name": "Carol Williams", "roll_number": "003", "email": "carol@example.com"},
            {"name": "David Brown", "roll_number": "004", "email": "david@example.com"},
            {"name": "Emma Davis", "roll_number": "005", "email": "emma@example.com"},
        ]
        
        for i, student_data in enumerate(students_data):
            class_id = class_ids[i % len(class_ids)]
            create_student(store, StudentRequest(
                name=student_data["name"],
                roll_number=student_data["roll_number"],
                class_id=class_id,
                email=student_data["email"],
                status="active"
            ))
    
    # Seed attendance records
    if not store[ATTENDANCE_COLLECTION]:
        student_ids = list(store[STUDENTS_COLLECTION].keys())
        class_ids = list(store[CLASSES_COLLECTION].keys())
        
        # Create attendance for the last 5 days
        today = date.today()
        for days_ago in range(5):
            attendance_date = today - timedelta(days=days_ago)
            
            for class_id in class_ids:
                # Get students in this class
                class_students = [
                    s["id"] for s in store[STUDENTS_COLLECTION].values()
                    if s["class_id"] == class_id
                ]
                
                if class_students:
                    records = []
                    for student_id in class_students:
                        # Random attendance status (mostly present)
                        status = "present" if days_ago < 3 else ("absent" if days_ago == 4 else "late")
                        records.append(AttendanceRecordRequest(
                            student_id=student_id,
                            status=status
                        ))
                    
                    mark_attendance(store, AttendanceRequest(
                        class_id=class_id,
                        date=attendance_date,
                        notes=f"Attendance for {attendance_date}",
                        records=records
                    ))
    
    # Initialize settings
    get_settings(store)