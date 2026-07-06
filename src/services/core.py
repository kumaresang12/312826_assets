import uuid
import secrets
import hashlib
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional, List, Dict
from fastapi import HTTPException
from src.schemas import (
    StudentRegistrationRequest, StudentUpdateRequest,
    CourseCreateRequest, CourseUpdateRequest
)
from src.database import get_store

_STUDENTS_COLLECTION = "students"
_COURSES_COLLECTION = "courses"
_ENROLLMENTS_COLLECTION = "enrollments"

def _hash_password(password: str) -> str:
    """Simple password hashing (in production use bcrypt)"""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return hashlib.sha256(password.encode()).hexdigest() == hashed

def _validate_password_strength(password: str) -> bool:
    """Validate password contains: min 8 chars, uppercase, lowercase, number, special char"""
    if len(password) < 8:
        return False
    if not re.search(r'[A-Z]', password):
        return False
    if not re.search(r'[a-z]', password):
        return False
    if not re.search(r'\d', password):
        return False
    if not re.search(r'[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>?]', password):
        return False
    return True

def _validate_age(date_of_birth: date) -> bool:
    """Check if person is at least 16 years old"""
    today = date.today()
    age = today.year - date_of_birth.year - ((today.month, today.day) < (date_of_birth.month, date_of_birth.day))
    return age >= 16

def _compute_course_status(start_date: date, end_date: Optional[date] = None) -> str:
    """Compute course status based on dates"""
    today = date.today()
    if start_date > today:
        return "upcoming"
    elif end_date and end_date < today:
        return "archived"
    else:
        return "active"

def _get_course_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    """Count enrolled students for a course"""
    enrollments = store[_ENROLLMENTS_COLLECTION].values()
    return len([e for e in enrollments if e["course_id"] == course_id and e["status"] == "enrolled"])

def _generate_tokens(student_id: str) -> dict:
    """Generate access and refresh tokens"""
    access_token = secrets.token_urlsafe(32)
    refresh_token = secrets.token_urlsafe(32)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "expires_in": 900,  # 15 minutes
        "student_id": student_id
    }

def register_student(store: dict[str, Any], data: StudentRegistrationRequest) -> dict:
    """Register a new student with validation and enrollment"""
    # Validate password strength
    if not _validate_password_strength(data.password):
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters including uppercase, lowercase, number and special character"
        )
    
    # Validate age
    if not _validate_age(data.date_of_birth):
        raise HTTPException(status_code=400, detail="Student must be at least 16 years old")
    
    # Check if terms are accepted
    if not data.terms_accepted:
        raise HTTPException(status_code=400, detail="Terms and conditions must be accepted")
    
    # Check email uniqueness
    for student in store[_STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    # Verify course exists
    if data.course_id not in store[_COURSES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check course capacity
    course = store[_COURSES_COLLECTION][data.course_id]
    enrolled_count = _get_course_enrolled_count(store, data.course_id)
    if enrolled_count >= course["max_students"]:
        raise HTTPException(status_code=400, detail="Course is full")
    
    # Create student record
    student_id = str(uuid.uuid4())
    verification_token = secrets.token_urlsafe(32)
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "date_of_birth": data.date_of_birth,
        "phone": data.phone,
        "email_verified": False,
        "email_verification_token": verification_token,
        "created_at": now,
        "updated_at": now
    }
    
    store[_STUDENTS_COLLECTION][student_id] = student
    
    # Create enrollment
    enrollment_id = str(uuid.uuid4())
    enrollment = {
        "id": enrollment_id,
        "student_id": student_id,
        "course_id": data.course_id,
        "status": "enrolled",
        "enrolled_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[_ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    
    # Return student response with enrolled course
    return get_student(store, student_id)

def verify_student_email(store: dict[str, Any], token: str) -> None:
    """Verify student email with token"""
    for student in store[_STUDENTS_COLLECTION].values():
        if student.get("email_verification_token") == token:
            student["email_verified"] = True
            student["email_verification_token"] = None
            student["updated_at"] = datetime.utcnow()
            return
    
    raise HTTPException(status_code=404, detail="Invalid verification token")

def authenticate_student(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate student and return tokens"""
    for student in store[_STUDENTS_COLLECTION].values():
        if student["email"] == email:
            if _verify_password(password, student["password_hash"]):
                tokens = _generate_tokens(student["id"])
                student_response = get_student(store, student["id"])
                return {
                    **tokens,
                    "student": student_response
                }
            break
    
    raise HTTPException(status_code=422, detail="Invalid credentials")

def refresh_auth_token(store: dict[str, Any], refresh_token: str) -> dict:
    """Refresh access token"""
    # In a real implementation, you'd validate the refresh token
    # For this demo, we'll just generate new tokens
    for student in store[_STUDENTS_COLLECTION].values():
        tokens = _generate_tokens(student["id"])
        student_response = get_student(store, student["id"])
        return {
            **tokens,
            "student": student_response
        }
    
    raise HTTPException(status_code=400, detail="Invalid refresh token")

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student with enrolled course"""
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Find enrolled course
    enrolled_course = None
    for enrollment in store[_ENROLLMENTS_COLLECTION].values():
        if enrollment["student_id"] == student_id and enrollment["status"] == "enrolled":
            course = store[_COURSES_COLLECTION].get(enrollment["course_id"])
            if course:
                enrolled_course = {
                    **course,
                    "enrolled_count": _get_course_enrolled_count(store, course["id"]),
                    "status": _compute_course_status(course["start_date"], course.get("end_date"))
                }
            break
    
    return {
        "id": student["id"],
        "first_name": student["first_name"],
        "last_name": student["last_name"],
        "email": student["email"],
        "date_of_birth": student["date_of_birth"],
        "phone": student["phone"],
        "email_verified": student["email_verified"],
        "enrolled_course": enrolled_course,
        "created_at": student["created_at"],
        "updated_at": student["updated_at"]
    }

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    """Update student profile"""
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Validate age if date_of_birth is being updated
    if data.date_of_birth and not _validate_age(data.date_of_birth):
        raise HTTPException(status_code=400, detail="Student must be at least 16 years old")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    
    return get_student(store, student_id)

def get_courses(store: dict[str, Any], category: List[str] = None, level: List[str] = None, status: List[str] = None) -> List[dict]:
    """Get filtered list of courses"""
    courses = []
    
    for course in store[_COURSES_COLLECTION].values():
        # Compute dynamic fields
        course_data = {
            **course,
            "enrolled_count": _get_course_enrolled_count(store, course["id"]),
            "status": _compute_course_status(course["start_date"], course.get("end_date"))
        }
        
        # Apply filters
        if category and course_data["category"] not in category:
            continue
        if level and course_data["level"] not in level:
            continue
        if status and course_data["status"] not in status:
            continue
        
        courses.append(course_data)
    
    return courses

def create_course(store: dict[str, Any], data: CourseCreateRequest) -> dict:
    """Create a new course"""
    # Validate end_date if provided
    if data.end_date and data.end_date < data.start_date:
        raise HTTPException(status_code=422, detail="End date must be after start date")
    
    course_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    course = {
        "id": course_id,
        "title": data.title,
        "description": data.description,
        "category": data.category,
        "level": data.level,
        "duration_weeks": data.duration_weeks,
        "max_students": data.max_students,
        "price": data.price,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "created_at": now,
        "updated_at": now
    }
    
    store[_COURSES_COLLECTION][course_id] = course
    
    return {
        **course,
        "enrolled_count": 0,
        "status": _compute_course_status(course["start_date"], course.get("end_date"))
    }

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    """Get course with enrolled count"""
    course = store[_COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    return {
        **course,
        "enrolled_count": _get_course_enrolled_count(store, course_id),
        "status": _compute_course_status(course["start_date"], course.get("end_date"))
    }

def update_course(store: dict[str, Any], course_id: str, data: CourseUpdateRequest) -> Optional[dict]:
    """Update course"""
    course = store[_COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    # Check max_students constraint
    if data.max_students is not None:
        current_enrolled = _get_course_enrolled_count(store, course_id)
        if data.max_students < current_enrolled:
            raise HTTPException(
                status_code=422,
                detail=f"Cannot reduce max_students below current enrollment count ({current_enrolled})"
            )
    
    # Validate dates
    start_date = data.start_date or course["start_date"]
    end_date = data.end_date if data.end_date is not None else course.get("end_date")
    if end_date and end_date < start_date:
        raise HTTPException(status_code=422, detail="End date must be after start date")
    
    # Update fields (excluding status which is computed)
    update_data = data.model_dump(exclude_unset=True, exclude={"status"})
    for field, value in update_data.items():
        if value is not None:
            course[field] = value
    
    course["updated_at"] = datetime.utcnow()
    
    return get_course(store, course_id)

def delete_course(store: dict[str, Any], course_id: str) -> bool:
    """Delete course if no active enrollments"""
    if course_id not in store[_COURSES_COLLECTION]:
        return False
    
    # Check for active enrollments
    active_enrollments = [
        e for e in store[_ENROLLMENTS_COLLECTION].values()
        if e["course_id"] == course_id and e["status"] == "enrolled"
    ]
    
    if active_enrollments:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete course with active enrollments"
        )
    
    del store[_COURSES_COLLECTION][course_id]
    return True

def get_enrollments(store: dict[str, Any], student_id: str = None, course_id: str = None, status: List[str] = None) -> List[dict]:
    """Get filtered enrollments with student and course data"""
    enrollments = []
    
    for enrollment in store[_ENROLLMENTS_COLLECTION].values():
        # Apply filters
        if student_id and enrollment["student_id"] != student_id:
            continue
        if course_id and enrollment["course_id"] != course_id:
            continue
        if status and enrollment["status"] not in status:
            continue
        
        # Get student and course data
        student_data = get_student(store, enrollment["student_id"])
        course_data = get_course(store, enrollment["course_id"])
        
        if student_data and course_data:
            enrollments.append({
                "id": enrollment["id"],
                "student": student_data,
                "course": course_data,
                "status": enrollment["status"],
                "enrolled_at": enrollment["enrolled_at"],
                "completed_at": enrollment["completed_at"],
                "created_at": enrollment["created_at"],
                "updated_at": enrollment["updated_at"]
            })
    
    return enrollments

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed courses first
    if not store[_COURSES_COLLECTION]:
        today = date.today()
        
        # Technology courses
        course1_id = str(uuid.uuid4())
        course1 = {
            "id": course1_id,
            "title": "Full Stack Web Development",
            "description": "Learn modern web development with React, Node.js, and databases. Build real-world applications from scratch.",
            "category": "technology",
            "level": "intermediate",
            "duration_weeks": 16,
            "max_students": 25,
            "price": 2499.99,
            "start_date": today + timedelta(days=14),
            "end_date": today + timedelta(days=14 + 16*7),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        store[_COURSES_COLLECTION][course1_id] = course1
        
        course2_id = str(uuid.uuid4())
        course2 = {
            "id": course2_id,
            "title": "Python for Beginners",
            "description": "Introduction to programming with Python. Perfect for complete beginners to start their coding journey.",
            "category": "technology",
            "level": "beginner",
            "duration_weeks": 8,
            "max_students": 30,
            "price": 899.99,
            "start_date": today + timedelta(days=7),
            "end_date": today + timedelta(days=7 + 8*7),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        store[_COURSES_COLLECTION][course2_id] = course2
        
        # Business course
        course3_id = str(uuid.uuid4())
        course3 = {
            "id": course3_id,
            "title": "Digital Marketing Mastery",
            "description": "Comprehensive digital marketing course covering SEO, social media, email marketing, and analytics.",
            "category": "marketing",
            "level": "intermediate",
            "duration_weeks": 12,
            "max_students": 20,
            "price": 1799.99,
            "start_date": today + timedelta(days=21),
            "end_date": today + timedelta(days=21 + 12*7),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        store[_COURSES_COLLECTION][course3_id] = course3
        
        # Design course
        course4_id = str(uuid.uuid4())
        course4 = {
            "id": course4_id,
            "title": "UX/UI Design Fundamentals",
            "description": "Learn user experience and interface design principles. Create beautiful and functional digital products.",
            "category": "design",
            "level": "beginner",
            "duration_weeks": 10,
            "max_students": 18,
            "price": 1499.99,
            "start_date": today + timedelta(days=28),
            "end_date": today + timedelta(days=28 + 10*7),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        store[_COURSES_COLLECTION][course4_id] = course4
    
    # Seed students if empty
    if not store[_STUDENTS_COLLECTION]:
        now = datetime.utcnow()
        
        student1_id = str(uuid.uuid4())
        student1 = {
            "id": student1_id,
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@email.com",
            "password_hash": _hash_password("SecurePass123!"),
            "date_of_birth": date(1995, 6, 15),
            "phone": "+1234567890",
            "email_verified": True,
            "email_verification_token": None,
            "created_at": now,
            "updated_at": now
        }
        store[_STUDENTS_COLLECTION][student1_id] = student1
        
        student2_id = str(uuid.uuid4())
        student2 = {
            "id": student2_id,
            "first_name": "Michael",
            "last_name": "Chen",
            "email": "michael.chen@email.com",
            "password_hash": _hash_password("MyPassword456!"),
            "date_of_birth": date(1988, 11, 23),
            "phone": "+1987654321",
            "email_verified": True,
            "email_verification_token": None,
            "created_at": now,
            "updated_at": now
        }
        store[_STUDENTS_COLLECTION][student2_id] = student2
        
        # Create sample enrollments
        if not store[_ENROLLMENTS_COLLECTION]:
            # Get first course for enrollment
            courses = list(store[_COURSES_COLLECTION].values())
            if courses:
                enrollment1_id = str(uuid.uuid4())
                enrollment1 = {
                    "id": enrollment1_id,
                    "student_id": student1_id,
                    "course_id": courses[0]["id"],
                    "status": "enrolled",
                    "enrolled_at": now,
                    "completed_at": None,
                    "created_at": now,
                    "updated_at": now
                }
                store[_ENROLLMENTS_COLLECTION][enrollment1_id] = enrollment1
                
                enrollment2_id = str(uuid.uuid4())
                enrollment2 = {
                    "id": enrollment2_id,
                    "student_id": student2_id,
                    "course_id": courses[1]["id"],
                    "status": "enrolled",
                    "enrolled_at": now,
                    "completed_at": None,
                    "created_at": now,
                    "updated_at": now
                }
                store[_ENROLLMENTS_COLLECTION][enrollment2_id] = enrollment2