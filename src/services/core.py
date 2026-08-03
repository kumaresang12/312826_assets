import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    CreateUserRequest, UpdateUserRequest, CreateSubmissionRequest, 
    UpdateSubmissionRequest, LoginResponse, UserResponse, SubmissionListResponse,
    UserListResponse, BatchUpdateResponse, NoteResponse
)
from src.database import get_store

# Collection constants
USERS_COLLECTION = "users"
SUBMISSIONS_COLLECTION = "submissions"
NOTES_COLLECTION = "notes"
AUDIT_LOGS_COLLECTION = "audit_logs"

# User management functions
def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    # Check for duplicate email
    for user in store[USERS_COLLECTION].values():
        if user["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    user = {
        "id": user_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": password_hash,
        "role": data.role,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][user_id] = user
    return user

def register_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    return create_user(store, data)

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Check for duplicate email if updating email
    if data.email and data.email.lower() != user["email"].lower():
        for other_user in store[USERS_COLLECTION].values():
            if other_user["id"] != user_id and other_user["email"].lower() == data.email.lower():
                raise HTTPException(status_code=422, detail="Email already registered")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    del store[USERS_COLLECTION][user_id]
    return True

def get_users(
    store: dict[str, Any], 
    search: str = None,
    role: str = None,
    is_active: bool = None,
    page: int = 1, 
    page_size: int = 20
) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            u for u in items 
            if search_lower in f"{u.get('first_name', '')} {u.get('last_name', '')}".lower()
            or search_lower in u.get('email', '').lower()
        ]
    
    # Filter by role
    if role:
        items = [u for u in items if u.get('role') == role]
    
    # Filter by active status
    if is_active is not None:
        items = [u for u in items if u.get('is_active') == is_active]
    
    # Sort by created_at descending
    items.sort(key=lambda u: u.get('created_at', datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def login_user(store: dict[str, Any], email: str, password: str) -> dict:
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    
    if not user or not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    if user["password_hash"] != password_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate simple token (in production would use JWT)
    access_token = f"token_{user['id']}_{int(datetime.utcnow().timestamp())}"
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

# Submission management functions
def create_submission(store: dict[str, Any], data: CreateSubmissionRequest) -> dict:
    submission_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    submission = {
        "id": submission_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "date_of_birth": data.date_of_birth.isoformat(),
        "email": data.email,
        "phone": data.phone,
        "program_interest": data.program_interest,
        "enrollment_term": data.enrollment_term,
        "status": "submitted",
        "created_at": now,
        "updated_at": now,
    }
    store[SUBMISSIONS_COLLECTION][submission_id] = submission
    return submission

def get_submission(store: dict[str, Any], submission_id: str) -> Optional[dict]:
    return store[SUBMISSIONS_COLLECTION].get(submission_id)

def update_submission(store: dict[str, Any], submission_id: str, data: UpdateSubmissionRequest) -> Optional[dict]:
    submission = store[SUBMISSIONS_COLLECTION].get(submission_id)
    if not submission:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "date_of_birth" and value:
            submission[field] = value.isoformat()
        else:
            submission[field] = value
    submission["updated_at"] = datetime.utcnow()
    return submission

def get_submissions(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    program: str = None,
    enrollment_term: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[SUBMISSIONS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            s for s in items 
            if search_lower in f"{s.get('first_name', '')} {s.get('last_name', '')}".lower()
            or search_lower in s.get('email', '').lower()
        ]
    
    # Filter by status
    if status:
        items = [s for s in items if s.get('status') == status]
    
    # Filter by program (search in program_interest field)
    if program:
        items = [s for s in items if program.lower() in s.get('program_interest', '').lower()]
    
    # Filter by enrollment term
    if enrollment_term:
        items = [s for s in items if s.get('enrollment_term') == enrollment_term]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "first_name":
        items.sort(key=lambda s: s.get('first_name', ''), reverse=reverse)
    elif sort_by == "last_name":
        items.sort(key=lambda s: s.get('last_name', ''), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda s: s.get('status', ''), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda s: s.get('created_at', datetime.min), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def batch_update_submissions(store: dict[str, Any], submission_ids: list[str], status: str) -> dict:
    updated_count = 0
    now = datetime.utcnow()
    
    for submission_id in submission_ids:
        submission = store[SUBMISSIONS_COLLECTION].get(submission_id)
        if submission:
            submission["status"] = status
            submission["updated_at"] = now
            updated_count += 1
    
    return {"updated_count": updated_count}

# Note management functions
def create_note(store: dict[str, Any], submission_id: str, author_id: str, content: str) -> dict:
    # Verify submission exists
    if not store[SUBMISSIONS_COLLECTION].get(submission_id):
        raise HTTPException(status_code=404, detail="Submission not found")
    
    # Get author name (default to "System" if not found)
    author_name = "System"
    author = store[USERS_COLLECTION].get(author_id)
    if author:
        author_name = f"{author.get('first_name', '')} {author.get('last_name', '')}".strip()
    
    note_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    note = {
        "id": note_id,
        "submission_id": submission_id,
        "author_id": author_id,
        "author_name": author_name,
        "content": content,
        "created_at": now,
    }
    store[NOTES_COLLECTION][note_id] = note
    return note

def get_submission_notes(store: dict[str, Any], submission_id: str) -> list[dict]:
    notes = [
        note for note in store[NOTES_COLLECTION].values()
        if note["submission_id"] == submission_id
    ]
    # Sort by creation date (oldest first)
    notes.sort(key=lambda n: n.get('created_at', datetime.min))
    return notes

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        # Create admin user
        admin_data = CreateUserRequest(
            first_name="Admin",
            last_name="User",
            email="admin@university.edu",
            password="admin123",
            role="admin"
        )
        create_user(store, admin_data)
        
        # Create staff users
        staff_data = CreateUserRequest(
            first_name="Sarah",
            last_name="Johnson",
            email="sarah.johnson@university.edu", 
            password="staff123",
            role="staff"
        )
        create_user(store, staff_data)
        
        staff_data2 = CreateUserRequest(
            first_name="Michael",
            last_name="Chen",
            email="michael.chen@university.edu",
            password="staff123", 
            role="staff"
        )
        create_user(store, staff_data2)
        
        # Create student users
        student_data = CreateUserRequest(
            first_name="Emily",
            last_name="Davis",
            email="emily.davis@email.com",
            password="student123",
            role="student"
        )
        create_user(store, student_data)
    
    # Seed submissions
    if not store[SUBMISSIONS_COLLECTION]:
        today = date.today()
        
        submission1 = CreateSubmissionRequest(
            first_name="Alice",
            last_name="Smith",
            date_of_birth=today - timedelta(days=7300),  # ~20 years ago
            email="alice.smith@email.com",
            phone="555-0101",
            program_interest="Computer Science",
            enrollment_term="fall_2024"
        )
        create_submission(store, submission1)
        
        submission2 = CreateSubmissionRequest(
            first_name="Robert",
            last_name="Wilson",
            date_of_birth=today - timedelta(days=8030),  # ~22 years ago
            email="robert.wilson@email.com",
            phone="555-0102", 
            program_interest="Business Administration",
            enrollment_term="spring_2025"
        )
        create_submission(store, submission2)
        
        submission3 = CreateSubmissionRequest(
            first_name="Maria",
            last_name="Garcia",
            date_of_birth=today - timedelta(days=6935),  # ~19 years ago
            email="maria.garcia@email.com",
            phone="555-0103",
            program_interest="Psychology",
            enrollment_term="fall_2024"
        )
        create_submission(store, submission3)
        
        submission4 = CreateSubmissionRequest(
            first_name="David",
            last_name="Brown",
            date_of_birth=today - timedelta(days=7665),  # ~21 years ago
            email="david.brown@email.com", 
            phone="555-0104",
            program_interest="Engineering",
            enrollment_term="summer_2025"
        )
        create_submission(store, submission4)
        
        # Update some submission statuses
        submissions = list(store[SUBMISSIONS_COLLECTION].values())
        if len(submissions) >= 2:
            submissions[1]["status"] = "reviewing"
            submissions[1]["updated_at"] = datetime.utcnow()
        if len(submissions) >= 3:
            submissions[2]["status"] = "complete"
            submissions[2]["updated_at"] = datetime.utcnow()
    
    # Seed some notes
    if not store[NOTES_COLLECTION]:
        submissions = list(store[SUBMISSIONS_COLLECTION].values())
        users = list(store[USERS_COLLECTION].values())
        staff_users = [u for u in users if u.get("role") == "staff"]
        
        if submissions and staff_users:
            create_note(
                store,
                submissions[0]["id"],
                staff_users[0]["id"],
                "Initial review completed. All documents look good."
            )
            
            if len(submissions) > 1:
                create_note(
                    store,
                    submissions[1]["id"], 
                    staff_users[0]["id"],
                    "Missing transcript. Contacted student for additional documentation."
                )