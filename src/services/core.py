import uuid
import hashlib
import secrets
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
import bcrypt
import jwt

from src.schemas import (
    UserRegistrationRequest, LoginRequest, EmailVerificationRequest,
    ResendVerificationRequest, PasswordResetRequest, PasswordResetConfirmRequest,
    UserUpdateRequest, PhoneOTPRequest, PhoneOTPVerificationRequest
)

# JWT secret key for tokens (in production, use a secure environment variable)
JWT_SECRET = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 0.5  # 30 minutes

# Collection names
USERS_COLLECTION = "users"
PROGRAMS_COLLECTION = "programs"
EMAIL_TOKENS_COLLECTION = "email_verification_tokens"
PHONE_OTPS_COLLECTION = "phone_otps"
PASSWORD_TOKENS_COLLECTION = "password_reset_tokens"
AUDIT_LOGS_COLLECTION = "audit_logs"

# Helper functions
def _hash_password(password: str) -> str:
    """Hash password using bcrypt with cost factor 12."""
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against bcrypt hash."""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def _validate_password_complexity(password: str) -> bool:
    """Validate password meets complexity requirements."""
    if len(password) < 12:
        return False
    
    has_upper = any(c.isupper() for c in password)
    has_lower = any(c.islower() for c in password)
    has_digit = any(c.isdigit() for c in password)
    has_special = any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in password)
    
    return has_upper and has_lower and has_digit and has_special

def _calculate_age(birth_date: date) -> int:
    """Calculate age from birth date."""
    today = date.today()
    return today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))

def _generate_student_id(store: dict[str, Any]) -> str:
    """Generate unique student ID in format INST-YYYY-NNNN."""
    year = datetime.now().year
    existing_ids = [
        user.get("student_id", "") for user in store[USERS_COLLECTION].values()
        if user.get("student_id")
    ]
    
    # Extract sequence numbers from existing IDs for current year
    current_year_prefix = f"INST-{year}-"
    sequences = []
    for student_id in existing_ids:
        if student_id.startswith(current_year_prefix):
            try:
                seq = int(student_id.split("-")[-1])
                sequences.append(seq)
            except ValueError:
                continue
    
    next_seq = max(sequences, default=0) + 1
    return f"INST-{year}-{next_seq:04d}"

def _is_profile_complete(user: dict) -> bool:
    """Check if user profile is complete."""
    return (
        user.get("full_name") is not None and
        user.get("date_of_birth") is not None and
        user.get("phone_number") is not None
    )

def _calculate_access_tier(user: dict) -> int:
    """Calculate user access tier based on verification status."""
    if user.get("phone_verified") and user.get("email_verified") and _is_profile_complete(user):
        return 2
    elif user.get("email_verified"):
        return 1
    else:
        return 0

def _generate_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(32)

def _generate_otp() -> str:
    """Generate a 6-digit OTP."""
    return f"{random.randint(100000, 999999):06d}"

def _create_jwt_token(user_id: str) -> tuple[str, int]:
    """Create JWT token for user authentication."""
    expires_in = int(JWT_EXPIRATION_HOURS * 3600)  # Convert to seconds
    exp_time = datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    
    payload = {
        "user_id": user_id,
        "exp": exp_time,
        "iat": datetime.utcnow()
    }
    
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token, expires_in

# Authentication services
def register_user(store: dict[str, Any], data: UserRegistrationRequest) -> dict:
    """Register a new user account."""
    # Validate age requirement (18+)
    age = _calculate_age(data.date_of_birth)
    if age < 18:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="User must be at least 18 years old")
    
    # Validate password complexity
    if not _validate_password_complexity(data.password):
        from fastapi import HTTPException
        raise HTTPException(
            status_code=400, 
            detail="Password must be at least 12 characters with uppercase, lowercase, number, and special character"
        )
    
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate program interest if provided
    if data.program_interest:
        program = store[PROGRAMS_COLLECTION].get(data.program_interest)
        if not program or not program.get("active"):
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Invalid program selection")
    
    # Create user record
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "full_name": data.full_name,
        "date_of_birth": data.date_of_birth,
        "phone_number": data.phone_number,
        "student_id": None,
        "program_interest": data.program_interest,
        "email_verified": False,
        "phone_verified": False,
        "profile_complete": _is_profile_complete(data.model_dump()),
        "access_tier": 0,
        "email_verification_attempts": 0,
        "phone_otp_attempts": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    
    # Generate email verification token
    token_id = str(uuid.uuid4())
    token = _generate_token()
    expires_at = now + timedelta(hours=24)
    
    verification_token = {
        "id": token_id,
        "user_id": user_id,
        "token": token,
        "expires_at": expires_at,
        "used": False,
        "created_at": now
    }
    
    store[EMAIL_TOKENS_COLLECTION][token_id] = verification_token
    
    # In production, send email here
    # send_verification_email(user["email"], token)
    
    return user

def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    """Authenticate user login."""
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user or not _verify_password(data.password, user["password_hash"]):
        from fastapi import HTTPException
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Update last login timestamp
    user["updated_at"] = datetime.utcnow()
    
    # Generate JWT token
    token, expires_in = _create_jwt_token(user["id"])
    
    return {
        "token": token,
        "user": user,
        "expires_in": expires_in
    }

def verify_email(store: dict[str, Any], data: EmailVerificationRequest) -> dict:
    """Verify email address with token."""
    # Find token
    token_record = None
    for token in store[EMAIL_TOKENS_COLLECTION].values():
        if token["token"] == data.token and not token["used"]:
            token_record = token
            break
    
    if not token_record:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    
    # Check if token is expired
    if datetime.utcnow() > token_record["expires_at"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Verification token has expired")
    
    # Get user
    user = store[USERS_COLLECTION].get(token_record["user_id"])
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="User not found")
    
    # Mark email as verified
    user["email_verified"] = True
    user["access_tier"] = _calculate_access_tier(user)
    user["updated_at"] = datetime.utcnow()
    
    # Assign student ID if profile is complete
    if _is_profile_complete(user) and not user.get("student_id"):
        user["student_id"] = _generate_student_id(store)
        user["profile_complete"] = True
    
    # Mark token as used
    token_record["used"] = True
    
    return {
        "success": True,
        "message": "Email verified successfully",
        "new_tier": user["access_tier"]
    }

def resend_email_verification(store: dict[str, Any], data: ResendVerificationRequest) -> dict:
    """Resend email verification token."""
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user:
        # Don't reveal if email exists for security
        return {"message": "If the email exists, a verification link has been sent"}
    
    if user["email_verified"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Email is already verified")
    
    # Rate limiting check
    if user["email_verification_attempts"] >= 5:
        from fastapi import HTTPException
        raise HTTPException(status_code=429, detail="Too many verification attempts. Please try again later")
    
    # Invalidate old tokens
    for token in store[EMAIL_TOKENS_COLLECTION].values():
        if token["user_id"] == user["id"] and not token["used"]:
            token["used"] = True
    
    # Generate new token
    token_id = str(uuid.uuid4())
    token = _generate_token()
    now = datetime.utcnow()
    expires_at = now + timedelta(hours=24)
    
    verification_token = {
        "id": token_id,
        "user_id": user["id"],
        "token": token,
        "expires_at": expires_at,
        "used": False,
        "created_at": now
    }
    
    store[EMAIL_TOKENS_COLLECTION][token_id] = verification_token
    
    # Increment attempt counter
    user["email_verification_attempts"] += 1
    user["updated_at"] = now
    
    # In production, send email here
    # send_verification_email(user["email"], token)
    
    return {"message": "Verification email sent"}

def request_password_reset(store: dict[str, Any], data: PasswordResetRequest) -> dict:
    """Request password reset token."""
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == data.email:
            user = u
            break
    
    # Always return success to prevent user enumeration
    if not user:
        return {"message": "If the email exists, a password reset link has been sent"}
    
    # Generate reset token
    token_id = str(uuid.uuid4())
    token = _generate_token()
    now = datetime.utcnow()
    expires_at = now + timedelta(hours=2)
    
    reset_token = {
        "id": token_id,
        "user_id": user["id"],
        "token": token,
        "expires_at": expires_at,
        "used": False,
        "created_at": now
    }
    
    store[PASSWORD_TOKENS_COLLECTION][token_id] = reset_token
    
    # In production, send email here
    # send_password_reset_email(user["email"], token)
    
    return {"message": "Password reset link sent to your email"}

def confirm_password_reset(store: dict[str, Any], data: PasswordResetConfirmRequest) -> dict:
    """Confirm password reset with token."""
    # Find token
    token_record = None
    for token in store[PASSWORD_TOKENS_COLLECTION].values():
        if token["token"] == data.token and not token["used"]:
            token_record = token
            break
    
    if not token_record:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    # Check if token is expired
    if datetime.utcnow() > token_record["expires_at"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Password reset token has expired")
    
    # Validate password complexity
    if not _validate_password_complexity(data.password):
        from fastapi import HTTPException
        raise HTTPException(
            status_code=422,
            detail="Password must be at least 12 characters with uppercase, lowercase, number, and special character"
        )
    
    # Get user
    user = store[USERS_COLLECTION].get(token_record["user_id"])
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="User not found")
    
    # Update password
    user["password_hash"] = _hash_password(data.password)
    user["updated_at"] = datetime.utcnow()
    
    # Mark token as used
    token_record["used"] = True
    
    return {"message": "Password reset successfully"}

# User management services
def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    """Update user profile."""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Validate program interest if provided
    if data.program_interest:
        program = store[PROGRAMS_COLLECTION].get(data.program_interest)
        if not program or not program.get("active"):
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Program not found or inactive")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        user[field] = value
    
    # Recalculate derived fields
    user["profile_complete"] = _is_profile_complete(user)
    user["access_tier"] = _calculate_access_tier(user)
    user["updated_at"] = datetime.utcnow()
    
    # Generate student ID if profile is now complete
    if user["profile_complete"] and not user.get("student_id"):
        user["student_id"] = _generate_student_id(store)
    
    return user

def get_user_progress(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user onboarding progress."""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Calculate completion percentage
    steps_completed = 0
    if user["email_verified"]:
        steps_completed += 1
    if user["phone_verified"]:
        steps_completed += 1
    if user["profile_complete"]:
        steps_completed += 1
    
    completion_percentage = min(int((steps_completed / 3) * 100), 100)
    
    # Determine next steps
    next_steps = []
    if not user["email_verified"]:
        next_steps.append("Verify your email address")
    if not user["phone_verified"] and user.get("phone_number"):
        next_steps.append("Verify your phone number")
    if not user["profile_complete"]:
        if not user.get("phone_number"):
            next_steps.append("Add your phone number")
    if user["profile_complete"] and not user.get("student_id"):
        next_steps.append("Student ID will be assigned automatically")
    
    return {
        "completion_percentage": completion_percentage,
        "access_tier": user["access_tier"],
        "steps": {
            "email_verified": user["email_verified"],
            "phone_verified": user["phone_verified"],
            "profile_complete": user["profile_complete"],
            "student_id_assigned": bool(user.get("student_id"))
        },
        "next_steps": next_steps
    }

# Phone verification services
def send_phone_otp(store: dict[str, Any], data: PhoneOTPRequest) -> dict:
    """Send OTP to phone number."""
    # Find user with this phone number
    user = None
    for u in store[USERS_COLLECTION].values():
        if u.get("phone_number") == data.phone_number:
            user = u
            break
    
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Phone number not associated with any account")
    
    # Rate limiting check
    if user["phone_otp_attempts"] >= 3:
        from fastapi import HTTPException
        raise HTTPException(status_code=429, detail="Too many OTP requests. Please try again later")
    
    # Generate OTP
    otp_id = str(uuid.uuid4())
    otp_code = _generate_otp()
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=15)
    
    # Clean up expired OTPs for this phone number
    expired_otps = [
        otp_id for otp_id, otp in store[PHONE_OTPS_COLLECTION].items()
        if otp["phone_number"] == data.phone_number and otp["expires_at"] <= now
    ]
    for expired_id in expired_otps:
        del store[PHONE_OTPS_COLLECTION][expired_id]
    
    otp_record = {
        "id": otp_id,
        "phone_number": data.phone_number,
        "otp_code": otp_code,
        "method": data.method,
        "expires_at": expires_at,
        "verified": False,
        "attempts": 0,
        "created_at": now
    }
    
    store[PHONE_OTPS_COLLECTION][otp_id] = otp_record
    
    # Increment attempt counter
    user["phone_otp_attempts"] += 1
    user["updated_at"] = now
    
    # In production, send SMS/voice call here
    # if data.method == "sms":
    #     send_sms(data.phone_number, f"Your verification code is: {otp_code}")
    # elif data.method == "voice":
    #     make_voice_call(data.phone_number, otp_code)
    
    return {
        "message": f"OTP sent via {data.method}",
        "expires_in": 900,  # 15 minutes in seconds
        "attempts_remaining": max(0, 3 - user["phone_otp_attempts"])
    }

def verify_phone_otp(store: dict[str, Any], data: PhoneOTPVerificationRequest) -> dict:
    """Verify phone OTP code."""
    # Find active OTP for this phone number
    otp_record = None
    for otp in store[PHONE_OTPS_COLLECTION].values():
        if (otp["phone_number"] == data.phone_number and 
            not otp["verified"] and 
            otp["expires_at"] > datetime.utcnow()):
            otp_record = otp
            break
    
    if not otp_record:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="No active OTP found for this phone number")
    
    # Check attempt limit
    if otp_record["attempts"] >= 5:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Too many incorrect attempts")
    
    # Increment attempt counter
    otp_record["attempts"] += 1
    
    # Verify OTP code
    if otp_record["otp_code"] != data.otp_code:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid OTP code")
    
    # Mark OTP as verified
    otp_record["verified"] = True
    
    # Find and update user
    user = None
    for u in store[USERS_COLLECTION].values():
        if u.get("phone_number") == data.phone_number:
            user = u
            break
    
    if user:
        user["phone_verified"] = True
        user["access_tier"] = _calculate_access_tier(user)
        user["updated_at"] = datetime.utcnow()
        
        # Assign student ID if profile is complete
        if _is_profile_complete(user) and not user.get("student_id"):
            user["student_id"] = _generate_student_id(store)
            user["profile_complete"] = True
    
    return {
        "success": True,
        "message": "Phone number verified successfully",
        "new_tier": user["access_tier"] if user else None
    }

# Program services
def get_programs(store: dict[str, Any], category: str = None, search: str = None) -> list:
    """Get available programs."""
    programs = [p for p in store[PROGRAMS_COLLECTION].values() if p["active"]]
    
    # Filter by category
    if category:
        programs = [p for p in programs if p["category"] == category]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        programs = [
            p for p in programs 
            if search_lower in p["name"].lower() or search_lower in p.get("description", "").lower()
        ]
    
    # Sort by name
    programs.sort(key=lambda p: p["name"])
    
    return programs

# Dashboard services
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    users = list(store[USERS_COLLECTION].values())
    total = len(users)
    
    if total == 0:
        return {
            "total_registrations": 0,
            "email_verified_count": 0,
            "phone_verified_count": 0,
            "profile_complete_count": 0,
            "completion_rates": {
                "email_verification": 0.0,
                "phone_verification": 0.0,
                "profile_completion": 0.0
            }
        }
    
    email_verified_count = sum(1 for u in users if u["email_verified"])
    phone_verified_count = sum(1 for u in users if u["phone_verified"])
    profile_complete_count = sum(1 for u in users if u["profile_complete"])
    
    return {
        "total_registrations": total,
        "email_verified_count": email_verified_count,
        "phone_verified_count": phone_verified_count,
        "profile_complete_count": profile_complete_count,
        "completion_rates": {
            "email_verification": round((email_verified_count / total) * 100, 2),
            "phone_verification": round((phone_verified_count / total) * 100, 2),
            "profile_completion": round((profile_complete_count / total) * 100, 2)
        }
    }

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed programs first
    if not store[PROGRAMS_COLLECTION]:
        programs_data = [
            {
                "name": "Computer Science Bachelor",
                "description": "4-year undergraduate program in computer science and software engineering",
                "category": "undergraduate",
                "duration_months": 48,
                "active": True
            },
            {
                "name": "Data Science Master",
                "description": "Advanced graduate program focusing on machine learning and data analytics",
                "category": "graduate", 
                "duration_months": 24,
                "active": True
            },
            {
                "name": "Cybersecurity Certificate",
                "description": "Professional certificate in information security and ethical hacking",
                "category": "certificate",
                "duration_months": 6,
                "active": True
            },
            {
                "name": "Digital Marketing Bootcamp",
                "description": "Intensive continuing education program in digital marketing strategies",
                "category": "continuing_education",
                "duration_months": 3,
                "active": True
            },
            {
                "name": "Business Administration MBA",
                "description": "Master of Business Administration with focus on leadership and strategy",
                "category": "graduate",
                "duration_months": 36,
                "active": True
            }
        ]
        
        for program_data in programs_data:
            program_id = str(uuid.uuid4())
            now = datetime.utcnow()
            program = {
                "id": program_id,
                **program_data,
                "created_at": now,
                "updated_at": now
            }
            store[PROGRAMS_COLLECTION][program_id] = program
    
    # Seed users
    if not store[USERS_COLLECTION]:
        from datetime import date
        
        # Get a program ID for user interest
        program_ids = list(store[PROGRAMS_COLLECTION].keys())
        
        users_data = [
            {
                "email": "john.smith@email.com",
                "password": "SecurePass123!",
                "full_name": "John Smith",
                "date_of_birth": date(1995, 3, 15),
                "phone_number": "+1234567890",
                "program_interest": program_ids[0] if program_ids else None
            },
            {
                "email": "sarah.johnson@email.com", 
                "password": "MyPassword456@",
                "full_name": "Sarah Johnson",
                "date_of_birth": date(1992, 7, 22),
                "phone_number": "+1234567891",
                "program_interest": program_ids[1] if len(program_ids) > 1 else None
            },
            {
                "email": "mike.davis@email.com",
                "password": "StrongPass789#",
                "full_name": "Michael Davis", 
                "date_of_birth": date(1988, 11, 8),
                "phone_number": None,
                "program_interest": program_ids[2] if len(program_ids) > 2 else None
            },
            {
                "email": "emma.wilson@email.com",
                "password": "ComplexPass101$",
                "full_name": "Emma Wilson",
                "date_of_birth": date(1996, 5, 30),
                "phone_number": "+1234567893",
                "program_interest": None
            }
        ]
        
        for i, user_data in enumerate(users_data):
            user_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            # Create verified users with different completion levels
            is_email_verified = i < 3  # First 3 users have verified email
            is_phone_verified = i < 2  # First 2 users have verified phone
            profile_complete = _is_profile_complete(user_data)
            
            user = {
                "id": user_id,
                "email": user_data["email"],
                "password_hash": _hash_password(user_data["password"]),
                "full_name": user_data["full_name"],
                "date_of_birth": user_data["date_of_birth"],
                "phone_number": user_data["phone_number"],
                "student_id": None,
                "program_interest": user_data["program_interest"],
                "email_verified": is_email_verified,
                "phone_verified": is_phone_verified,
                "profile_complete": profile_complete,
                "access_tier": 0,
                "email_verification_attempts": 0,
                "phone_otp_attempts": 0,
                "created_at": now - timedelta(days=i+1),  # Stagger creation dates
                "updated_at": now - timedelta(days=i+1)
            }
            
            # Calculate access tier and assign student ID if appropriate
            user["access_tier"] = _calculate_access_tier(user)
            if user["profile_complete"] and user["phone_verified"] and user["email_verified"]:
                user["student_id"] = _generate_student_id(store)
            
            store[USERS_COLLECTION][user_id] = user