import uuid
import hashlib
import secrets
import re
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import RegisterRequest, UpdateProfileRequest

STUDENTS_COLLECTION = "students"
TOKENS_COLLECTION = "email_verification_tokens"
LOGIN_ATTEMPTS_COLLECTION = "login_attempts"
SESSIONS_COLLECTION = "sessions"

# Simple password hashing (in production, use bcrypt)
def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000)
    return f"{salt}${hashed.hex()}"


def _verify_password(password: str, password_hash: str) -> bool:
    try:
        salt, stored_hash = password_hash.split('$')
        computed_hash = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000)
        return computed_hash.hex() == stored_hash
    except (ValueError, AttributeError):
        return False


def _generate_token() -> str:
    return secrets.token_hex(32)


def _generate_jwt_token() -> str:
    return secrets.token_hex(64)


def _get_account_status(student: dict) -> str:
    if not student.get("email_verified"):
        return "pending_verification"
    locked_until = student.get("locked_until")
    if locked_until and locked_until > datetime.utcnow():
        return "locked"
    return "active"


def _student_to_profile(student: dict) -> dict:
    return {
        "id": student["id"],
        "email": student["email"],
        "first_name": student["first_name"],
        "last_name": student["last_name"],
        "phone": student.get("phone"),
        "student_id": student["student_id"],
        "email_verified": student["email_verified"],
        "account_status": _get_account_status(student),
        "created_at": student["created_at"],
        "updated_at": student["updated_at"],
    }


def register_student(store: dict[str, Any], data: RegisterRequest) -> dict:
    # Check email uniqueness
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "Email already registered", "status_code": 400}
    
    # Check student_id uniqueness
    for student in store[STUDENTS_COLLECTION].values():
        if student["student_id"] == data.student_id:
            return {"error": "Student ID already registered", "status_code": 400}
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        "email": data.email.lower(),
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "student_id": data.student_id,
        "email_verified": False,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][student_id] = student
    
    # Create verification token
    token = _generate_token()
    token_record = {
        "id": str(uuid.uuid4()),
        "student_id": student_id,
        "token": token,
        "expires_at": now + timedelta(hours=24),
        "used": False,
        "created_at": now,
    }
    store[TOKENS_COLLECTION][token_record["id"]] = token_record
    
    # In production, send email here
    print(f"[EMAIL] Verification token for {data.email}: {token}")
    
    return {
        "id": student_id,
        "email": data.email,
        "message": "Registration successful. Please check your email to verify your account."
    }


def verify_email(store: dict[str, Any], token: str) -> dict:
    # Find token
    token_record = None
    for t in store[TOKENS_COLLECTION].values():
        if t["token"] == token:
            token_record = t
            break
    
    if not token_record:
        return {"error": "Invalid verification token", "status_code": 404}
    
    if token_record["used"]:
        return {"error": "Token has already been used", "status_code": 400}
    
    if token_record["expires_at"] < datetime.utcnow():
        return {"error": "Verification token has expired", "status_code": 400}
    
    # Mark token as used
    token_record["used"] = True
    
    # Update student
    student = store[STUDENTS_COLLECTION].get(token_record["student_id"])
    if not student:
        return {"error": "Student not found", "status_code": 404}
    
    student["email_verified"] = True
    student["updated_at"] = datetime.utcnow()
    
    return {
        "message": "Email verified successfully",
        "verified": True
    }


def resend_verification(store: dict[str, Any], email: str) -> dict:
    # Find student by email
    student = None
    for s in store[STUDENTS_COLLECTION].values():
        if s["email"].lower() == email.lower():
            student = s
            break
    
    if not student:
        return {"error": "Student not found", "status_code": 404}
    
    if student["email_verified"]:
        return {"error": "Email is already verified", "status_code": 400}
    
    # Check rate limit (3 requests per hour)
    one_hour_ago = datetime.utcnow() - timedelta(hours=1)
    recent_tokens = [
        t for t in store[TOKENS_COLLECTION].values()
        if t["student_id"] == student["id"] and t["created_at"] > one_hour_ago
    ]
    
    if len(recent_tokens) >= 3:
        return {"error": "Rate limit exceeded. Please try again later.", "status_code": 400}
    
    # Invalidate old tokens
    for t in store[TOKENS_COLLECTION].values():
        if t["student_id"] == student["id"] and not t["used"]:
            t["used"] = True
    
    # Create new token
    now = datetime.utcnow()
    token = _generate_token()
    token_record = {
        "id": str(uuid.uuid4()),
        "student_id": student["id"],
        "token": token,
        "expires_at": now + timedelta(hours=24),
        "used": False,
        "created_at": now,
    }
    store[TOKENS_COLLECTION][token_record["id"]] = token_record
    
    # In production, send email here
    print(f"[EMAIL] New verification token for {email}: {token}")
    
    return {"message": "Verification email resent"}


def login_student(store: dict[str, Any], email: str, password: str, ip_address: str, user_agent: str) -> dict:
    # Find student by email
    student = None
    for s in store[STUDENTS_COLLECTION].values():
        if s["email"].lower() == email.lower():
            student = s
            break
    
    if not student:
        # Record failed attempt without student_id
        return {"error": "Invalid credentials", "status_code": 401}
    
    now = datetime.utcnow()
    
    # Check if account is locked
    if student.get("locked_until") and student["locked_until"] > now:
        _record_login_attempt(store, student["id"], ip_address, user_agent, False, "account_locked")
        return {"error": "Account is locked. Please try again later.", "status_code": 403}
    
    # Check if email is verified
    if not student["email_verified"]:
        _record_login_attempt(store, student["id"], ip_address, user_agent, False, "email_not_verified")
        return {"error": "Please verify your email before logging in", "status_code": 401}
    
    # Verify password
    if not _verify_password(password, student["password_hash"]):
        student["failed_login_attempts"] = student.get("failed_login_attempts", 0) + 1
        
        # Lock account if 5+ failed attempts
        if student["failed_login_attempts"] >= 5:
            student["locked_until"] = now + timedelta(minutes=30)
        
        student["updated_at"] = now
        _record_login_attempt(store, student["id"], ip_address, user_agent, False, "invalid_credentials")
        return {"error": "Invalid credentials", "status_code": 401}
    
    # Successful login - reset failed attempts
    student["failed_login_attempts"] = 0
    student["locked_until"] = None
    student["updated_at"] = now
    
    # Create session
    token = _generate_jwt_token()
    session = {
        "id": str(uuid.uuid4()),
        "student_id": student["id"],
        "token": token,
        "expires_at": now + timedelta(minutes=30),
        "created_at": now,
    }
    store[SESSIONS_COLLECTION][session["id"]] = session
    
    _record_login_attempt(store, student["id"], ip_address, user_agent, True, None)
    
    return {
        "token": token,
        "student": _student_to_profile(student)
    }


def _record_login_attempt(store: dict[str, Any], student_id: str, ip_address: str, user_agent: str, success: bool, failure_reason: Optional[str]) -> None:
    attempt = {
        "id": str(uuid.uuid4()),
        "student_id": student_id,
        "ip_address": ip_address,
        "user_agent": user_agent if user_agent else None,
        "success": success,
        "failure_reason": failure_reason,
        "attempted_at": datetime.utcnow(),
    }
    store[LOGIN_ATTEMPTS_COLLECTION][attempt["id"]] = attempt


def logout_student(store: dict[str, Any], token: str) -> None:
    # Find and remove session
    session_to_remove = None
    for session_id, session in store[SESSIONS_COLLECTION].items():
        if session["token"] == token:
            session_to_remove = session_id
            break
    
    if session_to_remove:
        del store[SESSIONS_COLLECTION][session_to_remove]


def get_session(store: dict[str, Any], token: str) -> dict:
    # Find session by token
    session = None
    for s in store[SESSIONS_COLLECTION].values():
        if s["token"] == token:
            session = s
            break
    
    if not session:
        return {"error": "Invalid session", "status_code": 401}
    
    if session["expires_at"] < datetime.utcnow():
        return {"error": "Session expired", "status_code": 401}
    
    student = store[STUDENTS_COLLECTION].get(session["student_id"])
    if not student:
        return {"error": "Student not found", "status_code": 401}
    
    return {
        "authenticated": True,
        "student": _student_to_profile(student),
        "expires_at": session["expires_at"]
    }


def get_student_profile(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    return _student_to_profile(student)


def update_student_profile(store: dict[str, Any], student_id: str, data: UpdateProfileRequest) -> dict:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return {"error": "Student not found", "status_code": 404}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check student_id uniqueness if being changed
    if "student_id" in update_data and update_data["student_id"] != student["student_id"]:
        for s in store[STUDENTS_COLLECTION].values():
            if s["id"] != student_id and s["student_id"] == update_data["student_id"]:
                return {"error": "Student ID already in use", "status_code": 400}
    
    for field, value in update_data.items():
        student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    
    return _student_to_profile(student)


def check_profile_exists(store: dict[str, Any], email: str) -> bool:
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"].lower() == email.lower():
            return True
    return False


def change_password(store: dict[str, Any], student_id: str, current_password: str, new_password: str) -> dict:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return {"error": "Student not found", "status_code": 404}
    
    # Verify current password
    if not _verify_password(current_password, student["password_hash"]):
        return {"error": "Current password is incorrect", "status_code": 400}
    
    # Validate new password complexity
    if not re.match(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$', new_password):
        return {"error": "New password must contain at least 1 uppercase, 1 lowercase, and 1 number", "status_code": 400}
    
    student["password_hash"] = _hash_password(new_password)
    student["updated_at"] = datetime.utcnow()
    
    return {"message": "Password changed successfully"}


def get_login_history(store: dict[str, Any], student_id: str, page: int = 1, page_size: int = 10) -> dict:
    attempts = [
        a for a in store[LOGIN_ATTEMPTS_COLLECTION].values()
        if a["student_id"] == student_id
    ]
    
    # Sort by attempted_at descending
    attempts.sort(key=lambda a: a["attempted_at"], reverse=True)
    
    total = len(attempts)
    start = (page - 1) * page_size
    paginated = attempts[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[STUDENTS_COLLECTION]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create verified student
    student1_id = str(uuid.uuid4())
    student1 = {
        "id": student1_id,
        "email": "john.doe@university.edu",
        "password_hash": _hash_password("Password123"),
        "first_name": "John",
        "last_name": "Doe",
        "phone": "1234567890",
        "student_id": "STU001",
        "email_verified": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store[STUDENTS_COLLECTION][student1_id] = student1
    
    # Create unverified student
    student2_id = str(uuid.uuid4())
    student2 = {
        "id": student2_id,
        "email": "jane.smith@university.edu",
        "password_hash": _hash_password("SecurePass1"),
        "first_name": "Jane",
        "last_name": "Smith",
        "phone": "0987654321",
        "student_id": "STU002",
        "email_verified": False,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    store[STUDENTS_COLLECTION][student2_id] = student2
    
    # Create verification token for unverified student
    token = _generate_token()
    token_record = {
        "id": str(uuid.uuid4()),
        "student_id": student2_id,
        "token": token,
        "expires_at": now + timedelta(hours=24),
        "used": False,
        "created_at": now - timedelta(days=7),
    }
    store[TOKENS_COLLECTION][token_record["id"]] = token_record
    
    # Create locked student
    student3_id = str(uuid.uuid4())
    student3 = {
        "id": student3_id,
        "email": "bob.wilson@university.edu",
        "password_hash": _hash_password("TestPass99"),
        "first_name": "Bob",
        "last_name": "Wilson",
        "phone": None,
        "student_id": "STU003",
        "email_verified": True,
        "failed_login_attempts": 5,
        "locked_until": now + timedelta(minutes=15),
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(hours=1),
    }
    store[STUDENTS_COLLECTION][student3_id] = student3
    
    # Create login history for student1
    for i in range(5):
        attempt = {
            "id": str(uuid.uuid4()),
            "student_id": student1_id,
            "ip_address": "192.168.1.100",
            "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
            "success": True,
            "failure_reason": None,
            "attempted_at": now - timedelta(days=i),
        }
        store[LOGIN_ATTEMPTS_COLLECTION][attempt["id"]] = attempt
    
    # Create failed login attempts for student3
    for i in range(5):
        attempt = {
            "id": str(uuid.uuid4()),
            "student_id": student3_id,
            "ip_address": "10.0.0.50",
            "user_agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
            "success": False,
            "failure_reason": "invalid_credentials",
            "attempted_at": now - timedelta(hours=1, minutes=i),
        }
        store[LOGIN_ATTEMPTS_COLLECTION][attempt["id"]] = attempt
    
    print("[SEED] Sample data created:")
    print(f"  - Verified student: john.doe@university.edu (Password123)")
    print(f"  - Unverified student: jane.smith@university.edu (SecurePass1)")
    print(f"  - Locked student: bob.wilson@university.edu (TestPass99)")