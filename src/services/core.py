import uuid
import hashlib
import base64
from datetime import datetime, timedelta, date
from typing import Any, Optional, Dict, List
from src.schemas import (
    CreateUserRequest, UpdateUserRequest, CreateClassRequest, UpdateClassRequest,
    CreateSessionRequest, UpdateSessionRequest, MarkAttendanceRequest, 
    BulkAttendanceRequest, QRScanRequest, CreateAppealRequest, UpdateAppealRequest,
    BulkAttendanceResult
)
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
CLASSES_COLLECTION = "classes"
SESSIONS_COLLECTION = "sessions"
ATTENDANCE_COLLECTION = "attendance"
QR_CODES_COLLECTION = "qr_codes"
APPEALS_COLLECTION = "appeals"
ENROLLMENTS_COLLECTION = "enrollments"

def _hash_password(password: str) -> str:
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return _hash_password(password) == hashed

def _generate_qr_data(token: str) -> str:
    """Generate base64 QR code data"""
    return base64.b64encode(f"ATTENDANCE:{token}".encode()).decode()

# User functions
def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    """Create a new user"""
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user['email'] == data.email:
            raise ValueError("Email already exists")
    
    # Validate student_id for students
    if data.role == 'student' and data.student_id:
        for user in store[USERS_COLLECTION].values():
            if user.get('student_id') == data.student_id:
                raise ValueError("Student ID already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password or "defaultpass123"),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "full_name": f"{data.first_name} {data.last_name}",
        "role": data.role,
        "student_id": data.student_id,
        "phone": data.phone,
        "status": "active",
        "last_login": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    return user

def get_users(store: dict[str, Any], role: str = None, class_id: str = None, 
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get users with filtering and pagination"""
    users = list(store[USERS_COLLECTION].values())
    
    # Filter by role
    if role:
        users = [u for u in users if u.get('role') == role]
    
    # Filter by class enrollment
    if class_id:
        enrolled_student_ids = {
            e['student_id'] for e in store[ENROLLMENTS_COLLECTION].values()
            if e['class_id'] == class_id and e['status'] == 'active'
        }
        users = [u for u in users if u['id'] in enrolled_student_ids]
    
    # Search filter
    if search:
        search_lower = search.lower()
        users = [u for u in users if (
            search_lower in u.get('first_name', '').lower() or
            search_lower in u.get('last_name', '').lower() or
            search_lower in u.get('email', '').lower()
        )]
    
    # Sort by full name
    users.sort(key=lambda u: u.get('full_name', ''))
    
    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID"""
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    """Update user"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        user[field] = value
    
    # Update full_name if first_name or last_name changed
    if 'first_name' in update_data or 'last_name' in update_data:
        user['full_name'] = f"{user['first_name']} {user['last_name']}"
    
    user['updated_at'] = datetime.utcnow()
    return user

def authenticate_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    """Authenticate user and return auth response"""
    for user in store[USERS_COLLECTION].values():
        if user['email'] == email and _verify_password(password, user['password_hash']):
            user['last_login'] = datetime.utcnow()
            token = str(uuid.uuid4())
            return {
                "token": token,
                "user": user
            }
    return None

# Class functions
def create_class(store: dict[str, Any], data: CreateClassRequest) -> dict:
    """Create a new class"""
    # Verify teacher exists
    teacher = store[USERS_COLLECTION].get(data.teacher_id)
    if not teacher or teacher['role'] != 'teacher':
        raise ValueError("Teacher not found")
    
    # Check code uniqueness
    for cls in store[CLASSES_COLLECTION].values():
        if cls['code'] == data.code:
            raise ValueError("Class code already exists")
    
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    class_record = {
        "id": class_id,
        "name": data.name,
        "code": data.code,
        "description": data.description,
        "teacher_id": data.teacher_id,
        "teacher_name": teacher['full_name'],
        "start_date": data.start_date.isoformat() if data.start_date else None,
        "end_date": data.end_date.isoformat() if data.end_date else None,
        "status": "active",
        "student_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[CLASSES_COLLECTION][class_id] = class_record
    return class_record

def get_classes(store: dict[str, Any], teacher_id: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get classes with filtering and pagination"""
    classes = list(store[CLASSES_COLLECTION].values())
    
    # Filter by teacher
    if teacher_id:
        classes = [c for c in classes if c.get('teacher_id') == teacher_id]
    
    # Filter by status
    if status:
        classes = [c for c in classes if c.get('status') == status]
    
    # Calculate student count for each class
    for cls in classes:
        cls['student_count'] = sum(
            1 for e in store[ENROLLMENTS_COLLECTION].values()
            if e['class_id'] == cls['id'] and e['status'] == 'active'
        )
    
    # Sort by name
    classes.sort(key=lambda c: c.get('name', ''))
    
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
    """Get class by ID with computed fields"""
    cls = store[CLASSES_COLLECTION].get(class_id)
    if not cls:
        return None
    
    # Add computed fields
    cls = dict(cls)  # Make a copy
    cls['student_count'] = sum(
        1 for e in store[ENROLLMENTS_COLLECTION].values()
        if e['class_id'] == class_id and e['status'] == 'active'
    )
    
    # Get teacher name
    teacher = store[USERS_COLLECTION].get(cls['teacher_id'])
    if teacher:
        cls['teacher_name'] = teacher['full_name']
    
    return cls

def update_class(store: dict[str, Any], class_id: str, data: UpdateClassRequest) -> Optional[dict]:
    """Update class"""
    cls = store[CLASSES_COLLECTION].get(class_id)
    if not cls:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ['start_date', 'end_date'] and value:
            cls[field] = value.isoformat()
        else:
            cls[field] = value
    
    cls['updated_at'] = datetime.utcnow()
    return get_class(store, class_id)

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    """Delete class (soft delete)"""
    if class_id not in store[CLASSES_COLLECTION]:
        return False
    
    # Mark as inactive instead of deleting
    store[CLASSES_COLLECTION][class_id]['status'] = 'inactive'
    store[CLASSES_COLLECTION][class_id]['updated_at'] = datetime.utcnow()
    
    # Mark related sessions as cancelled
    for session in store[SESSIONS_COLLECTION].values():
        if session['class_id'] == class_id:
            session['status'] = 'cancelled'
            session['updated_at'] = datetime.utcnow()
    
    return True

# Session functions
def create_session(store: dict[str, Any], data: CreateSessionRequest) -> dict:
    """Create a new session"""
    # Verify class exists
    if data.class_id not in store[CLASSES_COLLECTION]:
        raise ValueError("Class not found")
    
    # Validate time format
    if data.end_time <= data.start_time:
        raise ValueError("End time must be after start time")
    
    session_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    session = {
        "id": session_id,
        "class_id": data.class_id,
        "title": data.title,
        "description": data.description,
        "scheduled_date": data.scheduled_date.isoformat(),
        "start_time": data.start_time,
        "end_time": data.end_time,
        "status": "active",
        "attendance_count": 0,
        "total_students": 0,
        "qr_code_active": False,
        "created_at": now,
        "updated_at": now
    }
    
    store[SESSIONS_COLLECTION][session_id] = session
    return get_session(store, session_id)

def get_class_sessions(store: dict[str, Any], class_id: str, status: str = None,
                      date_from: str = None, date_to: str = None) -> dict:
    """Get sessions for a class"""
    if class_id not in store[CLASSES_COLLECTION]:
        return {"items": [], "total": 0}
    
    sessions = [s for s in store[SESSIONS_COLLECTION].values() if s['class_id'] == class_id]
    
    # Filter by status
    if status:
        sessions = [s for s in sessions if s.get('status') == status]
    
    # Filter by date range
    if date_from:
        sessions = [s for s in sessions if s['scheduled_date'] >= date_from]
    if date_to:
        sessions = [s for s in sessions if s['scheduled_date'] <= date_to]
    
    # Add computed fields
    for session in sessions:
        session_id = session['id']
        session['attendance_count'] = sum(
            1 for a in store[ATTENDANCE_COLLECTION].values()
            if a['session_id'] == session_id and a['status'] in ['present', 'late']
        )
        session['total_students'] = sum(
            1 for e in store[ENROLLMENTS_COLLECTION].values()
            if e['class_id'] == class_id and e['status'] == 'active'
        )
        session['qr_code_active'] = any(
            qr['session_id'] == session_id and qr['is_active'] and qr['expires_at'] > datetime.utcnow()
            for qr in store[QR_CODES_COLLECTION].values()
        )
        
        # Get class name
        cls = store[CLASSES_COLLECTION].get(class_id)
        if cls:
            session['class_name'] = cls['name']
    
    sessions.sort(key=lambda s: s['scheduled_date'], reverse=True)
    
    return {
        "items": sessions,
        "total": len(sessions)
    }

def get_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    """Get session by ID with computed fields"""
    session = store[SESSIONS_COLLECTION].get(session_id)
    if not session:
        return None
    
    session = dict(session)  # Make a copy
    
    # Add computed fields
    session['attendance_count'] = sum(
        1 for a in store[ATTENDANCE_COLLECTION].values()
        if a['session_id'] == session_id and a['status'] in ['present', 'late']
    )
    
    class_id = session['class_id']
    session['total_students'] = sum(
        1 for e in store[ENROLLMENTS_COLLECTION].values()
        if e['class_id'] == class_id and e['status'] == 'active'
    )
    
    session['qr_code_active'] = any(
        qr['session_id'] == session_id and qr['is_active'] and qr['expires_at'] > datetime.utcnow()
        for qr in store[QR_CODES_COLLECTION].values()
    )
    
    # Get class name
    cls = store[CLASSES_COLLECTION].get(class_id)
    if cls:
        session['class_name'] = cls['name']
    
    return session

def update_session(store: dict[str, Any], session_id: str, data: UpdateSessionRequest) -> Optional[dict]:
    """Update session"""
    session = store[SESSIONS_COLLECTION].get(session_id)
    if not session:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate time constraints
    start_time = update_data.get('start_time', session.get('start_time'))
    end_time = update_data.get('end_time', session.get('end_time'))
    if start_time and end_time and end_time <= start_time:
        raise ValueError("End time must be after start time")
    
    for field, value in update_data.items():
        if field == 'scheduled_date' and value:
            session[field] = value.isoformat()
        else:
            session[field] = value
    
    session['updated_at'] = datetime.utcnow()
    return get_session(store, session_id)

# QR Code functions
def generate_qr_code(store: dict[str, Any], session_id: str) -> Optional[dict]:
    """Generate QR code for session"""
    session = store[SESSIONS_COLLECTION].get(session_id)
    if not session or session['status'] != 'active':
        return None
    
    # Deactivate previous QR codes for this session
    for qr in store[QR_CODES_COLLECTION].values():
        if qr['session_id'] == session_id:
            qr['is_active'] = False
    
    # Create new QR code
    qr_id = str(uuid.uuid4())
    token = str(uuid.uuid4())
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=15)
    
    qr_code = {
        "id": qr_id,
        "session_id": session_id,
        "token": token,
        "expires_at": expires_at,
        "is_active": True,
        "qr_code_data": _generate_qr_data(token),
        "created_at": now
    }
    
    store[QR_CODES_COLLECTION][qr_id] = qr_code
    
    return {
        "qr_code": qr_code['qr_code_data'],
        "token": token,
        "expires_at": expires_at,
        "session_id": session_id
    }

# Attendance functions
def mark_attendance(store: dict[str, Any], data: MarkAttendanceRequest) -> dict:
    """Mark attendance for a student"""
    # Verify session and student exist
    session = store[SESSIONS_COLLECTION].get(data.session_id)
    if not session:
        raise ValueError("Session not found")
    
    student = store[USERS_COLLECTION].get(data.student_id)
    if not student or student['role'] != 'student':
        raise ValueError("Student not found")
    
    # Check for existing attendance
    for attendance in store[ATTENDANCE_COLLECTION].values():
        if attendance['session_id'] == data.session_id and attendance['student_id'] == data.student_id:
            return attendance
    
    # Create new attendance record
    attendance_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    attendance = {
        "id": attendance_id,
        "session_id": data.session_id,
        "student_id": data.student_id,
        "student_name": student['full_name'],
        "status": data.status,
        "method": "manual",
        "marked_by": student['id'],  # For simplicity, assuming self-marking
        "marked_at": now,
        "notes": data.notes,
        "created_at": now
    }
    
    store[ATTENDANCE_COLLECTION][attendance_id] = attendance
    return attendance

def bulk_mark_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    """Mark attendance for multiple students"""
    session = store[SESSIONS_COLLECTION].get(data.session_id)
    if not session:
        raise ValueError("Session not found")
    
    results = []
    success_count = 0
    failed_count = 0
    
    for record in data.attendance_records:
        try:
            # Create individual attendance request
            attendance_data = MarkAttendanceRequest(
                session_id=data.session_id,
                student_id=record.student_id,
                status=record.status,
                notes=record.notes
            )
            
            attendance = mark_attendance(store, attendance_data)
            results.append(BulkAttendanceResult(
                student_id=record.student_id,
                success=True,
                attendance=attendance
            ))
            success_count += 1
        except Exception as e:
            results.append(BulkAttendanceResult(
                student_id=record.student_id,
                success=False,
                error=str(e)
            ))
            failed_count += 1
    
    return {
        "success_count": success_count,
        "failed_count": failed_count,
        "results": results
    }

def scan_qr_attendance(store: dict[str, Any], data: QRScanRequest) -> dict:
    """Mark attendance via QR code scan"""
    # Find and validate QR code
    qr_code = None
    for qr in store[QR_CODES_COLLECTION].values():
        if qr['token'] == data.token and qr['is_active'] and qr['expires_at'] > datetime.utcnow():
            qr_code = qr
            break
    
    if not qr_code:
        raise ValueError("Invalid or expired QR code")
    
    # Mark attendance
    attendance_data = MarkAttendanceRequest(
        session_id=qr_code['session_id'],
        student_id=data.student_id,
        status="present",
        notes="Marked via QR code"
    )
    
    attendance = mark_attendance(store, attendance_data)
    attendance['method'] = 'qr_code'
    
    # Deactivate QR code after use
    qr_code['is_active'] = False
    
    return attendance

def get_session_attendance(store: dict[str, Any], session_id: str, status: str = None) -> dict:
    """Get attendance records for session"""
    if session_id not in store[SESSIONS_COLLECTION]:
        return {"items": [], "total": 0}
    
    attendance_records = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a['session_id'] == session_id
    ]
    
    # Filter by status
    if status:
        attendance_records = [a for a in attendance_records if a['status'] == status]
    
    # Add student details
    for record in attendance_records:
        student = store[USERS_COLLECTION].get(record['student_id'])
        if student:
            record['student_name'] = student['full_name']
    
    return {
        "items": attendance_records,
        "total": len(attendance_records)
    }

# Appeal functions
def create_appeal(store: dict[str, Any], data: CreateAppealRequest) -> dict:
    """Create attendance appeal"""
    # Verify session and student exist
    session = store[SESSIONS_COLLECTION].get(data.session_id)
    if not session:
        raise ValueError("Session not found")
    
    student = store[USERS_COLLECTION].get(data.student_id)
    if not student or student['role'] != 'student':
        raise ValueError("Student not found")
    
    appeal_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    appeal = {
        "id": appeal_id,
        "session_id": data.session_id,
        "student_id": data.student_id,
        "student_name": student['full_name'],
        "session_title": session['title'],
        "reason": data.reason,
        "evidence_url": data.evidence_url,
        "status": "pending",
        "reviewed_by": None,
        "reviewer_name": None,
        "reviewer_notes": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    # Add class name
    cls = store[CLASSES_COLLECTION].get(session['class_id'])
    if cls:
        appeal['class_name'] = cls['name']
    
    store[APPEALS_COLLECTION][appeal_id] = appeal
    return appeal

def get_appeals(store: dict[str, Any], student_id: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get appeals with filtering and pagination"""
    appeals = list(store[APPEALS_COLLECTION].values())
    
    # Filter by student
    if student_id:
        appeals = [a for a in appeals if a.get('student_id') == student_id]
    
    # Filter by status
    if status:
        appeals = [a for a in appeals if a.get('status') == status]
    
    # Sort by creation date (newest first)
    appeals.sort(key=lambda a: a.get('created_at', datetime.min), reverse=True)
    
    # Paginate
    total = len(appeals)
    start = (page - 1) * page_size
    paginated = appeals[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page
    }

def update_appeal(store: dict[str, Any], appeal_id: str, data: UpdateAppealRequest) -> Optional[dict]:
    """Update appeal status"""
    appeal = store[APPEALS_COLLECTION].get(appeal_id)
    if not appeal:
        return None
    
    appeal['status'] = data.status
    appeal['reviewer_notes'] = data.reviewer_notes
    appeal['reviewed_at'] = datetime.utcnow()
    appeal['updated_at'] = datetime.utcnow()
    
    return appeal

# Report functions
def get_attendance_report(store: dict[str, Any], class_id: str = None, student_id: str = None,
                         date_from: str = None, date_to: str = None, format: str = "json") -> dict:
    """Generate attendance analytics report"""
    # Get relevant sessions
    sessions = list(store[SESSIONS_COLLECTION].values())
    
    if class_id:
        sessions = [s for s in sessions if s['class_id'] == class_id]
    
    if date_from:
        sessions = [s for s in sessions if s['scheduled_date'] >= date_from]
    
    if date_to:
        sessions = [s for s in sessions if s['scheduled_date'] <= date_to]
    
    # Get attendance records for these sessions
    session_ids = {s['id'] for s in sessions}
    attendance_records = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a['session_id'] in session_ids
    ]
    
    if student_id:
        attendance_records = [a for a in attendance_records if a['student_id'] == student_id]
    
    # Calculate summary
    total_sessions = len(sessions)
    present_count = len([a for a in attendance_records if a['status'] == 'present'])
    late_count = len([a for a in attendance_records if a['status'] == 'late'])
    absent_count = len([a for a in attendance_records if a['status'] == 'absent'])
    
    total_records = len(attendance_records)
    attendance_rate = ((present_count + late_count) / max(total_records, 1)) * 100
    
    # Get unique students
    student_ids = set()
    if class_id:
        student_ids = {
            e['student_id'] for e in store[ENROLLMENTS_COLLECTION].values()
            if e['class_id'] == class_id and e['status'] == 'active'
        }
    else:
        student_ids = {a['student_id'] for a in attendance_records}
    
    if student_id:
        student_ids = {student_id}
    
    # Calculate per-student details
    details = []
    for sid in student_ids:
        student = store[USERS_COLLECTION].get(sid)
        if not student:
            continue
        
        student_attendance = [a for a in attendance_records if a['student_id'] == sid]
        attended = len([a for a in student_attendance if a['status'] in ['present', 'late']])
        late = len([a for a in student_attendance if a['status'] == 'late'])
        absent = len([a for a in student_attendance if a['status'] == 'absent'])
        
        student_rate = (attended / max(total_sessions, 1)) * 100
        
        details.append({
            "student_id": sid,
            "student_name": student['full_name'],
            "total_sessions": total_sessions,
            "attended": attended,
            "absent": absent,
            "late": late,
            "attendance_rate": round(student_rate, 2)
        })
    
    details.sort(key=lambda d: d['student_name'])
    
    return {
        "summary": {
            "total_sessions": total_sessions,
            "total_students": len(student_ids),
            "attendance_rate": round(attendance_rate, 2),
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count
        },
        "details": details
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[USERS_COLLECTION]:
        return
    
    # Create teachers
    teacher1_data = CreateUserRequest(
        email="john.smith@school.edu",
        password="teacher123",
        first_name="John",
        last_name="Smith",
        role="teacher",
        phone="555-0101"
    )
    teacher1 = create_user(store, teacher1_data)
    
    teacher2_data = CreateUserRequest(
        email="sarah.wilson@school.edu",
        password="teacher123",
        first_name="Sarah",
        last_name="Wilson",
        role="teacher",
        phone="555-0102"
    )
    teacher2 = create_user(store, teacher2_data)
    
    # Create students
    students = [
        CreateUserRequest(
            email="alice.johnson@student.edu",
            password="student123",
            first_name="Alice",
            last_name="Johnson",
            role="student",
            student_id="STU001",
            phone="555-1001"
        ),
        CreateUserRequest(
            email="bob.brown@student.edu",
            password="student123",
            first_name="Bob",
            last_name="Brown",
            role="student",
            student_id="STU002",
            phone="555-1002"
        ),
        CreateUserRequest(
            email="charlie.davis@student.edu",
            password="student123",
            first_name="Charlie",
            last_name="Davis",
            role="student",
            student_id="STU003",
            phone="555-1003"
        ),
        CreateUserRequest(
            email="diana.miller@student.edu",
            password="student123",
            first_name="Diana",
            last_name="Miller",
            role="student",
            student_id="STU004",
            phone="555-1004"
        )
    ]
    
    created_students = [create_user(store, s) for s in students]
    
    # Create classes
    today = date.today()
    
    class1_data = CreateClassRequest(
        name="Introduction to Computer Science",
        code="CS101",
        description="Basic programming concepts and algorithms",
        teacher_id=teacher1['id'],
        start_date=today,
        end_date=today + timedelta(days=120)
    )
    class1 = create_class(store, class1_data)
    
    class2_data = CreateClassRequest(
        name="Advanced Mathematics",
        code="MATH301",
        description="Calculus and linear algebra",
        teacher_id=teacher2['id'],
        start_date=today,
        end_date=today + timedelta(days=120)
    )
    class2 = create_class(store, class2_data)
    
    # Create enrollments
    for student in created_students[:3]:  # First 3 students in CS101
        enrollment_id = str(uuid.uuid4())
        store[ENROLLMENTS_COLLECTION][enrollment_id] = {
            "id": enrollment_id,
            "class_id": class1['id'],
            "student_id": student['id'],
            "enrolled_at": datetime.utcnow(),
            "status": "active"
        }
    
    for student in created_students[1:]:  # Last 3 students in MATH301
        enrollment_id = str(uuid.uuid4())
        store[ENROLLMENTS_COLLECTION][enrollment_id] = {
            "id": enrollment_id,
            "class_id": class2['id'],
            "student_id": student['id'],
            "enrolled_at": datetime.utcnow(),
            "status": "active"
        }
    
    # Create sessions
    session1_data = CreateSessionRequest(
        class_id=class1['id'],
        title="Introduction to Programming",
        description="Basic concepts of programming",
        scheduled_date=today,
        start_time="09:00",
        end_time="10:30"
    )
    session1 = create_session(store, session1_data)
    
    session2_data = CreateSessionRequest(
        class_id=class1['id'],
        title="Data Structures",
        description="Arrays, lists, and trees",
        scheduled_date=today + timedelta(days=7),
        start_time="09:00",
        end_time="10:30"
    )
    session2 = create_session(store, session2_data)
    
    session3_data = CreateSessionRequest(
        class_id=class2['id'],
        title="Differential Calculus",
        description="Derivatives and applications",
        scheduled_date=today,
        start_time="14:00",
        end_time="15:30"
    )
    session3 = create_session(store, session3_data)
    
    # Create some attendance records
    attendance_data = [
        MarkAttendanceRequest(
            session_id=session1['id'],
            student_id=created_students[0]['id'],
            status="present",
            notes="On time"
        ),
        MarkAttendanceRequest(
            session_id=session1['id'],
            student_id=created_students[1]['id'],
            status="late",
            notes="Arrived 10 minutes late"
        ),
        MarkAttendanceRequest(
            session_id=session1['id'],
            student_id=created_students[2]['id'],
            status="absent",
            notes="Did not attend"
        )
    ]
    
    for attendance in attendance_data:
        mark_attendance(store, attendance)
    
    # Create a sample appeal
    appeal_data = CreateAppealRequest(
        session_id=session1['id'],
        student_id=created_students[2]['id'],
        reason="I was sick with flu and couldn't attend the class. I have a medical certificate.",
        evidence_url="https://example.com/medical-cert.pdf"
    )
    create_appeal(store, appeal_data)