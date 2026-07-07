import uuid
import csv
import io
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile

from src.schemas import (
    UserCreateRequest, UserUpdateRequest, ProfileCreateRequest, ProfileUpdateRequest,
    CourseCreateRequest, CourseUpdateRequest, EnrollmentRequestCreateRequest,
    LoginRequest
)
from src.database import get_store

# Collection keys
USERS_COLLECTION = "users"
PROFILES_COLLECTION = "profiles"
COURSES_COLLECTION = "courses"
ENROLLMENT_REQUESTS_COLLECTION = "enrollment_requests"
ENROLLMENTS_COLLECTION = "enrollments"
AUDIT_LOGS_COLLECTION = "audit_logs"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (simplified for demo)"""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return _hash_password(password) == hashed

def _generate_token() -> str:
    """Generate a mock JWT token"""
    return f"mock_token_{uuid.uuid4().hex}"

def _get_mock_current_user_id(store: dict[str, Any]) -> str:
    """Get mock current user ID for demo purposes"""
    students = [u for u in store[USERS_COLLECTION].values() if u["role"] == "student"]
    return students[0]["id"] if students else "mock-student-id"

def _get_mock_admin_user_id(store: dict[str, Any]) -> str:
    """Get mock admin user ID for demo purposes"""
    admins = [u for u in store[USERS_COLLECTION].values() if u["role"] == "admin"]
    return admins[0]["id"] if admins else "mock-admin-id"

def create_audit_log(
    store: dict[str, Any],
    user_id: str,
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    changes: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Create audit log entry"""
    log_id = str(uuid.uuid4())
    user = store[USERS_COLLECTION].get(user_id, {})
    
    log_entry = {
        "id": log_id,
        "user_id": user_id,
        "user_email": user.get("email", "unknown"),
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "changes": changes,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "timestamp": datetime.utcnow()
    }
    
    store[AUDIT_LOGS_COLLECTION][log_id] = log_entry
    return log_entry

# Auth functions
def login_user(store: dict[str, Any], data: LoginRequest, ip_address: Optional[str], user_agent: Optional[str]) -> dict:
    """Login user with credentials or SSO"""
    if data.login_type == "credentials":
        if not data.email or not data.password:
            raise HTTPException(status_code=400, detail="Email and password required for credentials login")
        
        # Find user by email
        user = None
        for u in store[USERS_COLLECTION].values():
            if u["email"] == data.email and u["is_active"]:
                user = u
                break
        
        if not user or not _verify_password(data.password, user.get("password_hash", "")):
            raise HTTPException(status_code=401, detail="Invalid credentials")
    
    elif data.login_type in ["google", "microsoft"]:
        # Mock SSO login - find or create user
        if not data.sso_code:
            raise HTTPException(status_code=400, detail="SSO code required")
        
        # Mock: find existing SSO user or create new one
        user = None
        for u in store[USERS_COLLECTION].values():
            if u.get("sso_provider") == data.login_type and u.get("sso_id") == data.sso_code:
                user = u
                break
        
        if not user:
            # Create new SSO user
            user = create_user(
                store,
                UserCreateRequest(
                    email=f"{data.sso_code}@{data.login_type}.com",
                    role="student",
                    first_name="SSO",
                    last_name="User"
                ),
                ip_address,
                user_agent,
                sso_provider=data.login_type,
                sso_id=data.sso_code
            )
    
    # Update last login
    user["last_login"] = datetime.utcnow()
    
    # Check if profile setup required
    profile_exists = any(p["user_id"] == user["id"] for p in store[PROFILES_COLLECTION].values())
    
    create_audit_log(store, user["id"], "login", "user", user["id"], None, ip_address, user_agent)
    
    return {
        "access_token": _generate_token(),
        "refresh_token": _generate_token(),
        "user": user,
        "requires_profile_setup": user["role"] == "student" and not profile_exists
    }

def refresh_token(store: dict[str, Any], refresh_token: str) -> dict:
    """Refresh access token"""
    if not refresh_token.startswith("mock_token_"):
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    
    return {
        "access_token": _generate_token()
    }

# User functions
def create_user(
    store: dict[str, Any],
    data: UserCreateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    sso_provider: Optional[str] = None,
    sso_id: Optional[str] = None
) -> dict:
    """Create new user"""
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "role": data.role,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "sso_provider": sso_provider or "local",
        "sso_id": sso_id,
        "is_active": data.is_active,
        "last_login": None,
        "created_at": now,
        "updated_at": now
    }
    
    if data.password and not sso_provider:
        user["password_hash"] = _hash_password(data.password)
    
    store[USERS_COLLECTION][user_id] = user
    create_audit_log(store, user_id, "create", "user", user_id, user, ip_address, user_agent)
    return user

def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sso_provider: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of users"""
    items = list(store[USERS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            u for u in items
            if search_lower in (u.get("email") or "").lower()
            or search_lower in (u.get("first_name") or "").lower()
            or search_lower in (u.get("last_name") or "").lower()
        ]
    
    # Role filter
    if role:
        items = [u for u in items if u.get("role") == role]
    
    # SSO provider filter
    if sso_provider:
        items = [u for u in items if u.get("sso_provider") == sso_provider]
    
    # Active status filter
    if is_active is not None:
        items = [u for u in items if u.get("is_active") == is_active]
    
    # Sort by created_at desc
    items.sort(key=lambda u: u.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID"""
    return store[USERS_COLLECTION].get(user_id)

def update_user(
    store: dict[str, Any],
    user_id: str,
    data: UserUpdateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    """Update user"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "email" and value != user["email"]:
            # Check email uniqueness
            for other_user in store[USERS_COLLECTION].values():
                if other_user["id"] != user_id and other_user["email"] == value:
                    raise HTTPException(status_code=400, detail="Email already exists")
        
        if user.get(field) != value:
            changes[field] = {"old": user.get(field), "new": value}
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    if changes:
        create_audit_log(store, user_id, "update", "user", user_id, changes, ip_address, user_agent)
    
    return user

def delete_user(
    store: dict[str, Any],
    user_id: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> bool:
    """Delete user (soft delete by setting is_active=False)"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return False
    
    user["is_active"] = False
    user["updated_at"] = datetime.utcnow()
    
    # Remove profile if exists
    profile_to_remove = None
    for profile_id, profile in store[PROFILES_COLLECTION].items():
        if profile["user_id"] == user_id:
            profile_to_remove = profile_id
            break
    
    if profile_to_remove:
        del store[PROFILES_COLLECTION][profile_to_remove]
    
    # Remove enrollment requests
    requests_to_remove = []
    for req_id, req in store[ENROLLMENT_REQUESTS_COLLECTION].items():
        if req["student_id"] == user_id:
            requests_to_remove.append(req_id)
    
    for req_id in requests_to_remove:
        del store[ENROLLMENT_REQUESTS_COLLECTION][req_id]
    
    create_audit_log(store, user_id, "delete", "user", user_id, None, ip_address, user_agent)
    return True

def bulk_create_users(
    store: dict[str, Any],
    csv_file: UploadFile,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Create multiple users from CSV"""
    if not csv_file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be CSV format")
    
    content = csv_file.file.read().decode('utf-8')
    csv_reader = csv.DictReader(io.StringIO(content))
    
    created_count = 0
    errors = []
    
    for row_num, row in enumerate(csv_reader, start=2):  # Start at 2 for header
        try:
            # Validate required fields
            if not row.get('email') or not row.get('role'):
                errors.append({"row": row_num, "message": "Missing required fields: email, role"})
                continue
            
            # Create user
            user_data = UserCreateRequest(
                email=row['email'],
                role=row['role'],
                first_name=row.get('first_name'),
                last_name=row.get('last_name'),
                password=row.get('password'),
                is_active=row.get('is_active', 'true').lower() == 'true'
            )
            
            create_user(store, user_data, ip_address, user_agent)
            created_count += 1
            
        except Exception as e:
            errors.append({"row": row_num, "message": str(e)})
    
    return {
        "created_count": created_count,
        "errors": errors
    }

# Profile functions
def create_profile(
    store: dict[str, Any],
    user_id: str,
    data: ProfileCreateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Create student profile"""
    # Verify user exists and is student
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user["role"] != "student":
        raise HTTPException(status_code=400, detail="Only students can have profiles")
    
    # Check if profile already exists
    for profile in store[PROFILES_COLLECTION].values():
        if profile["user_id"] == user_id:
            raise HTTPException(status_code=400, detail="Profile already exists for this user")
    
    # Check student_id uniqueness
    if data.student_id:
        for profile in store[PROFILES_COLLECTION].values():
            if profile.get("student_id") == data.student_id:
                raise HTTPException(status_code=400, detail="Student ID already exists")
    
    profile_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    profile = {
        "id": profile_id,
        "user_id": user_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "date_of_birth": data.date_of_birth,
        "phone": data.phone,
        "address": data.address,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "program": data.program,
        "year_level": data.year_level,
        "student_id": data.student_id,
        "created_at": now,
        "updated_at": now
    }
    
    store[PROFILES_COLLECTION][profile_id] = profile
    create_audit_log(store, user_id, "create", "profile", profile_id, profile, ip_address, user_agent)
    return profile

def get_profiles(
    store: dict[str, Any],
    search: Optional[str] = None,
    program: Optional[str] = None,
    year_level: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of profiles"""
    items = list(store[PROFILES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            p for p in items
            if search_lower in (p.get("first_name") or "").lower()
            or search_lower in (p.get("last_name") or "").lower()
        ]
    
    # Program filter
    if program:
        items = [p for p in items if p.get("program") == program]
    
    # Year level filter
    if year_level:
        items = [p for p in items if p.get("year_level") == year_level]
    
    # Sort by created_at desc
    items.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_profile(store: dict[str, Any], profile_id: str) -> Optional[dict]:
    """Get profile by ID"""
    return store[PROFILES_COLLECTION].get(profile_id)

def get_profile_by_user_id(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get profile by user ID"""
    for profile in store[PROFILES_COLLECTION].values():
        if profile["user_id"] == user_id:
            return profile
    return None

def update_profile(
    store: dict[str, Any],
    profile_id: str,
    data: ProfileUpdateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    """Update profile"""
    profile = store[PROFILES_COLLECTION].get(profile_id)
    if not profile:
        return None
    
    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if profile.get(field) != value:
            changes[field] = {"old": profile.get(field), "new": value}
            profile[field] = value
    
    profile["updated_at"] = datetime.utcnow()
    
    if changes:
        create_audit_log(store, profile["user_id"], "update", "profile", profile_id, changes, ip_address, user_agent)
    
    return profile

# Course functions
def create_course(
    store: dict[str, Any],
    data: CourseCreateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Create new course"""
    # Check code uniqueness
    for course in store[COURSES_COLLECTION].values():
        if course["code"] == data.code:
            raise HTTPException(status_code=400, detail="Course code already exists")
    
    # Validate dates
    if data.start_date >= data.end_date:
        raise HTTPException(status_code=400, detail="Start date must be before end date")
    
    course_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    course = {
        "id": course_id,
        "code": data.code,
        "title": data.title,
        "description": data.description,
        "credits": data.credits,
        "level": data.level,
        "category": data.category,
        "instructor": data.instructor,
        "capacity": data.capacity,
        "enrolled_count": 0,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "semester": data.semester,
        "prerequisites": data.prerequisites,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now
    }
    
    store[COURSES_COLLECTION][course_id] = course
    admin_id = _get_mock_admin_user_id(store)
    create_audit_log(store, admin_id, "create", "course", course_id, course, ip_address, user_agent)
    return course

def get_courses(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    level: Optional[str] = None,
    semester: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "title",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of courses"""
    items = list(store[COURSES_COLLECTION].values())
    
    # Calculate enrolled count for each course
    for course in items:
        enrolled_count = sum(
            1 for enrollment in store[ENROLLMENTS_COLLECTION].values()
            if enrollment["course_id"] == course["id"]
        )
        course["enrolled_count"] = enrolled_count
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            c for c in items
            if search_lower in (c.get("title") or "").lower()
            or search_lower in (c.get("code") or "").lower()
        ]
    
    # Category filter
    if category:
        items = [c for c in items if c.get("category") == category]
    
    # Level filter
    if level:
        items = [c for c in items if c.get("level") == level]
    
    # Semester filter
    if semester:
        items = [c for c in items if c.get("semester") == semester]
    
    # Active status filter
    if is_active is not None:
        items = [c for c in items if c.get("is_active") == is_active]
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["title", "code", "credits", "start_date"]:
        items.sort(key=lambda c: c.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    """Get course by ID"""
    course = store[COURSES_COLLECTION].get(course_id)
    if course:
        # Calculate enrolled count
        enrolled_count = sum(
            1 for enrollment in store[ENROLLMENTS_COLLECTION].values()
            if enrollment["course_id"] == course_id
        )
        course["enrolled_count"] = enrolled_count
    return course

def update_course(
    store: dict[str, Any],
    course_id: str,
    data: CourseUpdateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    """Update course"""
    course = store[COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    # Validate capacity not below current enrollments
    if data.capacity is not None:
        enrolled_count = sum(
            1 for enrollment in store[ENROLLMENTS_COLLECTION].values()
            if enrollment["course_id"] == course_id
        )
        if data.capacity < enrolled_count:
            raise HTTPException(status_code=400, detail="Capacity cannot be lower than current enrollment count")
    
    # Validate dates
    start_date = data.start_date or course["start_date"]
    end_date = data.end_date or course["end_date"]
    if start_date >= end_date:
        raise HTTPException(status_code=400, detail="Start date must be before end date")
    
    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if course.get(field) != value:
            changes[field] = {"old": course.get(field), "new": value}
            course[field] = value
    
    course["updated_at"] = datetime.utcnow()
    
    if changes:
        admin_id = _get_mock_admin_user_id(store)
        create_audit_log(store, admin_id, "update", "course", course_id, changes, ip_address, user_agent)
    
    return course

def delete_course(
    store: dict[str, Any],
    course_id: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> bool:
    """Delete course"""
    course = store[COURSES_COLLECTION].get(course_id)
    if not course:
        return False
    
    # Check for active enrollments
    has_enrollments = any(
        enrollment["course_id"] == course_id
        for enrollment in store[ENROLLMENTS_COLLECTION].values()
    )
    
    if has_enrollments:
        # Soft delete
        course["is_active"] = False
        course["updated_at"] = datetime.utcnow()
    else:
        # Hard delete
        del store[COURSES_COLLECTION][course_id]
    
    admin_id = _get_mock_admin_user_id(store)
    create_audit_log(store, admin_id, "delete", "course", course_id, None, ip_address, user_agent)
    return True

# Enrollment request functions
def create_enrollment_request(
    store: dict[str, Any],
    student_id: str,
    data: EnrollmentRequestCreateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Create enrollment request"""
    # Verify student exists
    student = store[USERS_COLLECTION].get(student_id)
    if not student or student["role"] != "student":
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Verify course exists
    course = store[COURSES_COLLECTION].get(data.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check for duplicate pending/approved requests
    for req in store[ENROLLMENT_REQUESTS_COLLECTION].values():
        if (req["student_id"] == student_id and 
            req["course_id"] == data.course_id and 
            req["status"] in ["pending", "approved"]):
            raise HTTPException(status_code=400, detail="Enrollment request already exists for this course")
    
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get student name from profile
    student_name = "Unknown Student"
    for profile in store[PROFILES_COLLECTION].values():
        if profile["user_id"] == student_id:
            student_name = f"{profile['first_name']} {profile['last_name']}"
            break
    
    request = {
        "id": request_id,
        "student_id": student_id,
        "student_name": student_name,
        "course_id": data.course_id,
        "course_title": course["title"],
        "course_code": course["code"],
        "status": "pending",
        "notes": data.notes,
        "admin_notes": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "created_at": now
    }
    
    store[ENROLLMENT_REQUESTS_COLLECTION][request_id] = request
    create_audit_log(store, student_id, "create", "enrollment_request", request_id, request, ip_address, user_agent)
    return request

def get_enrollment_requests(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    course_id: Optional[str] = None,
    status: Optional[str] = None,
    semester: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of enrollment requests"""
    items = list(store[ENROLLMENT_REQUESTS_COLLECTION].values())
    
    # Add joined data
    for req in items:
        # Get student name
        for profile in store[PROFILES_COLLECTION].values():
            if profile["user_id"] == req["student_id"]:
                req["student_name"] = f"{profile['first_name']} {profile['last_name']}"
                break
        
        # Get course info
        course = store[COURSES_COLLECTION].get(req["course_id"])
        if course:
            req["course_title"] = course["title"]
            req["course_code"] = course["code"]
    
    # Filters
    if student_id:
        items = [r for r in items if r["student_id"] == student_id]
    
    if course_id:
        items = [r for r in items if r["course_id"] == course_id]
    
    if status:
        items = [r for r in items if r["status"] == status]
    
    if semester:
        items = [r for r in items if r.get("semester") == semester]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda r: r.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "student_name":
        items.sort(key=lambda r: r.get("student_name") or "", reverse=reverse)
    elif sort_by == "course_title":
        items.sort(key=lambda r: r.get("course_title") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_enrollment_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    """Get enrollment request by ID"""
    request = store[ENROLLMENT_REQUESTS_COLLECTION].get(request_id)
    if request:
        # Add joined data
        for profile in store[PROFILES_COLLECTION].values():
            if profile["user_id"] == request["student_id"]:
                request["student_name"] = f"{profile['first_name']} {profile['last_name']}"
                break
        
        course = store[COURSES_COLLECTION].get(request["course_id"])
        if course:
            request["course_title"] = course["title"]
            request["course_code"] = course["code"]
    
    return request

def update_enrollment_request_status(
    store: dict[str, Any],
    request_id: str,
    status: str,
    admin_notes: Optional[str],
    admin_id: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    """Update enrollment request status"""
    request = store[ENROLLMENT_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    if request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Can only update pending requests")
    
    # Verify admin exists
    admin = store[USERS_COLLECTION].get(admin_id)
    if not admin or admin["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    old_status = request["status"]
    request["status"] = status
    request["admin_notes"] = admin_notes
    request["reviewed_by"] = admin_id
    request["reviewed_at"] = datetime.utcnow()
    
    # If approved, create enrollment
    if status == "approved":
        course = store[COURSES_COLLECTION].get(request["course_id"])
        if course:
            # Check capacity
            enrolled_count = sum(
                1 for enrollment in store[ENROLLMENTS_COLLECTION].values()
                if enrollment["course_id"] == request["course_id"]
            )
            
            if enrolled_count >= course["capacity"]:
                raise HTTPException(status_code=400, detail="Course is at full capacity")
            
            # Create enrollment
            enrollment_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            # Get student name
            student_name = "Unknown Student"
            for profile in store[PROFILES_COLLECTION].values():
                if profile["user_id"] == request["student_id"]:
                    student_name = f"{profile['first_name']} {profile['last_name']}"
                    break
            
            enrollment = {
                "id": enrollment_id,
                "student_id": request["student_id"],
                "student_name": student_name,
                "course_id": request["course_id"],
                "course_title": course["title"],
                "course_code": course["code"],
                "enrollment_date": date.today(),
                "semester": course.get("semester"),
                "grade": None,
                "created_at": now
            }
            
            store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
            create_audit_log(store, admin_id, "create", "enrollment", enrollment_id, enrollment, ip_address, user_agent)
    
    changes = {
        "status": {"old": old_status, "new": status},
        "admin_notes": {"old": None, "new": admin_notes}
    }
    create_audit_log(store, admin_id, "update", "enrollment_request", request_id, changes, ip_address, user_agent)
    
    return get_enrollment_request(store, request_id)

# Enrollment functions
def get_enrollments(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    course_id: Optional[str] = None,
    semester: Optional[str] = None,
    sort_by: str = "enrollment_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of enrollments"""
    items = list(store[ENROLLMENTS_COLLECTION].values())
    
    # Add joined data
    for enrollment in items:
        # Get student name
        for profile in store[PROFILES_COLLECTION].values():
            if profile["user_id"] == enrollment["student_id"]:
                enrollment["student_name"] = f"{profile['first_name']} {profile['last_name']}"
                break
        
        # Get course info
        course = store[COURSES_COLLECTION].get(enrollment["course_id"])
        if course:
            enrollment["course_title"] = course["title"]
            enrollment["course_code"] = course["code"]
    
    # Filters
    if student_id:
        items = [e for e in items if e["student_id"] == student_id]
    
    if course_id:
        items = [e for e in items if e["course_id"] == course_id]
    
    if semester:
        items = [e for e in items if e.get("semester") == semester]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "enrollment_date":
        items.sort(key=lambda e: e.get("enrollment_date") or date.min, reverse=reverse)
    elif sort_by == "student_name":
        items.sort(key=lambda e: e.get("student_name") or "", reverse=reverse)
    elif sort_by == "course_title":
        items.sort(key=lambda e: e.get("course_title") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    """Get enrollment by ID"""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if enrollment:
        # Add joined data
        for profile in store[PROFILES_COLLECTION].values():
            if profile["user_id"] == enrollment["student_id"]:
                enrollment["student_name"] = f"{profile['first_name']} {profile['last_name']}"
                break
        
        course = store[COURSES_COLLECTION].get(enrollment["course_id"])
        if course:
            enrollment["course_title"] = course["title"]
            enrollment["course_code"] = course["code"]
    
    return enrollment

def delete_enrollment(
    store: dict[str, Any],
    enrollment_id: str,
    current_user_id: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> bool:
    """Delete enrollment (withdrawal)"""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return False
    
    # Check if user can delete this enrollment
    user = store[USERS_COLLECTION].get(current_user_id)
    if not user:
        return False
    
    if user["role"] != "admin" and enrollment["student_id"] != current_user_id:
        return False
    
    del store[ENROLLMENTS_COLLECTION][enrollment_id]
    create_audit_log(store, current_user_id, "delete", "enrollment", enrollment_id, None, ip_address, user_agent)
    return True

# Audit log functions
def get_audit_logs(
    store: dict[str, Any],
    user_id: Optional[str] = None,
    action: Optional[str] = None,
    resource_type: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    sort_by: str = "timestamp",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of audit logs"""
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    
    # Add user email
    for log in items:
        user = store[USERS_COLLECTION].get(log["user_id"])
        log["user_email"] = user["email"] if user else "unknown"
    
    # Filters
    if user_id:
        items = [log for log in items if log["user_id"] == user_id]
    
    if action:
        items = [log for log in items if log["action"] == action]
    
    if resource_type:
        items = [log for log in items if log["resource_type"] == resource_type]
    
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            items = [log for log in items if log["timestamp"] >= start_dt]
        except:
            pass
    
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            items = [log for log in items if log["timestamp"] <= end_dt]
        except:
            pass
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "timestamp":
        items.sort(key=lambda log: log.get("timestamp") or datetime.min, reverse=reverse)
    elif sort_by == "action":
        items.sort(key=lambda log: log.get("action") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[USERS_COLLECTION]:
        return
    
    # Create admin user
    admin_data = UserCreateRequest(
        email="admin@university.edu",
        password="admin123",
        role="admin",
        first_name="System",
        last_name="Administrator",
        is_active=True
    )
    admin = create_user(store, admin_data)
    admin_id = admin["id"]
    
    # Create student users
    student1_data = UserCreateRequest(
        email="john.doe@student.edu",
        password="student123",
        role="student",
        first_name="John",
        last_name="Doe",
        is_active=True
    )
    student1 = create_user(store, student1_data)
    
    student2_data = UserCreateRequest(
        email="jane.smith@student.edu",
        password="student123",
        role="student",
        first_name="Jane",
        last_name="Smith",
        is_active=True
    )
    student2 = create_user(store, student2_data)
    
    # Create Google SSO user
    sso_user = create_user(
        store,
        UserCreateRequest(email="alice.johnson@gmail.com", role="student", first_name="Alice", last_name="Johnson"),
        sso_provider="google",
        sso_id="google_123456"
    )
    
    # Create profiles for students
    profile1_data = ProfileCreateRequest(
        first_name="John",
        last_name="Doe",
        date_of_birth=date(2000, 5, 15),
        phone="555-0101",
        address="123 University Ave, College Town, ST 12345",
        emergency_contact_name="Robert Doe",
        emergency_contact_phone="555-0102",
        program="Computer Science",
        year_level="2",
        student_id="CS2023001"
    )
    create_profile(store, student1["id"], profile1_data)
    
    profile2_data = ProfileCreateRequest(
        first_name="Jane",
        last_name="Smith",
        date_of_birth=date(1999, 8, 22),
        phone="555-0201",
        address="456 Campus Dr, College Town, ST 12345",
        emergency_contact_name="Mary Smith",
        emergency_contact_phone="555-0202",
        program="Mathematics",
        year_level="3",
        student_id="MATH2022015"
    )
    create_profile(store, student2["id"], profile2_data)
    
    profile3_data = ProfileCreateRequest(
        first_name="Alice",
        last_name="Johnson",
        date_of_birth=date(2001, 2, 10),
        phone="555-0301",
        program="Physics",
        year_level="1",
        student_id="PHYS2023042"
    )
    create_profile(store, sso_user["id"], profile3_data)
    
    # Create courses
    today = date.today()
    
    course1_data = CourseCreateRequest(
        code="CS101",
        title="Introduction to Programming",
        description="Learn the fundamentals of programming using Python.",
        credits=3,
        level="beginner",
        category="Computer Science",
        instructor="Dr. Sarah Wilson",
        capacity=30,
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=120),
        semester="Fall 2024",
        prerequisites="None",
        is_active=True
    )
    course1 = create_course(store, course1_data)
    
    course2_data = CourseCreateRequest(
        code="MATH201",
        title="Calculus II",
        description="Continuation of differential and integral calculus.",
        credits=4,
        level="intermediate",
        category="Mathematics",
        instructor="Prof. Michael Chen",
        capacity=25,
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=120),
        semester="Fall 2024",
        prerequisites="MATH101 - Calculus I",
        is_active=True
    )
    course2 = create_course(store, course2_data)
    
    course3_data = CourseCreateRequest(
        code="PHYS301",
        title="Quantum Mechanics",
        description="Introduction to quantum mechanical principles and applications.",
        credits=4,
        level="advanced",
        category="Physics",
        instructor="Dr. Emily Rodriguez",
        capacity=20,
        start_date=today + timedelta(days=60),
        end_date=today + timedelta(days=150),
        semester="Spring 2025",
        prerequisites="PHYS201 - Modern Physics",
        is_active=True
    )
    course3 = create_course(store, course3_data)
    
    course4_data = CourseCreateRequest(
        code="CS202",
        title="Data Structures",
        description="Study of fundamental data structures and algorithms.",
        credits=3,
        level="intermediate",
        category="Computer Science",
        instructor="Dr. Robert Taylor",
        capacity=28,
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=120),
        semester="Fall 2024",
        prerequisites="CS101 - Introduction to Programming",
        is_active=True
    )
    course4 = create_course(store, course4_data)
    
    # Create enrollment requests
    req1_data = EnrollmentRequestCreateRequest(
        course_id=course1["id"],
        notes="I'm excited to learn programming!"
    )
    req1 = create_enrollment_request(store, student1["id"], req1_data)
    
    req2_data = EnrollmentRequestCreateRequest(
        course_id=course2["id"],
        notes="Need this course for my major requirements."
    )
    req2 = create_enrollment_request(store, student2["id"], req2_data)
    
    req3_data = EnrollmentRequestCreateRequest(
        course_id=course3["id"],
        notes="Looking forward to advanced physics topics."
    )
    req3 = create_enrollment_request(store, sso_user["id"], req3_data)
    
    # Approve some enrollment requests
    update_enrollment_request_status(store, req1["id"], "approved", "Welcome to the course!", admin_id)
    update_enrollment_request_status(store, req2["id"], "approved", "Prerequisites verified.", admin_id)