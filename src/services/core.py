import uuid
import hashlib
import secrets
import bcrypt
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import StudentCreate
from src.database import get_store

_STUDENTS_COLLECTION = "students"
_VERIFICATION_TOKENS_COLLECTION = "verification_tokens"
_AUDIT_LOGS_COLLECTION = "audit_logs"
_INSTITUTIONS_COLLECTION = "institutions"

def _hash_password(password: str) -> str:
    """Hash password using bcrypt with salt rounds = 10"""
    salt = bcrypt.gensalt(rounds=10)
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def _generate_verification_token() -> tuple[str, str]:
    """Generate verification token and its hash"""
    token = secrets.token_urlsafe(24)[:32]  # 32-character alphanumeric
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    return token, token_hash

def _verify_token_constant_time(stored_hash: str, provided_token: str) -> bool:
    """Constant-time token comparison to prevent timing attacks"""
    provided_hash = hashlib.sha256(provided_token.encode()).hexdigest()
    return secrets.compare_digest(stored_hash, provided_hash)

def _email_exists(store: dict[str, Any], email: str) -> bool:
    """Case-insensitive email uniqueness check"""
    email_lower = email.lower()
    return any(
        student.get("email", "").lower() == email_lower 
        for student in store[_STUDENTS_COLLECTION].values()
    )

def _send_verification_email(email: str, token: str) -> None:
    """Mock email sending - in production would use email service"""
    print(f"[EMAIL] Verification email sent to {email} with token: {token}")

def _send_approval_email(email: str) -> None:
    """Mock approval email sending"""
    print(f"[EMAIL] Approval notification sent to {email}")

def _send_rejection_email(email: str, reason: str) -> None:
    """Mock rejection email sending"""
    print(f"[EMAIL] Rejection notification sent to {email}: {reason}")

def create_audit_log(store: dict[str, Any], student_id: str, action: str, 
                    admin_id: Optional[str], ip_address: str, details: Optional[dict] = None) -> dict:
    """Create audit log entry"""
    log_id = str(uuid.uuid4())
    log = {
        "id": log_id,
        "student_id": student_id,
        "action": action,
        "admin_id": admin_id,
        "ip_address": ip_address,
        "details": details,
        "timestamp": datetime.utcnow()
    }
    store[_AUDIT_LOGS_COLLECTION][log_id] = log
    return log

def register_student(store: dict[str, Any], data: StudentCreate, client_ip: str) -> dict:
    """Register a new student with email verification required"""
    # Check email uniqueness
    if _email_exists(store, data.email):
        raise ValueError("Email already registered")
    
    # Create student record
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    password_hash = _hash_password(data.password)
    
    student = {
        "id": student_id,
        "email": data.email,
        "password_hash": password_hash,
        "full_name": data.full_name,
        "institution": data.institution,
        "student_id": data.student_id,
        "status": "pending",
        "email_verified_at": None,
        "reviewed_at": None,
        "rejection_reason": None,
        "admin_notes": None,
        "created_at": now,
        "updated_at": now
    }
    store[_STUDENTS_COLLECTION][student_id] = student
    
    # Generate verification token
    token, token_hash = _generate_verification_token()
    verification_record = {
        "id": str(uuid.uuid4()),
        "student_id": student_id,
        "token_hash": token_hash,
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now
    }
    store[_VERIFICATION_TOKENS_COLLECTION][verification_record["id"]] = verification_record
    
    # Send verification email
    _send_verification_email(data.email, token)
    
    # Create audit log
    create_audit_log(store, student_id, "student_registered", None, client_ip, 
                    {"email": data.email, "institution": data.institution})
    
    return student

def verify_student_email(store: dict[str, Any], student_id: str, token: str, client_ip: str) -> Optional[dict]:
    """Verify student email with token"""
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Find valid verification token
    now = datetime.utcnow()
    valid_token = None
    for verification in store[_VERIFICATION_TOKENS_COLLECTION].values():
        if (verification["student_id"] == student_id and 
            verification["used_at"] is None and 
            verification["expires_at"] > now and
            _verify_token_constant_time(verification["token_hash"], token)):
            valid_token = verification
            break
    
    if not valid_token:
        return None
    
    # Mark token as used
    valid_token["used_at"] = now
    
    # Update student status
    student["email_verified_at"] = now
    student["status"] = "verified"
    student["updated_at"] = now
    
    # Create audit log
    create_audit_log(store, student_id, "email_verified", None, client_ip)
    
    return student

def resend_verification_email(store: dict[str, Any], student_id: str, client_ip: str) -> bool:
    """Resend verification email with rate limiting"""
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student or student["email_verified_at"] is not None:
        return False
    
    # Rate limiting check - max 3 emails per hour
    now = datetime.utcnow()
    hour_ago = now - timedelta(hours=1)
    recent_tokens = [
        t for t in store[_VERIFICATION_TOKENS_COLLECTION].values()
        if t["student_id"] == student_id and t["created_at"] > hour_ago
    ]
    if len(recent_tokens) >= 3:
        raise ValueError("Rate limit exceeded")
    
    # Generate new verification token
    token, token_hash = _generate_verification_token()
    verification_record = {
        "id": str(uuid.uuid4()),
        "student_id": student_id,
        "token_hash": token_hash,
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now
    }
    store[_VERIFICATION_TOKENS_COLLECTION][verification_record["id"]] = verification_record
    
    # Send verification email
    _send_verification_email(student["email"], token)
    
    # Create audit log
    create_audit_log(store, student_id, "verification_email_resent", None, client_ip)
    
    return True

def get_students_for_review(store: dict[str, Any], status: Optional[str] = None,
                          institution: Optional[str] = None, search: Optional[str] = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    """Get students for admin review with filtering and pagination"""
    students = list(store[_STUDENTS_COLLECTION].values())
    
    # Filter by status
    if status:
        students = [s for s in students if s.get("status") == status]
    
    # Filter by institution
    if institution:
        students = [s for s in students if s.get("institution") == institution]
    
    # Search in full_name and email
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in s.get("full_name", "").lower() or 
               search_lower in s.get("email", "").lower()
        ]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        students.sort(key=lambda s: s.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "full_name":
        students.sort(key=lambda s: s.get("full_name", "").lower(), reverse=reverse)
    elif sort_by == "institution":
        students.sort(key=lambda s: s.get("institution", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }

def get_student_detail(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get detailed student information with audit logs"""
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Get audit logs for this student
    audit_logs = [
        log for log in store[_AUDIT_LOGS_COLLECTION].values()
        if log["student_id"] == student_id
    ]
    audit_logs.sort(key=lambda x: x["timestamp"], reverse=True)
    
    student_detail = student.copy()
    student_detail["audit_logs"] = audit_logs
    return student_detail

def approve_student(store: dict[str, Any], student_id: str, admin_notes: str,
                   admin_id: str, client_ip: str) -> Optional[dict]:
    """Approve student application"""
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    now = datetime.utcnow()
    student["status"] = "approved"
    student["admin_notes"] = admin_notes
    student["reviewed_at"] = now
    student["updated_at"] = now
    
    # Send approval email
    _send_approval_email(student["email"])
    
    # Create audit log
    create_audit_log(store, student_id, "student_approved", admin_id, client_ip,
                    {"admin_notes": admin_notes})
    
    return student

def reject_student(store: dict[str, Any], student_id: str, rejection_reason: str,
                  admin_notes: str, admin_id: str, client_ip: str) -> Optional[dict]:
    """Reject student application"""
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    now = datetime.utcnow()
    student["status"] = "rejected"
    student["rejection_reason"] = rejection_reason
    student["admin_notes"] = admin_notes
    student["reviewed_at"] = now
    student["updated_at"] = now
    
    # Send rejection email
    _send_rejection_email(student["email"], rejection_reason)
    
    # Create audit log
    create_audit_log(store, student_id, "student_rejected", admin_id, client_ip,
                    {"rejection_reason": rejection_reason, "admin_notes": admin_notes})
    
    return student

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get admin dashboard statistics"""
    students = list(store[_STUDENTS_COLLECTION].values())
    total_registrations = len(students)
    
    # Count by status
    status_counts = {}
    for student in students:
        status = student.get("status", "pending")
        status_counts[status] = status_counts.get(status, 0) + 1
    
    # Recent registrations (last 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_registrations = sum(
        1 for student in students
        if student.get("created_at") and student["created_at"] > week_ago
    )
    
    return {
        "total_registrations": total_registrations,
        "pending_review": status_counts.get("pending", 0),
        "verified_students": status_counts.get("verified", 0),
        "approved_students": status_counts.get("approved", 0),
        "rejected_students": status_counts.get("rejected", 0),
        "recent_registrations": recent_registrations
    }

def get_institutions(store: dict[str, Any]) -> list[dict]:
    """Get list of supported institutions"""
    return list(store[_INSTITUTIONS_COLLECTION].values())

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Seed institutions
    if not store[_INSTITUTIONS_COLLECTION]:
        institutions = [
            {"name": "Massachusetts Institute of Technology", "code": "MIT"},
            {"name": "Stanford University", "code": "STANFORD"},
            {"name": "University of California, Berkeley", "code": "UC_BERKELEY"},
            {"name": "Carnegie Mellon University", "code": "CMU"},
            {"name": "California Institute of Technology", "code": "CALTECH"}
        ]
        for inst in institutions:
            inst_id = str(uuid.uuid4())
            inst["id"] = inst_id
            store[_INSTITUTIONS_COLLECTION][inst_id] = inst
    
    # Seed students
    if not store[_STUDENTS_COLLECTION]:
        now = datetime.utcnow()
        sample_students = [
            {
                "email": "alice.johnson@mit.edu",
                "full_name": "Alice Johnson",
                "institution": "Massachusetts Institute of Technology",
                "student_id": "MIT2024001",
                "status": "verified",
                "email_verified_at": now - timedelta(days=2)
            },
            {
                "email": "bob.smith@stanford.edu",
                "full_name": "Bob Smith", 
                "institution": "Stanford University",
                "student_id": "STAN2024002",
                "status": "approved",
                "email_verified_at": now - timedelta(days=5),
                "reviewed_at": now - timedelta(days=1),
                "admin_notes": "Excellent academic record"
            },
            {
                "email": "carol.williams@berkeley.edu",
                "full_name": "Carol Williams",
                "institution": "University of California, Berkeley", 
                "student_id": "UCB2024003",
                "status": "pending"
            },
            {
                "email": "david.brown@cmu.edu",
                "full_name": "David Brown",
                "institution": "Carnegie Mellon University",
                "student_id": "CMU2024004", 
                "status": "rejected",
                "reviewed_at": now - timedelta(days=3),
                "rejection_reason": "Incomplete documentation",
                "admin_notes": "Missing transcripts"
            }
        ]
        
        for student_data in sample_students:
            student_id = str(uuid.uuid4())
            student = {
                "id": student_id,
                "password_hash": _hash_password("password123"),
                "rejection_reason": None,
                "admin_notes": None,
                "created_at": now - timedelta(days=7),
                "updated_at": now - timedelta(days=7),
                **student_data
            }
            store[_STUDENTS_COLLECTION][student_id] = student
            
            # Create audit logs
            create_audit_log(store, student_id, "student_registered", None, "192.168.1.100",
                           {"email": student["email"], "institution": student["institution"]})
            
            if student["email_verified_at"]:
                create_audit_log(store, student_id, "email_verified", None, "192.168.1.100")
            
            if student["status"] == "approved":
                create_audit_log(store, student_id, "student_approved", "admin_user", "192.168.1.200",
                               {"admin_notes": student.get("admin_notes")})
            elif student["status"] == "rejected":
                create_audit_log(store, student_id, "student_rejected", "admin_user", "192.168.1.200",
                               {"rejection_reason": student.get("rejection_reason"),
                                "admin_notes": student.get("admin_notes")})