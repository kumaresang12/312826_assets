import uuid
import hashlib
import jwt
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException

from src.database import get_store
from src import schemas

# Collections
USERS_COLLECTION = "users"
CLASSES_COLLECTION = "classes"
STUDENTS_COLLECTION = "students"
ATTENDANCE_COLLECTION = "attendance_records"

# JWT Settings
JWT_SECRET = "your-secret-key"
JWT_ALGORITHM = "HS256"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (simple implementation)"""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return _hash_password(password) == hashed

def _generate_token(user_id: str) -> tuple[str, datetime]:
    """Generate JWT token with 24 hour expiry"""
    expires_at = datetime.utcnow() + timedelta(hours=24)
    payload = {
        "user_id": user_id,
        "exp": expires_at
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token, expires_at

# Auth functions
def login_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate user and return token"""
    users = store[USERS_COLLECTION]
    user = None
    for u in users.values():
        if u.get("email") == email and u.get("is_active", True):
            user = u
            break
    
    if not user or not _verify_password(password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token, expires_at = _generate_token(user["id"])
    
    # Remove password_hash from response
    user_data = {k: v for k, v in user.items() if k != "password_hash"}
    
    return {
        "user": user_data,
        "token": token,
        "expires_at": expires_at
    }

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], class_id: Optional[str] = None, target_date: Optional[date] = None) -> dict:
    """Get dashboard statistics"""
    if not target_date:
        target_date = date.today()
    
    students = list(store[STUDENTS_COLLECTION].values())
    attendance_records = list(store[ATTENDANCE_COLLECTION].values())
    
    # Filter by class if specified
    if class_id:
        students = [s for s in students if s.get("class_id") == class_id]
        attendance_records = [a for a in attendance_records if a.get("class_id") == class_id]
    
    # Today's attendance
    today_records = [a for a in attendance_records if a.get("date") == target_date]
    
    present_today = len([a for a in today_records if a.get("status") == "present"])
    absent_today = len([a for a in today_records if a.get("status") == "absent"])
    on_leave_today = len([a for a in today_records if a.get("status") == "leave"])
    
    total_students = len(students)
    attendance_percentage = (present_today / total_students * 100) if total_students > 0 else 0
    
    # Recent attendance (last 5 records)
    recent_records = sorted(attendance_records, key=lambda x: x.get("created_at", ""), reverse=True)[:5]
    recent_attendance = []
    for record in recent_records:
        enriched = _enrich_attendance_record(store, record)
        recent_attendance.append(enriched)
    
    return {
        "total_students": total_students,
        "present_today": present_today,
        "absent_today": absent_today,
        "on_leave_today": on_leave_today,
        "attendance_percentage": round(attendance_percentage, 2),
        "recent_attendance": recent_attendance
    }

def get_attendance_trends(store: dict[str, Any], class_id: Optional[str] = None, days: int = 30) -> dict:
    """Get attendance trends for charts"""
    end_date = date.today()
    start_date = end_date - timedelta(days=days-1)
    
    attendance_records = list(store[ATTENDANCE_COLLECTION].values())
    
    # Filter by class if specified
    if class_id:
        attendance_records = [a for a in attendance_records if a.get("class_id") == class_id]
    
    # Filter by date range
    date_records = []
    for record in attendance_records:
        record_date = record.get("date")
        if isinstance(record_date, str):
            try:
                record_date = date.fromisoformat(record_date)
            except:
                continue
        if start_date <= record_date <= end_date:
            date_records.append(record)
    
    # Generate daily stats
    daily_stats = []
    total_present = total_absent = total_leave = 0
    
    current_date = start_date
    while current_date <= end_date:
        day_records = [r for r in date_records if r.get("date") == current_date]
        
        present = len([r for r in day_records if r.get("status") == "present"])
        absent = len([r for r in day_records if r.get("status") == "absent"])
        leave = len([r for r in day_records if r.get("status") == "leave"])
        
        total_records = present + absent + leave
        percentage = (present / total_records * 100) if total_records > 0 else 0
        
        daily_stats.append({
            "date": current_date,
            "present": present,
            "absent": absent,
            "leave": leave,
            "percentage": round(percentage, 2)
        })
        
        total_present += present
        total_absent += absent
        total_leave += leave
        
        current_date += timedelta(days=1)
    
    return {
        "daily_stats": daily_stats,
        "distribution": {
            "present": total_present,
            "absent": total_absent,
            "leave": total_leave
        }
    }

# Class functions
def get_classes(store: dict[str, Any], search: Optional[str] = None, grade: Optional[str] = None, teacher_id: Optional[str] = None) -> List[dict]:
    """Get list of classes with filters"""
    classes = list(store[CLASSES_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        classes = [c for c in classes if search_lower in c.get("name", "").lower()]
    
    if grade:
        classes = [c for c in classes if c.get("grade") == grade]
    
    if teacher_id:
        classes = [c for c in classes if c.get("teacher_id") == teacher_id]
    
    # Enrich with computed fields
    enriched_classes = []
    for class_obj in classes:
        enriched = _enrich_class(store, class_obj)
        enriched_classes.append(enriched)
    
    return enriched_classes

def create_class(store: dict[str, Any], data: schemas.ClassRequest) -> dict:
    """Create a new class"""
    # Verify teacher exists if provided
    if data.teacher_id:
        if data.teacher_id not in store[USERS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Teacher not found")
        teacher = store[USERS_COLLECTION][data.teacher_id]
        if teacher.get("role") != "teacher":
            raise HTTPException(status_code=422, detail="User is not a teacher")
    
    # Check for unique name+grade+section combination
    classes = store[CLASSES_COLLECTION]
    for existing in classes.values():
        if (existing.get("name") == data.name and 
            existing.get("grade") == data.grade and 
            existing.get("section") == data.section):
            raise HTTPException(status_code=422, detail="Class with this name, grade, and section already exists")
    
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    class_obj = {
        "id": class_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[CLASSES_COLLECTION][class_id] = class_obj
    return _enrich_class(store, class_obj)

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    """Get class by ID"""
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if not class_obj:
        return None
    return _enrich_class(store, class_obj)

def update_class(store: dict[str, Any], class_id: str, data: schemas.ClassRequest) -> Optional[dict]:
    """Update class"""
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if not class_obj:
        return None
    
    # Verify teacher exists if provided
    if data.teacher_id:
        if data.teacher_id not in store[USERS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Teacher not found")
        teacher = store[USERS_COLLECTION][data.teacher_id]
        if teacher.get("role") != "teacher":
            raise HTTPException(status_code=422, detail="User is not a teacher")
    
    # Check for unique name+grade+section combination (excluding current class)
    classes = store[CLASSES_COLLECTION]
    for existing_id, existing in classes.items():
        if (existing_id != class_id and
            existing.get("name") == data.name and 
            existing.get("grade") == data.grade and 
            existing.get("section") == data.section):
            raise HTTPException(status_code=422, detail="Class with this name, grade, and section already exists")
    
    # Update fields
    for field, value in data.model_dump().items():
        class_obj[field] = value
    class_obj["updated_at"] = datetime.utcnow()
    
    return _enrich_class(store, class_obj)

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    """Delete class and cascade delete students and attendance"""
    if class_id not in store[CLASSES_COLLECTION]:
        return False
    
    # Delete all students in this class
    students_to_delete = [s_id for s_id, s in store[STUDENTS_COLLECTION].items() if s.get("class_id") == class_id]
    for student_id in students_to_delete:
        delete_student(store, student_id)
    
    # Delete all attendance records for this class
    attendance_to_delete = [a_id for a_id, a in store[ATTENDANCE_COLLECTION].items() if a.get("class_id") == class_id]
    for att_id in attendance_to_delete:
        del store[ATTENDANCE_COLLECTION][att_id]
    
    # Delete the class
    del store[CLASSES_COLLECTION][class_id]
    return True

def _enrich_class(store: dict[str, Any], class_obj: dict) -> dict:
    """Add computed fields to class object"""
    enriched = class_obj.copy()
    
    # Add teacher name
    teacher_id = class_obj.get("teacher_id")
    if teacher_id and teacher_id in store[USERS_COLLECTION]:
        teacher = store[USERS_COLLECTION][teacher_id]
        enriched["teacher_name"] = teacher.get("name")
    else:
        enriched["teacher_name"] = None
    
    # Add student count
    students = store[STUDENTS_COLLECTION].values()
    student_count = len([s for s in students if s.get("class_id") == class_obj["id"]])
    enriched["student_count"] = student_count
    
    return enriched

# Student functions
def get_students(store: dict[str, Any], search: Optional[str] = None, class_id: Optional[str] = None, 
                grade: Optional[str] = None, sort_by: str = "name", order: str = "asc",
                page: int = 1, page_size: int = 50) -> dict:
    """Get paginated list of students with filters"""
    students = list(store[STUDENTS_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        students = [s for s in students if (
            search_lower in s.get("name", "").lower() or
            search_lower in s.get("roll_number", "").lower()
        )]
    
    if class_id:
        students = [s for s in students if s.get("class_id") == class_id]
    
    if grade:
        # Filter by grade through class
        class_ids_in_grade = [c["id"] for c in store[CLASSES_COLLECTION].values() if c.get("grade") == grade]
        students = [s for s in students if s.get("class_id") in class_ids_in_grade]
    
    # Enrich students with computed fields
    enriched_students = []
    for student in students:
        enriched = _enrich_student(store, student)
        enriched_students.append(enriched)
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "attendance_percentage":
        enriched_students.sort(key=lambda s: s.get("attendance_percentage", 0), reverse=reverse)
    else:
        enriched_students.sort(key=lambda s: s.get(sort_by, ""), reverse=reverse)
    
    # Paginate
    total = len(enriched_students)
    start = (page - 1) * page_size
    paginated = enriched_students[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def create_student(store: dict[str, Any], data: schemas.StudentRequest) -> dict:
    """Create a new student"""
    # Verify class exists
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check unique roll number within class
    students = store[STUDENTS_COLLECTION]
    for existing in students.values():
        if (existing.get("class_id") == data.class_id and 
            existing.get("roll_number") == data.roll_number):
            raise HTTPException(status_code=422, detail="Roll number already exists in this class")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[STUDENTS_COLLECTION][student_id] = student
    return _enrich_student(store, student)

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID"""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    return _enrich_student(store, student)

def update_student(store: dict[str, Any], student_id: str, data: schemas.StudentRequest) -> Optional[dict]:
    """Update student"""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Verify class exists
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check unique roll number within new class (excluding current student)
    students = store[STUDENTS_COLLECTION]
    for existing_id, existing in students.items():
        if (existing_id != student_id and
            existing.get("class_id") == data.class_id and 
            existing.get("roll_number") == data.roll_number):
            raise HTTPException(status_code=422, detail="Roll number already exists in this class")
    
    # Update fields
    for field, value in data.model_dump().items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    return _enrich_student(store, student)

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Delete student and cascade delete attendance records"""
    if student_id not in store[STUDENTS_COLLECTION]:
        return False
    
    # Delete all attendance records for this student
    attendance_to_delete = [a_id for a_id, a in store[ATTENDANCE_COLLECTION].items() if a.get("student_id") == student_id]
    for att_id in attendance_to_delete:
        del store[ATTENDANCE_COLLECTION][att_id]
    
    # Delete the student
    del store[STUDENTS_COLLECTION][student_id]
    return True

def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    """Add computed fields to student object"""
    enriched = student.copy()
    
    # Add class name
    class_id = student.get("class_id")
    if class_id and class_id in store[CLASSES_COLLECTION]:
        class_obj = store[CLASSES_COLLECTION][class_id]
        enriched["class_name"] = class_obj.get("name")
    else:
        enriched["class_name"] = None
    
    # Calculate attendance stats
    attendance_records = [a for a in store[ATTENDANCE_COLLECTION].values() if a.get("student_id") == student["id"]]
    
    total_days = len(attendance_records)
    present_days = len([a for a in attendance_records if a.get("status") == "present"])
    attendance_percentage = (present_days / total_days * 100) if total_days > 0 else 0
    
    enriched["attendance_percentage"] = round(attendance_percentage, 2)
    enriched["total_days"] = total_days
    enriched["present_days"] = present_days
    
    return enriched

# Attendance functions
def get_attendance_records(store: dict[str, Any], class_id: Optional[str] = None, student_id: Optional[str] = None,
                          date_from: Optional[date] = None, date_to: Optional[date] = None,
                          status: Optional[str] = None, page: int = 1, page_size: int = 50) -> dict:
    """Get paginated attendance records with filters"""
    records = list(store[ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if class_id:
        records = [r for r in records if r.get("class_id") == class_id]
    
    if student_id:
        records = [r for r in records if r.get("student_id") == student_id]
    
    if date_from:
        records = [r for r in records if r.get("date") and r["date"] >= date_from]
    
    if date_to:
        records = [r for r in records if r.get("date") and r["date"] <= date_to]
    
    if status:
        records = [r for r in records if r.get("status") == status]
    
    # Enrich records
    enriched_records = []
    for record in records:
        enriched = _enrich_attendance_record(store, record)
        enriched_records.append(enriched)
    
    # Sort by date descending
    enriched_records.sort(key=lambda r: r.get("date", date.min), reverse=True)
    
    # Paginate
    total = len(enriched_records)
    start = (page - 1) * page_size
    paginated = enriched_records[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def mark_attendance(store: dict[str, Any], data: schemas.AttendanceRequest) -> dict:
    """Mark attendance for multiple students"""
    # Verify class exists
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Prevent future dates
    if data.date > date.today():
        raise HTTPException(status_code=422, detail="Cannot mark attendance for future dates")
    
    # Verify all students exist and belong to the class
    for record in data.records:
        if record.student_id not in store[STUDENTS_COLLECTION]:
            raise HTTPException(status_code=404, detail=f"Student {record.student_id} not found")
        
        student = store[STUDENTS_COLLECTION][record.student_id]
        if student.get("class_id") != data.class_id:
            raise HTTPException(status_code=422, detail=f"Student {record.student_id} does not belong to this class")
    
    created_count = 0
    updated_count = 0
    response_records = []
    
    for record in data.records:
        # Check if attendance already exists
        existing_record = None
        for att_id, att in store[ATTENDANCE_COLLECTION].items():
            if (att.get("student_id") == record.student_id and 
                att.get("date") == data.date):
                existing_record = (att_id, att)
                break
        
        if existing_record:
            # Update existing record
            att_id, att = existing_record
            att["status"] = record.status
            att["notes"] = record.notes
            att["updated_at"] = datetime.utcnow()
            updated_count += 1
            enriched = _enrich_attendance_record(store, att)
            response_records.append(enriched)
        else:
            # Create new record
            att_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            att = {
                "id": att_id,
                "student_id": record.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": record.status,
                "notes": record.notes,
                "marked_by": None,  # Would be set from auth context in real app
                "created_at": now,
                "updated_at": now
            }
            
            store[ATTENDANCE_COLLECTION][att_id] = att
            created_count += 1
            enriched = _enrich_attendance_record(store, att)
            response_records.append(enriched)
    
    return {
        "message": f"Attendance marked successfully",
        "created_count": created_count,
        "updated_count": updated_count,
        "records": response_records
    }

def update_attendance(store: dict[str, Any], att_id: str, status: str, notes: Optional[str] = None) -> Optional[dict]:
    """Update attendance record"""
    record = store[ATTENDANCE_COLLECTION].get(att_id)
    if not record:
        return None
    
    # Prevent future date changes
    if record.get("date") and record["date"] > date.today():
        raise HTTPException(status_code=422, detail="Cannot modify attendance for future dates")
    
    record["status"] = status
    if notes is not None:
        record["notes"] = notes
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance_record(store, record)

def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    """Add computed fields to attendance record"""
    enriched = record.copy()
    
    # Add student info
    student_id = record.get("student_id")
    if student_id and student_id in store[STUDENTS_COLLECTION]:
        student = store[STUDENTS_COLLECTION][student_id]
        enriched["student_name"] = student.get("name")
        enriched["student_roll_number"] = student.get("roll_number")
    else:
        enriched["student_name"] = None
        enriched["student_roll_number"] = None
    
    # Add class info
    class_id = record.get("class_id")
    if class_id and class_id in store[CLASSES_COLLECTION]:
        class_obj = store[CLASSES_COLLECTION][class_id]
        enriched["class_name"] = class_obj.get("name")
    else:
        enriched["class_name"] = None
    
    # Add marked by info
    marked_by = record.get("marked_by")
    if marked_by and marked_by in store[USERS_COLLECTION]:
        user = store[USERS_COLLECTION][marked_by]
        enriched["marked_by_name"] = user.get("name")
    else:
        enriched["marked_by_name"] = None
    
    return enriched

# Reports functions
def get_attendance_summary(store: dict[str, Any], class_id: Optional[str] = None, 
                          date_from: date = None, date_to: date = None) -> dict:
    """Generate attendance summary report"""
    attendance_records = list(store[ATTENDANCE_COLLECTION].values())
    
    # Filter by date range
    if date_from:
        attendance_records = [r for r in attendance_records if r.get("date") and r["date"] >= date_from]
    if date_to:
        attendance_records = [r for r in attendance_records if r.get("date") and r["date"] <= date_to]
    
    # Filter by class if specified
    if class_id:
        attendance_records = [r for r in attendance_records if r.get("class_id") == class_id]
    
    # Calculate summary stats
    total_records = len(attendance_records)
    present_total = len([r for r in attendance_records if r.get("status") == "present"])
    absent_total = len([r for r in attendance_records if r.get("status") == "absent"])
    leave_total = len([r for r in attendance_records if r.get("status") == "leave"])
    
    # Get unique students
    student_ids = set(r.get("student_id") for r in attendance_records if r.get("student_id"))
    total_students = len(student_ids)
    
    # Calculate date range
    dates = set(r.get("date") for r in attendance_records if r.get("date"))
    total_days = len(dates)
    
    overall_percentage = (present_total / total_records * 100) if total_records > 0 else 0
    
    summary = {
        "total_days": total_days,
        "total_students": total_students,
        "overall_percentage": round(overall_percentage, 2),
        "present_total": present_total,
        "absent_total": absent_total,
        "leave_total": leave_total
    }
    
    # Class stats
    class_stats = []
    if class_id:
        # Single class stats
        class_obj = store[CLASSES_COLLECTION].get(class_id)
        if class_obj:
            class_records = [r for r in attendance_records if r.get("class_id") == class_id]
            class_present = len([r for r in class_records if r.get("status") == "present"])
            class_total = len(class_records)
            class_percentage = (class_present / class_total * 100) if class_total > 0 else 0
            
            students_in_class = [s for s in store[STUDENTS_COLLECTION].values() if s.get("class_id") == class_id]
            
            class_stats.append({
                "class_id": class_id,
                "class_name": class_obj.get("name", ""),
                "student_count": len(students_in_class),
                "attendance_percentage": round(class_percentage, 2),
                "present_days": class_present,
                "total_possible_days": len(students_in_class) * total_days
            })
    else:
        # All classes stats
        class_ids = set(r.get("class_id") for r in attendance_records if r.get("class_id"))
        for cid in class_ids:
            class_obj = store[CLASSES_COLLECTION].get(cid)
            if class_obj:
                class_records = [r for r in attendance_records if r.get("class_id") == cid]
                class_present = len([r for r in class_records if r.get("status") == "present"])
                class_total = len(class_records)
                class_percentage = (class_present / class_total * 100) if class_total > 0 else 0
                
                students_in_class = [s for s in store[STUDENTS_COLLECTION].values() if s.get("class_id") == cid]
                
                class_stats.append({
                    "class_id": cid,
                    "class_name": class_obj.get("name", ""),
                    "student_count": len(students_in_class),
                    "attendance_percentage": round(class_percentage, 2),
                    "present_days": class_present,
                    "total_possible_days": len(students_in_class) * total_days
                })
    
    # Student stats
    student_stats = []
    for student_id in student_ids:
        student = store[STUDENTS_COLLECTION].get(student_id)
        if student:
            student_records = [r for r in attendance_records if r.get("student_id") == student_id]
            student_present = len([r for r in student_records if r.get("status") == "present"])
            student_absent = len([r for r in student_records if r.get("status") == "absent"])
            student_leave = len([r for r in student_records if r.get("status") == "leave"])
            student_total = len(student_records)
            student_percentage = (student_present / student_total * 100) if student_total > 0 else 0
            
            class_obj = store[CLASSES_COLLECTION].get(student.get("class_id"))
            class_name = class_obj.get("name", "") if class_obj else ""
            
            student_stats.append({
                "student_id": student_id,
                "student_name": student.get("name", ""),
                "roll_number": student.get("roll_number", ""),
                "class_name": class_name,
                "attendance_percentage": round(student_percentage, 2),
                "present_days": student_present,
                "absent_days": student_absent,
                "leave_days": student_leave,
                "total_days": student_total
            })
    
    return {
        "summary": summary,
        "class_stats": class_stats,
        "student_stats": student_stats
    }

def export_attendance_report(store: dict[str, Any], format: str, class_id: Optional[str] = None,
                           date_from: date = None, date_to: date = None) -> dict:
    """Export attendance report"""
    # Generate a mock download URL and filename
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    
    if class_id:
        class_obj = store[CLASSES_COLLECTION].get(class_id)
        class_name = class_obj.get("name", "Class").replace(" ", "_") if class_obj else "Class"
        filename = f"attendance_{class_name}_{timestamp}.{format}"
    else:
        filename = f"attendance_all_classes_{timestamp}.{format}"
    
    expires_at = datetime.utcnow() + timedelta(hours=1)
    
    return {
        "download_url": f"/api/v1/downloads/{filename}",
        "filename": filename,
        "expires_at": expires_at
    }

# User functions
def get_users(store: dict[str, Any], search: Optional[str] = None, role: Optional[str] = None) -> List[dict]:
    """Get list of users with filters"""
    users = list(store[USERS_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        users = [u for u in users if (
            search_lower in u.get("name", "").lower() or
            search_lower in u.get("email", "").lower()
        )]
    
    if role:
        users = [u for u in users if u.get("role") == role]
    
    # Remove password_hash from responses
    clean_users = []
    for user in users:
        clean_user = {k: v for k, v in user.items() if k != "password_hash"}
        clean_users.append(clean_user)
    
    return clean_users

def create_user(store: dict[str, Any], data: schemas.UserRequest) -> dict:
    """Create a new user"""
    # Check unique email
    users = store[USERS_COLLECTION]
    for existing in users.values():
        if existing.get("email") == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Password is required for new users
    if not data.password:
        raise HTTPException(status_code=422, detail="Password is required for new users")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        **data.model_dump(exclude={"password"}),
        "password_hash": _hash_password(data.password),
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    
    # Return without password_hash
    return {k: v for k, v in user.items() if k != "password_hash"}

def update_user(store: dict[str, Any], user_id: str, data: schemas.UserRequest) -> Optional[dict]:
    """Update user"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Check unique email (excluding current user)
    users = store[USERS_COLLECTION]
    for existing_id, existing in users.items():
        if existing_id != user_id and existing.get("email") == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    if "password" in update_data and update_data["password"]:
        user["password_hash"] = _hash_password(update_data["password"])
        del update_data["password"]
    
    for field, value in update_data.items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    
    # Return without password_hash
    return {k: v for k, v in user.items() if k != "password_hash"}

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    """Delete user"""
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Note: In a real app, you'd prevent self-deletion and check for dependencies
    del store[USERS_COLLECTION][user_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        # Create admin user
        admin_id = str(uuid.uuid4())
        now = datetime.utcnow()
        admin = {
            "id": admin_id,
            "email": "admin@school.com",
            "password_hash": _hash_password("admin123"),
            "name": "System Administrator",
            "role": "admin",
            "phone": "+1-555-0001",
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
        store[USERS_COLLECTION][admin_id] = admin
        
        # Create teacher users
        teacher1_id = str(uuid.uuid4())
        teacher1 = {
            "id": teacher1_id,
            "email": "john.smith@school.com",
            "password_hash": _hash_password("teacher123"),
            "name": "John Smith",
            "role": "teacher",
            "phone": "+1-555-0102",
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
        store[USERS_COLLECTION][teacher1_id] = teacher1
        
        teacher2_id = str(uuid.uuid4())
        teacher2 = {
            "id": teacher2_id,
            "email": "sarah.johnson@school.com",
            "password_hash": _hash_password("teacher123"),
            "name": "Sarah Johnson",
            "role": "teacher",
            "phone": "+1-555-0103",
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
        store[USERS_COLLECTION][teacher2_id] = teacher2
        
        # Seed classes
        class1_id = str(uuid.uuid4())
        class1 = {
            "id": class1_id,
            "name": "Mathematics",
            "grade": "10",
            "section": "A",
            "teacher_id": teacher1_id,
            "room_number": "101",
            "capacity": 30,
            "created_at": now,
            "updated_at": now
        }
        store[CLASSES_COLLECTION][class1_id] = class1
        
        class2_id = str(uuid.uuid4())
        class2 = {
            "id": class2_id,
            "name": "Science",
            "grade": "10",
            "section": "B",
            "teacher_id": teacher2_id,
            "room_number": "102",
            "capacity": 25,
            "created_at": now,
            "updated_at": now
        }
        store[CLASSES_COLLECTION][class2_id] = class2
        
        class3_id = str(uuid.uuid4())
        class3 = {
            "id": class3_id,
            "name": "English",
            "grade": "9",
            "section": "A",
            "teacher_id": teacher1_id,
            "room_number": "201",
            "capacity": 28,
            "created_at": now,
            "updated_at": now
        }
        store[CLASSES_COLLECTION][class3_id] = class3
        
        # Seed students
        students_data = [
            {"name": "Alice Cooper", "roll_number": "10A001", "class_id": class1_id, "email": "alice@email.com", "parent_name": "Robert Cooper", "parent_phone": "+1-555-1001"},
            {"name": "Bob Wilson", "roll_number": "10A002", "class_id": class1_id, "email": "bob@email.com", "parent_name": "Mary Wilson", "parent_phone": "+1-555-1002"},
            {"name": "Charlie Davis", "roll_number": "10A003", "class_id": class1_id, "email": "charlie@email.com", "parent_name": "David Davis", "parent_phone": "+1-555-1003"},
            {"name": "Diana Prince", "roll_number": "10B001", "class_id": class2_id, "email": "diana@email.com", "parent_name": "Steve Prince", "parent_phone": "+1-555-1004"},
            {"name": "Edward Norton", "roll_number": "10B002", "class_id": class2_id, "email": "edward@email.com", "parent_name": "Linda Norton", "parent_phone": "+1-555-1005"},
            {"name": "Fiona Green", "roll_number": "9A001", "class_id": class3_id, "email": "fiona@email.com", "parent_name": "James Green", "parent_phone": "+1-555-1006"},
            {"name": "George Martinez", "roll_number": "9A002", "class_id": class3_id, "email": "george@email.com", "parent_name": "Anna Martinez", "parent_phone": "+1-555-1007"}
        ]
        
        student_ids = []
        for student_data in students_data:
            student_id = str(uuid.uuid4())
            student = {
                "id": student_id,
                **student_data,
                "phone": None,
                "address": None,
                "date_of_birth": None,
                "created_at": now,
                "updated_at": now
            }
            store[STUDENTS_COLLECTION][student_id] = student
            student_ids.append(student_id)
        
        # Seed attendance records for the past few days
        today = date.today()
        for days_back in range(5):
            attendance_date = today - timedelta(days=days_back)
            
            for i, student_id in enumerate(student_ids):
                att_id = str(uuid.uuid4())
                student = store[STUDENTS_COLLECTION][student_id]
                
                # Simulate realistic attendance (90% present, 5% absent, 5% leave)
                import random
                rand = random.random()
                if rand < 0.9:
                    status = "present"
                elif rand < 0.95:
                    status = "absent"
                else:
                    status = "leave"
                
                attendance = {
                    "id": att_id,
                    "student_id": student_id,
                    "class_id": student["class_id"],
                    "date": attendance_date,
                    "status": status,
                    "notes": None,
                    "marked_by": teacher1_id if student["class_id"] in [class1_id, class3_id] else teacher2_id,
                    "created_at": now,
                    "updated_at": now
                }
                store[ATTENDANCE_COLLECTION][att_id] = attendance