import uuid
import secrets
from datetime import datetime, timedelta, date
from typing import Any, Optional, Dict, List
from passlib.context import CryptContext
from fastapi import HTTPException
from src.database import get_store
from src.schemas import UserUpdateRequest

# Password hashing
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

# Collections
USERS_COLLECTION = "users"
SOCIAL_LOGINS_COLLECTION = "social_logins"
CREDENTIALS_COLLECTION = "credentials"
VERIFICATION_TOKENS_COLLECTION = "verification_tokens"
ONBOARDING_PROGRESS_COLLECTION = "onboarding_progress"
COURSES_COLLECTION = "courses"
ENROLLMENTS_COLLECTION = "enrollments"

def register_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Register new user with email/password"""
    # Check if email already exists
    for user in store[USERS_COLLECTION].values():
        if user["email"].lower() == email.lower():
            raise HTTPException(status_code=422, detail="Email already registered")
    
    # Validate password complexity
    if len(password) < 12:
        raise HTTPException(status_code=422, detail="Password must be at least 12 characters")
    
    # Create user
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": email,
        "first_name": None,
        "last_name": None,
        "date_of_birth": None,
        "account_state": "registered",
        "profile_picture_url": None,
        "bio": None,
        "linkedin_url": None,
        "github_url": None,
        "portfolio_url": None,
        "institution": None,
        "program": None,
        "graduation_year": None,
        "learning_goals": None,
        "learning_pace": None,
        "language": None,
        "timezone": None,
        "created_at": now,
        "updated_at": now
    }
    store[USERS_COLLECTION][user_id] = user
    
    # Create credential
    credential_id = str(uuid.uuid4())
    credential = {
        "id": credential_id,
        "user_id": user_id,
        "password_hash": pwd_context.hash(password),
        "created_at": now,
        "updated_at": now
    }
    store[CREDENTIALS_COLLECTION][credential_id] = credential
    
    # Create verification token
    token_id = str(uuid.uuid4())
    verification_token = {
        "id": token_id,
        "user_id": user_id,
        "token": str(uuid.uuid4()),
        "token_type": "email_verification",
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now
    }
    store[VERIFICATION_TOKENS_COLLECTION][token_id] = verification_token
    
    return user

def oauth_authorize(store: dict[str, Any], provider: str) -> str:
    """Generate OAuth authorization URL"""
    state = secrets.token_urlsafe(32)
    # In real implementation, this would redirect to actual OAuth provider
    return f"https://{provider}.com/oauth/authorize?client_id=demo&response_type=code&state={state}&redirect_uri=http://localhost:8000/api/v1/auth/oauth/{provider}/callback"

def oauth_callback(store: dict[str, Any], provider: str, code: str, state: Optional[str]) -> dict:
    """Handle OAuth callback"""
    # Simulate OAuth token exchange and user info retrieval
    provider_user_id = f"{provider}_user_{secrets.token_hex(8)}"
    email = f"user@{provider}example.com"
    
    # Check if social login already exists
    existing_social_login = None
    for social_login in store[SOCIAL_LOGINS_COLLECTION].values():
        if social_login["provider"] == provider and social_login["provider_user_id"] == provider_user_id:
            existing_social_login = social_login
            break
    
    if existing_social_login:
        # Return existing user
        user = store[USERS_COLLECTION][existing_social_login["user_id"]]
    else:
        # Create new user and social login
        user_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        user = {
            "id": user_id,
            "email": email,
            "first_name": None,
            "last_name": None,
            "date_of_birth": None,
            "account_state": "verified",
            "profile_picture_url": None,
            "bio": None,
            "linkedin_url": None,
            "github_url": None,
            "portfolio_url": None,
            "institution": None,
            "program": None,
            "graduation_year": None,
            "learning_goals": None,
            "learning_pace": None,
            "language": None,
            "timezone": None,
            "created_at": now,
            "updated_at": now
        }
        store[USERS_COLLECTION][user_id] = user
        
        # Create social login
        social_login_id = str(uuid.uuid4())
        social_login = {
            "id": social_login_id,
            "user_id": user_id,
            "provider": provider,
            "provider_user_id": provider_user_id,
            "encrypted_tokens": f"encrypted_{secrets.token_hex(32)}",
            "created_at": now,
            "updated_at": now
        }
        store[SOCIAL_LOGINS_COLLECTION][social_login_id] = social_login
    
    # Generate JWT tokens (simulated)
    access_token = f"access_{secrets.token_urlsafe(32)}"
    refresh_token = f"refresh_{secrets.token_urlsafe(32)}"
    
    return {
        "user": user,
        "access_token": access_token,
        "refresh_token": refresh_token,
        "expires_in": 3600
    }

def verify_email(store: dict[str, Any], token: str) -> dict:
    """Verify email address with token"""
    verification_token = None
    for vt in store[VERIFICATION_TOKENS_COLLECTION].values():
        if vt["token"] == token and vt["token_type"] == "email_verification":
            verification_token = vt
            break
    
    if not verification_token:
        raise HTTPException(status_code=404, detail="Invalid verification token")
    
    if verification_token["used_at"]:
        raise HTTPException(status_code=400, detail="Token already used")
    
    if datetime.utcnow() > verification_token["expires_at"]:
        raise HTTPException(status_code=400, detail="Token expired")
    
    # Mark token as used
    verification_token["used_at"] = datetime.utcnow()
    
    # Update user account state
    user = store[USERS_COLLECTION][verification_token["user_id"]]
    user["account_state"] = "verified"
    user["updated_at"] = datetime.utcnow()
    
    return user

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID"""
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    """Update user profile"""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Validate date of birth (COPPA compliance)
    if data.date_of_birth:
        today = date.today()
        age = today.year - data.date_of_birth.year - ((today.month, today.day) < (data.date_of_birth.month, data.date_of_birth.day))
        if age < 13:
            raise HTTPException(status_code=422, detail="User must be at least 13 years old")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "date_of_birth" and value:
            user[field] = value.isoformat()
        else:
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return user

def get_onboarding_progress(store: dict[str, Any], user_id: str) -> dict:
    """Get onboarding progress for user"""
    # Check if user exists
    if user_id not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Find existing progress
    for progress in store[ONBOARDING_PROGRESS_COLLECTION].values():
        if progress["user_id"] == user_id:
            return progress
    
    # Create default progress
    progress_id = str(uuid.uuid4())
    now = datetime.utcnow()
    progress = {
        "id": progress_id,
        "user_id": user_id,
        "current_stage": 1,
        "completed_stages": [],
        "stage_data": {},
        "is_complete": False,
        "created_at": now,
        "updated_at": now
    }
    store[ONBOARDING_PROGRESS_COLLECTION][progress_id] = progress
    return progress

def complete_onboarding_stage(store: dict[str, Any], user_id: str, stage_number: int, stage_data: dict) -> dict:
    """Complete an onboarding stage"""
    progress = get_onboarding_progress(store, user_id)
    
    # Check if stage can be completed (sequential requirement)
    if stage_number > 1 and (stage_number - 1) not in progress["completed_stages"]:
        raise HTTPException(status_code=400, detail="Stages must be completed sequentially")
    
    # Update progress
    if stage_number not in progress["completed_stages"]:
        progress["completed_stages"].append(stage_number)
        progress["completed_stages"].sort()
    
    progress["stage_data"][str(stage_number)] = stage_data
    progress["current_stage"] = max(progress["completed_stages"]) + 1 if len(progress["completed_stages"]) < 7 else 7
    progress["updated_at"] = datetime.utcnow()
    
    return progress

def complete_onboarding(store: dict[str, Any], user_id: str) -> dict:
    """Mark onboarding as complete"""
    progress = get_onboarding_progress(store, user_id)
    
    # Check if all stages are completed
    if len(progress["completed_stages"]) < 7:
        raise HTTPException(status_code=400, detail="All stages must be completed before finishing onboarding")
    
    # Mark onboarding as complete
    progress["is_complete"] = True
    progress["updated_at"] = datetime.utcnow()
    
    # Update user account state
    user = store[USERS_COLLECTION][user_id]
    user["account_state"] = "active"
    user["updated_at"] = datetime.utcnow()
    
    return user

def get_courses(store: dict[str, Any], search: Optional[str] = None, category: Optional[str] = None, 
                level: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get courses with filtering and pagination"""
    courses = list(store[COURSES_COLLECTION].values())
    
    # Filter by search
    if search:
        search_lower = search.lower()
        courses = [c for c in courses if search_lower in c.get("title", "").lower() or 
                  search_lower in c.get("description", "").lower()]
    
    # Filter by category
    if category:
        courses = [c for c in courses if c.get("category") == category]
    
    # Filter by level
    if level:
        courses = [c for c in courses if c.get("level") == level]
    
    # Sort by created_at desc
    courses.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    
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
    """Get course by ID"""
    return store[COURSES_COLLECTION].get(course_id)

def get_enrollments(store: dict[str, Any], user_id: str, status: Optional[str] = None,
                   page: int = 1, page_size: int = 20) -> dict:
    """Get user enrollments with course data"""
    enrollments = [e for e in store[ENROLLMENTS_COLLECTION].values() if e["user_id"] == user_id]
    
    # Filter by status
    if status:
        enrollments = [e for e in enrollments if e.get("status") == status]
    
    # Sort by enrolled_at desc
    enrollments.sort(key=lambda e: e.get("enrolled_at") or datetime.min, reverse=True)
    
    # Add course data
    for enrollment in enrollments:
        course = store[COURSES_COLLECTION].get(enrollment["course_id"])
        enrollment["course"] = course
    
    # Paginate
    total = len(enrollments)
    start = (page - 1) * page_size
    paginated = enrollments[start:start + page_size]
    
    return {
        "enrollments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def create_enrollment(store: dict[str, Any], user_id: str, course_id: str) -> dict:
    """Create enrollment"""
    # Verify course exists
    course = store[COURSES_COLLECTION].get(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check if course is active
    if not course.get("is_active", True):
        raise HTTPException(status_code=400, detail="Course is not active")
    
    # Check for duplicate enrollment
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["user_id"] == user_id and enrollment["course_id"] == course_id:
            raise HTTPException(status_code=422, detail="Already enrolled in this course")
    
    # Create enrollment
    enrollment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    enrollment = {
        "id": enrollment_id,
        "user_id": user_id,
        "course_id": course_id,
        "status": "active",
        "progress_percentage": 0,
        "enrolled_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    
    # Increment course enrollment count
    course["enrollment_count"] = course.get("enrollment_count", 0) + 1
    course["updated_at"] = now
    
    # Add course data for response
    enrollment["course"] = course
    
    return enrollment

def update_enrollment(store: dict[str, Any], enrollment_id: str, status: str) -> Optional[dict]:
    """Update enrollment status"""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return None
    
    enrollment["status"] = status
    enrollment["updated_at"] = datetime.utcnow()
    
    # Set completed_at if status is completed
    if status == "completed" and not enrollment.get("completed_at"):
        enrollment["completed_at"] = datetime.utcnow()
        enrollment["progress_percentage"] = 100
    
    # Add course data for response
    course = store[COURSES_COLLECTION].get(enrollment["course_id"])
    enrollment["course"] = course
    
    return enrollment

def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    """Delete enrollment"""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return False
    
    # Decrement course enrollment count
    course = store[COURSES_COLLECTION].get(enrollment["course_id"])
    if course:
        course["enrollment_count"] = max(0, course.get("enrollment_count", 1) - 1)
        course["updated_at"] = datetime.utcnow()
    
    del store[ENROLLMENTS_COLLECTION][enrollment_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        now = datetime.utcnow()
        
        users_data = [
            {
                "email": "john.doe@example.com",
                "first_name": "John",
                "last_name": "Doe",
                "account_state": "active",
                "institution": "MIT",
                "program": "Computer Science",
                "graduation_year": 2024,
                "learning_pace": "moderate"
            },
            {
                "email": "jane.smith@example.com", 
                "first_name": "Jane",
                "last_name": "Smith",
                "account_state": "verified",
                "institution": "Stanford",
                "program": "Data Science",
                "graduation_year": 2025,
                "learning_pace": "fast"
            },
            {
                "email": "mike.wilson@example.com",
                "first_name": "Mike",
                "last_name": "Wilson",
                "account_state": "onboarding",
                "learning_pace": "slow"
            }
        ]
        
        for user_data in users_data:
            user_id = str(uuid.uuid4())
            user = {
                "id": user_id,
                "date_of_birth": None,
                "profile_picture_url": None,
                "bio": None,
                "linkedin_url": None,
                "github_url": None,
                "portfolio_url": None,
                "learning_goals": None,
                "language": None,
                "timezone": None,
                "created_at": now,
                "updated_at": now,
                **user_data
            }
            store[USERS_COLLECTION][user_id] = user
    
    # Seed courses
    if not store[COURSES_COLLECTION]:
        courses_data = [
            {
                "title": "Introduction to Python Programming",
                "description": "Learn the fundamentals of Python programming from scratch",
                "category": "programming",
                "level": "beginner",
                "duration_weeks": 8,
                "instructor_name": "Dr. Sarah Johnson",
                "rating": 4.8
            },
            {
                "title": "Advanced JavaScript and React",
                "description": "Master modern JavaScript and React development",
                "category": "programming", 
                "level": "advanced",
                "duration_weeks": 12,
                "instructor_name": "Alex Thompson",
                "rating": 4.7
            },
            {
                "title": "UI/UX Design Principles",
                "description": "Learn the core principles of user interface and experience design",
                "category": "design",
                "level": "intermediate",
                "duration_weeks": 6,
                "instructor_name": "Maria Garcia",
                "rating": 4.9
            },
            {
                "title": "Business Strategy Fundamentals",
                "description": "Understanding strategic planning and business analysis",
                "category": "business",
                "level": "beginner",
                "duration_weeks": 10,
                "instructor_name": "Prof. David Chen",
                "rating": 4.6
            },
            {
                "title": "Data Science with Python",
                "description": "Comprehensive data analysis and machine learning course",
                "category": "programming",
                "level": "intermediate",
                "duration_weeks": 16,
                "instructor_name": "Dr. Emily Rodriguez",
                "rating": 4.8
            }
        ]
        
        for course_data in courses_data:
            course_id = str(uuid.uuid4())
            course = {
                "id": course_id,
                "enrollment_count": 0,
                "is_active": True,
                "created_at": now,
                "updated_at": now,
                **course_data
            }
            store[COURSES_COLLECTION][course_id] = course