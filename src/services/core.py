import uuid
import hashlib
from datetime import datetime, timedelta
from typing import Any, Optional, List
from fastapi import UploadFile, HTTPException
from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest, DocumentUpdateRequest
)
from src.database import get_store

STUDENTS_COLLECTION = "students"
DOCUMENTS_COLLECTION = "documents"
VERIFICATION_REQUESTS_COLLECTION = "verification_requests"

def _hash_password(password: str) -> str:
    """Hash password using bcrypt-like approach (simplified for demo)"""
    salt = "student_onboarding_salt"
    return hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000).hex()

def _next_student_number(store: dict[str, Any]) -> str:
    """Generate next sequential student number"""
    count = len(store[STUDENTS_COLLECTION])
    return f"STU-{count + 1:04d}"

def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    """Create a new student with validation"""
    # Check email uniqueness
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"].lower() == data.email.lower():
            raise HTTPException(status_code=400, detail="Email already registered")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = _hash_password(data.password)
    
    student = {
        "id": student_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": password_hash,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "program": data.program,
        "expected_start_date": data.expected_start_date,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "profile_picture_url": None,
        "verification_status": "pending",
        "email_verified": False,
        "created_at": now,
        "updated_at": now
    }
    
    store[STUDENTS_COLLECTION][student_id] = student
    
    # Create initial verification request
    create_verification_request(store, student_id, "profile_verification")
    
    return student

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID"""
    return store[STUDENTS_COLLECTION].get(student_id)

def get_students(store: dict[str, Any], search: str = None, status: List[str] = None,
                program: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of students with filters"""
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            s for s in items 
            if (search_lower in s["first_name"].lower() or
                search_lower in s["last_name"].lower() or
                search_lower in s["email"].lower())
        ]
    
    # Filter by verification status
    if status:
        items = [s for s in items if s["verification_status"] in status]
    
    # Filter by program
    if program:
        items = [s for s in items if s["program"] == program]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda s: f"{s['first_name']} {s['last_name']}", reverse=reverse)
    elif sort_by == "email":
        items.sort(key=lambda s: s["email"], reverse=reverse)
    else:  # created_at
        items.sort(key=lambda s: s["created_at"], reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "students": paginated,
        "total": total
    }

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    """Update student profile (excluding read-only fields)"""
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Update only provided fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    return student

async def upload_profile_picture(store: dict[str, Any], student_id: str, file: UploadFile) -> str:
    """Upload and process profile picture"""
    # Validate file size (5MB max)
    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")
    
    # Validate file type
    allowed_types = ['image/jpeg', 'image/png', 'image/jpg']
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Only JPEG and PNG allowed")
    
    # In a real implementation, this would:
    # 1. Resize image to 200x200px
    # 2. Upload to cloud storage (S3, etc.)
    # 3. Return public URL
    
    # For demo, simulate file upload
    file_extension = file.filename.split('.')[-1] if file.filename else 'jpg'
    filename = f"profile_{student_id}_{uuid.uuid4()}.{file_extension}"
    profile_picture_url = f"/uploads/profile_pictures/{filename}"
    
    # Update student record
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student:
        student["profile_picture_url"] = profile_picture_url
        student["updated_at"] = datetime.utcnow()
    
    return profile_picture_url

async def create_documents(store: dict[str, Any], student_id: str, files: List[UploadFile], document_types: List[str]) -> List[dict]:
    """Create multiple documents from uploaded files"""
    documents = []
    now = datetime.utcnow()
    
    for file, doc_type in zip(files, document_types):
        # Validate file size (10MB max per file)
        if file.size and file.size > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail=f"File {file.filename} too large (max 10MB)")
        
        document_id = str(uuid.uuid4())
        
        # In a real implementation, this would:
        # 1. Upload file to cloud storage
        # 2. Run virus scan
        # 3. Extract text via OCR
        
        # For demo, simulate file processing
        file_extension = file.filename.split('.')[-1] if file.filename else 'pdf'
        stored_filename = f"doc_{document_id}.{file_extension}"
        file_url = f"/uploads/documents/{stored_filename}"
        
        document = {
            "id": document_id,
            "student_id": student_id,
            "filename": file.filename or stored_filename,
            "type": doc_type,
            "description": None,
            "file_size": file.size or 0,
            "mime_type": file.content_type or "application/octet-stream",
            "file_url": file_url,
            "status": "pending",
            "rejection_reason": None,
            "resubmission_count": 0,
            "virus_scan_status": "pending",
            "ocr_text": None,
            "uploaded_at": now,
            "verified_at": None
        }
        
        store[DOCUMENTS_COLLECTION][document_id] = document
        documents.append(document)
        
        # Create verification request for document
        create_verification_request(store, student_id, "document_verification")
    
    return documents

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Get document by ID"""
    return store[DOCUMENTS_COLLECTION].get(document_id)

def get_documents(store: dict[str, Any], student_id: str = None, doc_type: List[str] = None,
                 status: List[str] = None, sort_by: str = "uploaded_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of documents with filters"""
    items = list(store[DOCUMENTS_COLLECTION].values())
    
    # Filter by student
    if student_id:
        items = [d for d in items if d["student_id"] == student_id]
    
    # Filter by document type
    if doc_type:
        items = [d for d in items if d["type"] in doc_type]
    
    # Filter by status
    if status:
        items = [d for d in items if d["status"] in status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda d: d["filename"], reverse=reverse)
    elif sort_by == "type":
        items.sort(key=lambda d: d["type"], reverse=reverse)
    else:  # uploaded_at
        items.sort(key=lambda d: d["uploaded_at"], reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "documents": paginated,
        "total": total
    }

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdateRequest) -> Optional[dict]:
    """Update document metadata"""
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    # Update only provided fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        document[field] = value
    
    return document

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    """Delete document"""
    if document_id not in store[DOCUMENTS_COLLECTION]:
        return False
    
    # In a real implementation, this would also delete the file from storage
    del store[DOCUMENTS_COLLECTION][document_id]
    return True

def verify_document(store: dict[str, Any], document_id: str) -> dict:
    """Start document verification process"""
    document = store[DOCUMENTS_COLLECTION][document_id]
    document["status"] = "processing"
    document["virus_scan_status"] = "clean"
    
    # Simulate verification process - in real implementation this would be async
    # For demo, we'll mark it as verified immediately
    document["status"] = "verified"
    document["verified_at"] = datetime.utcnow()
    
    return document

def reject_document(store: dict[str, Any], document_id: str, reason: str) -> dict:
    """Reject document with reason"""
    document = store[DOCUMENTS_COLLECTION][document_id]
    document["status"] = "rejected"
    document["rejection_reason"] = reason
    document["resubmission_count"] += 1
    
    return document

def create_verification_request(store: dict[str, Any], student_id: str, request_type: str) -> dict:
    """Create a verification request"""
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    request = {
        "id": request_id,
        "student_id": student_id,
        "request_type": request_type,
        "status": "pending",
        "priority": "normal",
        "notes": None,
        "assigned_to": None,
        "estimated_completion": now + timedelta(days=3),
        "created_at": now,
        "updated_at": now,
        "completed_at": None
    }
    
    store[VERIFICATION_REQUESTS_COLLECTION][request_id] = request
    return request

def get_verification_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    """Get verification request by ID"""
    return store[VERIFICATION_REQUESTS_COLLECTION].get(request_id)

def get_verification_requests(store: dict[str, Any], student_id: str = None, status: List[str] = None,
                            sort_by: str = "created_at", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of verification requests with filters"""
    items = list(store[VERIFICATION_REQUESTS_COLLECTION].values())
    
    # Filter by student
    if student_id:
        items = [r for r in items if r["student_id"] == student_id]
    
    # Filter by status
    if status:
        items = [r for r in items if r["status"] in status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "updated_at":
        items.sort(key=lambda r: r["updated_at"], reverse=reverse)
    else:  # created_at
        items.sort(key=lambda r: r["created_at"], reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "verification_requests": paginated,
        "total": total
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Only seed if students collection is empty
    if store[STUDENTS_COLLECTION]:
        return
    
    from datetime import date
    
    # Create sample students
    sample_students = [
        StudentCreateRequest(
            first_name="Alice",
            last_name="Johnson",
            email="alice.johnson@email.com",
            password="SecurePass123",
            phone="+1-555-0101",
            date_of_birth=date(1998, 5, 15),
            address="123 Main St, Boston, MA 02101",
            program="Computer Science",
            expected_start_date=date(2024, 9, 1),
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="+1-555-0102"
        ),
        StudentCreateRequest(
            first_name="Bob",
            last_name="Smith",
            email="bob.smith@email.com",
            password="MyPassword456",
            phone="+1-555-0201",
            date_of_birth=date(1999, 8, 22),
            address="456 Oak Ave, Cambridge, MA 02139",
            program="Business Administration",
            expected_start_date=date(2024, 9, 1),
            emergency_contact_name="Mary Smith",
            emergency_contact_phone="+1-555-0202"
        ),
        StudentCreateRequest(
            first_name="Carol",
            last_name="Davis",
            email="carol.davis@email.com",
            password="StrongPass789",
            phone="+1-555-0301",
            date_of_birth=date(1997, 12, 3),
            address="789 Pine Rd, Somerville, MA 02144",
            program="Engineering",
            expected_start_date=date(2025, 1, 15),
            emergency_contact_name="David Davis",
            emergency_contact_phone="+1-555-0302"
        )
    ]
    
    for student_data in sample_students:
        create_student(store, student_data)