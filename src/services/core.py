import uuid
import hashlib
import math
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    SessionCreateRequest, SessionUpdateRequest,
    AttendanceCreateRequest, AttendanceUpdateRequest,
    GeofenceCreateRequest, GeofenceUpdateRequest
)


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance in meters between two coordinates."""
    R = 6371000  # Earth radius in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    
    a = math.sin(delta_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return R * c


# User functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    for user in store["users"].values():
        if user["email"] == data.email:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "status": "active",
        "student_id": data.student_id,
        "department": data.department,
        "has_face_registered": False,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_users(store: dict[str, Any], role: str = None, status: str = None, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    
    for att in store["attendance"].values():
        if att["user_id"] == user_id:
            return False
    
    del store["users"][user_id]
    return True


def authenticate_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    password_hash = _hash_password(password)
    for user in store["users"].values():
        if user["email"] == email and user["password_hash"] == password_hash:
            access_token = str(uuid.uuid4())
            return {
                "access_token": access_token,
                "token_type": "bearer",
                "user": user
            }
    return None


# Session functions
def create_session(store: dict[str, Any], data: SessionCreateRequest) -> Any:
    teacher = store["users"].get(data.teacher_id)
    if not teacher:
        return "Teacher not found"
    if teacher["role"] != "teacher":
        return "User is not a teacher"
    
    geofence = store["geofences"].get(data.geofence_id)
    if not geofence:
        return "Geofence not found"
    
    if data.scheduled_end <= data.scheduled_start:
        return "scheduled_end must be after scheduled_start"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "teacher_id": data.teacher_id,
        "geofence_id": data.geofence_id,
        "status": "scheduled",
        "scheduled_start": data.scheduled_start,
        "scheduled_end": data.scheduled_end,
        "late_threshold_minutes": data.late_threshold_minutes,
        "created_at": now,
        "updated_at": now,
    }
    store["sessions"][record_id] = record
    
    return _enrich_session(store, record)


def get_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store["sessions"].get(session_id)
    if not record:
        return None
    return _enrich_session(store, record)


def get_sessions(store: dict[str, Any], teacher_id: str = None, status: str = None, date_from: date = None, date_to: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["sessions"].values())
    
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_start") and i["scheduled_start"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_start") and i["scheduled_start"].date() <= date_to]
    
    items.sort(key=lambda i: i.get("scheduled_start") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_session(store, s) for s in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def _enrich_session(store: dict[str, Any], session: dict) -> dict:
    teacher = store["users"].get(session["teacher_id"], {})
    geofence = store["geofences"].get(session["geofence_id"], {})
    attendance_count = sum(1 for a in store["attendance"].values() if a["session_id"] == session["id"])
    
    return {
        **session,
        "teacher_name": f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}".strip(),
        "geofence_name": geofence.get("name", ""),
        "attendance_count": attendance_count
    }


def update_session(store: dict[str, Any], session_id: str, data: SessionUpdateRequest) -> Optional[dict]:
    record = store["sessions"].get(session_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_session(store, record)


def delete_session(store: dict[str, Any], session_id: str) -> bool:
    if session_id not in store["sessions"]:
        return False
    
    to_delete = [aid for aid, att in store["attendance"].items() if att["session_id"] == session_id]
    for aid in to_delete:
        del store["attendance"][aid]
    
    del store["sessions"][session_id]
    return True


# Attendance functions
def mark_attendance(store: dict[str, Any], data: AttendanceCreateRequest) -> Any:
    session = store["sessions"].get(data.session_id)
    if not session:
        return "Session not found"
    
    user = store["users"].get(data.user_id)
    if not user:
        return "User not found"
    
    for att in store["attendance"].values():
        if att["session_id"] == data.session_id and att["user_id"] == data.user_id:
            return "Attendance already marked for this user in this session"
    
    is_within_geofence = None
    if data.latitude is not None and data.longitude is not None:
        geofence = store["geofences"].get(session["geofence_id"])
        if geofence:
            distance = _haversine_distance(data.latitude, data.longitude, geofence["latitude"], geofence["longitude"])
            is_within_geofence = distance <= geofence["radius_meters"]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    status = data.status
    if status != "excused" and session.get("scheduled_start"):
        late_threshold = timedelta(minutes=session.get("late_threshold_minutes", 15))
        if now > session["scheduled_start"] + late_threshold:
            status = "late"
    
    face_confidence = data.face_confidence_score if data.verification_method == "facial" else None
    
    record = {
        "id": record_id,
        "session_id": data.session_id,
        "user_id": data.user_id,
        "status": status,
        "verification_method": data.verification_method,
        "face_confidence_score": face_confidence,
        "latitude": data.latitude,
        "longitude": data.longitude,
        "is_within_geofence": is_within_geofence,
        "notes": data.notes,
        "marked_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    
    return _enrich_attendance(store, record)


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance(store, record)


def get_attendance_records(store: dict[str, Any], session_id: str = None, user_id: str = None, status: str = None, verification_method: str = None, date_from: date = None, date_to: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
    if session_id:
        items = [i for i in items if i.get("session_id") == session_id]
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if verification_method:
        items = [i for i in items if i.get("verification_method") == verification_method]
    
    if date_from:
        items = [i for i in items if i.get("marked_at") and i["marked_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("marked_at") and i["marked_at"].date() <= date_to]
    
    items.sort(key=lambda i: i.get("marked_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_attendance(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def _enrich_attendance(store: dict[str, Any], attendance: dict) -> dict:
    session = store["sessions"].get(attendance["session_id"], {})
    user = store["users"].get(attendance["user_id"], {})
    
    return {
        **attendance,
        "session_name": session.get("name", ""),
        "user_name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip()
    }


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance(store, record)


# Geofence functions
def create_geofence(store: dict[str, Any], data: GeofenceCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "latitude": data.latitude,
        "longitude": data.longitude,
        "radius_meters": data.radius_meters,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store["geofences"][record_id] = record
    return _enrich_geofence(store, record)


def get_geofence(store: dict[str, Any], geofence_id: str) -> Optional[dict]:
    record = store["geofences"].get(geofence_id)
    if not record:
        return None
    return _enrich_geofence(store, record)


def get_geofences(store: dict[str, Any], is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["geofences"].values())
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_geofence(store, g) for g in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def _enrich_geofence(store: dict[str, Any], geofence: dict) -> dict:
    session_count = sum(1 for s in store["sessions"].values() if s["geofence_id"] == geofence["id"])
    return {
        **geofence,
        "session_count": session_count
    }


def update_geofence(store: dict[str, Any], geofence_id: str, data: GeofenceUpdateRequest) -> Optional[dict]:
    record = store["geofences"].get(geofence_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_geofence(store, record)


def delete_geofence(store: dict[str, Any], geofence_id: str) -> Any:
    if geofence_id not in store["geofences"]:
        return False
    
    for session in store["sessions"].values():
        if session["geofence_id"] == geofence_id and session["status"] in ["scheduled", "active"]:
            return "Cannot delete geofence with active sessions"
    
    del store["geofences"][geofence_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str = None, date_from: date = None, date_to: date = None) -> dict:
    sessions = list(store["sessions"].values())
    attendance_records = list(store["attendance"].values())
    
    if date_from:
        sessions = [s for s in sessions if s.get("scheduled_start") and s["scheduled_start"].date() >= date_from]
        attendance_records = [a for a in attendance_records if a.get("marked_at") and a["marked_at"].date() >= date_from]
    
    if date_to:
        sessions = [s for s in sessions if s.get("scheduled_start") and s["scheduled_start"].date() <= date_to]
        attendance_records = [a for a in attendance_records if a.get("marked_at") and a["marked_at"].date() <= date_to]
    
    if user_id:
        attendance_records = [a for a in attendance_records if a.get("user_id") == user_id]
    
    total_sessions = len(sessions)
    total_attendance = len(attendance_records)
    
    present_count = sum(1 for a in attendance_records if a.get("status") == "present")
    absent_count = sum(1 for a in attendance_records if a.get("status") == "absent")
    late_count = sum(1 for a in attendance_records if a.get("status") == "late")
    excused_count = sum(1 for a in attendance_records if a.get("status") == "excused")
    
    facial_verifications = sum(1 for a in attendance_records if a.get("verification_method") == "facial")
    manual_verifications = sum(1 for a in attendance_records if a.get("verification_method") == "manual")
    geofence_verifications = sum(1 for a in attendance_records if a.get("verification_method") == "geofence")
    
    attendance_rate = 0.0
    if total_attendance > 0:
        attendance_rate = ((present_count + late_count) / total_attendance) * 100
    
    active_users = sum(1 for u in store["users"].values() if u.get("status") == "active")
    active_geofences = sum(1 for g in store["geofences"].values() if g.get("is_active"))
    
    return {
        "total_sessions": total_sessions,
        "total_attendance_records": total_attendance,
        "attendance_rate": round(attendance_rate, 2),
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "excused_count": excused_count,
        "facial_verifications": facial_verifications,
        "manual_verifications": manual_verifications,
        "geofence_verifications": geofence_verifications,
        "active_users": active_users,
        "active_geofences": active_geofences
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    # Create geofences
    geofence1_id = str(uuid.uuid4())
    store["geofences"][geofence1_id] = {
        "id": geofence1_id,
        "name": "Main Building - Room 101",
        "description": "Computer Science lecture hall",
        "latitude": 40.7128,
        "longitude": -74.0060,
        "radius_meters": 50,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    geofence2_id = str(uuid.uuid4())
    store["geofences"][geofence2_id] = {
        "id": geofence2_id,
        "name": "Science Building - Lab 203",
        "description": "Physics laboratory",
        "latitude": 40.7138,
        "longitude": -74.0070,
        "radius_meters": 75,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    geofence3_id = str(uuid.uuid4())
    store["geofences"][geofence3_id] = {
        "id": geofence3_id,
        "name": "Library - Study Room A",
        "description": "Group study room",
        "latitude": 40.7148,
        "longitude": -74.0080,
        "radius_meters": 30,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create users
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@university.edu",
        "password_hash": _hash_password("admin123"),
        "first_name": "System",
        "last_name": "Administrator",
        "role": "administrator",
        "status": "active",
        "student_id": None,
        "department": "IT Services",
        "has_face_registered": True,
        "created_at": now,
        "updated_at": now,
    }
    
    teacher1_id = str(uuid.uuid4())
    store["users"][teacher1_id] = {
        "id": teacher1_id,
        "email": "john.smith@university.edu",
        "password_hash": _hash_password("teacher123"),
        "first_name": "John",
        "last_name": "Smith",
        "role": "teacher",
        "status": "active",
        "student_id": None,
        "department": "Computer Science",
        "has_face_registered": True,
        "created_at": now,
        "updated_at": now,
    }
    
    teacher2_id = str(uuid.uuid4())
    store["users"][teacher2_id] = {
        "id": teacher2_id,
        "email": "maria.garcia@university.edu",
        "password_hash": _hash_password("teacher123"),
        "first_name": "Maria",
        "last_name": "Garcia",
        "role": "teacher",
        "status": "active",
        "student_id": None,
        "department": "Physics",
        "has_face_registered": True,
        "created_at": now,
        "updated_at": now,
    }
    
    student1_id = str(uuid.uuid4())
    store["users"][student1_id] = {
        "id": student1_id,
        "email": "alice.johnson@university.edu",
        "password_hash": _hash_password("student123"),
        "first_name": "Alice",
        "last_name": "Johnson",
        "role": "student",
        "status": "active",
        "student_id": "STU-2024-001",
        "department": "Computer Science",
        "has_face_registered": True,
        "created_at": now,
        "updated_at": now,
    }
    
    student2_id = str(uuid.uuid4())
    store["users"][student2_id] = {
        "id": student2_id,
        "email": "bob.williams@university.edu",
        "password_hash": _hash_password("student123"),
        "first_name": "Bob",
        "last_name": "Williams",
        "role": "student",
        "status": "active",
        "student_id": "STU-2024-002",
        "department": "Computer Science",
        "has_face_registered": True,
        "created_at": now,
        "updated_at": now,
    }
    
    student3_id = str(uuid.uuid4())
    store["users"][student3_id] = {
        "id": student3_id,
        "email": "carol.davis@university.edu",
        "password_hash": _hash_password("student123"),
        "first_name": "Carol",
        "last_name": "Davis",
        "role": "student",
        "status": "active",
        "student_id": "STU-2024-003",
        "department": "Physics",
        "has_face_registered": False,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create sessions
    session1_id = str(uuid.uuid4())
    session1_start = now - timedelta(hours=2)
    store["sessions"][session1_id] = {
        "id": session1_id,
        "name": "Introduction to Programming",
        "description": "Python basics and fundamentals",
        "teacher_id": teacher1_id,
        "geofence_id": geofence1_id,
        "status": "completed",
        "scheduled_start": session1_start,
        "scheduled_end": session1_start + timedelta(hours=2),
        "late_threshold_minutes": 15,
        "created_at": now - timedelta(days=1),
        "updated_at": now,
    }
    
    session2_id = str(uuid.uuid4())
    session2_start = now + timedelta(hours=1)
    store["sessions"][session2_id] = {
        "id": session2_id,
        "name": "Data Structures",
        "description": "Arrays and linked lists",
        "teacher_id": teacher1_id,
        "geofence_id": geofence1_id,
        "status": "scheduled",
        "scheduled_start": session2_start,
        "scheduled_end": session2_start + timedelta(hours=2),
        "late_threshold_minutes": 10,
        "created_at": now,
        "updated_at": now,
    }
    
    session3_id = str(uuid.uuid4())
    session3_start = now - timedelta(minutes=30)
    store["sessions"][session3_id] = {
        "id": session3_id,
        "name": "Quantum Mechanics 101",
        "description": "Introduction to quantum physics",
        "teacher_id": teacher2_id,
        "geofence_id": geofence2_id,
        "status": "active",
        "scheduled_start": session3_start,
        "scheduled_end": session3_start + timedelta(hours=2),
        "late_threshold_minutes": 15,
        "created_at": now - timedelta(hours=1),
        "updated_at": now,
    }
    
    # Create attendance records
    att1_id = str(uuid.uuid4())
    store["attendance"][att1_id] = {
        "id": att1_id,
        "session_id": session1_id,
        "user_id": student1_id,
        "status": "present",
        "verification_method": "facial",
        "face_confidence_score": 0.95,
        "latitude": 40.7128,
        "longitude": -74.0060,
        "is_within_geofence": True,
        "notes": None,
        "marked_at": session1_start + timedelta(minutes=5),
        "created_at": session1_start + timedelta(minutes=5),
        "updated_at": session1_start + timedelta(minutes=5),
    }
    
    att2_id = str(uuid.uuid4())
    store["attendance"][att2_id] = {
        "id": att2_id,
        "session_id": session1_id,
        "user_id": student2_id,
        "status": "late",
        "verification_method": "facial",
        "face_confidence_score": 0.89,
        "latitude": 40.7129,
        "longitude": -74.0061,
        "is_within_geofence": True,
        "notes": "Traffic delay",
        "marked_at": session1_start + timedelta(minutes=20),
        "created_at": session1_start + timedelta(minutes=20),
        "updated_at": session1_start + timedelta(minutes=20),
    }
    
    att3_id = str(uuid.uuid4())
    store["attendance"][att3_id] = {
        "id": att3_id,
        "session_id": session3_id,
        "user_id": student3_id,
        "status": "present",
        "verification_method": "manual",
        "face_confidence_score": None,
        "latitude": None,
        "longitude": None,
        "is_within_geofence": None,
        "notes": "Manual check-in by teacher",
        "marked_at": session3_start + timedelta(minutes=2),
        "created_at": session3_start + timedelta(minutes=2),
        "updated_at": session3_start + timedelta(minutes=2),
    }
    
    att4_id = str(uuid.uuid4())
    store["attendance"][att4_id] = {
        "id": att4_id,
        "session_id": session1_id,
        "user_id": student3_id,
        "status": "excused",
        "verification_method": "manual",
        "face_confidence_score": None,
        "latitude": None,
        "longitude": None,
        "is_within_geofence": None,
        "notes": "Medical appointment",
        "marked_at": session1_start,
        "created_at": session1_start,
        "updated_at": session1_start,
    }