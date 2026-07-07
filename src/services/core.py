import uuid
import hashlib
from datetime import datetime, timedelta, date
from typing import Any, Optional
from collections import defaultdict
from src.schemas import (
    AttendanceCheckinRequest, AttendanceRecordRequest, StudentRequest,
    ClassRequest
)

_ATTENDANCE_COLLECTION = "attendance_records"
_STUDENTS_COLLECTION = "students"
_CLASSES_COLLECTION = "classes"
_QR_TOKENS_COLLECTION = "qr_tokens"

def create_attendance_checkin(store: dict[str, Any], data: AttendanceCheckinRequest) -> dict:
    # Validate student exists
    if data.student_id not in store[_STUDENTS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate class exists
    if data.class_id not in store[_CLASSES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check for existing attendance record for same student/class/day
    today = datetime.utcnow().date()
    for record in store[_ATTENDANCE_COLLECTION].values():
        record_date = datetime.fromisoformat(record["created_at"].replace("Z", "+00:00")).date()
        if (record["student_id"] == data.student_id and 
            record["class_id"] == data.class_id and 
            record_date == today):
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Attendance already recorded for today")
    
    # Validate QR token if provided
    if data.method == "qr_code" and data.qr_token:
        valid_token = False
        for token_record in store[_QR_TOKENS_COLLECTION].values():
            if (token_record["token"] == data.qr_token and 
                token_record["class_id"] == data.class_id and
                datetime.fromisoformat(token_record["expires_at"].replace("Z", "+00:00")) > datetime.utcnow()):
                valid_token = True
                break
        if not valid_token:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Invalid or expired QR token")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "class_id": data.class_id,
        "status": "present",
        "method": data.method,
        "location": data.location,
        "device_info": data.device_info,
        "notes": None,
        "checked_in_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_ATTENDANCE_COLLECTION][record_id] = record
    return record

def get_attendance_records(store: dict[str, Any], student_id: str = None, class_id: str = None, 
                         status: str = None, date_from: date = None, date_to: date = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from or date_to:
        filtered_items = []
        for item in items:
            item_date = datetime.fromisoformat(item["created_at"].replace("Z", "+00:00")).date()
            if date_from and item_date < date_from:
                continue
            if date_to and item_date > date_to:
                continue
            filtered_items.append(item)
        items = filtered_items
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "records": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    return store[_ATTENDANCE_COLLECTION].get(record_id)

def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordRequest) -> Optional[dict]:
    record = store[_ATTENDANCE_COLLECTION].get(record_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check for unique email
    for student in store[_STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Check for unique student_number
    for student in store[_STUDENTS_COLLECTION].values():
        if student["student_number"] == data.student_number:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Student number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS_COLLECTION][record_id] = record
    return record

def get_students(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("student_number", "")).lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    if sort_by == "name":
        sort_key = lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}"
    else:
        sort_key = lambda i: i.get(sort_by) or ""
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[_STUDENTS_COLLECTION].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Check for unique email (excluding current record)
    for sid, student in store[_STUDENTS_COLLECTION].items():
        if sid != student_id and student["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS_COLLECTION]:
        return False
    
    # Soft delete by setting status to inactive
    record = store[_STUDENTS_COLLECTION][student_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True

def create_class(store: dict[str, Any], data: ClassRequest) -> dict:
    # Validate start_time < end_time
    if data.start_time >= data.end_time:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Start time must be before end time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrolled_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_CLASSES_COLLECTION][record_id] = record
    return record

def get_classes(store: dict[str, Any], search: str = None, instructor_id: str = None,
               status: str = None, sort_by: str = "start_time", order: str = "asc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CLASSES_COLLECTION].values())
    
    # Add enrolled_count to each class
    for item in items:
        enrolled_count = len([r for r in store[_ATTENDANCE_COLLECTION].values() 
                            if r.get("class_id") == item["id"]])
        item["enrolled_count"] = enrolled_count
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("course_code", "")).lower()
        )]
    
    # Filter by instructor_id
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "classes": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store[_CLASSES_COLLECTION].get(class_id)
    if record:
        # Add enrolled_count
        enrolled_count = len([r for r in store[_ATTENDANCE_COLLECTION].values() 
                            if r.get("class_id") == class_id])
        record = record.copy()
        record["enrolled_count"] = enrolled_count
    return record

def update_class(store: dict[str, Any], class_id: str, data: ClassRequest) -> Optional[dict]:
    record = store[_CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    # Validate start_time < end_time
    if data.start_time >= data.end_time:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Start time must be before end time")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add enrolled_count
    enrolled_count = len([r for r in store[_ATTENDANCE_COLLECTION].values() 
                        if r.get("class_id") == class_id])
    record["enrolled_count"] = enrolled_count
    return record

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store[_CLASSES_COLLECTION]:
        return False
    
    # Soft delete by setting status to cancelled
    record = store[_CLASSES_COLLECTION][class_id]
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True

def generate_class_qr_code(store: dict[str, Any], class_id: str) -> Optional[dict]:
    if class_id not in store[_CLASSES_COLLECTION]:
        return None
    
    # Invalidate previous tokens for this class
    to_remove = []
    for token_id, token in store[_QR_TOKENS_COLLECTION].items():
        if token["class_id"] == class_id:
            to_remove.append(token_id)
    for token_id in to_remove:
        del store[_QR_TOKENS_COLLECTION][token_id]
    
    # Generate new token
    token_id = str(uuid.uuid4())
    token_value = hashlib.sha256(f"{class_id}:{token_id}:{datetime.utcnow()}".encode()).hexdigest()
    expires_at = datetime.utcnow() + timedelta(minutes=15)
    
    token_record = {
        "id": token_id,
        "class_id": class_id,
        "token": token_value,
        "expires_at": expires_at,
        "created_at": datetime.utcnow()
    }
    store[_QR_TOKENS_COLLECTION][token_id] = token_record
    
    return {
        "qr_token": token_value,
        "expires_at": expires_at,
        "qr_code_url": f"/qr/{token_value}"
    }

def get_attendance_summary_report(store: dict[str, Any], student_id: str = None, 
                                class_id: str = None, date_from: date = None, 
                                date_to: date = None, format: str = "json") -> dict:
    items = list(store[_ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if date_from or date_to:
        filtered_items = []
        for item in items:
            item_date = datetime.fromisoformat(item["created_at"].replace("Z", "+00:00")).date()
            if date_from and item_date < date_from:
                continue
            if date_to and item_date > date_to:
                continue
            filtered_items.append(item)
        items = filtered_items
    
    # Calculate summary stats
    total_sessions = len(items)
    present_count = len([i for i in items if i.get("status") == "present"])
    absent_count = len([i for i in items if i.get("status") == "absent"])
    late_count = len([i for i in items if i.get("status") == "late"])
    attendance_rate = (present_count / total_sessions * 100) if total_sessions > 0 else 0
    
    # Calculate daily breakdown
    daily_stats = defaultdict(lambda: {"present": 0, "absent": 0, "late": 0})
    for item in items:
        item_date = datetime.fromisoformat(item["created_at"].replace("Z", "+00:00")).date()
        status = item.get("status", "absent")
        daily_stats[item_date][status] += 1
    
    daily_breakdown = []
    for date_key in sorted(daily_stats.keys()):
        stats = daily_stats[date_key]
        daily_breakdown.append({
            "date": date_key,
            "present": stats["present"],
            "absent": stats["absent"],
            "late": stats["late"]
        })
    
    return {
        "summary": {
            "total_sessions": total_sessions,
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count,
            "attendance_rate": round(attendance_rate, 2)
        },
        "daily_breakdown": daily_breakdown
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed students
    if not store[_STUDENTS_COLLECTION]:
        students_data = [
            {"first_name": "Alice", "last_name": "Johnson", "email": "alice.johnson@university.edu", 
             "student_number": "STU-0001", "phone": "+1-555-0101", "status": "active"},
            {"first_name": "Bob", "last_name": "Smith", "email": "bob.smith@university.edu", 
             "student_number": "STU-0002", "phone": "+1-555-0102", "status": "active"},
            {"first_name": "Carol", "last_name": "Davis", "email": "carol.davis@university.edu", 
             "student_number": "STU-0003", "phone": "+1-555-0103", "status": "active"},
            {"first_name": "David", "last_name": "Wilson", "email": "david.wilson@university.edu", 
             "student_number": "STU-0004", "phone": "+1-555-0104", "status": "inactive"}
        ]
        
        for data in students_data:
            from src.schemas import StudentRequest
            student_req = StudentRequest(**data)
            create_student(store, student_req)
    
    # Seed classes
    if not store[_CLASSES_COLLECTION]:
        base_time = datetime.utcnow().replace(hour=9, minute=0, second=0, microsecond=0)
        classes_data = [
            {"name": "Introduction to Computer Science", "course_code": "CS101", 
             "instructor_id": str(uuid.uuid4()), "start_time": base_time, 
             "end_time": base_time + timedelta(hours=2), "location": "Room A101", 
             "max_capacity": 30, "status": "active"},
            {"name": "Advanced Mathematics", "course_code": "MATH201", 
             "instructor_id": str(uuid.uuid4()), "start_time": base_time + timedelta(hours=3), 
             "end_time": base_time + timedelta(hours=5), "location": "Room B202", 
             "max_capacity": 25, "status": "active"},
            {"name": "Physics Laboratory", "course_code": "PHYS301", 
             "instructor_id": str(uuid.uuid4()), "start_time": base_time + timedelta(days=1), 
             "end_time": base_time + timedelta(days=1, hours=2), "location": "Lab C101", 
             "max_capacity": 20, "status": "active"}
        ]
        
        for data in classes_data:
            from src.schemas import ClassRequest
            class_req = ClassRequest(**data)
            create_class(store, class_req)
    
    # Seed attendance records
    if not store[_ATTENDANCE_COLLECTION]:
        students = list(store[_STUDENTS_COLLECTION].values())
        classes = list(store[_CLASSES_COLLECTION].values())
        
        if students and classes:
            base_date = datetime.utcnow() - timedelta(days=5)
            for i in range(8):
                record_date = base_date + timedelta(days=i)
                for j, student in enumerate(students[:3]):  # First 3 students
                    for k, class_record in enumerate(classes[:2]):  # First 2 classes
                        record_id = str(uuid.uuid4())
                        status = ["present", "late", "absent"][j % 3]
                        method = ["qr_code", "biometric", "manual"][k % 3]
                        
                        record = {
                            "id": record_id,
                            "student_id": student["id"],
                            "class_id": class_record["id"],
                            "status": status,
                            "method": method,
                            "location": class_record["location"],
                            "device_info": f"Mobile Device {j+1}",
                            "notes": None,
                            "checked_in_at": record_date,
                            "created_at": record_date,
                            "updated_at": record_date
                        }
                        store[_ATTENDANCE_COLLECTION][record_id] = record