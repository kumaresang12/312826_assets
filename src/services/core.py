import uuid
import hashlib
import secrets
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    RegisterRequest, User, UpdateProfileRequest, UpdatePreferencesRequest,
    Course, CoursesResponse, Enrollment, CreateEnrollmentRequest,
    EnrollmentWithCourse, EnrollmentsResponse, DashboardData, DashboardStats,
    UpcomingDeadline, UserProfile, UserPreferences, LoginResponse
)

# Constants
USERS_COLLECTION = "users"
PROFILES_COLLECTION = "user_profiles"
PREFERENCES_COLLECTION = "user_preferences"
COURSES_COLLECTION = "courses"
ENROLLMENTS_COLLECTION = "enrollments"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return hashlib.sha256(password.encode()).hexdigest() == hashed

def _generate_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(32)

def _calculate_profile_complete(profile: dict) -> bool:
    """Check if profile has required fields filled."""
    required_fields = ['phone', 'date_of_birth', 'program', 'major']
    return all(profile.get(field) for field in required_fields)

# User functions
def register_user(store: dict[str, Any], data: RegisterRequest) -> dict:
    """Register new user with email verification."""
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user['email'].lower() == data.email.lower():
            raise ValueError("Email already registered")
    
    # Validate password strength
    if len(data.password) < 12:
        raise ValueError("Password must be at least 12 characters")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    verification_token = _generate_token()
    
    user = {
        "id": user_id,
        "email": data.email.lower(),
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "student_id": data.student_id,
        "email_verified": False,
        "email_verification_token": verification_token,
        "email_verification_expires": now + timedelta(hours=24),
        "profile_complete": False,
        "last_login": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    
    # Create default profile
    create_user_profile(store, user_id)
    
    # Create default preferences
    create_user_preferences(store, user_id)
    
    return {k: v for k, v in user.items() if k not in ['password_hash', 'email_verification_token', 'email_verification_expires', 'failed_login_attempts', 'locked_until']}

def verify_email(store: dict[str, Any], token: str) -> bool:
    """Verify email with token."""
    now = datetime.utcnow()
    
    for user in store[USERS_COLLECTION].values():
        if (user.get('email_verification_token') == token and 
            user.get('email_verification_expires') and 
            user['email_verification_expires'] > now):
            
            user['email_verified'] = True
            user['email_verification_token'] = None
            user['email_verification_expires'] = None
            user['updated_at'] = now
            return True
    
    return False

def login_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    """Authenticate user and return user + token."""
    now = datetime.utcnow()
    
    user = None
    for u in store[USERS_COLLECTION].values():
        if u['email'].lower() == email.lower():
            user = u
            break
    
    if not user:
        return None
    
    # Check if account is locked
    if user.get('locked_until') and user['locked_until'] > now:
        return None
    
    # Verify password
    if not _verify_password(password, user['password_hash']):
        # Increment failed attempts
        user['failed_login_attempts'] = user.get('failed_login_attempts', 0) + 1
        if user['failed_login_attempts'] >= 5:
            user['locked_until'] = now + timedelta(minutes=15)
        user['updated_at'] = now
        return None
    
    # Successful login
    user['failed_login_attempts'] = 0
    user['locked_until'] = None
    user['last_login'] = now
    user['updated_at'] = now
    
    # Generate JWT token (simplified)
    token = _generate_token()
    
    clean_user = {k: v for k, v in user.items() if k not in ['password_hash', 'email_verification_token', 'email_verification_expires', 'failed_login_attempts', 'locked_until']}
    
    return {
        "user": clean_user,
        "token": token
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    return {k: v for k, v in user.items() if k not in ['password_hash', 'email_verification_token', 'email_verification_expires', 'failed_login_attempts', 'locked_until']}

# Profile functions
def create_user_profile(store: dict[str, Any], user_id: str) -> dict:
    """Create default profile for user."""
    if user_id not in store[USERS_COLLECTION]:
        raise ValueError("User not found")
    
    profile_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    profile = {
        "id": profile_id,
        "user_id": user_id,
        "phone": None,
        "date_of_birth": None,
        "pronouns": None,
        "program": None,
        "major": None,
        "graduation_date": None,
        "enrollment_status": None,
        "profile_photo_url": None,
        "privacy_setting": "instructors_only",
        "bio": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[PROFILES_COLLECTION][profile_id] = profile
    return profile

def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user profile by user ID."""
    for profile in store[PROFILES_COLLECTION].values():
        if profile['user_id'] == user_id:
            return profile
    return None

def update_user_profile(store: dict[str, Any], user_id: str, data: UpdateProfileRequest) -> Optional[dict]:
    """Update user profile."""
    if user_id not in store[USERS_COLLECTION]:
        return None
    
    profile = get_user_profile(store, user_id)
    if not profile:
        profile = create_user_profile(store, user_id)
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        profile[field] = value
    
    profile['updated_at'] = datetime.utcnow()
    
    # Update user profile_complete status
    user = store[USERS_COLLECTION][user_id]
    user['profile_complete'] = _calculate_profile_complete(profile)
    user['updated_at'] = datetime.utcnow()
    
    return profile

# Preferences functions
def create_user_preferences(store: dict[str, Any], user_id: str) -> dict:
    """Create default preferences for user."""
    if user_id not in store[USERS_COLLECTION]:
        raise ValueError("User not found")
    
    prefs_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    preferences = {
        "id": prefs_id,
        "user_id": user_id,
        "email_notifications": True,
        "sms_notifications": False,
        "push_notifications": True,
        "language": "en",
        "timezone": "America/New_York",
        "theme": "light",
        "accessibility_large_text": False,
        "accessibility_high_contrast": False,
        "two_factor_enabled": False,
        "created_at": now,
        "updated_at": now
    }
    
    store[PREFERENCES_COLLECTION][prefs_id] = preferences
    return preferences

def get_user_preferences(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user preferences by user ID."""
    if user_id not in store[USERS_COLLECTION]:
        return None
    
    for prefs in store[PREFERENCES_COLLECTION].values():
        if prefs['user_id'] == user_id:
            return prefs
    
    # Create default preferences if none exist
    return create_user_preferences(store, user_id)

def update_user_preferences(store: dict[str, Any], user_id: str, data: UpdatePreferencesRequest) -> Optional[dict]:
    """Update user preferences."""
    if user_id not in store[USERS_COLLECTION]:
        return None
    
    preferences = get_user_preferences(store, user_id)
    if not preferences:
        preferences = create_user_preferences(store, user_id)
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        preferences[field] = value
    
    preferences['updated_at'] = datetime.utcnow()
    return preferences

# Course functions
def get_courses(store: dict[str, Any], department: Optional[str] = None, 
                semester: Optional[str] = None, search: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated courses."""
    courses = list(store[COURSES_COLLECTION].values())
    
    # Filter by department
    if department:
        courses = [c for c in courses if c.get('department', '').lower() == department.lower()]
    
    # Filter by semester
    if semester:
        courses = [c for c in courses if c.get('semester') == semester]
    
    # Search in title and course_code
    if search:
        search_lower = search.lower()
        courses = [c for c in courses if 
                  search_lower in c.get('title', '').lower() or 
                  search_lower in c.get('course_code', '').lower()]
    
    # Sort by title
    courses.sort(key=lambda c: c.get('title', ''))
    
    # Paginate
    total = len(courses)
    start = (page - 1) * page_size
    paginated = courses[start:start + page_size]
    
    return {
        "courses": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    """Get course by ID."""
    return store[COURSES_COLLECTION].get(course_id)

# Enrollment functions
def get_user_enrollments(store: dict[str, Any], user_id: str, status: Optional[str] = None) -> dict:
    """Get user enrollments with course details."""
    enrollments = []
    
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment['user_id'] == user_id:
            if status and enrollment.get('status') != status:
                continue
            
            # Get course details
            course = store[COURSES_COLLECTION].get(enrollment['course_id'])
            if course:
                enrollment_with_course = {**enrollment, "course": course}
                enrollments.append(enrollment_with_course)
    
    # Sort by enrolled_at descending
    enrollments.sort(key=lambda e: e.get('enrolled_at', datetime.min), reverse=True)
    
    return {"enrollments": enrollments}

def create_enrollment(store: dict[str, Any], user_id: str, course_id: str) -> Optional[dict]:
    """Create new enrollment."""
    # Validate user exists
    if user_id not in store[USERS_COLLECTION]:
        return None
    
    # Validate course exists
    course = store[COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    # Check for duplicate enrollment
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if (enrollment['user_id'] == user_id and 
            enrollment['course_id'] == course_id and 
            enrollment['status'] in ['enrolled', 'waitlisted']):
            return None
    
    # Check capacity
    if course.get('current_enrollment', 0) >= course.get('max_enrollment', 0):
        return None
    
    enrollment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    enrollment = {
        "id": enrollment_id,
        "user_id": user_id,
        "course_id": course_id,
        "status": "enrolled",
        "grade": None,
        "enrolled_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    
    # Update course enrollment count
    course['current_enrollment'] = course.get('current_enrollment', 0) + 1
    course['updated_at'] = now
    
    return enrollment

def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    """Delete enrollment (drop course)."""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return False
    
    # Update course enrollment count if currently enrolled
    if enrollment['status'] == 'enrolled':
        course = store[COURSES_COLLECTION].get(enrollment['course_id'])
        if course and course.get('current_enrollment', 0) > 0:
            course['current_enrollment'] -= 1
            course['updated_at'] = datetime.utcnow()
    
    # Set status to dropped instead of deleting
    enrollment['status'] = 'dropped'
    enrollment['updated_at'] = datetime.utcnow()
    
    return True

def get_dashboard_data(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get dashboard data for user."""
    user = get_user(store, user_id)
    if not user:
        return None
    
    # Get user enrollments
    user_enrollments = []
    total_credits = 0
    active_count = 0
    completed_count = 0
    
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment['user_id'] == user_id:
            course = store[COURSES_COLLECTION].get(enrollment['course_id'])
            if course:
                enrollment_with_course = {**enrollment, "course": course}
                user_enrollments.append(enrollment_with_course)
                
                if enrollment['status'] == 'enrolled':
                    active_count += 1
                elif enrollment['status'] == 'completed':
                    completed_count += 1
                    total_credits += course.get('credits', 0)
    
    # Sort enrollments by enrolled_at descending and take recent 5
    user_enrollments.sort(key=lambda e: e.get('enrolled_at', datetime.min), reverse=True)
    recent_enrollments = user_enrollments[:5]
    
    # Generate sample upcoming deadlines
    upcoming_deadlines = []
    now = datetime.utcnow()
    
    for i, enrollment in enumerate(user_enrollments[:3]):
        if enrollment['status'] == 'enrolled':
            deadline = {
                "id": str(uuid.uuid4()),
                "title": f"Assignment {i+1}",
                "due_date": now + timedelta(days=(i+1)*7),
                "course_title": enrollment['course']['title']
            }
            upcoming_deadlines.append(deadline)
    
    stats = {
        "total_courses": len(user_enrollments),
        "active_enrollments": active_count,
        "completed_courses": completed_count,
        "total_credits": total_credits
    }
    
    return {
        "user": user,
        "stats": stats,
        "recent_enrollments": recent_enrollments,
        "upcoming_deadlines": upcoming_deadlines
    }

def seed_data() -> None:
    """Populate the store with sample data."""
    store = get_store()
    
    # Check if already seeded
    if store[USERS_COLLECTION]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create sample users
    users_data = [
        {
            "email": "john.doe@university.edu",
            "password": "SecurePassword123!",
            "first_name": "John",
            "last_name": "Doe",
            "student_id": "STU001"
        },
        {
            "email": "jane.smith@university.edu", 
            "password": "MySecretPass456@",
            "first_name": "Jane",
            "last_name": "Smith",
            "student_id": "STU002"
        },
        {
            "email": "mike.johnson@university.edu",
            "password": "StrongPassword789#",
            "first_name": "Mike", 
            "last_name": "Johnson",
            "student_id": "STU003"
        }
    ]
    
    user_ids = []
    for user_data in users_data:
        user_id = str(uuid.uuid4())
        user_ids.append(user_id)
        
        user = {
            "id": user_id,
            "email": user_data["email"],
            "password_hash": _hash_password(user_data["password"]),
            "first_name": user_data["first_name"],
            "last_name": user_data["last_name"],
            "student_id": user_data["student_id"],
            "email_verified": True,
            "email_verification_token": None,
            "email_verification_expires": None,
            "profile_complete": True,
            "last_login": now - timedelta(days=1),
            "failed_login_attempts": 0,
            "locked_until": None,
            "created_at": now - timedelta(days=30),
            "updated_at": now
        }
        store[USERS_COLLECTION][user_id] = user
        
        # Create profiles
        profile_id = str(uuid.uuid4())
        profile = {
            "id": profile_id,
            "user_id": user_id,
            "phone": f"555-010{len(store[PROFILES_COLLECTION]) + 1}",
            "date_of_birth": today.replace(year=today.year - 20 - len(store[PROFILES_COLLECTION])),
            "pronouns": ["he/him", "she/her", "they/them"][len(store[PROFILES_COLLECTION]) % 3],
            "program": "Bachelor of Science",
            "major": ["Computer Science", "Mathematics", "Engineering"][len(store[PROFILES_COLLECTION]) % 3],
            "graduation_date": today.replace(year=today.year + 2),
            "enrollment_status": "full_time",
            "profile_photo_url": None,
            "privacy_setting": "instructors_only",
            "bio": f"Student studying {['Computer Science', 'Mathematics', 'Engineering'][len(store[PROFILES_COLLECTION]) % 3]}",
            "created_at": now - timedelta(days=30),
            "updated_at": now
        }
        store[PROFILES_COLLECTION][profile_id] = profile
        
        # Create preferences
        prefs_id = str(uuid.uuid4())
        preferences = {
            "id": prefs_id,
            "user_id": user_id,
            "email_notifications": True,
            "sms_notifications": False,
            "push_notifications": True,
            "language": "en",
            "timezone": "America/New_York",
            "theme": ["light", "dark", "auto"][len(store[PREFERENCES_COLLECTION]) % 3],
            "accessibility_large_text": False,
            "accessibility_high_contrast": False,
            "two_factor_enabled": False,
            "created_at": now - timedelta(days=30),
            "updated_at": now
        }
        store[PREFERENCES_COLLECTION][prefs_id] = preferences
    
    # Create sample courses
    courses_data = [
        {
            "course_code": "CS101",
            "title": "Introduction to Computer Science",
            "description": "Fundamental concepts in computer science and programming",
            "department": "Computer Science",
            "credits": 4,
            "semester": "fall",
            "year": 2024,
            "instructor_name": "Dr. Sarah Wilson",
            "max_enrollment": 30,
            "schedule": "MWF 9:00-10:00 AM",
            "location": "Science Building Room 101",
            "prerequisites": None
        },
        {
            "course_code": "MATH201", 
            "title": "Calculus II",
            "description": "Advanced calculus including integration techniques and series",
            "department": "Mathematics",
            "credits": 4,
            "semester": "spring", 
            "year": 2024,
            "instructor_name": "Prof. Michael Chen",
            "max_enrollment": 25,
            "schedule": "TTH 11:00-12:30 PM",
            "location": "Math Building Room 205",
            "prerequisites": "MATH101 - Calculus I"
        },
        {
            "course_code": "ENG101",
            "title": "Technical Writing",
            "description": "Writing skills for technical and professional communication",
            "department": "English",
            "credits": 3,
            "semester": "fall",
            "year": 2024,
            "instructor_name": "Dr. Lisa Rodriguez",
            "max_enrollment": 20,
            "schedule": "MW 2:00-3:30 PM", 
            "location": "Liberal Arts Building Room 301",
            "prerequisites": None
        },
        {
            "course_code": "PHY201",
            "title": "Physics for Engineers",
            "description": "Classical mechanics and thermodynamics for engineering students",
            "department": "Physics",
            "credits": 4,
            "semester": "spring",
            "year": 2024,
            "instructor_name": "Dr. Robert Kim",
            "max_enrollment": 35,
            "schedule": "MWF 1:00-2:00 PM",
            "location": "Science Building Room 210",
            "prerequisites": "MATH101 - Calculus I"
        },
        {
            "course_code": "HIST150",
            "title": "World History",
            "description": "Survey of world civilizations from ancient times to present",
            "department": "History", 
            "credits": 3,
            "semester": "summer",
            "year": 2024,
            "instructor_name": "Prof. Amanda Davis",
            "max_enrollment": 15,
            "schedule": "MTWTH 10:00-11:30 AM",
            "location": "Liberal Arts Building Room 150",
            "prerequisites": None
        }
    ]
    
    course_ids = []
    for course_data in courses_data:
        course_id = str(uuid.uuid4())
        course_ids.append(course_id)
        
        course = {
            "id": course_id,
            "current_enrollment": 0,
            "created_at": now - timedelta(days=60),
            "updated_at": now,
            **course_data
        }
        store[COURSES_COLLECTION][course_id] = course
    
    # Create sample enrollments
    enrollments_data = [
        {"user_idx": 0, "course_idx": 0, "status": "enrolled"},
        {"user_idx": 0, "course_idx": 1, "status": "enrolled"},
        {"user_idx": 0, "course_idx": 2, "status": "completed", "grade": "A"},
        {"user_idx": 1, "course_idx": 0, "status": "enrolled"},
        {"user_idx": 1, "course_idx": 3, "status": "enrolled"},
        {"user_idx": 1, "course_idx": 4, "status": "waitlisted"},
        {"user_idx": 2, "course_idx": 1, "status": "enrolled"},
        {"user_idx": 2, "course_idx": 2, "status": "enrolled"}
    ]
    
    for enrollment_data in enrollments_data:
        enrollment_id = str(uuid.uuid4())
        user_id = user_ids[enrollment_data["user_idx"]]
        course_id = course_ids[enrollment_data["course_idx"]]
        
        enrollment_date = now - timedelta(days=14)
        completed_date = None
        if enrollment_data["status"] == "completed":
            completed_date = now - timedelta(days=7)
        
        enrollment = {
            "id": enrollment_id,
            "user_id": user_id,
            "course_id": course_id,
            "status": enrollment_data["status"],
            "grade": enrollment_data.get("grade"),
            "enrolled_at": enrollment_date,
            "completed_at": completed_date,
            "created_at": enrollment_date,
            "updated_at": now
        }
        store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
        
        # Update course enrollment count for enrolled students
        if enrollment_data["status"] == "enrolled":
            course = store[COURSES_COLLECTION][course_id]
            course["current_enrollment"] += 1