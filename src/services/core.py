import uuid
import hashlib
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    RegisterRequest, ResendVerificationRequest,
    UpdateStudentRequest,
    CreateProgramRequest, UpdateProgramRequest,
    CreateEnrollmentRequest, UpdateEnrollmentRequest
)

STUDENTS_COLLECTION = "students"
VERIFICATION_TOKENS_COLLECTION = "verification_tokens"
PROGRAMS_COLLECTION = "programs"
ENROLLMENTS_COLLECTION = "enrollments"


def _hash_password(password: str) -> str:
    """Simple password hashing for demonstration (use bcrypt in production)."""
    return hashlib.sha256(password.encode()).hexdigest()


# Auth Services
def register_student(store: dict[str, Any], data: RegisterRequest) -> dict:
    """Register a new student account."""
    # Validate password match
    if data.password != data.confirm_password:
        return {"error": True, "error_type": "validation_error", "message": "Passwords do not match"}
    
    # Validate terms accepted
    if not data.terms_accepted:
        return {"error": True, "error_type": "validation_error", "message": "Terms must be accepted"}
    
    # Check email uniqueness
    email_lower = data.email.lower()
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"].lower() == email_lower:
            return {"error": True, "error_type": "conflict", "message": "Email already registered"}
    
    # Create student
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student = {
        "id": student_id,
        "email": email_lower,
        "password_hash": _hash_password(data.password),
        "first_name": None,
        "last_name": None,
        "phone": None,
        "date_of_birth": None,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
        "verified_at": None
    }
    store[STUDENTS_COLLECTION][student_id] = student
    
    # Create verification token
    token_id = str(uuid.uuid4())
    token_value = str(uuid.uuid4())
    verification_token = {
        "id": token_id,
        "student_id": student_id,
        "token": token_value,
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now
    }
    store[VERIFICATION_TOKENS_COLLECTION][token_id] = verification_token
    
    return {
        "id": student_id,
        "email": student["email"],
        "status": student["status"],
        "message": "Registration successful. Please check your email to verify your account.",
        "created_at": student["created_at"]
    }


def verify_email(store: dict[str, Any], token: str) -> dict:
    """Verify email using token."""
    # Find token
    token_record = None
    for t in store[VERIFICATION_TOKENS_COLLECTION].values():
        if t["token"] == token:
            token_record = t
            break
    
    if token_record is None:
        return {"error": True, "error_type": "not_found", "message": "Verification token not found"}
    
    # Check if already used
    if token_record["used_at"] is not None:
        return {"error": True, "error_type": "expired", "message": "Verification token already used"}
    
    # Check expiry
    if datetime.utcnow() > token_record["expires_at"]:
        return {"error": True, "error_type": "expired", "message": "Verification token has expired"}
    
    # Mark token as used
    now = datetime.utcnow()
    token_record["used_at"] = now
    
    # Update student status
    student = store[STUDENTS_COLLECTION].get(token_record["student_id"])
    if student is None:
        return {"error": True, "error_type": "not_found", "message": "Student not found"}
    
    student["status"] = "verified"
    student["verified_at"] = now
    student["updated_at"] = now
    
    return {
        "message": "Email verified successfully",
        "email": student["email"],
        "verified_at": now
    }


def resend_verification(store: dict[str, Any], data: ResendVerificationRequest) -> dict:
    """Resend verification email."""
    email_lower = data.email.lower()
    
    # Find student
    student = None
    for s in store[STUDENTS_COLLECTION].values():
        if s["email"].lower() == email_lower:
            student = s
            break
    
    if student is None:
        return {"error": True, "error_type": "not_found", "message": "Student not found"}
    
    # Check if already verified
    if student["status"] == "verified":
        return {"error": True, "error_type": "already_verified", "message": "Email already verified"}
    
    # Invalidate existing tokens
    for token in list(store[VERIFICATION_TOKENS_COLLECTION].values()):
        if token["student_id"] == student["id"] and token["used_at"] is None:
            token["used_at"] = datetime.utcnow()
    
    # Create new token
    now = datetime.utcnow()
    token_id = str(uuid.uuid4())
    token_value = str(uuid.uuid4())
    verification_token = {
        "id": token_id,
        "student_id": student["id"],
        "token": token_value,
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now
    }
    store[VERIFICATION_TOKENS_COLLECTION][token_id] = verification_token
    
    return {
        "message": "Verification email sent",
        "email": student["email"]
    }


# Student Services
def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID."""
    return store[STUDENTS_COLLECTION].get(student_id)


def update_student(store: dict[str, Any], student_id: str, data: UpdateStudentRequest) -> Optional[dict]:
    """Update student profile."""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student is None:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    return student


def list_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List students with filtering, sorting, and pagination."""
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("email", "")).lower()
            or search_lower in str(i.get("first_name", "") or "").lower()
            or search_lower in str(i.get("last_name", "") or "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Program Services
def create_program(store: dict[str, Any], data: CreateProgramRequest) -> dict:
    """Create a new program."""
    # Check code uniqueness
    code_upper = data.code.upper()
    for program in store[PROGRAMS_COLLECTION].values():
        if program["code"].upper() == code_upper:
            return {"error": True, "message": "Program code already exists"}
    
    program_id = str(uuid.uuid4())
    now = datetime.utcnow()
    program = {
        "id": program_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[PROGRAMS_COLLECTION][program_id] = program
    
    return program


def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    """Get program by ID."""
    return store[PROGRAMS_COLLECTION].get(program_id)


def update_program(store: dict[str, Any], program_id: str, data: UpdateProgramRequest) -> Optional[dict]:
    """Update program."""
    program = store[PROGRAMS_COLLECTION].get(program_id)
    if program is None:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        program[field] = value
    program["updated_at"] = datetime.utcnow()
    
    return program


def delete_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    """Delete program if no active enrollments."""
    program = store[PROGRAMS_COLLECTION].get(program_id)
    if program is None:
        return None
    
    # Check for active enrollments
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["program_id"] == program_id and enrollment["status"] == "active":
            return {"error": True, "message": "Cannot delete program with active enrollments"}
    
    del store[PROGRAMS_COLLECTION][program_id]
    return {"deleted": True}


def list_programs(
    store: dict[str, Any],
    search: Optional[str] = None,
    department: Optional[str] = None,
    degree_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List programs with filtering and pagination."""
    items = list(store[PROGRAMS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("code", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Filter by department
    if department:
        items = [i for i in items if i.get("department", "").lower() == department.lower()]
    
    # Filter by degree type
    if degree_type:
        items = [i for i in items if i.get("degree_type") == degree_type]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Enrollment Services
def create_enrollment(store: dict[str, Any], data: CreateEnrollmentRequest) -> dict:
    """Create a new enrollment."""
    # Verify student exists and is verified
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    if student is None:
        return {"error": True, "error_type": "not_found", "message": "Student not found"}
    if student["status"] != "verified":
        return {"error": True, "error_type": "validation_error", "message": "Student must be verified to enroll"}
    
    # Verify program exists and is active
    program = store[PROGRAMS_COLLECTION].get(data.program_id)
    if program is None:
        return {"error": True, "error_type": "not_found", "message": "Program not found"}
    if not program.get("is_active", True):
        return {"error": True, "error_type": "validation_error", "message": "Program is not active"}
    
    # Check for duplicate enrollment
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment["student_id"] == data.student_id and enrollment["program_id"] == data.program_id:
            return {"error": True, "error_type": "validation_error", "message": "Student already enrolled in this program"}
    
    enrollment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    enrollment = {
        "id": enrollment_id,
        "student_id": data.student_id,
        "program_id": data.program_id,
        "student_email": student["email"],
        "program_name": program["name"],
        "status": "pending",
        "enrolled_at": now,
        "started_at": None,
        "completed_at": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now
    }
    store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    
    return enrollment


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    """Get enrollment by ID with joined fields."""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if enrollment is None:
        return None
    
    # Refresh joined fields
    student = store[STUDENTS_COLLECTION].get(enrollment["student_id"])
    program = store[PROGRAMS_COLLECTION].get(enrollment["program_id"])
    
    if student:
        enrollment["student_email"] = student["email"]
    if program:
        enrollment["program_name"] = program["name"]
    
    return enrollment


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: UpdateEnrollmentRequest) -> Optional[dict]:
    """Update enrollment."""
    enrollment = store[ENROLLMENTS_COLLECTION].get(enrollment_id)
    if enrollment is None:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        enrollment[field] = value
    enrollment["updated_at"] = datetime.utcnow()
    
    # Refresh joined fields
    student = store[STUDENTS_COLLECTION].get(enrollment["student_id"])
    program = store[PROGRAMS_COLLECTION].get(enrollment["program_id"])
    
    if student:
        enrollment["student_email"] = student["email"]
    if program:
        enrollment["program_name"] = program["name"]
    
    return enrollment


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    """Delete enrollment."""
    if enrollment_id not in store[ENROLLMENTS_COLLECTION]:
        return False
    del store[ENROLLMENTS_COLLECTION][enrollment_id]
    return True


def list_enrollments(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    program_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List enrollments with filtering and pagination."""
    items = list(store[ENROLLMENTS_COLLECTION].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by program_id
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Refresh joined fields for all items
    for item in items:
        student = store[STUDENTS_COLLECTION].get(item["student_id"])
        program = store[PROGRAMS_COLLECTION].get(item["program_id"])
        if student:
            item["student_email"] = student["email"]
        if program:
            item["program_name"] = program["name"]
    
    # Sort by enrolled_at desc
    items.sort(key=lambda i: i.get("enrolled_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[STUDENTS_COLLECTION]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample students
    students = [
        {
            "id": str(uuid.uuid4()),
            "email": "john.smith@university.edu",
            "password_hash": _hash_password("Password123!"),
            "first_name": "John",
            "last_name": "Smith",
            "phone": "+1-555-0101",
            "date_of_birth": "1998-05-15",
            "status": "verified",
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
            "verified_at": now - timedelta(days=29)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "emily.johnson@university.edu",
            "password_hash": _hash_password("SecurePass1!"),
            "first_name": "Emily",
            "last_name": "Johnson",
            "phone": "+1-555-0102",
            "date_of_birth": "1999-08-22",
            "status": "verified",
            "created_at": now - timedelta(days=25),
            "updated_at": now - timedelta(days=10),
            "verified_at": now - timedelta(days=24)
        },
        {
            "id": str(uuid.uuid4()),
            "email": "michael.williams@university.edu",
            "password_hash": _hash_password("MyPass456!"),
            "first_name": "Michael",
            "last_name": "Williams",
            "phone": "+1-555-0103",
            "date_of_birth": "2000-01-10",
            "status": "pending",
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2),
            "verified_at": None
        },
        {
            "id": str(uuid.uuid4()),
            "email": "sarah.davis@university.edu",
            "password_hash": _hash_password("Sarah789!"),
            "first_name": "Sarah",
            "last_name": "Davis",
            "phone": "+1-555-0104",
            "date_of_birth": "1997-11-30",
            "status": "verified",
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=15),
            "verified_at": now - timedelta(days=59)
        }
    ]
    
    for student in students:
        store[STUDENTS_COLLECTION][student["id"]] = student
    
    # Create sample programs
    programs = [
        {
            "id": str(uuid.uuid4()),
            "name": "Bachelor of Computer Science",
            "code": "BCS-2024",
            "description": "A comprehensive program covering programming, algorithms, data structures, and software engineering principles.",
            "department": "Computer Science",
            "degree_type": "bachelor",
            "duration_months": 48,
            "credits_required": 120,
            "is_active": True,
            "created_at": now - timedelta(days=365),
            "updated_at": now - timedelta(days=30)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Master of Business Administration",
            "code": "MBA-2024",
            "description": "Advanced business management program focusing on leadership, strategy, and organizational behavior.",
            "department": "Business Administration",
            "degree_type": "master",
            "duration_months": 24,
            "credits_required": 60,
            "is_active": True,
            "created_at": now - timedelta(days=365),
            "updated_at": now - timedelta(days=45)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Certificate in Data Analytics",
            "code": "CDA-2024",
            "description": "Professional certificate program in data analysis, visualization, and statistical methods.",
            "department": "Computer Science",
            "degree_type": "certificate",
            "duration_months": 6,
            "credits_required": 18,
            "is_active": True,
            "created_at": now - timedelta(days=180),
            "updated_at": now - timedelta(days=20)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Doctor of Philosophy in Physics",
            "code": "PHD-PHY-2024",
            "description": "Doctoral research program in theoretical and experimental physics.",
            "department": "Physics",
            "degree_type": "doctorate",
            "duration_months": 60,
            "credits_required": 90,
            "is_active": True,
            "created_at": now - timedelta(days=365),
            "updated_at": now - timedelta(days=60)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Bachelor of Mechanical Engineering",
            "code": "BME-2024",
            "description": "Engineering program focusing on mechanics, thermodynamics, and material science.",
            "department": "Engineering",
            "degree_type": "bachelor",
            "duration_months": 48,
            "credits_required": 130,
            "is_active": False,
            "created_at": now - timedelta(days=730),
            "updated_at": now - timedelta(days=90)
        }
    ]
    
    for program in programs:
        store[PROGRAMS_COLLECTION][program["id"]] = program
    
    # Create sample enrollments
    verified_students = [s for s in students if s["status"] == "verified"]
    active_programs = [p for p in programs if p["is_active"]]
    
    enrollments = [
        {
            "id": str(uuid.uuid4()),
            "student_id": verified_students[0]["id"],
            "program_id": active_programs[0]["id"],
            "student_email": verified_students[0]["email"],
            "program_name": active_programs[0]["name"],
            "status": "active",
            "enrolled_at": now - timedelta(days=20),
            "started_at": now - timedelta(days=15),
            "completed_at": None,
            "notes": "Full-time student",
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=15)
        },
        {
            "id": str(uuid.uuid4()),
            "student_id": verified_students[1]["id"],
            "program_id": active_programs[1]["id"],
            "student_email": verified_students[1]["email"],
            "program_name": active_programs[1]["name"],
            "status": "active",
            "enrolled_at": now - timedelta(days=10),
            "started_at": now - timedelta(days=5),
            "completed_at": None,
            "notes": "Part-time evening classes",
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=5)
        },
        {
            "id": str(uuid.uuid4()),
            "student_id": verified_students[2]["id"],
            "program_id": active_programs[2]["id"],
            "student_email": verified_students[2]["email"],
            "program_name": active_programs[2]["name"],
            "status": "pending",
            "enrolled_at": now - timedelta(days=3),
            "started_at": None,
            "completed_at": None,
            "notes": "Awaiting document verification",
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3)
        },
        {
            "id": str(uuid.uuid4()),
            "student_id": verified_students[0]["id"],
            "program_id": active_programs[2]["id"],
            "student_email": verified_students[0]["email"],
            "program_name": active_programs[2]["name"],
            "status": "completed",
            "enrolled_at": now - timedelta(days=200),
            "started_at": now - timedelta(days=195),
            "completed_at": now - timedelta(days=15),
            "notes": "Completed with distinction",
            "created_at": now - timedelta(days=200),
            "updated_at": now - timedelta(days=15)
        }
    ]
    
    for enrollment in enrollments:
        store[ENROLLMENTS_COLLECTION][enrollment["id"]] = enrollment
    
    # Create verification token for pending student
    pending_student = [s for s in students if s["status"] == "pending"][0]
    token = {
        "id": str(uuid.uuid4()),
        "student_id": pending_student["id"],
        "token": str(uuid.uuid4()),
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": pending_student["created_at"]
    }
    store[VERIFICATION_TOKENS_COLLECTION][token["id"]] = token