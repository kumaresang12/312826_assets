import uuid
import hashlib
import secrets
import base64
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import StudentRegistrationRequest, StudentUpdateRequest

_STUDENTS = "students"
_EMAIL_VERIFICATIONS = "email_verifications"
_DEPARTMENTS = "departments"
_AUDIT_LOGS = "audit_logs"


def _hash_password(password: str) -> str:
    """Simple password hashing using SHA-256 with salt (for demo purposes)."""
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256((salt + password).encode()).hexdigest()
    return f"{salt}:{hashed}"


def _verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash."""
    try:
        salt, hashed = password_hash.split(":")
        return hashlib.sha256((salt + password).encode()).hexdigest() == hashed
    except ValueError:
        return False


def _generate_otp() -> str:
    """Generate a cryptographically random 6-digit OTP."""
    return str(secrets.randbelow(900000) + 100000)


def _generate_token(student_id: str) -> str:
    """Generate a simple JWT-like token (for demo purposes)."""
    payload = f"{student_id}:{datetime.utcnow().isoformat()}:{secrets.token_hex(16)}"
    return base64.urlsafe_b64encode(payload.encode()).decode()


def create_audit_log(
    store: dict[str, Any],
    student_id: str,
    action: str,
    entity_type: str,
    old_values: Optional[dict] = None,
    new_values: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Create an audit log entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        "action": action,
        "entity_type": entity_type,
        "old_values": old_values,
        "new_values": new_values,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "timestamp": now,
    }
    store[_AUDIT_LOGS][record_id] = record
    return record


def register_student(
    store: dict[str, Any],
    data: StudentRegistrationRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Register a new student."""
    # Validate terms acceptance
    if not data.terms_accepted or not data.privacy_accepted:
        return {"error": "terms_not_accepted"}
    
    # Check email uniqueness (case-insensitive)
    email_lower = data.email.lower()
    for student in store[_STUDENTS].values():
        if student["email"] == email_lower:
            return {"error": "email_exists"}
    
    # Check employee_id uniqueness (case-insensitive, stored uppercase)
    employee_id_upper = data.employee_id.upper()
    for student in store[_STUDENTS].values():
        if student["employee_id"] == employee_id_upper:
            return {"error": "employee_id_exists"}
    
    # Create student record
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student_data = data.model_dump()
    password = student_data.pop("password")
    
    student = {
        "id": student_id,
        "email": email_lower,
        "first_name": student_data["first_name"],
        "last_name": student_data["last_name"],
        "phone": student_data["phone"],
        "employee_id": employee_id_upper,
        "department": student_data["department"],
        "password_hash": _hash_password(password),
        "profile_photo_url": None,
        "bio": None,
        "manager_email": student_data.get("manager_email"),
        "start_date": student_data.get("start_date"),
        "status": "pending",
        "terms_accepted": student_data["terms_accepted"],
        "privacy_accepted": student_data["privacy_accepted"],
        "email_verified": False,
        "created_at": now,
        "updated_at": now,
        "last_login": None,
    }
    store[_STUDENTS][student_id] = student
    
    # Generate OTP
    otp = _generate_otp()
    otp_expires_at = now + timedelta(minutes=15)
    
    verification_id = str(uuid.uuid4())
    verification = {
        "id": verification_id,
        "student_id": student_id,
        "otp": otp,
        "expires_at": otp_expires_at,
        "verified": False,
        "created_at": now,
    }
    store[_EMAIL_VERIFICATIONS][verification_id] = verification
    
    # Create audit log
    create_audit_log(
        store,
        student_id,
        "profile_created",
        "Student",
        None,
        {"email": email_lower, "first_name": student["first_name"], "last_name": student["last_name"]},
        ip_address,
        user_agent
    )
    
    # In a real app, send email with OTP here
    print(f"[EMAIL] OTP for {email_lower}: {otp}")
    
    return {
        "id": student_id,
        "email": email_lower,
        "message": "Registration successful. Please verify your email.",
        "otp_expires_at": otp_expires_at,
    }


def verify_email(
    store: dict[str, Any],
    email: str,
    otp: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Verify email with OTP."""
    email_lower = email.lower()
    
    # Find student by email
    student = None
    for s in store[_STUDENTS].values():
        if s["email"] == email_lower:
            student = s
            break
    
    if not student:
        return {"error": "student_not_found"}
    
    # Find latest verification for this student
    verification = None
    for v in store[_EMAIL_VERIFICATIONS].values():
        if v["student_id"] == student["id"] and not v["verified"]:
            if verification is None or v["created_at"] > verification["created_at"]:
                verification = v
    
    if not verification:
        return {"error": "otp_not_found"}
    
    # Check expiry
    now = datetime.utcnow()
    if now > verification["expires_at"]:
        return {"error": "otp_expired"}
    
    # Check OTP
    if verification["otp"] != otp:
        return {"error": "invalid_otp"}
    
    # Mark verification as complete
    verification["verified"] = True
    
    # Update student
    student["email_verified"] = True
    student["status"] = "active"
    student["updated_at"] = now
    
    # Create audit log
    create_audit_log(
        store,
        student["id"],
        "email_verified",
        "Student",
        {"email_verified": False, "status": "pending"},
        {"email_verified": True, "status": "active"},
        ip_address,
        user_agent
    )
    
    # In a real app, send welcome email here
    print(f"[EMAIL] Welcome email sent to {email_lower}")
    
    return {
        "message": "Email verified successfully",
        "email_verified": True,
        "status": "active",
    }


def resend_otp(store: dict[str, Any], email: str) -> dict:
    """Resend OTP to email."""
    email_lower = email.lower()
    
    # Find student by email
    student = None
    for s in store[_STUDENTS].values():
        if s["email"] == email_lower:
            student = s
            break
    
    if not student:
        return {"error": "student_not_found"}
    
    # Invalidate existing OTPs
    for v in store[_EMAIL_VERIFICATIONS].values():
        if v["student_id"] == student["id"] and not v["verified"]:
            v["verified"] = True  # Mark as used/invalid
    
    # Generate new OTP
    now = datetime.utcnow()
    otp = _generate_otp()
    otp_expires_at = now + timedelta(minutes=15)
    
    verification_id = str(uuid.uuid4())
    verification = {
        "id": verification_id,
        "student_id": student["id"],
        "otp": otp,
        "expires_at": otp_expires_at,
        "verified": False,
        "created_at": now,
    }
    store[_EMAIL_VERIFICATIONS][verification_id] = verification
    
    # In a real app, send email with OTP here
    print(f"[EMAIL] New OTP for {email_lower}: {otp}")
    
    return {
        "message": "OTP resent successfully",
        "otp_expires_at": otp_expires_at,
    }


def login_student(
    store: dict[str, Any],
    email: str,
    password: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Authenticate student and return JWT token."""
    email_lower = email.lower()
    
    # Find student by email
    student = None
    for s in store[_STUDENTS].values():
        if s["email"] == email_lower:
            student = s
            break
    
    if not student:
        return {"error": "student_not_found"}
    
    # Check email verified
    if not student["email_verified"]:
        return {"error": "email_not_verified"}
    
    # Verify password
    if not _verify_password(password, student["password_hash"]):
        return {"error": "invalid_password"}
    
    # Update last login
    now = datetime.utcnow()
    student["last_login"] = now
    student["updated_at"] = now
    
    # Generate token
    access_token = _generate_token(student["id"])
    
    # Create audit log
    create_audit_log(
        store,
        student["id"],
        "login",
        "Student",
        None,
        {"last_login": now.isoformat() + "Z"},
        ip_address,
        user_agent
    )
    
    # Prepare student response (exclude password_hash)
    student_response = {k: v for k, v in student.items() if k != "password_hash"}
    
    return {
        "access_token": access_token,
        "token_type": "Bearer",
        "expires_in": 3600,
        "student": student_response,
    }


def logout_student(
    store: dict[str, Any],
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Log out student session."""
    # In a real app, would invalidate the token
    # For demo, just return success
    return {"message": "Logged out successfully"}


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID."""
    student = store[_STUDENTS].get(student_id)
    if not student:
        return None
    # Exclude password_hash from response
    return {k: v for k, v in student.items() if k != "password_hash"}


def update_student(
    store: dict[str, Any],
    student_id: str,
    data: StudentUpdateRequest,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> Optional[dict]:
    """Update student profile (only allowed fields)."""
    student = store[_STUDENTS].get(student_id)
    if not student:
        return None
    
    # Capture old values for audit
    old_values = {}
    new_values = {}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field in student:
            old_values[field] = student[field]
            student[field] = value
            new_values[field] = value
    
    student["updated_at"] = datetime.utcnow()
    
    # Create audit log if there were changes
    if new_values:
        create_audit_log(
            store,
            student_id,
            "profile_updated",
            "Student",
            old_values,
            new_values,
            ip_address,
            user_agent
        )
    
    # Exclude password_hash from response
    return {k: v for k, v in student.items() if k != "password_hash"}


def upload_profile_photo(
    store: dict[str, Any],
    student_id: str,
    filename: str,
    content: bytes,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> dict:
    """Upload and set profile photo."""
    student = store[_STUDENTS].get(student_id)
    if not student:
        return {"error": "student_not_found"}
    
    # In a real app, upload to S3/storage service
    # For demo, generate a mock URL
    photo_id = str(uuid.uuid4())
    profile_photo_url = f"/uploads/photos/{student_id}/{photo_id}_{filename}"
    
    old_url = student.get("profile_photo_url")
    student["profile_photo_url"] = profile_photo_url
    student["updated_at"] = datetime.utcnow()
    
    # Create audit log
    create_audit_log(
        store,
        student_id,
        "photo_uploaded",
        "Student",
        {"profile_photo_url": old_url},
        {"profile_photo_url": profile_photo_url},
        ip_address,
        user_agent
    )
    
    return {"profile_photo_url": profile_photo_url}


def list_departments(store: dict[str, Any]) -> dict:
    """List all departments."""
    departments = list(store[_DEPARTMENTS].values())
    return {"departments": departments}


def list_audit_logs(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    action: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List audit logs with filtering and pagination."""
    items = list(store[_AUDIT_LOGS].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by action
    if action:
        items = [i for i in items if i.get("action") == action]
    
    # Sort by timestamp descending
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed departments
    if not store[_DEPARTMENTS]:
        departments_data = [
            {"name": "Retail", "code": "RET", "description": "Retail operations and sales"},
            {"name": "HR", "code": "HR", "description": "Human Resources department"},
            {"name": "Logistics", "code": "LOG", "description": "Logistics and supply chain"},
            {"name": "Finance", "code": "FIN", "description": "Finance and accounting"},
            {"name": "IT", "code": "IT", "description": "Information Technology"},
            {"name": "Marketing", "code": "MKT", "description": "Marketing and communications"},
            {"name": "Operations", "code": "OPS", "description": "Operations management"},
        ]
        for dept in departments_data:
            dept_id = str(uuid.uuid4())
            store[_DEPARTMENTS][dept_id] = {
                "id": dept_id,
                **dept,
            }
    
    # Seed sample students (already verified)
    if not store[_STUDENTS]:
        now = datetime.utcnow()
        
        sample_students = [
            {
                "email": "alice.johnson@umbrella.com",
                "first_name": "Alice",
                "last_name": "Johnson",
                "phone": "+14155551234",
                "employee_id": "EMP001",
                "department": "IT",
                "password": "Password123!",
                "manager_email": "bob.smith@umbrella.com",
                "start_date": (now - timedelta(days=90)).date(),
                "email_verified": True,
                "status": "active",
            },
            {
                "email": "bob.smith@umbrella.com",
                "first_name": "Bob",
                "last_name": "Smith",
                "phone": "+14155552345",
                "employee_id": "EMP002",
                "department": "HR",
                "password": "Secure456!",
                "manager_email": None,
                "start_date": (now - timedelta(days=180)).date(),
                "email_verified": True,
                "status": "active",
            },
            {
                "email": "carol.white@umbrella.com",
                "first_name": "Carol",
                "last_name": "White",
                "phone": "+14155553456",
                "employee_id": "EMP003",
                "department": "Finance",
                "password": "Finance789!",
                "manager_email": "bob.smith@umbrella.com",
                "start_date": (now - timedelta(days=30)).date(),
                "email_verified": True,
                "status": "active",
            },
            {
                "email": "david.brown@umbrella.com",
                "first_name": "David",
                "last_name": "Brown",
                "phone": "+14155554567",
                "employee_id": "EMP004",
                "department": "Marketing",
                "password": "Market321!",
                "manager_email": "carol.white@umbrella.com",
                "start_date": None,
                "email_verified": False,
                "status": "pending",
            },
        ]
        
        for student_data in sample_students:
            student_id = str(uuid.uuid4())
            student = {
                "id": student_id,
                "email": student_data["email"],
                "first_name": student_data["first_name"],
                "last_name": student_data["last_name"],
                "phone": student_data["phone"],
                "employee_id": student_data["employee_id"],
                "department": student_data["department"],
                "password_hash": _hash_password(student_data["password"]),
                "profile_photo_url": None,
                "bio": None,
                "manager_email": student_data["manager_email"],
                "start_date": student_data["start_date"],
                "status": student_data["status"],
                "terms_accepted": True,
                "privacy_accepted": True,
                "email_verified": student_data["email_verified"],
                "created_at": now - timedelta(days=7),
                "updated_at": now - timedelta(days=1),
                "last_login": now - timedelta(hours=2) if student_data["email_verified"] else None,
            }
            store[_STUDENTS][student_id] = student
            
            # Create audit log for each student
            create_audit_log(
                store,
                student_id,
                "profile_created",
                "Student",
                None,
                {"email": student["email"], "first_name": student["first_name"], "last_name": student["last_name"]},
                "192.168.1.1",
                "Mozilla/5.0 (Seed Data)"
            )
            
            if student_data["email_verified"]:
                create_audit_log(
                    store,
                    student_id,
                    "email_verified",
                    "Student",
                    {"email_verified": False},
                    {"email_verified": True},
                    "192.168.1.1",
                    "Mozilla/5.0 (Seed Data)"
                )
        
        # Create pending OTP for David Brown
        david = None
        for s in store[_STUDENTS].values():
            if s["email"] == "david.brown@umbrella.com":
                david = s
                break
        
        if david:
            verification_id = str(uuid.uuid4())
            store[_EMAIL_VERIFICATIONS][verification_id] = {
                "id": verification_id,
                "student_id": david["id"],
                "otp": "123456",  # Known OTP for testing
                "expires_at": now + timedelta(minutes=15),
                "verified": False,
                "created_at": now,
            }
            print(f"[SEED] Test OTP for david.brown@umbrella.com: 123456")