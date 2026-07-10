import uuid
import hashlib
import random
from datetime import datetime, timedelta
from typing import Any, Optional, List
from src.schemas import *
from src.database import get_store

# Collection names
_USERS = "users"
_PROFILES = "profiles" 
_EMAIL_VERIFICATIONS = "email_verifications"
_STATUS_HISTORIES = "status_histories"
_UPLOAD_URLS = "upload_urls"

def _hash_password(password: str) -> str:
    """Hash password using SHA256 (in production, use bcrypt with proper salt)"""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash"""
    return _hash_password(password) == password_hash

def _generate_verification_code() -> str:
    """Generate 6-digit verification code"""
    return f"{random.randint(100000, 999999)}"

def _generate_jwt_token(user_id: str) -> str:
    """Generate JWT token (simplified for demo)"""
    return f"jwt_token_{user_id}_{uuid.uuid4().hex[:8]}"

def _calculate_completion_percentage(profile: dict) -> int:
    """Calculate profile completion percentage"""
    total_weight = 100
    completed_weight = 0
    
    # Personal info: 40%
    personal_info = profile.get("personal_info", {})
    personal_fields = ["first_name", "last_name", "date_of_birth", "country"]
    personal_filled = sum(1 for field in personal_fields if personal_info.get(field))
    if personal_filled > 0:
        completed_weight += int((personal_filled / len(personal_fields)) * 40)
    
    # Contact info: 20%
    contact_info = profile.get("contact_info", {})
    if contact_info.get("phone_number"):
        completed_weight += 20
    
    # Education: 30%
    education = profile.get("education", {})
    edu_fields = ["education_level", "institution", "field_of_study"]
    edu_filled = sum(1 for field in edu_fields if education.get(field))
    if edu_filled > 0:
        completed_weight += int((edu_filled / len(edu_fields)) * 30)
    
    # Photo: 10%
    if personal_info.get("profile_photo_url"):
        completed_weight += 10
    
    return min(completed_weight, 100)

def _get_completion_status(profile: dict) -> dict:
    """Get detailed completion status"""
    completed = []
    remaining = []
    
    personal_info = profile.get("personal_info", {})
    contact_info = profile.get("contact_info", {})
    education = profile.get("education", {})
    
    # Personal info
    personal_fields = ["first_name", "last_name", "date_of_birth", "country"]
    personal_filled = sum(1 for field in personal_fields if personal_info.get(field))
    if personal_filled >= 3:  # Most fields filled
        completed.append("personal_info")
    else:
        remaining.append("personal_info")
    
    # Contact info
    if contact_info.get("phone_number"):
        completed.append("contact_info")
    else:
        remaining.append("contact_info")
    
    # Education
    edu_fields = ["education_level", "institution", "field_of_study"]
    edu_filled = sum(1 for field in edu_fields if education.get(field))
    if edu_filled >= 2:  # Most fields filled
        completed.append("education")
    else:
        remaining.append("education")
    
    # Photo
    if personal_info.get("profile_photo_url"):
        completed.append("profile_photo")
    else:
        remaining.append("profile_photo")
    
    percentage = _calculate_completion_percentage(profile)
    
    return {
        "percentage": percentage,
        "completed_sections": completed,
        "remaining_sections": remaining
    }

# Auth functions
def initiate_registration(store: dict[str, Any], email: str) -> dict:
    """Initiate student registration"""
    # Check if email already exists
    for user in store[_USERS].values():
        if user["email"] == email:
            raise HTTPException(status_code=409, detail="Email already registered")
    
    # Create or update verification record
    verification_id = str(uuid.uuid4())
    registration_id = str(uuid.uuid4())
    code = _generate_verification_code()
    expires_at = datetime.utcnow() + timedelta(minutes=5)
    
    verification = {
        "id": verification_id,
        "email": email,
        "code": code,
        "registration_id": registration_id,
        "attempts": 0,
        "verified": False,
        "expires_at": expires_at,
        "created_at": datetime.utcnow()
    }
    
    store[_EMAIL_VERIFICATIONS][verification_id] = verification
    
    return {
        "registration_id": registration_id,
        "email": email,
        "message": "Verification code sent to your email"
    }

def verify_email(store: dict[str, Any], email: str, code: str) -> dict:
    """Verify email with code"""
    # Find active verification for email
    verification = None
    for v in store[_EMAIL_VERIFICATIONS].values():
        if v["email"] == email and not v["verified"] and v["expires_at"] > datetime.utcnow():
            verification = v
            break
    
    if not verification:
        raise HTTPException(status_code=400, detail="No active verification found")
    
    if verification["attempts"] >= 3:
        raise HTTPException(status_code=400, detail="Maximum verification attempts exceeded")
    
    verification["attempts"] += 1
    
    if verification["code"] != code:
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    verification["verified"] = True
    
    return {
        "verified": True,
        "message": "Email verified successfully"
    }

def resend_verification(store: dict[str, Any], email: str) -> dict:
    """Resend email verification code"""
    # Find existing verification
    verification = None
    for v in store[_EMAIL_VERIFICATIONS].values():
        if v["email"] == email and not v["verified"]:
            verification = v
            break
    
    if not verification:
        raise HTTPException(status_code=404, detail="No pending verification found")
    
    # Generate new code and reset attempts
    verification["code"] = _generate_verification_code()
    verification["attempts"] = 0
    verification["expires_at"] = datetime.utcnow() + timedelta(minutes=5)
    
    return {"message": "Verification code sent"}

def set_password(store: dict[str, Any], email: str, password: str) -> dict:
    """Set initial password after email verification"""
    # Verify email is verified
    verification = None
    for v in store[_EMAIL_VERIFICATIONS].values():
        if v["email"] == email and v["verified"]:
            verification = v
            break
    
    if not verification:
        raise HTTPException(status_code=400, detail="Email not verified")
    
    # Create user
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": email,
        "password_hash": _hash_password(password),
        "email_verified": True,
        "status": "pending",
        "role": "student",
        "last_login": None,
        "login_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[_USERS][user_id] = user
    
    # Create initial profile
    profile_id = str(uuid.uuid4())
    profile = {
        "id": profile_id,
        "user_id": user_id,
        "personal_info": {},
        "contact_info": {"phone_verified": False},
        "education": {},
        "learning_objectives": [],
        "preferences": {"language": "en"},
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[_PROFILES][profile_id] = profile
    
    # Generate token
    token = _generate_jwt_token(user_id)
    
    return {
        "user": {
            "id": user_id,
            "email": email,
            "status": "pending",
            "profile_completion": 0
        },
        "token": token
    }

def login(store: dict[str, Any], email: str, password: str) -> dict:
    """Login with email and password"""
    # Find user
    user = None
    for u in store[_USERS].values():
        if u["email"] == email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not _verify_password(password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Update login info
    user["last_login"] = datetime.utcnow()
    user["login_count"] += 1
    
    # Get profile completion
    profile = None
    for p in store[_PROFILES].values():
        if p["user_id"] == user["id"]:
            profile = p
            break
    
    completion = profile["completion_percentage"] if profile else 0
    
    # Generate token
    token = _generate_jwt_token(user["id"])
    
    return {
        "user": {
            "id": user["id"],
            "email": user["email"],
            "status": user["status"],
            "profile_completion": completion
        },
        "token": token
    }

def refresh_token(store: dict[str, Any]) -> dict:
    """Refresh JWT token"""
    # In a real implementation, this would validate the existing token
    # For demo, we'll just return a new token for the first user
    users = list(store[_USERS].values())
    if not users:
        raise HTTPException(status_code=401, detail="No user found")
    
    user = users[0]
    token = _generate_jwt_token(user["id"])
    
    # Get profile completion
    profile = None
    for p in store[_PROFILES].values():
        if p["user_id"] == user["id"]:
            profile = p
            break
    
    completion = profile["completion_percentage"] if profile else 0
    
    return {
        "user": {
            "id": user["id"],
            "email": user["email"],
            "status": user["status"],
            "profile_completion": completion
        },
        "token": token
    }

# Profile functions
def get_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get current user's profile"""
    for profile in store[_PROFILES].values():
        if profile["user_id"] == user_id:
            # Add completion status
            completion_status = _get_completion_status(profile)
            profile_copy = profile.copy()
            profile_copy["completion_status"] = completion_status
            return profile_copy
    return None

def update_profile(store: dict[str, Any], user_id: str, data: ProfileUpdateRequest) -> Optional[dict]:
    """Update user profile"""
    profile = None
    for p in store[_PROFILES].values():
        if p["user_id"] == user_id:
            profile = p
            break
    
    if not profile:
        return None
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    
    if "personal_info" in update_data:
        profile["personal_info"].update(update_data["personal_info"])
    
    if "contact_info" in update_data:
        profile["contact_info"].update(update_data["contact_info"])
    
    if "education" in update_data:
        profile["education"].update(update_data["education"])
    
    if "learning_objectives" in update_data:
        profile["learning_objectives"] = update_data["learning_objectives"]
    
    # Recalculate completion
    profile["completion_percentage"] = _calculate_completion_percentage(profile)
    profile["updated_at"] = datetime.utcnow()
    
    # Add completion status
    completion_status = _get_completion_status(profile)
    profile_copy = profile.copy()
    profile_copy["completion_status"] = completion_status
    
    return profile_copy

def get_photo_upload_url(store: dict[str, Any], user_id: str, filename: str, content_type: str) -> dict:
    """Get S3 signed URL for profile photo upload"""
    upload_id = str(uuid.uuid4())
    expires_at = datetime.utcnow() + timedelta(minutes=15)
    
    # Store upload info
    upload_info = {
        "id": upload_id,
        "user_id": user_id,
        "filename": filename,
        "content_type": content_type,
        "expires_at": expires_at,
        "created_at": datetime.utcnow()
    }
    
    store[_UPLOAD_URLS][upload_id] = upload_info
    
    # Generate mock S3 URL
    upload_url = f"https://mock-s3-bucket.s3.amazonaws.com/uploads/{upload_id}/{filename}"
    
    return {
        "upload_url": upload_url,
        "upload_id": upload_id,
        "expires_at": expires_at
    }

def confirm_photo_upload(store: dict[str, Any], user_id: str, upload_id: str) -> Optional[dict]:
    """Confirm profile photo upload completion"""
    # Find upload
    upload_info = store[_UPLOAD_URLS].get(upload_id)
    if not upload_info or upload_info["user_id"] != user_id:
        return None
    
    if upload_info["expires_at"] < datetime.utcnow():
        return None
    
    # Find profile
    profile = None
    for p in store[_PROFILES].values():
        if p["user_id"] == user_id:
            profile = p
            break
    
    if not profile:
        return None
    
    # Update profile with photo URL
    photo_url = f"https://mock-s3-bucket.s3.amazonaws.com/uploads/{upload_id}/{upload_info['filename']}"
    profile["personal_info"]["profile_photo_url"] = photo_url
    
    # Recalculate completion
    profile["completion_percentage"] = _calculate_completion_percentage(profile)
    profile["updated_at"] = datetime.utcnow()
    
    # Remove upload info
    del store[_UPLOAD_URLS][upload_id]
    
    # Add completion status
    completion_status = _get_completion_status(profile)
    profile_copy = profile.copy()
    profile_copy["completion_status"] = completion_status
    
    return profile_copy

def get_profile_completion(store: dict[str, Any], user_id: str) -> dict:
    """Get profile completion percentage and status"""
    profile = None
    for p in store[_PROFILES].values():
        if p["user_id"] == user_id:
            profile = p
            break
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    completion_status = _get_completion_status(profile)
    
    # Generate next steps
    next_steps = []
    for section in completion_status["remaining_sections"]:
        if section == "personal_info":
            next_steps.append("Complete your personal information")
        elif section == "contact_info":
            next_steps.append("Add your phone number")
        elif section == "education":
            next_steps.append("Add your education details")
        elif section == "profile_photo":
            next_steps.append("Upload a profile photo")
    
    return {
        "percentage": completion_status["percentage"],
        "completed_sections": completion_status["completed_sections"],
        "remaining_sections": completion_status["remaining_sections"],
        "next_steps": next_steps
    }

def update_preferences(store: dict[str, Any], user_id: str, timezone: Optional[str], language: Optional[str]) -> Optional[dict]:
    """Update user preferences"""
    profile = None
    for p in store[_PROFILES].values():
        if p["user_id"] == user_id:
            profile = p
            break
    
    if not profile:
        return None
    
    # Update preferences
    if timezone is not None:
        profile["preferences"]["timezone"] = timezone
    
    if language is not None:
        profile["preferences"]["language"] = language
    
    profile["updated_at"] = datetime.utcnow()
    
    # Add completion status
    completion_status = _get_completion_status(profile)
    profile_copy = profile.copy()
    profile_copy["completion_status"] = completion_status
    
    return profile_copy

# Admin functions
def get_students(store: dict[str, Any], search: str = None, status: List[str] = None,
                country: List[str] = None, education_level: List[str] = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get list of students (admin view)"""
    # Get all students (users with role=student)
    students = []
    
    for user in store[_USERS].values():
        if user.get("role") == "student":
            # Find profile
            profile = None
            for p in store[_PROFILES].values():
                if p["user_id"] == user["id"]:
                    profile = p
                    break
            
            if not profile:
                continue
            
            personal_info = profile.get("personal_info", {})
            full_name = f"{personal_info.get('first_name', '')} {personal_info.get('last_name', '')}".strip()
            if not full_name:
                full_name = user["email"].split("@")[0]  # Use email prefix as fallback
            
            student = {
                "id": user["id"],
                "email": user["email"],
                "full_name": full_name,
                "status": user["status"],
                "country": personal_info.get("country"),
                "education_level": profile.get("education", {}).get("education_level"),
                "completion_percentage": profile["completion_percentage"],
                "last_login": user["last_login"],
                "created_at": user["created_at"]
            }
            students.append(student)
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        students = [s for s in students if 
                   search_lower in s["full_name"].lower() or 
                   search_lower in s["email"].lower()]
    
    # Apply status filter
    if status:
        students = [s for s in students if s["status"] in status]
    
    # Apply country filter
    if country:
        students = [s for s in students if s["country"] in country]
    
    # Apply education level filter
    if education_level:
        students = [s for s in students if s["education_level"] in education_level]
    
    # Sort
    reverse = (order == "desc")
    students.sort(key=lambda s: s.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    return {
        "students": paginated,
        "pagination": {
            "total": total,
            "page": page,
            "page_size": page_size,
            "pages": (total + page_size - 1) // page_size
        }
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student details by ID"""
    # Find user
    user = store[_USERS].get(student_id)
    if not user or user.get("role") != "student":
        return None
    
    # Find profile
    profile = None
    for p in store[_PROFILES].values():
        if p["user_id"] == student_id:
            profile = p
            break
    
    if not profile:
        return None
    
    # Add completion status to profile
    completion_status = _get_completion_status(profile)
    profile_copy = profile.copy()
    profile_copy["completion_status"] = completion_status
    
    # Get status history
    status_history = []
    for history in store[_STATUS_HISTORIES].values():
        if history["user_id"] == student_id:
            status_history.append({
                "status": history["status"],
                "reason": history.get("reason"),
                "changed_at": history["created_at"],
                "changed_by": history["changed_by"]
            })
    
    # Sort by date desc
    status_history.sort(key=lambda h: h["changed_at"], reverse=True)
    
    return {
        "id": user["id"],
        "email": user["email"],
        "status": user["status"],
        "profile": profile_copy,
        "registration_date": user["created_at"],
        "last_login": user["last_login"],
        "login_count": user["login_count"],
        "status_history": status_history
    }

def update_student_status(store: dict[str, Any], student_id: str, status: str, 
                         reason: Optional[str], admin_user_id: str) -> Optional[dict]:
    """Update student status (admin only)"""
    # Find user
    user = store[_USERS].get(student_id)
    if not user or user.get("role") != "student":
        return None
    
    # Update status
    old_status = user["status"]
    user["status"] = status
    user["updated_at"] = datetime.utcnow()
    
    # Add to status history
    history_id = str(uuid.uuid4())
    history = {
        "id": history_id,
        "user_id": student_id,
        "status": status,
        "reason": reason,
        "changed_by": admin_user_id,
        "created_at": datetime.utcnow()
    }
    
    store[_STATUS_HISTORIES][history_id] = history
    
    # Return updated student details
    return get_student(store, student_id)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_USERS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create admin user
    admin_id = str(uuid.uuid4())
    admin_user = {
        "id": admin_id,
        "email": "admin@university.edu",
        "password_hash": _hash_password("admin123"),
        "email_verified": True,
        "status": "active",
        "role": "admin",
        "last_login": now - timedelta(hours=2),
        "login_count": 15,
        "created_at": now - timedelta(days=30),
        "updated_at": now
    }
    store[_USERS][admin_id] = admin_user
    
    # Create sample students
    students_data = [
        {
            "email": "john.doe@student.edu",
            "first_name": "John",
            "last_name": "Doe",
            "country": "United States",
            "education_level": "bachelors",
            "institution": "State University",
            "field_of_study": "Computer Science",
            "status": "active"
        },
        {
            "email": "maria.garcia@student.edu", 
            "first_name": "Maria",
            "last_name": "Garcia",
            "country": "Spain",
            "education_level": "masters",
            "institution": "Universidad Complutense",
            "field_of_study": "Data Science",
            "status": "active"
        },
        {
            "email": "alex.chen@student.edu",
            "first_name": "Alex",
            "last_name": "Chen",
            "country": "Canada",
            "education_level": "phd",
            "institution": "University of Toronto",
            "field_of_study": "Artificial Intelligence",
            "status": "pending"
        },
        {
            "email": "sarah.johnson@student.edu",
            "first_name": "Sarah",
            "last_name": "Johnson",
            "country": "United Kingdom",
            "education_level": "bachelors",
            "institution": "Oxford University",
            "field_of_study": "Mathematics",
            "status": "suspended"
        }
    ]
    
    for i, student_data in enumerate(students_data):
        user_id = str(uuid.uuid4())
        created_date = now - timedelta(days=20-i*3)
        
        # Create user
        user = {
            "id": user_id,
            "email": student_data["email"],
            "password_hash": _hash_password("student123"),
            "email_verified": True,
            "status": student_data["status"],
            "role": "student",
            "last_login": created_date + timedelta(days=random.randint(1, 5)),
            "login_count": random.randint(5, 25),
            "created_at": created_date,
            "updated_at": created_date
        }
        store[_USERS][user_id] = user
        
        # Create profile
        profile_id = str(uuid.uuid4())
        profile = {
            "id": profile_id,
            "user_id": user_id,
            "personal_info": {
                "first_name": student_data["first_name"],
                "last_name": student_data["last_name"],
                "country": student_data["country"],
                "bio": f"Passionate about {student_data['field_of_study'].lower()} and continuous learning."
            },
            "contact_info": {
                "phone_verified": False
            },
            "education": {
                "education_level": student_data["education_level"],
                "institution": student_data["institution"],
                "field_of_study": student_data["field_of_study"],
                "graduation_year": 2024 if student_data["education_level"] in ["bachelors", "masters"] else 2025
            },
            "learning_objectives": ["skill_upgrade", "certification"],
            "preferences": {
                "language": "en",
                "timezone": "UTC"
            },
            "completion_percentage": 0,
            "created_at": created_date,
            "updated_at": created_date
        }
        
        # Calculate completion percentage
        profile["completion_percentage"] = _calculate_completion_percentage(profile)
        
        store[_PROFILES][profile_id] = profile
        
        # Add status history for suspended user
        if student_data["status"] == "suspended":
            history_id = str(uuid.uuid4())
            history = {
                "id": history_id,
                "user_id": user_id,
                "status": "suspended",
                "reason": "Account under review",
                "changed_by": admin_id,
                "created_at": created_date + timedelta(days=5)
            }
            store[_STATUS_HISTORIES][history_id] = history