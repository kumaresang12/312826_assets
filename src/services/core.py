import uuid
import hashlib
from datetime import datetime
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate,
    ProfileUpdate,
    DocumentCreate, DocumentUpdate, DocumentVerification
)

_STUDENTS = "students"
_PROFILES = "profiles"
_DOCUMENTS = "documents"

# Profile fields used for completion calculation
PROFILE_FIELDS = [
    "gender", "address_line_1", "address_line_2", "city", "state_province",
    "postal_code", "country", "emergency_contact_name", "emergency_contact_phone",
    "emergency_contact_relationship", "highest_education", "institution_name", "graduation_year"
]


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_student_id(store: dict[str, Any]) -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    count = len(store[_STUDENTS]) + 1
    return f"MMO-{today}-{count:05d}"


def _calculate_profile_completion(profile: dict) -> int:
    filled = sum(1 for field in PROFILE_FIELDS if profile.get(field) is not None)
    return int((filled / len(PROFILE_FIELDS)) * 100)


def _calculate_profile_status(store: dict[str, Any], student_id: str, completion_percent: int) -> str:
    if completion_percent < 100:
        return "incomplete"
    
    documents = list(store[_DOCUMENTS].values())
    has_verified_identity = any(
        d.get("student_id") == student_id and
        d.get("document_type") == "identity" and
        d.get("verification_status") == "verified"
        for d in documents
    )
    
    if has_verified_identity:
        return "verified"
    return "complete"


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for student_id, student in store[_STUDENTS].items():
        if student_id != exclude_id and student.get("email", "").lower() == email_lower:
            return True
    return False


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    if _email_exists(store, data.email):
        return None
    
    now = datetime.utcnow()
    student_id = str(uuid.uuid4())
    student_number = _generate_student_id(store)
    
    student = {
        "id": student_id,
        "student_id": student_number,
        "email": data.email.lower(),
        "password_hash": _hash_password(data.password),
        "full_name": data.full_name,
        "date_of_birth": data.date_of_birth,
        "phone_number": data.phone_number,
        "nationality": data.nationality,
        "status": "pending",
        "profile_status": "incomplete",
        "profile_completion_percent": 0,
        "email_verified": False,
        "created_at": now,
        "updated_at": now
    }
    store[_STUDENTS][student_id] = student
    
    profile_id = str(uuid.uuid4())
    profile = {
        "id": profile_id,
        "student_id": student_id,
        "gender": None,
        "address_line_1": None,
        "address_line_2": None,
        "city": None,
        "state_province": None,
        "postal_code": None,
        "country": None,
        "emergency_contact_name": None,
        "emergency_contact_phone": None,
        "emergency_contact_relationship": None,
        "highest_education": None,
        "institution_name": None,
        "graduation_year": None,
        "completion_percent": 0,
        "created_at": now,
        "updated_at": now
    }
    store[_PROFILES][profile_id] = profile
    
    return student


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[_STUDENTS].get(student_id)


def get_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    profile_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_STUDENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("full_name", "").lower() or
               search_lower in i.get("email", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if profile_status:
        items = [i for i in items if i.get("profile_status") == profile_status]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    student = store[_STUDENTS].get(student_id)
    if not student:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["email", "student_id", "id"]:
            student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    return student


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS]:
        return False
    
    del store[_STUDENTS][student_id]
    
    profiles_to_delete = [
        pid for pid, p in store[_PROFILES].items()
        if p.get("student_id") == student_id
    ]
    for pid in profiles_to_delete:
        del store[_PROFILES][pid]
    
    docs_to_delete = [
        did for did, d in store[_DOCUMENTS].items()
        if d.get("student_id") == student_id
    ]
    for did in docs_to_delete:
        del store[_DOCUMENTS][did]
    
    return True


# Profile functions
def get_student_profile(store: dict[str, Any], student_id: str) -> Optional[dict]:
    if student_id not in store[_STUDENTS]:
        return None
    
    for profile in store[_PROFILES].values():
        if profile.get("student_id") == student_id:
            return profile
    return None


def update_student_profile(store: dict[str, Any], student_id: str, data: ProfileUpdate) -> Optional[dict]:
    if student_id not in store[_STUDENTS]:
        return None
    
    profile = None
    for p in store[_PROFILES].values():
        if p.get("student_id") == student_id:
            profile = p
            break
    
    if not profile:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        profile[field] = value
    
    profile["updated_at"] = datetime.utcnow()
    completion = _calculate_profile_completion(profile)
    profile["completion_percent"] = completion
    
    student = store[_STUDENTS][student_id]
    student["profile_completion_percent"] = completion
    student["profile_status"] = _calculate_profile_status(store, student_id, completion)
    student["updated_at"] = datetime.utcnow()
    
    return profile


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    if data.student_id not in store[_STUDENTS]:
        return None
    
    now = datetime.utcnow()
    doc_id = str(uuid.uuid4())
    
    document = {
        "id": doc_id,
        "student_id": data.student_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size_bytes": data.file_size_bytes,
        "mime_type": data.mime_type,
        "verification_status": "pending",
        "rejection_reason": None,
        "reviewer_notes": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[_DOCUMENTS][doc_id] = document
    return document


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS].get(document_id)


def get_documents(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    document_type: Optional[str] = None,
    verification_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    document = store[_DOCUMENTS].get(document_id)
    if not document:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["verification_status", "rejection_reason", "verified_at"]:
            document[field] = value
    
    document["updated_at"] = datetime.utcnow()
    return document


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True


def verify_document(store: dict[str, Any], document_id: str, data: DocumentVerification) -> Optional[dict]:
    document = store[_DOCUMENTS].get(document_id)
    if not document:
        return None
    
    now = datetime.utcnow()
    document["verification_status"] = data.verification_status
    document["verified_at"] = now
    document["updated_at"] = now
    
    if data.rejection_reason:
        document["rejection_reason"] = data.rejection_reason
    if data.reviewer_notes:
        document["reviewer_notes"] = data.reviewer_notes
    
    student_id = document.get("student_id")
    if student_id and student_id in store[_STUDENTS]:
        student = store[_STUDENTS][student_id]
        completion = student.get("profile_completion_percent", 0)
        student["profile_status"] = _calculate_profile_status(store, student_id, completion)
        student["updated_at"] = now
    
    return document


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    documents = list(store[_DOCUMENTS].values())
    
    total_students = len(students)
    pending_students = sum(1 for s in students if s.get("status") == "pending")
    active_students = sum(1 for s in students if s.get("status") == "active")
    
    total_documents = len(documents)
    pending_documents = sum(1 for d in documents if d.get("verification_status") == "pending")
    verified_documents = sum(1 for d in documents if d.get("verification_status") == "verified")
    rejected_documents = sum(1 for d in documents if d.get("verification_status") == "rejected")
    
    if total_students > 0:
        avg_completion = sum(s.get("profile_completion_percent", 0) for s in students) / total_students
    else:
        avg_completion = 0.0
    
    return {
        "total_students": total_students,
        "pending_students": pending_students,
        "active_students": active_students,
        "total_documents": total_documents,
        "pending_documents": pending_documents,
        "verified_documents": verified_documents,
        "rejected_documents": rejected_documents,
        "average_profile_completion": round(avg_completion, 2)
    }


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[_STUDENTS]:
        return
    
    from src.schemas import StudentCreate, ProfileUpdate, DocumentCreate
    
    student1_data = StudentCreate(
        email="john.smith@university.edu",
        password="SecurePass123!",
        full_name="John Smith",
        date_of_birth="1999-05-15",
        phone_number="+1-555-123-4567",
        nationality="American"
    )
    student1 = create_student(store, student1_data)
    
    if student1:
        profile1_update = ProfileUpdate(
            gender="male",
            address_line_1="123 University Ave",
            city="Boston",
            state_province="Massachusetts",
            postal_code="02115",
            country="United States",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="+1-555-987-6543",
            emergency_contact_relationship="Mother",
            highest_education="high_school",
            institution_name="Boston High School",
            graduation_year=2017
        )
        update_student_profile(store, student1["id"], profile1_update)
        
        doc1_data = DocumentCreate(
            student_id=student1["id"],
            document_type="identity",
            file_name="passport_john.pdf",
            file_url="https://storage.example.com/docs/passport_john.pdf",
            file_size_bytes=1024000,
            mime_type="application/pdf"
        )
        create_document(store, doc1_data)
    
    student2_data = StudentCreate(
        email="maria.garcia@university.edu",
        password="StrongPwd456@",
        full_name="Maria Garcia",
        date_of_birth="2000-08-22",
        phone_number="+1-555-234-5678",
        nationality="Mexican"
    )
    student2 = create_student(store, student2_data)
    
    if student2:
        profile2_update = ProfileUpdate(
            gender="female",
            address_line_1="456 College Street",
            address_line_2="Apt 3B",
            city="New York",
            state_province="New York",
            postal_code="10001",
            country="United States",
            highest_education="high_school"
        )
        update_student_profile(store, student2["id"], profile2_update)
        
        doc2_data = DocumentCreate(
            student_id=student2["id"],
            document_type="academic",
            file_name="transcript_maria.pdf",
            file_url="https://storage.example.com/docs/transcript_maria.pdf",
            file_size_bytes=512000,
            mime_type="application/pdf"
        )
        create_document(store, doc2_data)
    
    student3_data = StudentCreate(
        email="wei.chen@university.edu",
        password="MyPassword789#",
        full_name="Wei Chen",
        date_of_birth="1998-12-10",
        phone_number="+86-138-1234-5678",
        nationality="Chinese"
    )
    student3 = create_student(store, student3_data)
    
    if student3:
        store[_STUDENTS][student3["id"]]["status"] = "active"
        
        doc3_data = DocumentCreate(
            student_id=student3["id"],
            document_type="photo",
            file_name="photo_wei.jpg",
            file_url="https://storage.example.com/docs/photo_wei.jpg",
            file_size_bytes=256000,
            mime_type="image/jpeg"
        )
        doc3 = create_document(store, doc3_data)
        if doc3:
            from src.schemas import DocumentVerification
            verify_document(store, doc3["id"], DocumentVerification(
                verification_status="verified",
                reviewer_notes="Photo verified"
            ))
    
    student4_data = StudentCreate(
        email="emma.wilson@university.edu",
        password="Complex@Pass1",
        full_name="Emma Wilson",
        date_of_birth="2001-03-28",
        phone_number="+44-20-7946-0958",
        nationality="British"
    )
    student4 = create_student(store, student4_data)
    
    if student4:
        profile4_update = ProfileUpdate(
            gender="female",
            address_line_1="789 Oxford Road",
            city="London",
            country="United Kingdom",
            postal_code="SW1A 1AA"
        )
        update_student_profile(store, student4["id"], profile4_update)