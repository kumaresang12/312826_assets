import uuid
import hashlib
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    VerificationCreate, VerificationUpdate,
    ConsentCreate, ConsentUpdate,
)
from src.database import get_store


# Collection keys
STUDENTS = "students"
VERIFICATIONS = "verifications"
CONSENTS = "consents"
AUDIT_LOGS = "audit_logs"


def _hash_ssn(ssn_last_four: str) -> str:
    """Hash SSN last four digits for secure storage."""
    return hashlib.sha256(ssn_last_four.encode()).hexdigest()


def _create_audit_log(
    store: dict[str, Any],
    entity_type: str,
    entity_id: str,
    action: str,
    actor_type: str = "system",
    actor_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    changes: Optional[dict] = None,
) -> dict:
    """Create an audit log entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "actor_type": actor_type,
        "actor_id": actor_id,
        "ip_address": ip_address,
        "changes": changes,
        "created_at": now,
    }
    store[AUDIT_LOGS][record_id] = record
    return record


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    """Get student full name."""
    student = store[STUDENTS].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return "Unknown"


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    """Create a new student."""
    # Check email uniqueness
    for student in store[STUDENTS].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    # Check student_id_number uniqueness if provided
    if data.student_id_number:
        for student in store[STUDENTS].values():
            if student.get("student_id_number") == data.student_id_number:
                return {"error": "Student ID number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "student_type": data.student_type,
        "date_of_birth": data.date_of_birth,
        "phone_number": data.phone_number,
        "student_id_number": data.student_id_number,
        "onboarding_status": "pending",
        "verification_status": "unverified",
        "email_verified": False,
        "mfa_enabled": False,
        "onboarding_progress": 0,
        "activation_sent_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    
    _create_audit_log(store, "student", record_id, "created")
    
    return record


def get_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    student_type: Optional[str] = None,
    onboarding_status: Optional[str] = None,
    verification_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List students with filtering and pagination."""
    items = list(store[STUDENTS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Enum filters
    if student_type:
        items = [i for i in items if i.get("student_type") == student_type]
    
    if onboarding_status:
        items = [i for i in items if i.get("onboarding_status") == onboarding_status]
    
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    elif sort_by == "onboarding_status":
        items.sort(key=lambda i: i.get("onboarding_status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID."""
    return store[STUDENTS].get(student_id)


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    """Update student information."""
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if record.get(field) != value:
            changes[field] = {"old": record.get(field), "new": value}
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    if changes:
        _create_audit_log(store, "student", student_id, "updated", changes=changes)
    
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Delete student and cascade to related records."""
    if student_id not in store[STUDENTS]:
        return False
    
    # Cascade delete verifications
    verification_ids_to_delete = [
        v_id for v_id, v in store[VERIFICATIONS].items()
        if v.get("student_id") == student_id
    ]
    for v_id in verification_ids_to_delete:
        del store[VERIFICATIONS][v_id]
    
    # Cascade delete consents
    consent_ids_to_delete = [
        c_id for c_id, c in store[CONSENTS].items()
        if c.get("student_id") == student_id
    ]
    for c_id in consent_ids_to_delete:
        del store[CONSENTS][c_id]
    
    del store[STUDENTS][student_id]
    
    _create_audit_log(store, "student", student_id, "deleted")
    
    return True


def send_activation_email(store: dict[str, Any], student_id: str) -> dict:
    """Send activation email to student."""
    student = store[STUDENTS].get(student_id)
    if not student:
        return {"error": "Student not found", "status_code": 404}
    
    if student["email_verified"]:
        return {"error": "Email already verified", "status_code": 422}
    
    now = datetime.utcnow()
    expires_at = now + timedelta(hours=24)
    
    student["activation_sent_at"] = now
    student["updated_at"] = now
    
    _create_audit_log(store, "student", student_id, "activated")
    
    return {
        "message": "Activation email sent successfully",
        "expires_at": expires_at,
    }


# Verification Functions
def create_verification(store: dict[str, Any], data: VerificationCreate) -> dict:
    """Create a new verification request."""
    student = store[STUDENTS].get(data.student_id)
    if not student:
        return {"error": "Student not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    ssn_hash = None
    if data.ssn_last_four:
        ssn_hash = _hash_ssn(data.ssn_last_four)
    
    # Auto-approve for KBA method (simulating SIS match)
    status = "pending"
    reviewed_at = None
    if data.method == "kba" and ssn_hash:
        status = "approved"
        reviewed_at = now
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "student_name": _get_student_name(store, data.student_id),
        "method": data.method,
        "status": status,
        "ssn_last_four_hash": ssn_hash,
        "document_url": data.document_url,
        "notes": data.notes,
        "reviewer_notes": None,
        "reviewed_at": reviewed_at,
        "created_at": now,
        "updated_at": now,
    }
    store[VERIFICATIONS][record_id] = record
    
    _create_audit_log(store, "verification", record_id, "created")
    
    # Update student verification status
    if status == "approved":
        student["verification_status"] = "verified"
        student["onboarding_progress"] = min(student["onboarding_progress"] + 25, 100)
        student["updated_at"] = now
        _create_audit_log(store, "verification", record_id, "verified")
    else:
        student["verification_status"] = "pending_review"
        student["updated_at"] = now
    
    return record


def get_verifications(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    status: Optional[str] = None,
    method: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List verifications with filtering and pagination."""
    items = list(store[VERIFICATIONS].values())
    
    # Update student_name for each verification
    for item in items:
        item["student_name"] = _get_student_name(store, item.get("student_id", ""))
    
    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if method:
        items = [i for i in items if i.get("method") == method]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_verification(store: dict[str, Any], verification_id: str) -> Optional[dict]:
    """Get verification by ID."""
    verification = store[VERIFICATIONS].get(verification_id)
    if verification:
        verification["student_name"] = _get_student_name(store, verification.get("student_id", ""))
    return verification


def update_verification(store: dict[str, Any], verification_id: str, data: VerificationUpdate) -> Optional[dict]:
    """Update verification status."""
    record = store[VERIFICATIONS].get(verification_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    old_status = record.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Set reviewed_at on status change
    if data.status and data.status != old_status:
        record["reviewed_at"] = now
        
        # Update student verification status
        student = store[STUDENTS].get(record.get("student_id"))
        if student:
            if data.status == "approved":
                student["verification_status"] = "verified"
                student["onboarding_progress"] = min(student["onboarding_progress"] + 25, 100)
                _create_audit_log(store, "verification", verification_id, "verified")
            elif data.status == "rejected":
                student["verification_status"] = "rejected"
            student["updated_at"] = now
    
    record["updated_at"] = now
    record["student_name"] = _get_student_name(store, record.get("student_id", ""))
    
    _create_audit_log(store, "verification", verification_id, "updated")
    
    return record


# Consent Functions
def create_consent(store: dict[str, Any], data: ConsentCreate) -> dict:
    """Create a new consent record."""
    student = store[STUDENTS].get(data.student_id)
    if not student:
        return {"error": "Student not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "student_name": _get_student_name(store, data.student_id),
        "third_party_name": data.third_party_name,
        "third_party_email": data.third_party_email,
        "data_categories": data.data_categories,
        "purpose": data.purpose,
        "status": "active",
        "expires_at": data.expires_at,
        "revoked_at": None,
        "revocation_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CONSENTS][record_id] = record
    
    _create_audit_log(store, "consent", record_id, "created")
    
    return record


def get_consents(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List consents with filtering and pagination."""
    items = list(store[CONSENTS].values())
    now = datetime.utcnow()
    
    # Auto-update expired status and update student_name
    for item in items:
        item["student_name"] = _get_student_name(store, item.get("student_id", ""))
        if item.get("status") == "active":
            expires_at = item.get("expires_at")
            if expires_at and expires_at < now:
                item["status"] = "expired"
    
    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "expires_at":
        items.sort(key=lambda i: i.get("expires_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_consent(store: dict[str, Any], consent_id: str) -> Optional[dict]:
    """Get consent by ID."""
    consent = store[CONSENTS].get(consent_id)
    if consent:
        consent["student_name"] = _get_student_name(store, consent.get("student_id", ""))
        # Auto-update expired status
        now = datetime.utcnow()
        if consent.get("status") == "active":
            expires_at = consent.get("expires_at")
            if expires_at and expires_at < now:
                consent["status"] = "expired"
    return consent


def update_consent(store: dict[str, Any], consent_id: str, data: ConsentUpdate) -> dict:
    """Update consent record."""
    record = store[CONSENTS].get(consent_id)
    if not record:
        return {"error": "Consent not found", "status_code": 404}
    
    if record.get("status") != "active":
        return {"error": "Can only update active consents", "status_code": 422}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record.get("student_id", ""))
    
    _create_audit_log(store, "consent", consent_id, "updated")
    
    return record


def revoke_consent(store: dict[str, Any], consent_id: str, revocation_reason: str) -> dict:
    """Revoke an active consent."""
    record = store[CONSENTS].get(consent_id)
    if not record:
        return {"error": "Consent not found", "status_code": 404}
    
    if record.get("status") != "active":
        return {"error": "Can only revoke active consents", "status_code": 422}
    
    now = datetime.utcnow()
    record["status"] = "revoked"
    record["revoked_at"] = now
    record["revocation_reason"] = revocation_reason
    record["updated_at"] = now
    record["student_name"] = _get_student_name(store, record.get("student_id", ""))
    
    _create_audit_log(store, "consent", consent_id, "revoked")
    
    return record


# Audit Log Functions
def get_audit_logs(
    store: dict[str, Any],
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    action: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List audit logs with filtering and pagination."""
    items = list(store[AUDIT_LOGS].values())
    
    # Filters
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_audit_log(store: dict[str, Any], audit_log_id: str) -> Optional[dict]:
    """Get audit log by ID."""
    return store[AUDIT_LOGS].get(audit_log_id)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    students = list(store[STUDENTS].values())
    verifications = list(store[VERIFICATIONS].values())
    consents = list(store[CONSENTS].values())
    audit_logs = list(store[AUDIT_LOGS].values())
    
    now = datetime.utcnow()
    
    total_students = len(students)
    pending_onboarding = sum(1 for s in students if s.get("onboarding_status") == "pending")
    completed_onboarding = sum(1 for s in students if s.get("onboarding_status") == "completed")
    pending_verifications = sum(1 for v in verifications if v.get("status") == "pending")
    
    # Count active consents (not expired)
    active_consents = sum(
        1 for c in consents
        if c.get("status") == "active" and (not c.get("expires_at") or c["expires_at"] >= now)
    )
    
    # Calculate completion rate
    onboarding_completion_rate = 0.0
    if total_students > 0:
        onboarding_completion_rate = round((completed_onboarding / total_students) * 100, 2)
    
    # Get 5 most recent audit logs
    audit_logs.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    recent_activity = audit_logs[:5]
    
    return {
        "total_students": total_students,
        "pending_onboarding": pending_onboarding,
        "completed_onboarding": completed_onboarding,
        "pending_verifications": pending_verifications,
        "active_consents": active_consents,
        "onboarding_completion_rate": onboarding_completion_rate,
        "recent_activity": recent_activity,
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[STUDENTS]:
        return
    
    from src.schemas import StudentCreate, VerificationCreate, ConsentCreate
    
    # Create students
    student1_data = StudentCreate(
        email="emily.johnson@university.edu",
        first_name="Emily",
        last_name="Johnson",
        student_type="first_year",
        date_of_birth=date(2005, 3, 15),
        phone_number="+1-555-0101",
        student_id_number="STU-2024-001",
    )
    student1 = create_student(store, student1_data)
    
    student2_data = StudentCreate(
        email="michael.chen@university.edu",
        first_name="Michael",
        last_name="Chen",
        student_type="transfer",
        date_of_birth=date(2003, 8, 22),
        phone_number="+1-555-0102",
        student_id_number="STU-2024-002",
    )
    student2 = create_student(store, student2_data)
    
    student3_data = StudentCreate(
        email="sofia.martinez@university.edu",
        first_name="Sofia",
        last_name="Martinez",
        student_type="graduate",
        date_of_birth=date(1999, 11, 7),
        phone_number="+1-555-0103",
        student_id_number="STU-2024-003",
    )
    student3 = create_student(store, student3_data)
    
    student4_data = StudentCreate(
        email="james.williams@university.edu",
        first_name="James",
        last_name="Williams",
        student_type="international",
        date_of_birth=date(2004, 5, 30),
        phone_number="+1-555-0104",
        student_id_number="STU-2024-004",
    )
    student4 = create_student(store, student4_data)
    
    # Update some students to different statuses
    store[STUDENTS][student2["id"]]["onboarding_status"] = "in_progress"
    store[STUDENTS][student2["id"]]["onboarding_progress"] = 50
    store[STUDENTS][student2["id"]]["email_verified"] = True
    
    store[STUDENTS][student3["id"]]["onboarding_status"] = "completed"
    store[STUDENTS][student3["id"]]["onboarding_progress"] = 100
    store[STUDENTS][student3["id"]]["email_verified"] = True
    store[STUDENTS][student3["id"]]["mfa_enabled"] = True
    store[STUDENTS][student3["id"]]["verification_status"] = "verified"
    
    # Create verifications
    verification1_data = VerificationCreate(
        student_id=student1["id"],
        method="photo_id",
        document_url="https://docs.university.edu/id/emily-johnson.pdf",
        notes="Government-issued ID submitted",
    )
    create_verification(store, verification1_data)
    
    verification2_data = VerificationCreate(
        student_id=student2["id"],
        method="kba",
        ssn_last_four="4567",
        notes="Knowledge-based authentication completed",
    )
    create_verification(store, verification2_data)
    
    verification3_data = VerificationCreate(
        student_id=student4["id"],
        method="in_person",
        notes="Scheduled for in-person verification at registrar office",
    )
    create_verification(store, verification3_data)
    
    # Create consents
    consent1_data = ConsentCreate(
        student_id=student3["id"],
        third_party_name="National Scholarship Foundation",
        third_party_email="verification@nsf.org",
        data_categories=["academic_records", "grades"],
        purpose="Scholarship eligibility verification",
        expires_at=datetime.utcnow() + timedelta(days=365),
    )
    create_consent(store, consent1_data)
    
    consent2_data = ConsentCreate(
        student_id=student2["id"],
        third_party_name="Campus Housing Services",
        third_party_email="housing@university.edu",
        data_categories=["contact_info", "enrollment_status"],
        purpose="Housing assignment verification",
        expires_at=datetime.utcnow() + timedelta(days=180),
    )
    create_consent(store, consent2_data)
    
    consent3_data = ConsentCreate(
        student_id=student3["id"],
        third_party_name="Graduate Research Program",
        third_party_email="research@university.edu",
        data_categories=["academic_records", "grades", "enrollment_status"],
        purpose="Research assistantship qualification",
        expires_at=datetime.utcnow() + timedelta(days=90),
    )
    create_consent(store, consent3_data)