import uuid
import hashlib
import secrets
from datetime import datetime, timedelta, date
from typing import Any, Optional
from fastapi import HTTPException, UploadFile
from src.schemas import (
    StudentRegisterRequest, StudentLoginRequest, StudentUpdateRequest,
    VerifyEmailRequest, ForgotPasswordRequest, ResetPasswordRequest,
    ChangePasswordRequest, CompleteStepRequest
)
from src.database import get_store

STUDENTS_COLLECTION = "students"
TOKENS_COLLECTION = "verification_tokens"
STEPS_COLLECTION = "onboarding_steps"
LOGS_COLLECTION = "audit_logs"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 with salt."""
    salt = secrets.token_hex(16)
    pwd_hash = hashlib.sha256((password + salt).encode()).hexdigest()
    return f"{salt}:{pwd_hash}"

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    try:
        salt, pwd_hash = hashed.split(":", 1)
        return hashlib.sha256((password + salt).encode()).hexdigest() == pwd_hash
    except ValueError:
        return False

def _generate_student_id(store: dict[str, Any]) -> str:
    """Generate unique student ID as STU-XXXXXX."""
    count = len(store[STUDENTS_COLLECTION])
    return f"STU-{count + 1:06d}"

def _calculate_profile_completion(student: dict) -> int:
    """Calculate profile completion percentage."""
    optional_fields = [
        "phone", "date_of_birth", "program", "year_of_study", "gpa",
        "address_line1", "city", "state", "postal_code", "country",
        "profile_picture_url"
    ]
    filled = sum(1 for field in optional_fields if student.get(field) is not None)
    return min(int((filled / len(optional_fields)) * 100), 100)

def _create_audit_log(store: dict[str, Any], student_id: Optional[str], action: str,
                     resource_type: str, resource_id: Optional[str], ip_address: str,
                     user_agent: Optional[str], details: Optional[dict] = None) -> dict:
    """Create audit log entry."""
    log_id = str(uuid.uuid4())
    log = {
        "id": log_id,
        "student_id": student_id,
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "details": details,
        "created_at": datetime.utcnow()
    }
    store[LOGS_COLLECTION][log_id] = log
    return log

def _generate_token(token_type: str) -> str:
    """Generate secure random token."""
    return secrets.token_urlsafe(32)

def _create_verification_token(store: dict[str, Any], student_id: str, token_type: str, expires_in_hours: int = 24) -> str:
    """Create verification token."""
    token_id = str(uuid.uuid4())
    token_value = _generate_token(token_type)
    token = {
        "id": token_id,
        "student_id": student_id,
        "token": token_value,
        "token_type": token_type,
        "expires_at": datetime.utcnow() + timedelta(hours=expires_in_hours),
        "used_at": None,
        "created_at": datetime.utcnow()
    }
    store[TOKENS_COLLECTION][token_id] = token
    return token_value

def _use_verification_token(store: dict[str, Any], token_value: str, token_type: str) -> Optional[dict]:
    """Use and invalidate verification token."""
    for token in store[TOKENS_COLLECTION].values():
        if (token["token"] == token_value and
            token["token_type"] == token_type and
            token["used_at"] is None and
            token["expires_at"] > datetime.utcnow()):
            token["used_at"] = datetime.utcnow()
            return token
    return None

def register_student(store: dict[str, Any], data: StudentRegisterRequest, ip_address: str, user_agent: Optional[str]) -> dict:
    """Register new student account."""
    # Check for existing email
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": None,
        "date_of_birth": None,
        "student_id": _generate_student_id(store),
        "program": None,
        "year_of_study": None,
        "gpa": None,
        "address_line1": None,
        "address_line2": None,
        "city": None,
        "state": None,
        "postal_code": None,
        "country": None,
        "profile_picture_url": None,
        "email_verified": False,
        "profile_completion_percentage": 0,
        "status": "pending_verification",
        "created_at": now,
        "updated_at": now
    }
    
    student["profile_completion_percentage"] = _calculate_profile_completion(student)
    store[STUDENTS_COLLECTION][student_id] = student
    
    # Create verification token
    _create_verification_token(store, student_id, "email_verification", 24)
    
    # Create onboarding steps
    _create_onboarding_steps(store, student_id)
    
    # Log registration
    _create_audit_log(store, student_id, "register", "student", student_id, ip_address, user_agent)
    
    return student

def login_student(store: dict[str, Any], data: StudentLoginRequest, ip_address: str, user_agent: Optional[str]) -> dict:
    """Login student with credentials."""
    student = None
    for s in store[STUDENTS_COLLECTION].values():
        if s["email"] == data.email:
            student = s
            break
    
    if not student or not _verify_password(data.password, student["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate JWT-like token (simplified)
    token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=24)
    
    # Log login
    _create_audit_log(store, student["id"], "login", "student", student["id"], ip_address, user_agent)
    
    return {
        "token": token,
        "student": student,
        "expires_at": expires_at
    }

def verify_email(store: dict[str, Any], data: VerifyEmailRequest, ip_address: str, user_agent: Optional[str]) -> dict:
    """Verify student email with token."""
    token = _use_verification_token(store, data.token, "email_verification")
    if not token:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    
    student = store[STUDENTS_COLLECTION].get(token["student_id"])
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    student["email_verified"] = True
    student["status"] = "active"
    student["updated_at"] = datetime.utcnow()
    
    # Log verification
    _create_audit_log(store, student["id"], "email_verify", "student", student["id"], ip_address, user_agent)
    
    return {"message": "Email verified successfully"}

def forgot_password(store: dict[str, Any], data: ForgotPasswordRequest, ip_address: str, user_agent: Optional[str]) -> dict:
    """Request password reset token."""
    student = None
    for s in store[STUDENTS_COLLECTION].values():
        if s["email"] == data.email:
            student = s
            break
    
    if not student:
        raise HTTPException(status_code=404, detail="Email not found")
    
    # Create password reset token
    _create_verification_token(store, student["id"], "password_reset", 1)
    
    # Log password reset request
    _create_audit_log(store, student["id"], "password_reset", "student", student["id"], ip_address, user_agent,
                     {"action": "requested"})
    
    return {"message": "Password reset email sent"}

def reset_password(store: dict[str, Any], data: ResetPasswordRequest, ip_address: str, user_agent: Optional[str]) -> dict:
    """Reset password with token."""
    token = _use_verification_token(store, data.token, "password_reset")
    if not token:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    student = store[STUDENTS_COLLECTION].get(token["student_id"])
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    student["password_hash"] = _hash_password(data.new_password)
    student["updated_at"] = datetime.utcnow()
    
    # Log password reset
    _create_audit_log(store, student["id"], "password_reset", "student", student["id"], ip_address, user_agent,
                     {"action": "completed"})
    
    return {"message": "Password reset successfully"}

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student profile by ID."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student:
        student["profile_completion_percentage"] = _calculate_profile_completion(student)
    return student

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest, ip_address: str, user_agent: Optional[str]) -> Optional[dict]:
    """Update student profile."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        student[field] = value
    
    student["profile_completion_percentage"] = _calculate_profile_completion(student)
    student["updated_at"] = datetime.utcnow()
    
    # Log profile update
    _create_audit_log(store, student_id, "profile_update", "student", student_id, ip_address, user_agent,
                     {"updated_fields": list(update_data.keys())})
    
    return student

def upload_profile_picture(store: dict[str, Any], student_id: str, file: UploadFile, ip_address: str, user_agent: Optional[str]) -> dict:
    """Upload student profile picture."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate file type
    if file.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(status_code=400, detail="Only JPG and PNG files are allowed")
    
    # Validate file size (5MB max)
    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be less than 5MB")
    
    # Simulate file upload to cloud storage
    file_url = f"https://cdn.example.com/profiles/{student_id}/{secrets.token_hex(8)}.jpg"
    
    student["profile_picture_url"] = file_url
    student["profile_completion_percentage"] = _calculate_profile_completion(student)
    student["updated_at"] = datetime.utcnow()
    
    # Log profile picture upload
    _create_audit_log(store, student_id, "profile_update", "student", student_id, ip_address, user_agent,
                     {"action": "profile_picture_uploaded"})
    
    return {"profile_picture_url": file_url}

def change_password(store: dict[str, Any], student_id: str, data: ChangePasswordRequest, ip_address: str, user_agent: Optional[str]) -> dict:
    """Change student password."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    if not _verify_password(data.current_password, student["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    student["password_hash"] = _hash_password(data.new_password)
    student["updated_at"] = datetime.utcnow()
    
    # Log password change
    _create_audit_log(store, student_id, "password_change", "student", student_id, ip_address, user_agent)
    
    return {"message": "Password changed successfully"}

def _create_onboarding_steps(store: dict[str, Any], student_id: str) -> None:
    """Create default onboarding steps for new student."""
    steps_data = [
        {"step_name": "Verify Email", "step_description": "Verify your email address to activate your account", "step_order": 1, "is_required": True},
        {"step_name": "Complete Profile", "step_description": "Fill in your personal information and upload a profile picture", "step_order": 2, "is_required": True},
        {"step_name": "Select Program", "step_description": "Choose your academic program and year of study", "step_order": 3, "is_required": True},
        {"step_name": "Add Address", "step_description": "Provide your current address information", "step_order": 4, "is_required": False},
        {"step_name": "Upload Documents", "step_description": "Upload required academic documents and ID", "step_order": 5, "is_required": True}
    ]
    
    for step_data in steps_data:
        step_id = str(uuid.uuid4())
        now = datetime.utcnow()
        step = {
            "id": step_id,
            "student_id": student_id,
            "step_name": step_data["step_name"],
            "step_description": step_data["step_description"],
            "step_order": step_data["step_order"],
            "is_completed": False,
            "is_required": step_data["is_required"],
            "completion_data": None,
            "completed_at": None,
            "created_at": now,
            "updated_at": now
        }
        store[STEPS_COLLECTION][step_id] = step

def get_onboarding_steps(store: dict[str, Any], student_id: str) -> dict:
    """Get onboarding steps for student."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    steps = [step for step in store[STEPS_COLLECTION].values() if step["student_id"] == student_id]
    steps.sort(key=lambda x: x["step_order"])
    
    completed_steps = sum(1 for step in steps if step["is_completed"])
    total_steps = len(steps)
    completion_percentage = int((completed_steps / total_steps) * 100) if total_steps > 0 else 0
    
    return {
        "steps": steps,
        "completion_percentage": completion_percentage
    }

def complete_onboarding_step(store: dict[str, Any], step_id: str, data: CompleteStepRequest, ip_address: str, user_agent: Optional[str]) -> dict:
    """Mark onboarding step as complete."""
    step = store[STEPS_COLLECTION].get(step_id)
    if not step:
        raise HTTPException(status_code=404, detail="Onboarding step not found")
    
    if step["student_id"] != data.student_id:
        raise HTTPException(status_code=422, detail="Step does not belong to specified student")
    
    step["is_completed"] = True
    step["completion_data"] = data.completion_data
    step["completed_at"] = datetime.utcnow()
    step["updated_at"] = datetime.utcnow()
    
    # Update student profile completion
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    if student:
        student["profile_completion_percentage"] = _calculate_profile_completion(student)
    
    return step

def get_audit_logs(store: dict[str, Any], student_id: Optional[str] = None, action: Optional[str] = None,
                  start_date: Optional[str] = None, end_date: Optional[str] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    """Get audit logs with filtering."""
    logs = list(store[LOGS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        logs = [log for log in logs if log.get("student_id") == student_id]
    
    if action:
        logs = [log for log in logs if log.get("action") == action]
    
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date + "T00:00:00")
            logs = [log for log in logs if log["created_at"] >= start_dt]
        except ValueError:
            pass
    
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date + "T23:59:59")
            logs = [log for log in logs if log["created_at"] <= end_dt]
        except ValueError:
            pass
    
    # Sort by created_at desc
    logs.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Paginate
    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start:start + page_size]
    
    return {
        "logs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[STUDENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample students
    sample_students = [
        {
            "email": "alice.johnson@university.edu",
            "password": "password123",
            "first_name": "Alice",
            "last_name": "Johnson",
            "phone": "+1-555-0101",
            "program": "Computer Science",
            "year_of_study": 2,
            "gpa": 3.8
        },
        {
            "email": "bob.smith@university.edu", 
            "password": "password123",
            "first_name": "Bob",
            "last_name": "Smith",
            "phone": "+1-555-0102",
            "program": "Engineering",
            "year_of_study": 3,
            "gpa": 3.6
        },
        {
            "email": "carol.davis@university.edu",
            "password": "password123", 
            "first_name": "Carol",
            "last_name": "Davis",
            "program": "Business Administration",
            "year_of_study": 1,
            "gpa": 3.9
        }
    ]
    
    for student_data in sample_students:
        student_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        student = {
            "id": student_id,
            "email": student_data["email"],
            "password_hash": _hash_password(student_data["password"]),
            "first_name": student_data["first_name"],
            "last_name": student_data["last_name"],
            "phone": student_data.get("phone"),
            "date_of_birth": None,
            "student_id": _generate_student_id(store),
            "program": student_data.get("program"),
            "year_of_study": student_data.get("year_of_study"),
            "gpa": student_data.get("gpa"),
            "address_line1": None,
            "address_line2": None,
            "city": None,
            "state": None,
            "postal_code": None,
            "country": None,
            "profile_picture_url": None,
            "email_verified": True,
            "profile_completion_percentage": 0,
            "status": "active",
            "created_at": now,
            "updated_at": now
        }
        
        student["profile_completion_percentage"] = _calculate_profile_completion(student)
        store[STUDENTS_COLLECTION][student_id] = student
        
        # Create onboarding steps
        _create_onboarding_steps(store, student_id)
        
        # Create some audit logs
        _create_audit_log(store, student_id, "register", "student", student_id, "127.0.0.1", "Test Browser")
        _create_audit_log(store, student_id, "email_verify", "student", student_id, "127.0.0.1", "Test Browser")