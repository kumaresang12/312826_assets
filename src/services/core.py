import uuid
import hashlib
import math
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import *
from src.database import get_store

# User Management
_USER_COLLECTION = "users"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode()).hexdigest()

def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    # Check email uniqueness
    for user in store[_USER_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Check enrollment_id uniqueness if provided
    if data.enrollment_id:
        for user in store[_USER_COLLECTION].values():
            if user.get("enrollment_id") == data.enrollment_id:
                raise HTTPException(status_code=400, detail="Enrollment ID already exists")
    
    # Validate department_id if provided
    if data.department_id and data.department_id not in store["departments"]:
        raise HTTPException(status_code=404, detail="Department not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "enrollment_id": data.enrollment_id,
        "department_id": data.department_id,
        "role": data.role,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store[_USER_COLLECTION][record_id] = record
    return record

def get_users(store: dict[str, Any], role: str = None, department_id: str = None, 
              status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_USER_COLLECTION].values())
    
    # Filters
    if role:
        items = [i for i in items if i.get("role") == role]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USER_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    record = store[_USER_COLLECTION].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate department_id if provided
    if "department_id" in update_data and update_data["department_id"]:
        if update_data["department_id"] not in store["departments"]:
            raise HTTPException(status_code=404, detail="Department not found")
    
    # Check enrollment_id uniqueness if changed
    if "enrollment_id" in update_data and update_data["enrollment_id"]:
        for uid, user in store[_USER_COLLECTION].items():
            if uid != user_id and user.get("enrollment_id") == update_data["enrollment_id"]:
                raise HTTPException(status_code=400, detail="Enrollment ID already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    # Check if user has attendance records
    for attendance in store["attendance"].values():
        if attendance["user_id"] == user_id:
            # Soft delete by setting status to inactive
            user = store[_USER_COLLECTION].get(user_id)
            if user:
                user["status"] = "inactive"
                user["updated_at"] = datetime.utcnow()
            return True
    
    # Hard delete if no attendance records
    if user_id not in store[_USER_COLLECTION]:
        return False
    del store[_USER_COLLECTION][user_id]
    return True

# Department Management
_DEPARTMENT_COLLECTION = "departments"

def create_department(store: dict[str, Any], data: CreateDepartmentRequest) -> dict:
    # Check code uniqueness
    for dept in store[_DEPARTMENT_COLLECTION].values():
        if dept["code"] == data.code:
            raise HTTPException(status_code=400, detail="Department code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DEPARTMENT_COLLECTION][record_id] = record
    return record

def get_departments(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DEPARTMENT_COLLECTION].values())
    
    # Sort by name
    items.sort(key=lambda i: i.get("name") or "")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_department(store: dict[str, Any], dept_id: str) -> Optional[dict]:
    return store[_DEPARTMENT_COLLECTION].get(dept_id)

def update_department(store: dict[str, Any], dept_id: str, data: UpdateDepartmentRequest) -> Optional[dict]:
    record = store[_DEPARTMENT_COLLECTION].get(dept_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check code uniqueness if changed
    if "code" in update_data:
        for did, dept in store[_DEPARTMENT_COLLECTION].items():
            if did != dept_id and dept.get("code") == update_data["code"]:
                raise HTTPException(status_code=400, detail="Department code already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_department(store: dict[str, Any], dept_id: str) -> bool:
    # Check if has associated users or classes
    for user in store[_USER_COLLECTION].values():
        if user.get("department_id") == dept_id:
            raise HTTPException(status_code=400, detail="Cannot delete department with associated users")
    
    for class_obj in store["classes"].values():
        if class_obj.get("department_id") == dept_id:
            raise HTTPException(status_code=400, detail="Cannot delete department with associated classes")
    
    if dept_id not in store[_DEPARTMENT_COLLECTION]:
        return False
    del store[_DEPARTMENT_COLLECTION][dept_id]
    return True

# Class Management
_CLASS_COLLECTION = "classes"

def create_class(store: dict[str, Any], data: CreateClassRequest) -> dict:
    # Validate department_id exists
    if data.department_id not in store[_DEPARTMENT_COLLECTION]:
        raise HTTPException(status_code=404, detail="Department not found")
    
    # Validate teacher_id exists and is a teacher
    teacher = store[_USER_COLLECTION].get(data.teacher_id)
    if not teacher or teacher["role"] != "teacher":
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Check code uniqueness
    for class_obj in store[_CLASS_COLLECTION].values():
        if class_obj["code"] == data.code:
            raise HTTPException(status_code=400, detail="Class code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_CLASS_COLLECTION][record_id] = record
    return record

def get_classes(store: dict[str, Any], department_id: str = None, teacher_id: str = None,
                status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CLASS_COLLECTION].values())
    
    # Filters
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name") or "")
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    return store[_CLASS_COLLECTION].get(class_id)

def update_class(store: dict[str, Any], class_id: str, data: UpdateClassRequest) -> Optional[dict]:
    record = store[_CLASS_COLLECTION].get(class_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate teacher_id if provided
    if "teacher_id" in update_data:
        teacher = store[_USER_COLLECTION].get(update_data["teacher_id"])
        if not teacher or teacher["role"] != "teacher":
            raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Check code uniqueness if changed
    if "code" in update_data:
        for cid, class_obj in store[_CLASS_COLLECTION].items():
            if cid != class_id and class_obj.get("code") == update_data["code"]:
                raise HTTPException(status_code=400, detail="Class code already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    # Set status to archived instead of hard delete
    class_obj = store[_CLASS_COLLECTION].get(class_id)
    if not class_obj:
        return False
    class_obj["status"] = "archived"
    class_obj["updated_at"] = datetime.utcnow()
    return True

# Session Management
_SESSION_COLLECTION = "sessions"

def _generate_qr_code(session_id: str) -> str:
    """Generate QR code for session"""
    timestamp = str(int(datetime.utcnow().timestamp()))
    return f"session:{session_id}:{timestamp}"

def create_session(store: dict[str, Any], data: CreateSessionRequest) -> dict:
    # Validate class_id exists and is active
    class_obj = store[_CLASS_COLLECTION].get(data.class_id)
    if not class_obj or class_obj["status"] != "active":
        raise HTTPException(status_code=404, detail="Active class not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "qr_code_url": _generate_qr_code(record_id),
        "created_at": now,
        "updated_at": now,
    }
    store[_SESSION_COLLECTION][record_id] = record
    return record

def get_sessions(store: dict[str, Any], class_id: str = None, status: str = None,
                 date_from: date = None, date_to: date = None, 
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SESSION_COLLECTION].values())
    
    # Filters
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_from:
        items = [i for i in items if i.get("session_date") and 
                 datetime.strptime(str(i["session_date"]), "%Y-%m-%d").date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("session_date") and 
                 datetime.strptime(str(i["session_date"]), "%Y-%m-%d").date() <= date_to]
    
    # Sort by session_date desc, then start_time
    items.sort(key=lambda i: (i.get("session_date") or "", i.get("start_time") or ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    return store[_SESSION_COLLECTION].get(session_id)

def update_session(store: dict[str, Any], session_id: str, data: UpdateSessionRequest) -> Optional[dict]:
    record = store[_SESSION_COLLECTION].get(session_id)
    if not record:
        return None
    
    # Only allow updates if status is scheduled
    if record["status"] != "scheduled":
        raise HTTPException(status_code=422, detail="Can only update scheduled sessions")
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def start_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store[_SESSION_COLLECTION].get(session_id)
    if not record:
        return None
    
    if record["status"] != "scheduled":
        raise HTTPException(status_code=422, detail="Can only start scheduled sessions")
    
    record["status"] = "active"
    record["qr_code_url"] = _generate_qr_code(session_id)  # Generate fresh QR code
    record["updated_at"] = datetime.utcnow()
    return record

def end_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store[_SESSION_COLLECTION].get(session_id)
    if not record:
        return None
    
    if record["status"] != "active":
        raise HTTPException(status_code=422, detail="Can only end active sessions")
    
    record["status"] = "completed"
    record["updated_at"] = datetime.utcnow()
    
    # Mark absent students who didn't check in
    _mark_absent_students(store, session_id)
    
    return record

def get_session_qr_code(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store[_SESSION_COLLECTION].get(session_id)
    if not record:
        return None
    
    # Generate fresh QR code if session is active
    if record["status"] == "active":
        record["qr_code_url"] = _generate_qr_code(session_id)
        record["updated_at"] = datetime.utcnow()
    
    expires_at = datetime.utcnow() + timedelta(seconds=60)  # 60 seconds expiration
    
    return {
        "qr_code": record["qr_code_url"],
        "expires_at": expires_at
    }

def _mark_absent_students(store: dict[str, Any], session_id: str):
    """Mark students as absent if they haven't checked in when session ends"""
    session = store[_SESSION_COLLECTION].get(session_id)
    if not session:
        return
    
    # Get all students in the class
    class_obj = store[_CLASS_COLLECTION].get(session["class_id"])
    if not class_obj:
        return
    
    # Find students in the same department (simplified enrollment logic)
    students = [u for u in store[_USER_COLLECTION].values() 
                if u["role"] == "student" and u.get("department_id") == class_obj["department_id"]]
    
    # Check which students haven't marked attendance
    existing_attendance = {a["user_id"] for a in store["attendance"].values() 
                          if a["session_id"] == session_id}
    
    # Mark absent for students who didn't check in
    for student in students:
        if student["id"] not in existing_attendance:
            create_attendance_record(store, session_id, student["id"], "absent", "auto", None, None, None)

# Attendance Management
_ATTENDANCE_COLLECTION = "attendance"

def _calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance between two coordinates in meters using Haversine formula"""
    R = 6371000  # Earth's radius in meters
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = (math.sin(dlat/2) * math.sin(dlat/2) +
         math.cos(lat1_rad) * math.cos(lat2_rad) *
         math.sin(dlon/2) * math.sin(dlon/2))
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    
    return R * c

def _determine_attendance_status(session: dict, current_time: datetime) -> str:
    """Determine attendance status based on check-in time vs session timing"""
    session_date = session["session_date"]
    start_time = session["start_time"]
    
    # Parse session start datetime
    if isinstance(session_date, str):
        session_date = datetime.strptime(session_date, "%Y-%m-%d").date()
    
    start_hour, start_minute = map(int, start_time.split(":"))
    session_start = datetime.combine(session_date, datetime.min.time().replace(hour=start_hour, minute=start_minute))
    
    # Calculate minutes after session start
    minutes_late = (current_time - session_start).total_seconds() / 60
    
    if minutes_late <= 5:
        return "present"
    elif minutes_late <= 15:
        return "late" 
    else:
        return "absent"

def create_attendance_record(store: dict[str, Any], session_id: str, user_id: str, 
                           status: str, method: str, latitude: float = None, 
                           longitude: float = None, accuracy: float = None, reason: str = None) -> dict:
    """Create attendance record with duplicate prevention"""
    
    # Check for existing attendance
    for attendance in store[_ATTENDANCE_COLLECTION].values():
        if attendance["session_id"] == session_id and attendance["user_id"] == user_id:
            raise HTTPException(status_code=400, detail="Attendance already marked for this session")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "session_id": session_id,
        "user_id": user_id,
        "status": status,
        "marked_at": now,
        "method": method,
        "latitude": latitude,
        "longitude": longitude,
        "accuracy": accuracy,
        "reason": reason,
        "modified_at": None,
        "modified_by": None,
        "created_at": now,
    }
    
    store[_ATTENDANCE_COLLECTION][record_id] = record
    return record

def mark_attendance_qr(store: dict[str, Any], qr_code: str, user_id: str) -> dict:
    # Validate user exists and is active
    user = store[_USER_COLLECTION].get(user_id)
    if not user or user["status"] != "active":
        raise HTTPException(status_code=404, detail="Active user not found")
    
    # Find session by QR code
    session = None
    for s in store[_SESSION_COLLECTION].values():
        if s.get("qr_code_url") == qr_code:
            session = s
            break
    
    if not session:
        raise HTTPException(status_code=400, detail="Invalid or expired QR code")
    
    if session["status"] != "active":
        raise HTTPException(status_code=400, detail="Session is not active")
    
    # Determine status based on timing
    status = _determine_attendance_status(session, datetime.utcnow())
    
    return create_attendance_record(store, session["id"], user_id, status, "qr")

def mark_attendance_gps(store: dict[str, Any], session_id: str, user_id: str, 
                       latitude: float, longitude: float, accuracy: float) -> dict:
    # Validate session exists
    session = store[_SESSION_COLLECTION].get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Validate user exists and is active
    user = store[_USER_COLLECTION].get(user_id)
    if not user or user["status"] != "active":
        raise HTTPException(status_code=404, detail="Active user not found")
    
    # Validate GPS accuracy
    if accuracy > 50:
        raise HTTPException(status_code=400, detail="GPS accuracy too low")
    
    # Validate geofence if session has location
    if session.get("latitude") and session.get("longitude"):
        distance = _calculate_distance(
            latitude, longitude,
            session["latitude"], session["longitude"]
        )
        
        if distance > session.get("geo_fence_radius", 50):
            raise HTTPException(status_code=400, detail="Outside geofence area")
    
    # Determine status based on timing
    status = _determine_attendance_status(session, datetime.utcnow())
    
    return create_attendance_record(store, session_id, user_id, status, "gps", latitude, longitude, accuracy)

def mark_attendance_manual(store: dict[str, Any], session_id: str, user_id: str, 
                          status: str, reason: str = None) -> dict:
    # Validate session exists
    session = store[_SESSION_COLLECTION].get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Validate user exists
    user = store[_USER_COLLECTION].get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return create_attendance_record(store, session_id, user_id, status, "manual", reason=reason)

def get_attendance(store: dict[str, Any], session_id: str = None, user_id: str = None,
                  status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ATTENDANCE_COLLECTION].values())
    
    # Filters
    if session_id:
        items = [i for i in items if i.get("session_id") == session_id]
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by marked_at desc
    items.sort(key=lambda i: i.get("marked_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Reporting
def get_attendance_summary_report(store: dict[str, Any], user_id: str = None, class_id: str = None,
                                 department_id: str = None, date_from: date = None, date_to: date = None) -> dict:
    # Get relevant sessions
    sessions = list(store[_SESSION_COLLECTION].values())
    
    if class_id:
        sessions = [s for s in sessions if s["class_id"] == class_id]
    
    if department_id:
        # Filter sessions by classes in department
        dept_classes = [c["id"] for c in store[_CLASS_COLLECTION].values() 
                       if c["department_id"] == department_id]
        sessions = [s for s in sessions if s["class_id"] in dept_classes]
    
    if date_from:
        sessions = [s for s in sessions if 
                   datetime.strptime(str(s["session_date"]), "%Y-%m-%d").date() >= date_from]
    
    if date_to:
        sessions = [s for s in sessions if 
                   datetime.strptime(str(s["session_date"]), "%Y-%m-%d").date() <= date_to]
    
    session_ids = {s["id"] for s in sessions}
    
    # Get attendance records
    attendance_records = [a for a in store[_ATTENDANCE_COLLECTION].values() 
                         if a["session_id"] in session_ids]
    
    if user_id:
        attendance_records = [a for a in attendance_records if a["user_id"] == user_id]
    
    # Calculate statistics
    total_sessions = len(session_ids)
    present_count = len([a for a in attendance_records if a["status"] == "present"])
    late_count = len([a for a in attendance_records if a["status"] == "late"])
    absent_count = len([a for a in attendance_records if a["status"] == "absent"])
    excused_count = len([a for a in attendance_records if a["status"] == "excused_absent"])
    
    attendance_rate = 0.0
    if total_sessions > 0:
        attendance_rate = ((present_count + late_count) / total_sessions) * 100
    
    return {
        "summary": {
            "total_sessions": total_sessions,
            "present_count": present_count,
            "late_count": late_count,
            "absent_count": absent_count,
            "excused_count": excused_count,
            "attendance_rate": round(attendance_rate, 2)
        }
    }

def get_class_attendance_report(store: dict[str, Any], class_id: str, 
                               date_from: date = None, date_to: date = None) -> dict:
    # Get class info
    class_obj = store[_CLASS_COLLECTION].get(class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Get sessions for this class
    sessions = [s for s in store[_SESSION_COLLECTION].values() 
               if s["class_id"] == class_id]
    
    if date_from:
        sessions = [s for s in sessions if 
                   datetime.strptime(str(s["session_date"]), "%Y-%m-%d").date() >= date_from]
    
    if date_to:
        sessions = [s for s in sessions if 
                   datetime.strptime(str(s["session_date"]), "%Y-%m-%d").date() <= date_to]
    
    # Get students in the same department
    students = [u for u in store[_USER_COLLECTION].values() 
               if u["role"] == "student" and u.get("department_id") == class_obj["department_id"]]
    
    # Get attendance records for these sessions
    session_ids = {s["id"] for s in sessions}
    attendance_records = [a for a in store[_ATTENDANCE_COLLECTION].values() 
                         if a["session_id"] in session_ids]
    
    # Group by student
    student_attendance = []
    for student in students:
        student_records = [a for a in attendance_records if a["user_id"] == student["id"]]
        student_attendance.append({
            "student": student,
            "attendance_records": student_records
        })
    
    return {
        "class_info": class_obj,
        "sessions": sessions,
        "students": student_attendance
    }

def export_attendance_report(store: dict[str, Any], format: str, report_type: str, 
                           class_id: str = None, user_id: str = None,
                           date_from: date = None, date_to: date = None) -> dict:
    if format not in ["pdf", "csv"]:
        raise HTTPException(status_code=400, detail="Invalid format")
    
    if report_type not in ["summary", "class"]:
        raise HTTPException(status_code=400, detail="Invalid report type")
    
    # For this implementation, return a simple response
    # In a real system, this would generate actual PDF/CSV files
    
    if format == "csv":
        if report_type == "summary":
            summary = get_attendance_summary_report(store, user_id=user_id, class_id=class_id, 
                                                  date_from=date_from, date_to=date_to)
            csv_content = f"Total Sessions,Present,Late,Absent,Excused,Attendance Rate\n"
            csv_content += f"{summary['summary']['total_sessions']},{summary['summary']['present_count']},"
            csv_content += f"{summary['summary']['late_count']},{summary['summary']['absent_count']},"
            csv_content += f"{summary['summary']['excused_count']},{summary['summary']['attendance_rate']}%\n"
            return {"content": csv_content, "media_type": "text/csv"}
        
        elif report_type == "class" and class_id:
            report = get_class_attendance_report(store, class_id, date_from=date_from, date_to=date_to)
            csv_content = "Student Name,Email,Session Date,Status\n"
            for student_record in report["students"]:
                student = student_record["student"]
                for attendance in student_record["attendance_records"]:
                    session = next((s for s in report["sessions"] if s["id"] == attendance["session_id"]), None)
                    csv_content += f"{student['first_name']} {student['last_name']},{student['email']},"
                    csv_content += f"{session['session_date'] if session else 'N/A'},{attendance['status']}\n"
            return {"content": csv_content, "media_type": "text/csv"}
    
    # For PDF format, return a placeholder response
    return {"content": "PDF report placeholder", "media_type": "application/pdf"}

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed departments
    if not store[_DEPARTMENT_COLLECTION]:
        dept1_data = CreateDepartmentRequest(
            name="Computer Science",
            code="CS",
            description="Department of Computer Science and Engineering"
        )
        dept1 = create_department(store, dept1_data)
        
        dept2_data = CreateDepartmentRequest(
            name="Mathematics",
            code="MATH",
            description="Department of Mathematics and Statistics"
        )
        dept2 = create_department(store, dept2_data)
        
        dept3_data = CreateDepartmentRequest(
            name="Physics",
            code="PHY",
            description="Department of Physics and Astronomy"
        )
        dept3 = create_department(store, dept3_data)
    
    departments = list(store[_DEPARTMENT_COLLECTION].values())
    
    # Seed users
    if not store[_USER_COLLECTION]:
        # Admin user
        admin_data = CreateUserRequest(
            email="admin@university.edu",
            password="admin123",
            first_name="System",
            last_name="Administrator",
            role="admin"
        )
        create_user(store, admin_data)
        
        # Teachers
        teacher1_data = CreateUserRequest(
            email="john.smith@university.edu",
            password="teacher123",
            first_name="John",
            last_name="Smith",
            phone="+1234567890",
            department_id=departments[0]["id"],
            role="teacher"
        )
        teacher1 = create_user(store, teacher1_data)
        
        teacher2_data = CreateUserRequest(
            email="jane.doe@university.edu",
            password="teacher123",
            first_name="Jane",
            last_name="Doe",
            phone="+1234567891",
            department_id=departments[1]["id"],
            role="teacher"
        )
        teacher2 = create_user(store, teacher2_data)
        
        # Students
        student1_data = CreateUserRequest(
            email="alice.johnson@student.edu",
            password="student123",
            first_name="Alice",
            last_name="Johnson",
            enrollment_id="CS001",
            department_id=departments[0]["id"],
            role="student"
        )
        create_user(store, student1_data)
        
        student2_data = CreateUserRequest(
            email="bob.wilson@student.edu",
            password="student123",
            first_name="Bob",
            last_name="Wilson",
            enrollment_id="CS002",
            department_id=departments[0]["id"],
            role="student"
        )
        create_user(store, student2_data)
        
        student3_data = CreateUserRequest(
            email="carol.brown@student.edu",
            password="student123",
            first_name="Carol",
            last_name="Brown",
            enrollment_id="MATH001",
            department_id=departments[1]["id"],
            role="student"
        )
        create_user(store, student3_data)
    
    teachers = [u for u in store[_USER_COLLECTION].values() if u["role"] == "teacher"]
    
    # Seed classes
    if not store[_CLASS_COLLECTION]:
        class1_data = CreateClassRequest(
            name="Data Structures and Algorithms",
            code="CS301",
            department_id=departments[0]["id"],
            teacher_id=teachers[0]["id"],
            capacity=30,
            location="Room A101",
            description="Introduction to fundamental data structures and algorithms"
        )
        create_class(store, class1_data)
        
        class2_data = CreateClassRequest(
            name="Linear Algebra",
            code="MATH201",
            department_id=departments[1]["id"],
            teacher_id=teachers[1]["id"] if len(teachers) > 1 else teachers[0]["id"],
            capacity=25,
            location="Room B205",
            description="Matrix operations and vector spaces"
        )
        create_class(store, class2_data)
    
    classes = list(store[_CLASS_COLLECTION].values())
    
    # Seed sessions
    if not store[_SESSION_COLLECTION]:
        today = date.today()
        
        # Recent session
        session1_data = CreateSessionRequest(
            class_id=classes[0]["id"],
            session_date=today - timedelta(days=1),
            start_time="10:00",
            end_time="11:30",
            location="Room A101",
            latitude=40.7128,
            longitude=-74.0060,
            geo_fence_radius=100
        )
        create_session(store, session1_data)
        
        # Today's session
        session2_data = CreateSessionRequest(
            class_id=classes[0]["id"],
            session_date=today,
            start_time="14:00",
            end_time="15:30",
            location="Room A101",
            latitude=40.7128,
            longitude=-74.0060,
            geo_fence_radius=100
        )
        create_session(store, session2_data)
        
        # Future session
        session3_data = CreateSessionRequest(
            class_id=classes[1]["id"],
            session_date=today + timedelta(days=1),
            start_time="09:00",
            end_time="10:30",
            location="Room B205",
            latitude=40.7589,
            longitude=-73.9851,
            geo_fence_radius=75
        )
        create_session(store, session3_data)