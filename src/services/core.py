import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    ProfileCreate, ProfileUpdate,
    EmergencyContactCreate, EmergencyContactUpdate,
    DocumentCreate
)
from src.database import get_store

ALLOWED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"]


def _hash_password(password: str) -> str:
    """Simple password hashing for demo purposes."""
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_token() -> str:
    """Generate a verification token."""
    return secrets.token_urlsafe(32)


def _calculate_wizard_step(profile: dict) -> int:
    """Calculate the wizard step based on completed fields."""
    step = 1
    # Step 1: Basic info
    if all([profile.get("first_name"), profile.get("last_name"), profile.get("date_of_birth"), profile.get("phone_number")]):
        step = 2
    # Step 2: Academic info
    if step >= 2 and profile.get("degree_program"):
        step = 3
    # Step 3: Address info
    if step >= 3 and profile.get("permanent_address"):
        step = 4
    # Step 4: Citizenship info
    if step >= 4 and profile.get("citizenship_status"):
        step = 5
    # Step 5: Emergency contacts (checked separately)
    # Step 6: Documents (checked separately)
    return min(step, 6)


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check for duplicate email
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "Email already registered"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    token = _generate_token()
    
    record = {
        "id": record_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "status": "pending",
        "email_verified": False,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    
    # Store verification token
    store["verification_tokens"][record_id] = {
        "token": token,
        "expires_at": now + timedelta(hours=24),
    }
    
    return record


def list_students(store: dict[str, Any], search: str = None, status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("email", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store["students"].get(student_id)


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Email is immutable after verification
    if "email" in update_data and record.get("email_verified"):
        return {"error": "Cannot change email after verification"}
    
    # Check for duplicate email
    if "email" in update_data:
        for student in store["students"].values():
            if student["id"] != student_id and student["email"].lower() == update_data["email"].lower():
                return {"error": "Email already registered"}
    
    # Reset failed_login_attempts on status change from locked
    if "status" in update_data and record.get("status") == "locked" and update_data["status"] != "locked":
        record["failed_login_attempts"] = 0
        record["locked_until"] = None
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete profile and related entities
    profile_id = None
    for pid, profile in list(store["profiles"].items()):
        if profile["student_id"] == student_id:
            profile_id = pid
            break
    
    if profile_id:
        # Delete emergency contacts
        for cid, contact in list(store["emergency_contacts"].items()):
            if contact["profile_id"] == profile_id:
                del store["emergency_contacts"][cid]
        
        # Delete documents
        for did, doc in list(store["documents"].items()):
            if doc["profile_id"] == profile_id:
                del store["documents"][did]
        
        del store["profiles"][profile_id]
    
    # Delete verification token
    if student_id in store["verification_tokens"]:
        del store["verification_tokens"][student_id]
    
    del store["students"][student_id]
    return True


def verify_student_email(store: dict[str, Any], student_id: str, token: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    
    token_data = store["verification_tokens"].get(student_id)
    if not token_data:
        return {"error": "No verification token found"}
    
    if token_data["token"] != token:
        return {"error": "Invalid verification token"}
    
    if datetime.utcnow() > token_data["expires_at"]:
        return {"error": "Verification token expired"}
    
    student["email_verified"] = True
    student["status"] = "verified"
    student["updated_at"] = datetime.utcnow()
    
    del store["verification_tokens"][student_id]
    
    return student


# Profile Functions
def create_profile(store: dict[str, Any], data: ProfileCreate) -> dict:
    # Verify student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Check one profile per student
    for profile in store["profiles"].values():
        if profile["student_id"] == data.student_id:
            return {"error": "Profile already exists for this student"}
    
    # Validate age (must be at least 16)
    today = date.today()
    age = today.year - data.date_of_birth.year - ((today.month, today.day) < (data.date_of_birth.month, data.date_of_birth.day))
    if age < 16:
        return {"error": "Student must be at least 16 years old"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "submission_status": "draft",
        "submitted_at": None,
        "reviewed_at": None,
        "rejection_reason": None,
        "wizard_step": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    record["wizard_step"] = _calculate_wizard_step(record)
    store["profiles"][record_id] = record
    
    return record


def list_profiles(store: dict[str, Any], search: str = None, submission_status: str = None,
                  degree_program: str = None, enrollment_status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["profiles"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or 
                 search_lower in i.get("last_name", "").lower()]
    
    if submission_status:
        items = [i for i in items if i.get("submission_status") == submission_status]
    
    if degree_program:
        items = [i for i in items if i.get("degree_program") == degree_program]
    
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_profile(store: dict[str, Any], profile_id: str) -> Optional[dict]:
    return store["profiles"].get(profile_id)


def update_profile(store: dict[str, Any], profile_id: str, data: ProfileUpdate) -> Optional[dict]:
    record = store["profiles"].get(profile_id)
    if not record:
        return None
    
    # Cannot modify if approved
    if record.get("submission_status") == "approved":
        return {"error": "Cannot modify an approved profile"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate age if date_of_birth is being updated
    if "date_of_birth" in update_data:
        today = date.today()
        dob = update_data["date_of_birth"]
        age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
        if age < 16:
            return {"error": "Student must be at least 16 years old"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["wizard_step"] = _calculate_wizard_step(record)
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_profile(store: dict[str, Any], profile_id: str) -> bool:
    if profile_id not in store["profiles"]:
        return False
    
    # Cascade delete emergency contacts
    for cid, contact in list(store["emergency_contacts"].items()):
        if contact["profile_id"] == profile_id:
            del store["emergency_contacts"][cid]
    
    # Cascade delete documents
    for did, doc in list(store["documents"].items()):
        if doc["profile_id"] == profile_id:
            del store["documents"][did]
    
    del store["profiles"][profile_id]
    return True


def submit_profile(store: dict[str, Any], profile_id: str, terms_accepted: bool) -> Optional[dict]:
    profile = store["profiles"].get(profile_id)
    if not profile:
        return None
    
    if not terms_accepted:
        return {"error": "Terms must be accepted"}
    
    if profile.get("submission_status") != "draft":
        return {"error": "Profile is not in draft status"}
    
    # Validate required fields
    required_fields = ["first_name", "last_name", "date_of_birth", "phone_number"]
    missing = [f for f in required_fields if not profile.get(f)]
    if missing:
        return {"error": f"Missing required fields: {', '.join(missing)}"}
    
    # Check for at least 1 primary emergency contact
    contacts = [c for c in store["emergency_contacts"].values() if c["profile_id"] == profile_id]
    primary_contacts = [c for c in contacts if c.get("is_primary")]
    if not primary_contacts:
        return {"error": "At least one primary emergency contact is required"}
    
    # Check for government ID document
    docs = [d for d in store["documents"].values() if d["profile_id"] == profile_id]
    gov_ids = [d for d in docs if d.get("document_type") == "government_id"]
    if not gov_ids:
        return {"error": "Government ID document is required"}
    
    profile["submission_status"] = "submitted"
    profile["submitted_at"] = datetime.utcnow()
    profile["updated_at"] = datetime.utcnow()
    
    return profile


def review_profile(store: dict[str, Any], profile_id: str, decision: str, rejection_reason: str = None) -> Optional[dict]:
    profile = store["profiles"].get(profile_id)
    if not profile:
        return None
    
    if profile.get("submission_status") != "submitted":
        return {"error": "Profile must be in submitted status to review"}
    
    if decision == "rejected" and not rejection_reason:
        return {"error": "Rejection reason is required"}
    
    profile["submission_status"] = decision
    profile["reviewed_at"] = datetime.utcnow()
    profile["updated_at"] = datetime.utcnow()
    
    if decision == "rejected":
        profile["rejection_reason"] = rejection_reason
    
    return profile


# Emergency Contact Functions
def create_emergency_contact(store: dict[str, Any], data: EmergencyContactCreate) -> dict:
    # Verify profile exists
    if data.profile_id not in store["profiles"]:
        return {"error": "Profile not found"}
    
    # Check max 2 contacts per profile
    existing = [c for c in store["emergency_contacts"].values() if c["profile_id"] == data.profile_id]
    if len(existing) >= 2:
        return {"error": "Maximum of 2 emergency contacts per profile"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # If is_primary, unset other primary for same profile
    if data.is_primary:
        for contact in existing:
            contact["is_primary"] = False
            contact["updated_at"] = now
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["emergency_contacts"][record_id] = record
    
    return record


def list_emergency_contacts(store: dict[str, Any], profile_id: str = None,
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["emergency_contacts"].values())
    
    if profile_id:
        items = [i for i in items if i.get("profile_id") == profile_id]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_emergency_contact(store: dict[str, Any], contact_id: str) -> Optional[dict]:
    return store["emergency_contacts"].get(contact_id)


def update_emergency_contact(store: dict[str, Any], contact_id: str, data: EmergencyContactUpdate) -> Optional[dict]:
    record = store["emergency_contacts"].get(contact_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # If setting is_primary to True, unset other primary for same profile
    if update_data.get("is_primary"):
        for contact in store["emergency_contacts"].values():
            if contact["profile_id"] == record["profile_id"] and contact["id"] != contact_id:
                contact["is_primary"] = False
                contact["updated_at"] = now
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = now
    
    return record


def delete_emergency_contact(store: dict[str, Any], contact_id: str):
    contact = store["emergency_contacts"].get(contact_id)
    if not contact:
        return False
    
    profile_id = contact["profile_id"]
    profile = store["profiles"].get(profile_id)
    
    # Prevent delete if it's the only contact and profile is submitted
    if profile and profile.get("submission_status") in ["submitted", "approved"]:
        contacts = [c for c in store["emergency_contacts"].values() if c["profile_id"] == profile_id]
        if len(contacts) <= 1:
            return {"error": "Cannot delete the only emergency contact for a submitted profile"}
    
    del store["emergency_contacts"][contact_id]
    return True


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Verify profile exists
    if data.profile_id not in store["profiles"]:
        return {"error": "Profile not found"}
    
    # Validate file size
    if data.file_size > 26214400:
        return {"error": "File size exceeds 25MB limit"}
    
    # Validate mime type if provided
    if data.mime_type and data.mime_type not in ALLOWED_MIME_TYPES:
        return {"error": f"Invalid mime type. Allowed: {', '.join(ALLOWED_MIME_TYPES)}"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "verification_status": "pending",
        "rejection_reason": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    
    return record


def list_documents(store: dict[str, Any], profile_id: str = None, document_type: str = None,
                   verification_status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["documents"].values())
    
    if profile_id:
        items = [i for i in items if i.get("profile_id") == profile_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def delete_document(store: dict[str, Any], document_id: str):
    doc = store["documents"].get(document_id)
    if not doc:
        return False
    
    if doc.get("verification_status") == "verified":
        return {"error": "Cannot delete a verified document"}
    
    del store["documents"][document_id]
    return True


def verify_document(store: dict[str, Any], document_id: str, status: str, rejection_reason: str = None) -> Optional[dict]:
    doc = store["documents"].get(document_id)
    if not doc:
        return None
    
    if status == "rejected" and not rejection_reason:
        return {"error": "Rejection reason is required"}
    
    doc["verification_status"] = status
    doc["updated_at"] = datetime.utcnow()
    
    if status == "verified":
        doc["verified_at"] = datetime.utcnow()
    elif status == "rejected":
        doc["rejection_reason"] = rejection_reason
    
    return doc


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    profiles = list(store["profiles"].values())
    documents = list(store["documents"].values())
    
    return {
        "total_students": len(students),
        "pending_registrations": sum(1 for s in students if s.get("status") == "pending"),
        "verified_students": sum(1 for s in students if s.get("status") == "verified"),
        "total_profiles": len(profiles),
        "draft_profiles": sum(1 for p in profiles if p.get("submission_status") == "draft"),
        "submitted_profiles": sum(1 for p in profiles if p.get("submission_status") == "submitted"),
        "approved_profiles": sum(1 for p in profiles if p.get("submission_status") == "approved"),
        "rejected_profiles": sum(1 for p in profiles if p.get("submission_status") == "rejected"),
        "pending_documents": sum(1 for d in documents if d.get("verification_status") == "pending"),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["students"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create students
    student1_id = str(uuid.uuid4())
    student2_id = str(uuid.uuid4())
    student3_id = str(uuid.uuid4())
    
    store["students"][student1_id] = {
        "id": student1_id,
        "email": "john.smith@university.edu",
        "password_hash": _hash_password("password123"),
        "status": "verified",
        "email_verified": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=25),
    }
    
    store["students"][student2_id] = {
        "id": student2_id,
        "email": "jane.doe@university.edu",
        "password_hash": _hash_password("password123"),
        "status": "verified",
        "email_verified": True,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=15),
    }
    
    store["students"][student3_id] = {
        "id": student3_id,
        "email": "michael.johnson@university.edu",
        "password_hash": _hash_password("password123"),
        "status": "pending",
        "email_verified": False,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    # Add verification token for pending student
    store["verification_tokens"][student3_id] = {
        "token": _generate_token(),
        "expires_at": now + timedelta(hours=24),
    }
    
    # Create profiles
    profile1_id = str(uuid.uuid4())
    profile2_id = str(uuid.uuid4())
    
    store["profiles"][profile1_id] = {
        "id": profile1_id,
        "student_id": student1_id,
        "first_name": "John",
        "middle_name": "Robert",
        "last_name": "Smith",
        "preferred_name": "Johnny",
        "date_of_birth": date(2000, 5, 15),
        "gender": "male",
        "pronouns": "he/him",
        "phone_number": "+1-555-0101",
        "degree_program": "Bachelor of Science",
        "major": "Computer Science",
        "minor": "Mathematics",
        "expected_graduation": date(2025, 5, 15),
        "enrollment_status": "full_time",
        "is_transfer_student": False,
        "is_first_generation": True,
        "permanent_address": "123 Main Street, Hometown, ST 12345",
        "current_address": "456 College Ave, University City, ST 67890",
        "citizenship_status": "us_citizen",
        "visa_type": None,
        "sevis_id": None,
        "submission_status": "approved",
        "submitted_at": now - timedelta(days=20),
        "reviewed_at": now - timedelta(days=18),
        "rejection_reason": None,
        "wizard_step": 6,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=18),
    }
    
    store["profiles"][profile2_id] = {
        "id": profile2_id,
        "student_id": student2_id,
        "first_name": "Jane",
        "middle_name": None,
        "last_name": "Doe",
        "preferred_name": None,
        "date_of_birth": date(2001, 8, 22),
        "gender": "female",
        "pronouns": "she/her",
        "phone_number": "+1-555-0102",
        "degree_program": "Bachelor of Arts",
        "major": "Psychology",
        "minor": None,
        "expected_graduation": date(2025, 12, 15),
        "enrollment_status": "full_time",
        "is_transfer_student": True,
        "is_first_generation": False,
        "permanent_address": "789 Oak Drive, Another Town, ST 54321",
        "current_address": "789 Oak Drive, Another Town, ST 54321",
        "citizenship_status": "international",
        "visa_type": "F-1",
        "sevis_id": "N0012345678",
        "submission_status": "submitted",
        "submitted_at": now - timedelta(days=3),
        "reviewed_at": None,
        "rejection_reason": None,
        "wizard_step": 6,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create emergency contacts
    contact1_id = str(uuid.uuid4())
    contact2_id = str(uuid.uuid4())
    contact3_id = str(uuid.uuid4())
    
    store["emergency_contacts"][contact1_id] = {
        "id": contact1_id,
        "profile_id": profile1_id,
        "contact_name": "Robert Smith Sr.",
        "relationship": "Father",
        "phone_number": "+1-555-0201",
        "email": "robert.smith@email.com",
        "address": "123 Main Street, Hometown, ST 12345",
        "is_primary": True,
        "created_at": now - timedelta(days=24),
        "updated_at": now - timedelta(days=24),
    }
    
    store["emergency_contacts"][contact2_id] = {
        "id": contact2_id,
        "profile_id": profile1_id,
        "contact_name": "Mary Smith",
        "relationship": "Mother",
        "phone_number": "+1-555-0202",
        "email": "mary.smith@email.com",
        "address": "123 Main Street, Hometown, ST 12345",
        "is_primary": False,
        "created_at": now - timedelta(days=24),
        "updated_at": now - timedelta(days=24),
    }
    
    store["emergency_contacts"][contact3_id] = {
        "id": contact3_id,
        "profile_id": profile2_id,
        "contact_name": "Jennifer Doe",
        "relationship": "Sister",
        "phone_number": "+1-555-0301",
        "email": "jennifer.doe@email.com",
        "address": "789 Oak Drive, Another Town, ST 54321",
        "is_primary": True,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=8),
    }
    
    # Create documents
    doc1_id = str(uuid.uuid4())
    doc2_id = str(uuid.uuid4())
    doc3_id = str(uuid.uuid4())
    doc4_id = str(uuid.uuid4())
    
    store["documents"][doc1_id] = {
        "id": doc1_id,
        "profile_id": profile1_id,
        "document_type": "government_id",
        "file_name": "drivers_license_john_smith.pdf",
        "file_url": "https://storage.example.com/docs/drivers_license_john_smith.pdf",
        "file_size": 1024000,
        "mime_type": "application/pdf",
        "verification_status": "verified",
        "rejection_reason": None,
        "verified_at": now - timedelta(days=19),
        "created_at": now - timedelta(days=22),
        "updated_at": now - timedelta(days=19),
    }
    
    store["documents"][doc2_id] = {
        "id": doc2_id,
        "profile_id": profile1_id,
        "document_type": "transcript",
        "file_name": "high_school_transcript.pdf",
        "file_url": "https://storage.example.com/docs/high_school_transcript.pdf",
        "file_size": 2048000,
        "mime_type": "application/pdf",
        "verification_status": "verified",
        "rejection_reason": None,
        "verified_at": now - timedelta(days=19),
        "created_at": now - timedelta(days=22),
        "updated_at": now - timedelta(days=19),
    }
    
    store["documents"][doc3_id] = {
        "id": doc3_id,
        "profile_id": profile2_id,
        "document_type": "government_id",
        "file_name": "passport_jane_doe.pdf",
        "file_url": "https://storage.example.com/docs/passport_jane_doe.pdf",
        "file_size": 1536000,
        "mime_type": "application/pdf",
        "verification_status": "pending",
        "rejection_reason": None,
        "verified_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    store["documents"][doc4_id] = {
        "id": doc4_id,
        "profile_id": profile2_id,
        "document_type": "visa",
        "file_name": "f1_visa_jane_doe.pdf",
        "file_url": "https://storage.example.com/docs/f1_visa_jane_doe.pdf",
        "file_size": 1280000,
        "mime_type": "application/pdf",
        "verification_status": "pending",
        "rejection_reason": None,
        "verified_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }