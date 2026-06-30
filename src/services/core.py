"""Core business logic with in-memory CRUD operations."""
import uuid
import hashlib
import secrets
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    RegisterRequest, VerifyEmailRequest, ResendOtpRequest, LoginRequest,
    LogoutRequest, CreateProfileRequest, UpdateProfileRequest,
    CompleteProfileRequest, UpdateEducationRequest, UpdatePreferencesRequest
)

# Collection keys
USERS = "users"
PROFILES = "profiles"
EDUCATION_BACKGROUNDS = "education_backgrounds"
NOTIFICATION_PREFERENCES = "notification_preferences"
SESSIONS = "sessions"

# OTP tracking for rate limiting
_otp_attempts: dict[str, list[datetime]] = {}


def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (simplified for demo)."""
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == password_hash


def _generate_otp() -> str:
    """Generate a 6-digit OTP."""
    return str(secrets.randbelow(900000) + 100000)


def _hash_token(token: str) -> str:
    """Hash session token."""
    return hashlib.sha256(token.encode()).hexdigest()


def _validate_password_strength(password: str) -> tuple[bool, str]:
    """Validate password meets strength requirements."""
    if len(password) < 12:
        return False, "Password must be at least 12 characters"
    if not re.search(r'[A-Z]', password):
        return False, "Password must contain at least one uppercase letter"
    if not re.search(r'[a-z]', password):
        return False, "Password must contain at least one lowercase letter"
    if not re.search(r'\d', password):
        return False, "Password must contain at least one digit"
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False, "Password must contain at least one special character"
    return True, ""


def _validate_age(dob: date) -> tuple[bool, str]:
    """Validate date of birth results in age between 13 and 150."""
    today = date.today()
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    if age < 13:
        return False, "Must be at least 13 years old"
    if age > 150:
        return False, "Invalid date of birth"
    return True, ""


def _validate_phone(phone: Optional[str]) -> tuple[bool, str]:
    """Validate phone number format (E.164-like)."""
    if phone is None:
        return True, ""
    phone_pattern = r'^\+?[1-9]\d{1,14}$'
    if not re.match(phone_pattern, phone.replace(" ", "").replace("-", "")):
        return False, "Invalid phone number format"
    return True, ""


# Auth functions
def register_user(store: dict[str, Any], data: RegisterRequest) -> dict:
    """Register a new user account."""
    # Check passwords match
    if data.password != data.confirm_password:
        return {"error": True, "status_code": 400, "message": "Passwords do not match"}
    
    # Validate password strength
    valid, msg = _validate_password_strength(data.password)
    if not valid:
        return {"error": True, "status_code": 422, "message": msg}
    
    # Check email uniqueness
    for user in store[USERS].values():
        if user["email"] == data.email:
            return {"error": True, "status_code": 422, "message": "Email already registered"}
    
    # Create user
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    otp = _generate_otp()
    otp_expires = now + timedelta(hours=24)
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "status": "pending_verification",
        "otp_code": otp,
        "otp_expires_at": otp_expires,
        "created_at": now,
        "verified_at": None
    }
    
    store[USERS][user_id] = user
    
    # Return user response (excluding sensitive fields)
    return {
        "id": user["id"],
        "email": user["email"],
        "status": user["status"],
        "created_at": user["created_at"],
        "verified_at": user["verified_at"]
    }


def verify_email(store: dict[str, Any], data: VerifyEmailRequest) -> dict:
    """Verify email with OTP code."""
    # Find user by email
    user = None
    for u in store[USERS].values():
        if u["email"] == data.email:
            user = u
            break
    
    if user is None:
        return {"error": True, "status_code": 404, "message": "User not found"}
    
    # Check OTP
    if user["otp_code"] is None:
        return {"error": True, "status_code": 400, "message": "No OTP code pending"}
    
    if user["otp_expires_at"] < datetime.utcnow():
        return {"error": True, "status_code": 400, "message": "OTP code has expired"}
    
    if user["otp_code"] != data.otp_code:
        return {"error": True, "status_code": 400, "message": "Invalid OTP code"}
    
    # Verify user
    now = datetime.utcnow()
    user["status"] = "verified"
    user["verified_at"] = now
    user["otp_code"] = None
    user["otp_expires_at"] = None
    
    return {
        "verified": True,
        "user_id": user["id"],
        "message": "Email verified successfully"
    }


def resend_otp(store: dict[str, Any], data: ResendOtpRequest) -> dict:
    """Resend OTP verification code."""
    # Find user by email
    user = None
    for u in store[USERS].values():
        if u["email"] == data.email:
            user = u
            break
    
    if user is None:
        return {"error": True, "status_code": 404, "message": "User not found"}
    
    if user["status"] == "verified":
        return {"error": True, "status_code": 400, "message": "Email already verified"}
    
    # Rate limiting: max 3 resends per 15 minutes
    email = data.email
    now = datetime.utcnow()
    cutoff = now - timedelta(minutes=15)
    
    if email not in _otp_attempts:
        _otp_attempts[email] = []
    
    # Clean old attempts
    _otp_attempts[email] = [t for t in _otp_attempts[email] if t > cutoff]
    
    if len(_otp_attempts[email]) >= 3:
        return {"error": True, "status_code": 429, "message": "Too many OTP requests. Please wait 15 minutes."}
    
    # Generate new OTP
    otp = _generate_otp()
    user["otp_code"] = otp
    user["otp_expires_at"] = now + timedelta(hours=24)
    _otp_attempts[email].append(now)
    
    return {"message": "OTP code resent successfully"}


def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    """Login with email and password."""
    # Find user by email
    user = None
    for u in store[USERS].values():
        if u["email"] == data.email:
            user = u
            break
    
    if user is None:
        return {"error": True, "status_code": 401, "message": "Invalid email or password"}
    
    # Verify password
    if not _verify_password(data.password, user["password_hash"]):
        return {"error": True, "status_code": 401, "message": "Invalid email or password"}
    
    # Check user status
    if user["status"] == "pending_verification":
        return {"error": True, "status_code": 400, "message": "Email not verified"}
    
    if user["status"] == "suspended":
        return {"error": True, "status_code": 400, "message": "Account suspended"}
    
    # Create session
    session_id = str(uuid.uuid4())
    token = secrets.token_urlsafe(32)
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=30)
    
    session = {
        "id": session_id,
        "user_id": user["id"],
        "token_hash": _hash_token(token),
        "expires_at": expires_at,
        "ip_address": None,
        "user_agent": None,
        "created_at": now
    }
    
    store[SESSIONS][session_id] = session
    
    # Find profile if exists
    profile_id = None
    profile_status = None
    for p in store[PROFILES].values():
        if p["user_id"] == user["id"]:
            profile_id = p["id"]
            profile_status = p["status"]
            break
    
    return {
        "user_id": user["id"],
        "session_token": token,
        "expires_at": expires_at,
        "profile_id": profile_id,
        "profile_status": profile_status
    }


def logout_user(store: dict[str, Any], data: LogoutRequest) -> dict:
    """Logout and invalidate session."""
    token_hash = _hash_token(data.session_token)
    
    # Find and delete session
    session_id_to_delete = None
    for session_id, session in store[SESSIONS].items():
        if session["token_hash"] == token_hash:
            session_id_to_delete = session_id
            break
    
    if session_id_to_delete is None:
        return {"error": True, "status_code": 400, "message": "Invalid session token"}
    
    del store[SESSIONS][session_id_to_delete]
    return {"message": "Logged out successfully"}


# Profile functions
def create_profile(store: dict[str, Any], data: CreateProfileRequest) -> dict:
    """Create student profile with personal information."""
    # Verify user exists and is verified
    user = store[USERS].get(data.user_id)
    if user is None:
        return {"error": True, "status_code": 404, "message": "User not found"}
    
    if user["status"] != "verified":
        return {"error": True, "status_code": 400, "message": "User email not verified"}
    
    # Check if profile already exists for user
    for p in store[PROFILES].values():
        if p["user_id"] == data.user_id:
            return {"error": True, "status_code": 400, "message": "Profile already exists for this user"}
    
    # Validate date of birth
    valid, msg = _validate_age(data.date_of_birth)
    if not valid:
        return {"error": True, "status_code": 422, "message": msg}
    
    # Validate phone number
    valid, msg = _validate_phone(data.phone_number)
    if not valid:
        return {"error": True, "status_code": 422, "message": msg}
    
    # Create profile
    profile_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    profile = {
        "id": profile_id,
        "user_id": data.user_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "date_of_birth": data.date_of_birth,
        "phone_number": data.phone_number,
        "country": data.country,
        "region": data.region,
        "status": "pending",
        "education_level": None,
        "field_of_study": None,
        "terms_accepted": False,
        "created_at": now,
        "updated_at": now
    }
    
    store[PROFILES][profile_id] = profile
    
    # Create empty notification preferences
    prefs_id = str(uuid.uuid4())
    prefs = {
        "id": prefs_id,
        "profile_id": profile_id,
        "email_notifications": True,
        "sms_notifications": False,
        "marketing_consent": False,
        "created_at": now,
        "updated_at": now
    }
    store[NOTIFICATION_PREFERENCES][prefs_id] = prefs
    
    return profile


def get_profiles(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    country: Optional[str] = None,
    education_level: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List all student profiles with filtering and pagination."""
    items = list(store[PROFILES].values())
    
    # Get user emails for search
    user_emails = {u["id"]: u["email"] for u in store[USERS].values()}
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        filtered_items = []
        for item in items:
            first_name = str(item.get("first_name", "")).lower()
            last_name = str(item.get("last_name", "")).lower()
            email = user_emails.get(item["user_id"], "").lower()
            if search_lower in first_name or search_lower in last_name or search_lower in email:
                filtered_items.append(item)
        items = filtered_items
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by country
    if country:
        items = [i for i in items if i.get("country") == country]
    
    # Filter by education level
    if education_level:
        items = [i for i in items if i.get("education_level") == education_level]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "email":
        items.sort(key=lambda i: user_emails.get(i["user_id"], "") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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
    """Get a specific student profile."""
    return store[PROFILES].get(profile_id)


def update_profile(store: dict[str, Any], profile_id: str, data: UpdateProfileRequest) -> Optional[dict]:
    """Update student profile."""
    profile = store[PROFILES].get(profile_id)
    if profile is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate date of birth if provided
    if "date_of_birth" in update_data and update_data["date_of_birth"] is not None:
        valid, msg = _validate_age(update_data["date_of_birth"])
        if not valid:
            return {"error": True, "status_code": 422, "message": msg}
    
    # Validate phone number if provided
    if "phone_number" in update_data:
        valid, msg = _validate_phone(update_data["phone_number"])
        if not valid:
            return {"error": True, "status_code": 422, "message": msg}
    
    # Update fields
    for field, value in update_data.items():
        profile[field] = value
    
    profile["updated_at"] = datetime.utcnow()
    return profile


def delete_profile(store: dict[str, Any], profile_id: str) -> bool:
    """Delete a student profile and related records."""
    if profile_id not in store[PROFILES]:
        return False
    
    # Delete related education backgrounds
    edu_to_delete = [k for k, v in store[EDUCATION_BACKGROUNDS].items() if v["profile_id"] == profile_id]
    for edu_id in edu_to_delete:
        del store[EDUCATION_BACKGROUNDS][edu_id]
    
    # Delete related notification preferences
    prefs_to_delete = [k for k, v in store[NOTIFICATION_PREFERENCES].items() if v["profile_id"] == profile_id]
    for prefs_id in prefs_to_delete:
        del store[NOTIFICATION_PREFERENCES][prefs_id]
    
    # Delete profile
    del store[PROFILES][profile_id]
    return True


def complete_profile(store: dict[str, Any], profile_id: str, data: CompleteProfileRequest) -> dict:
    """Complete profile with education and preferences."""
    profile = store[PROFILES].get(profile_id)
    if profile is None:
        return {"error": True, "status_code": 404, "message": "Profile not found"}
    
    # Validate terms accepted
    if not data.terms_accepted:
        return {"error": True, "status_code": 400, "message": "Terms must be accepted"}
    
    now = datetime.utcnow()
    
    # Create or update education background
    existing_edu = None
    for edu in store[EDUCATION_BACKGROUNDS].values():
        if edu["profile_id"] == profile_id:
            existing_edu = edu
            break
    
    if existing_edu:
        existing_edu["education_level"] = data.education_level
        existing_edu["field_of_study"] = data.field_of_study
        existing_edu["school_name"] = data.school_name
        existing_edu["grade_level"] = data.grade_level
        existing_edu["gpa"] = data.gpa
        existing_edu["updated_at"] = now
    else:
        edu_id = str(uuid.uuid4())
        edu = {
            "id": edu_id,
            "profile_id": profile_id,
            "education_level": data.education_level,
            "field_of_study": data.field_of_study,
            "school_name": data.school_name,
            "grade_level": data.grade_level,
            "gpa": data.gpa,
            "program": None,
            "created_at": now,
            "updated_at": now
        }
        store[EDUCATION_BACKGROUNDS][edu_id] = edu
    
    # Update notification preferences
    for prefs in store[NOTIFICATION_PREFERENCES].values():
        if prefs["profile_id"] == profile_id:
            prefs["email_notifications"] = data.email_notifications
            prefs["sms_notifications"] = data.sms_notifications
            prefs["marketing_consent"] = data.marketing_consent
            prefs["updated_at"] = now
            break
    
    # Update profile
    profile["education_level"] = data.education_level
    profile["field_of_study"] = data.field_of_study
    profile["terms_accepted"] = True
    profile["status"] = "complete"
    profile["updated_at"] = now
    
    return profile


# Education functions
def get_education_background(store: dict[str, Any], profile_id: str) -> dict:
    """Get education background for a profile."""
    # Verify profile exists
    profile = store[PROFILES].get(profile_id)
    if profile is None:
        return {"error": True, "status_code": 404, "message": "Profile not found"}
    
    # Find education background
    for edu in store[EDUCATION_BACKGROUNDS].values():
        if edu["profile_id"] == profile_id:
            return edu
    
    # Return empty defaults if not found
    now = datetime.utcnow()
    return {
        "id": str(uuid.uuid4()),
        "profile_id": profile_id,
        "school_name": None,
        "grade_level": None,
        "gpa": None,
        "program": None,
        "education_level": profile.get("education_level") or "other",
        "field_of_study": profile.get("field_of_study") or "Undeclared",
        "created_at": now,
        "updated_at": now
    }


def update_education_background(store: dict[str, Any], profile_id: str, data: UpdateEducationRequest) -> dict:
    """Update education background."""
    # Verify profile exists
    profile = store[PROFILES].get(profile_id)
    if profile is None:
        return {"error": True, "status_code": 404, "message": "Profile not found"}
    
    now = datetime.utcnow()
    
    # Find or create education background
    existing_edu = None
    for edu in store[EDUCATION_BACKGROUNDS].values():
        if edu["profile_id"] == profile_id:
            existing_edu = edu
            break
    
    if existing_edu is None:
        # Create new education record
        edu_id = str(uuid.uuid4())
        existing_edu = {
            "id": edu_id,
            "profile_id": profile_id,
            "school_name": None,
            "grade_level": None,
            "gpa": None,
            "program": None,
            "education_level": "other",
            "field_of_study": "Undeclared",
            "created_at": now,
            "updated_at": now
        }
        store[EDUCATION_BACKGROUNDS][edu_id] = existing_edu
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        existing_edu[field] = value
    
    existing_edu["updated_at"] = now
    
    # Also update profile if education_level or field_of_study changed
    if "education_level" in update_data:
        profile["education_level"] = update_data["education_level"]
        profile["updated_at"] = now
    if "field_of_study" in update_data:
        profile["field_of_study"] = update_data["field_of_study"]
        profile["updated_at"] = now
    
    return existing_edu


# Notification preferences functions
def get_notification_preferences(store: dict[str, Any], profile_id: str) -> dict:
    """Get notification preferences for a profile."""
    # Verify profile exists
    profile = store[PROFILES].get(profile_id)
    if profile is None:
        return {"error": True, "status_code": 404, "message": "Profile not found"}
    
    # Find preferences
    for prefs in store[NOTIFICATION_PREFERENCES].values():
        if prefs["profile_id"] == profile_id:
            return prefs
    
    # Return defaults if not found (shouldn't happen if profile was created properly)
    now = datetime.utcnow()
    return {
        "id": str(uuid.uuid4()),
        "profile_id": profile_id,
        "email_notifications": True,
        "sms_notifications": False,
        "marketing_consent": False,
        "created_at": now,
        "updated_at": now
    }


def update_notification_preferences(store: dict[str, Any], profile_id: str, data: UpdatePreferencesRequest) -> dict:
    """Update notification preferences."""
    # Verify profile exists
    profile = store[PROFILES].get(profile_id)
    if profile is None:
        return {"error": True, "status_code": 404, "message": "Profile not found"}
    
    now = datetime.utcnow()
    
    # Find preferences
    existing_prefs = None
    for prefs in store[NOTIFICATION_PREFERENCES].values():
        if prefs["profile_id"] == profile_id:
            existing_prefs = prefs
            break
    
    if existing_prefs is None:
        # Create new preferences record
        prefs_id = str(uuid.uuid4())
        existing_prefs = {
            "id": prefs_id,
            "profile_id": profile_id,
            "email_notifications": True,
            "sms_notifications": False,
            "marketing_consent": False,
            "created_at": now,
            "updated_at": now
        }
        store[NOTIFICATION_PREFERENCES][prefs_id] = existing_prefs
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        existing_prefs[field] = value
    
    existing_prefs["updated_at"] = now
    return existing_prefs


# User functions
def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user account details (excluding sensitive fields)."""
    user = store[USERS].get(user_id)
    if user is None:
        return None
    
    return {
        "id": user["id"],
        "email": user["email"],
        "status": user["status"],
        "created_at": user["created_at"],
        "verified_at": user["verified_at"]
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    users = list(store[USERS].values())
    profiles = list(store[PROFILES].values())
    
    total_users = len(users)
    verified_users = sum(1 for u in users if u["status"] == "verified")
    complete_profiles = sum(1 for p in profiles if p["status"] == "complete")
    pending_profiles = sum(1 for p in profiles if p["status"] == "pending")
    
    # Calculate registrations today and this week
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())
    
    registrations_today = sum(1 for u in users if u["created_at"] >= today_start)
    registrations_this_week = sum(1 for u in users if u["created_at"] >= week_start)
    
    return {
        "total_users": total_users,
        "verified_users": verified_users,
        "complete_profiles": complete_profiles,
        "pending_profiles": pending_profiles,
        "registrations_today": registrations_today,
        "registrations_this_week": registrations_this_week
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[USERS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample users
    user1_id = str(uuid.uuid4())
    user1 = {
        "id": user1_id,
        "email": "alice.johnson@example.com",
        "password_hash": _hash_password("SecurePass123!"),
        "status": "verified",
        "otp_code": None,
        "otp_expires_at": None,
        "created_at": now - timedelta(days=30),
        "verified_at": now - timedelta(days=29)
    }
    store[USERS][user1_id] = user1
    
    user2_id = str(uuid.uuid4())
    user2 = {
        "id": user2_id,
        "email": "bob.smith@example.com",
        "password_hash": _hash_password("MyPassword456@"),
        "status": "verified",
        "otp_code": None,
        "otp_expires_at": None,
        "created_at": now - timedelta(days=20),
        "verified_at": now - timedelta(days=19)
    }
    store[USERS][user2_id] = user2
    
    user3_id = str(uuid.uuid4())
    user3 = {
        "id": user3_id,
        "email": "carol.williams@example.com",
        "password_hash": _hash_password("StrongPass789#"),
        "status": "pending_verification",
        "otp_code": "123456",
        "otp_expires_at": now + timedelta(hours=20),
        "created_at": now - timedelta(hours=4),
        "verified_at": None
    }
    store[USERS][user3_id] = user3
    
    user4_id = str(uuid.uuid4())
    user4 = {
        "id": user4_id,
        "email": "david.brown@example.com",
        "password_hash": _hash_password("ValidPass101!"),
        "status": "verified",
        "otp_code": None,
        "otp_expires_at": None,
        "created_at": now - timedelta(days=5),
        "verified_at": now - timedelta(days=4)
    }
    store[USERS][user4_id] = user4
    
    # Create sample profiles
    profile1_id = str(uuid.uuid4())
    profile1 = {
        "id": profile1_id,
        "user_id": user1_id,
        "first_name": "Alice",
        "last_name": "Johnson",
        "date_of_birth": date(2000, 5, 15),
        "phone_number": "+14155551234",
        "country": "United States",
        "region": "California",
        "status": "complete",
        "education_level": "undergraduate",
        "field_of_study": "Computer Science",
        "terms_accepted": True,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5)
    }
    store[PROFILES][profile1_id] = profile1
    
    profile2_id = str(uuid.uuid4())
    profile2 = {
        "id": profile2_id,
        "user_id": user2_id,
        "first_name": "Bob",
        "last_name": "Smith",
        "date_of_birth": date(1998, 8, 22),
        "phone_number": "+447911123456",
        "country": "United Kingdom",
        "region": "London",
        "status": "pending",
        "education_level": None,
        "field_of_study": None,
        "terms_accepted": False,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=18)
    }
    store[PROFILES][profile2_id] = profile2
    
    profile3_id = str(uuid.uuid4())
    profile3 = {
        "id": profile3_id,
        "user_id": user4_id,
        "first_name": "David",
        "last_name": "Brown",
        "date_of_birth": date(2002, 3, 10),
        "phone_number": "+61412345678",
        "country": "Australia",
        "region": "New South Wales",
        "status": "complete",
        "education_level": "high_school",
        "field_of_study": "Science",
        "terms_accepted": True,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1)
    }
    store[PROFILES][profile3_id] = profile3
    
    # Create education backgrounds
    edu1_id = str(uuid.uuid4())
    edu1 = {
        "id": edu1_id,
        "profile_id": profile1_id,
        "school_name": "Stanford University",
        "grade_level": "Junior",
        "gpa": 3.85,
        "program": "Bachelor of Science",
        "education_level": "undergraduate",
        "field_of_study": "Computer Science",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5)
    }
    store[EDUCATION_BACKGROUNDS][edu1_id] = edu1
    
    edu2_id = str(uuid.uuid4())
    edu2 = {
        "id": edu2_id,
        "profile_id": profile3_id,
        "school_name": "Sydney Boys High School",
        "grade_level": "Year 12",
        "gpa": 4.0,
        "program": None,
        "education_level": "high_school",
        "field_of_study": "Science",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1)
    }
    store[EDUCATION_BACKGROUNDS][edu2_id] = edu2
    
    # Create notification preferences
    prefs1_id = str(uuid.uuid4())
    prefs1 = {
        "id": prefs1_id,
        "profile_id": profile1_id,
        "email_notifications": True,
        "sms_notifications": True,
        "marketing_consent": True,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5)
    }
    store[NOTIFICATION_PREFERENCES][prefs1_id] = prefs1
    
    prefs2_id = str(uuid.uuid4())
    prefs2 = {
        "id": prefs2_id,
        "profile_id": profile2_id,
        "email_notifications": True,
        "sms_notifications": False,
        "marketing_consent": False,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=18)
    }
    store[NOTIFICATION_PREFERENCES][prefs2_id] = prefs2
    
    prefs3_id = str(uuid.uuid4())
    prefs3 = {
        "id": prefs3_id,
        "profile_id": profile3_id,
        "email_notifications": True,
        "sms_notifications": False,
        "marketing_consent": True,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1)
    }
    store[NOTIFICATION_PREFERENCES][prefs3_id] = prefs3