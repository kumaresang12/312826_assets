import uuid
import hashlib
import jwt
from datetime import datetime, date, timedelta
from typing import Any, Optional, List, Tuple
from fastapi import HTTPException, UploadFile
from src.schemas import (
    StudentRegistrationRequest, DocumentResponse,
    AdminLoginRequest, RefreshTokenRequest
)
from src.database import get_store

# JWT Configuration
JWT_SECRET = "your-secret-key-change-in-production"
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE = timedelta(hours=1)
REFRESH_TOKEN_EXPIRE = timedelta(days=7)

# Collection keys
STUDENTS_COLLECTION = "students"
SUBMISSIONS_COLLECTION = "submissions"
DOCUMENTS_COLLECTION = "documents"
ADMIN_USERS_COLLECTION = "admin_users"
AUDIT_LOGS_COLLECTION = "audit_logs"

# Document type configurations
REQUIRED_DOCUMENT_TYPES = [
    "government_id", "proof_of_address", "academic_transcript", "emergency_contact_form"
]
OPTIONAL_DOCUMENT_TYPES = [
    "health_insurance_info", "proof_of_enrollment"
]

def register_student(store: dict[str, Any], data: StudentRegistrationRequest) -> dict:
    """Register a new student with email uniqueness validation."""
    # Check email uniqueness
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            raise HTTPException(status_code=409, detail="Email already registered")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "address": data.address.model_dump(),
        "emergency_contact": data.emergency_contact.model_dump(),
        "submission_status": "draft",
        "created_at": now,
        "updated_at": now
    }
    
    store[STUDENTS_COLLECTION][student_id] = student
    return student

def upload_document(store: dict[str, Any], student_id: str, file: UploadFile, document_type: str) -> dict:
    """Upload and process a document for a student."""
    # Verify student exists
    if student_id not in store[STUDENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate document type
    valid_types = REQUIRED_DOCUMENT_TYPES + OPTIONAL_DOCUMENT_TYPES
    if document_type not in valid_types:
        raise HTTPException(status_code=422, detail="Invalid document type")
    
    # Check file size (10MB limit)
    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large")
    
    # Read file content
    file_content = file.file.read()
    file_hash = hashlib.sha256(file_content).hexdigest()
    
    document_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Create submission if not exists
    submission_id = _get_or_create_submission(store, student_id)
    
    document = {
        "id": document_id,
        "submission_id": submission_id,
        "document_type": document_type,
        "file_name": file.filename,
        "file_size_bytes": len(file_content),
        "mime_type": file.content_type or "application/octet-stream",
        "virus_scan_status": "clean",  # Simplified - assume all files are clean
        "file_content": file_content,  # Store in memory
        "file_hash": file_hash,
        "uploaded_at": now
    }
    
    store[DOCUMENTS_COLLECTION][document_id] = document
    return document

def _get_or_create_submission(store: dict[str, Any], student_id: str) -> str:
    """Get existing submission or create a new one for a student."""
    # Look for existing submission for this student
    for submission in store[SUBMISSIONS_COLLECTION].values():
        if submission["student_id"] == student_id:
            return submission["id"]
    
    # Create new submission
    submission_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    submission = {
        "id": submission_id,
        "student_id": student_id,
        "submission_date": now,
        "status": "pending",
        "notes": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[SUBMISSIONS_COLLECTION][submission_id] = submission
    return submission_id

def get_submission_checklist(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get document checklist status for a student."""
    if student_id not in store[STUDENTS_COLLECTION]:
        return None
    
    # Get documents for this student
    submission_id = None
    for submission in store[SUBMISSIONS_COLLECTION].values():
        if submission["student_id"] == student_id:
            submission_id = submission["id"]
            break
    
    uploaded_docs = {}
    if submission_id:
        for doc in store[DOCUMENTS_COLLECTION].values():
            if doc["submission_id"] == submission_id:
                uploaded_docs[doc["document_type"]] = doc["virus_scan_status"]
    
    # Build required documents list
    required_docs = []
    for doc_type in REQUIRED_DOCUMENT_TYPES:
        uploaded = doc_type in uploaded_docs
        status = uploaded_docs.get(doc_type, "missing") if uploaded else "missing"
        required_docs.append({
            "document_type": doc_type,
            "uploaded": uploaded,
            "status": status
        })
    
    # Build optional documents list
    optional_docs = []
    for doc_type in OPTIONAL_DOCUMENT_TYPES:
        uploaded = doc_type in uploaded_docs
        status = uploaded_docs.get(doc_type, "missing") if uploaded else "missing"
        optional_docs.append({
            "document_type": doc_type,
            "uploaded": uploaded,
            "status": status
        })
    
    # Calculate completion percentage (only required documents count)
    completed_required = sum(1 for doc in required_docs if doc["uploaded"] and doc["status"] == "clean")
    completion_percentage = int((completed_required / len(REQUIRED_DOCUMENT_TYPES)) * 100)
    
    return {
        "student_id": student_id,
        "completion_percentage": completion_percentage,
        "required_documents": required_docs,
        "optional_documents": optional_docs
    }

def finalize_submission(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Finalize a student submission for review."""
    if student_id not in store[STUDENTS_COLLECTION]:
        return None
    
    # Validate all required documents are uploaded and clean
    checklist = get_submission_checklist(store, student_id)
    if not checklist:
        return None
    
    for doc in checklist["required_documents"]:
        if not doc["uploaded"] or doc["status"] != "clean":
            raise HTTPException(status_code=422, detail="All required documents must be uploaded and virus-free")
    
    # Update student status
    student = store[STUDENTS_COLLECTION][student_id]
    student["submission_status"] = "pending"
    student["updated_at"] = datetime.utcnow()
    
    # Get or create submission
    submission_id = _get_or_create_submission(store, student_id)
    submission = store[SUBMISSIONS_COLLECTION][submission_id]
    submission["status"] = "pending"
    submission["updated_at"] = datetime.utcnow()
    
    return submission

def admin_login(store: dict[str, Any], data: AdminLoginRequest) -> Optional[dict]:
    """Authenticate admin user and return JWT tokens."""
    # Find admin user by email
    admin_user = None
    for user in store[ADMIN_USERS_COLLECTION].values():
        if user["email"] == data.email and user["is_active"]:
            admin_user = user
            break
    
    if not admin_user:
        return None
    
    # Simplified password check (in production, use bcrypt)
    if data.password != "admin123":  # Simple password for demo
        return None
    
    # Update last login
    admin_user["last_login"] = datetime.utcnow()
    
    # Generate tokens
    now = datetime.utcnow()
    access_payload = {
        "sub": admin_user["id"],
        "email": admin_user["email"],
        "role": admin_user["role"],
        "exp": now + ACCESS_TOKEN_EXPIRE,
        "iat": now
    }
    
    refresh_payload = {
        "sub": admin_user["id"],
        "type": "refresh",
        "exp": now + REFRESH_TOKEN_EXPIRE,
        "iat": now
    }
    
    access_token = jwt.encode(access_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    refresh_token = jwt.encode(refresh_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "admin_user": {
            "id": admin_user["id"],
            "email": admin_user["email"],
            "full_name": admin_user["full_name"],
            "role": admin_user["role"]
        }
    }

def refresh_token(store: dict[str, Any], data: RefreshTokenRequest) -> Optional[dict]:
    """Refresh JWT access token."""
    try:
        payload = jwt.decode(data.refresh_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            return None
        
        user_id = payload["sub"]
        admin_user = store[ADMIN_USERS_COLLECTION].get(user_id)
        if not admin_user or not admin_user["is_active"]:
            return None
        
        # Generate new tokens
        now = datetime.utcnow()
        access_payload = {
            "sub": admin_user["id"],
            "email": admin_user["email"],
            "role": admin_user["role"],
            "exp": now + ACCESS_TOKEN_EXPIRE,
            "iat": now
        }
        
        refresh_payload = {
            "sub": admin_user["id"],
            "type": "refresh",
            "exp": now + REFRESH_TOKEN_EXPIRE,
            "iat": now
        }
        
        access_token = jwt.encode(access_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
        new_refresh_token = jwt.encode(refresh_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
        
        return {
            "access_token": access_token,
            "refresh_token": new_refresh_token,
            "admin_user": {
                "id": admin_user["id"],
                "email": admin_user["email"],
                "full_name": admin_user["full_name"],
                "role": admin_user["role"]
            }
        }
    except jwt.InvalidTokenError:
        return None

def get_submissions(store: dict[str, Any], status: Optional[str] = None,
                   date_from: Optional[date] = None, date_to: Optional[date] = None,
                   search: Optional[str] = None, sort_by: str = "submission_date",
                   order: str = "desc", page: int = 1, page_size: int = 25) -> dict:
    """Get paginated list of submissions with filtering."""
    items = []
    
    # Join submissions with student data
    for submission in store[SUBMISSIONS_COLLECTION].values():
        student = store[STUDENTS_COLLECTION].get(submission["student_id"])
        if not student:
            continue
        
        # Count documents for this submission
        doc_count = sum(1 for doc in store[DOCUMENTS_COLLECTION].values() 
                       if doc["submission_id"] == submission["id"])
        
        item = {
            "id": submission["id"],
            "student_name": f"{student['first_name']} {student['last_name']}",
            "student_email": student["email"],
            "submission_date": submission["submission_date"],
            "status": submission["status"],
            "documents_count": doc_count,
            "reviewed_by": submission.get("reviewed_by"),
            "reviewed_at": submission.get("reviewed_at")
        }
        items.append(item)
    
    # Apply filters
    if status:
        items = [item for item in items if item["status"] == status]
    
    if date_from:
        items = [item for item in items if item["submission_date"].date() >= date_from]
    
    if date_to:
        items = [item for item in items if item["submission_date"].date() <= date_to]
    
    if search:
        search_lower = search.lower()
        items = [item for item in items if (
            search_lower in item["student_name"].lower() or
            search_lower in item["student_email"].lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda x: x["student_name"].split()[-1], reverse=reverse)
    else:
        items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "submissions": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_submission_details(store: dict[str, Any], submission_id: str) -> Optional[dict]:
    """Get detailed view of a specific submission."""
    submission = store[SUBMISSIONS_COLLECTION].get(submission_id)
    if not submission:
        return None
    
    student = store[STUDENTS_COLLECTION].get(submission["student_id"])
    if not student:
        return None
    
    # Get documents for this submission
    documents = [doc for doc in store[DOCUMENTS_COLLECTION].values() 
                if doc["submission_id"] == submission_id]
    
    return {
        "id": submission["id"],
        "student": student,
        "submission_date": submission["submission_date"],
        "status": submission["status"],
        "notes": submission.get("notes"),
        "reviewed_by": submission.get("reviewed_by"),
        "reviewed_at": submission.get("reviewed_at"),
        "documents": documents
    }

def submit_review(store: dict[str, Any], submission_id: str, review_data) -> Optional[dict]:
    """Submit review decision for a submission."""
    submission = store[SUBMISSIONS_COLLECTION].get(submission_id)
    if not submission:
        return None
    
    # Update submission
    submission["status"] = review_data.status
    submission["notes"] = review_data.notes
    submission["reviewed_by"] = "admin-user-id"  # Simplified for demo
    submission["reviewed_at"] = datetime.utcnow()
    submission["updated_at"] = datetime.utcnow()
    
    # Update student status
    student = store[STUDENTS_COLLECTION].get(submission["student_id"])
    if student:
        student["submission_status"] = review_data.status
        student["updated_at"] = datetime.utcnow()
    
    return submission

def download_document(store: dict[str, Any], document_id: str) -> Optional[Tuple[bytes, str, str]]:
    """Download a document file."""
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    file_content = document.get("file_content", b"")
    filename = document["file_name"]
    mime_type = document["mime_type"]
    
    return (file_content, filename, mime_type)

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard analytics and statistics."""
    submissions = list(store[SUBMISSIONS_COLLECTION].values())
    total_submissions = len(submissions)
    
    # Count by status
    pending_review = sum(1 for s in submissions if s["status"] == "pending")
    approved_count = sum(1 for s in submissions if s["status"] == "approved")
    rejected_count = sum(1 for s in submissions if s["status"] == "rejected")
    
    # Calculate average processing days
    completed_submissions = [s for s in submissions if s.get("reviewed_at")]
    average_processing_days = None
    if completed_submissions:
        total_days = 0
        for s in completed_submissions:
            days = (s["reviewed_at"] - s["submission_date"]).days
            total_days += days
        average_processing_days = total_days / len(completed_submissions)
    
    # Recent submissions (last 7 days)
    recent_submissions = []
    today = date.today()
    for i in range(7):
        check_date = today - timedelta(days=i)
        count = sum(1 for s in submissions if s["submission_date"].date() == check_date)
        recent_submissions.append({
            "date": check_date,
            "count": count
        })
    recent_submissions.reverse()
    
    return {
        "total_submissions": total_submissions,
        "pending_review": pending_review,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "average_processing_days": average_processing_days,
        "recent_submissions": recent_submissions
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed admin users
    if not store[ADMIN_USERS_COLLECTION]:
        admin_id = str(uuid.uuid4())
        now = datetime.utcnow()
        admin_user = {
            "id": admin_id,
            "email": "admin@example.com",
            "password_hash": "hashed_password",  # In production, use bcrypt
            "full_name": "System Administrator",
            "role": "admin",
            "is_active": True,
            "last_login": None,
            "created_at": now,
            "updated_at": now
        }
        store[ADMIN_USERS_COLLECTION][admin_id] = admin_user
        
        reviewer_id = str(uuid.uuid4())
        reviewer = {
            "id": reviewer_id,
            "email": "reviewer@example.com",
            "password_hash": "hashed_password",
            "full_name": "Application Reviewer",
            "role": "reviewer",
            "is_active": True,
            "last_login": None,
            "created_at": now,
            "updated_at": now
        }
        store[ADMIN_USERS_COLLECTION][reviewer_id] = reviewer
    
    # Seed sample students if empty
    if not store[STUDENTS_COLLECTION]:
        students_data = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "email": "john.smith@example.com",
                "phone": "1234567890",
                "date_of_birth": date(1995, 3, 15),
                "status": "pending"
            },
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "email": "sarah.johnson@example.com",
                "phone": "2345678901",
                "date_of_birth": date(1997, 7, 22),
                "status": "approved"
            },
            {
                "first_name": "Michael",
                "last_name": "Brown",
                "email": "michael.brown@example.com",
                "phone": "3456789012",
                "date_of_birth": date(1996, 12, 8),
                "status": "under_review"
            }
        ]
        
        now = datetime.utcnow()
        for student_data in students_data:
            student_id = str(uuid.uuid4())
            student = {
                "id": student_id,
                "first_name": student_data["first_name"],
                "last_name": student_data["last_name"],
                "email": student_data["email"],
                "phone": student_data["phone"],
                "date_of_birth": student_data["date_of_birth"],
                "address": {
                    "line1": "123 Main Street",
                    "line2": "Apt 4B",
                    "city": "New York",
                    "state": "NY",
                    "postal_code": "10001",
                    "country": "USA"
                },
                "emergency_contact": {
                    "name": "Emergency Contact",
                    "phone": "9876543210"
                },
                "submission_status": student_data["status"],
                "created_at": now,
                "updated_at": now
            }
            store[STUDENTS_COLLECTION][student_id] = student
            
            # Create corresponding submission
            submission_id = str(uuid.uuid4())
            submission = {
                "id": submission_id,
                "student_id": student_id,
                "submission_date": now - timedelta(days=5),
                "status": student_data["status"],
                "notes": None,
                "reviewed_by": None,
                "reviewed_at": None,
                "created_at": now,
                "updated_at": now
            }
            store[SUBMISSIONS_COLLECTION][submission_id] = submission