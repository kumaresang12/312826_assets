import uuid
import hashlib
import re
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    UserRegistrationRequest,
    UserUpdateRequest,
    CourseCreateRequest,
    CourseUpdateRequest,
    DocumentUploadRequest,
    ApplicationUpdateRequest,
)


# Password utilities
def hash_password(password: str) -> str:
    """Simple password hashing using SHA-256 (for demo purposes)."""
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash."""
    return hash_password(password) == password_hash


def validate_password_policy(password: str) -> Optional[str]:
    """Validate password meets policy requirements."""
    if len(password) < 8:
        return "Password must be at least 8 characters"
    if not re.search(r"[A-Z]", password):
        return "Password must contain at least one uppercase letter"
    if not re.search(r"[a-z]", password):
        return "Password must contain at least one lowercase letter"
    if not re.search(r"\d", password):
        return "Password must contain at least one number"
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        return "Password must contain at least one special character"
    return None


def generate_token(user_id: str, token_type: str = "access") -> str:
    """Generate a simple token (for demo purposes)."""
    return f"user_{user_id}"


def generate_refresh_token(user_id: str) -> str:
    """Generate a refresh token."""
    return f"refresh_{user_id}_{str(uuid.uuid4())[:8]}"


# Auth Functions
def register_user(store: dict[str, Any], data: UserRegistrationRequest) -> dict:
    """Register a new user."""
    # Check if email already exists
    for user in store["users"].values():
        if user["email"] == data.email.lower():
            return {"error": "Email already registered", "status_code": 400}

    # Validate password policy
    policy_error = validate_password_policy(data.password)
    if policy_error:
        return {"error": policy_error, "status_code": 400}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email.lower(),
        "phone": data.phone,
        "password_hash": hash_password(data.password),
        "role": "STUDENT",
        "email_verified": False,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return {k: v for k, v in record.items() if k != "password_hash"}


def login_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate user and return tokens."""
    user = None
    for u in store["users"].values():
        if u["email"] == email.lower():
            user = u
            break

    if not user:
        return {"error": "Invalid email or password", "status_code": 401}

    if not verify_password(password, user["password_hash"]):
        return {"error": "Invalid email or password", "status_code": 401}

    access_token = generate_token(user["id"])
    refresh_token = generate_refresh_token(user["id"])

    # Store refresh token
    token_id = str(uuid.uuid4())
    store["refresh_tokens"][token_id] = {
        "id": token_id,
        "user_id": user["id"],
        "token_hash": hashlib.sha256(refresh_token.encode()).hexdigest(),
        "expires_at": datetime.utcnow() + timedelta(days=7),
        "created_at": datetime.utcnow(),
    }

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": 900,
    }


def refresh_access_token(store: dict[str, Any], refresh_token: str) -> dict:
    """Refresh access token."""
    token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
    stored_token = None
    token_id = None

    for tid, t in store["refresh_tokens"].items():
        if t["token_hash"] == token_hash:
            stored_token = t
            token_id = tid
            break

    if not stored_token:
        return {"error": "Invalid refresh token", "status_code": 401}

    if stored_token["expires_at"] < datetime.utcnow():
        del store["refresh_tokens"][token_id]
        return {"error": "Refresh token expired", "status_code": 401}

    user_id = stored_token["user_id"]

    # Invalidate old token and create new one
    del store["refresh_tokens"][token_id]

    new_access_token = generate_token(user_id)
    new_refresh_token = generate_refresh_token(user_id)

    new_token_id = str(uuid.uuid4())
    store["refresh_tokens"][new_token_id] = {
        "id": new_token_id,
        "user_id": user_id,
        "token_hash": hashlib.sha256(new_refresh_token.encode()).hexdigest(),
        "expires_at": datetime.utcnow() + timedelta(days=7),
        "created_at": datetime.utcnow(),
    }

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "Bearer",
        "expires_in": 900,
    }


# User Functions
def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    user = store["users"].get(user_id)
    if user:
        return {k: v for k, v in user.items() if k != "password_hash"}
    return None


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    """Update user profile."""
    user = store["users"].get(user_id)
    if not user:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            user[field] = value
    user["updated_at"] = datetime.utcnow()

    return {k: v for k, v in user.items() if k != "password_hash"}


def list_users(
    store: dict[str, Any],
    role: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List all users with filtering."""
    items = list(store["users"].values())

    if role:
        items = [u for u in items if u.get("role") == role]

    if search:
        search_lower = search.lower()
        items = [
            u for u in items
            if search_lower in u.get("name", "").lower() or search_lower in u.get("email", "").lower()
        ]

    items.sort(key=lambda u: u.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Remove password_hash from results
    clean_items = [{k: v for k, v in u.items() if k != "password_hash"} for u in paginated]

    return {
        "items": clean_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Course Functions
def create_course(store: dict[str, Any], data: CourseCreateRequest, admin_id: str) -> dict:
    """Create a new course."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "capacity": data.capacity,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": data.status or "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record

    # Log audit entry
    create_audit_log(store, admin_id, "COURSE_CREATED", "COURSE", record_id, {"name": data.name})

    return _enrich_course(store, record)


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    """Get course by ID."""
    course = store["courses"].get(course_id)
    if course:
        return _enrich_course(store, course)
    return None


def get_courses(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List courses with filtering."""
    items = list(store["courses"].values())

    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]

    if status:
        items = [c for c in items if c.get("status") == status]

    items.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_course(store, c) for c in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_course(
    store: dict[str, Any], course_id: str, data: CourseUpdateRequest, admin_id: str
) -> Optional[dict]:
    """Update course."""
    course = store["courses"].get(course_id)
    if not course:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate date constraints
    start_date = update_data.get("start_date", course.get("start_date"))
    end_date = update_data.get("end_date", course.get("end_date"))
    if start_date and end_date and end_date <= start_date:
        return {"error": "end_date must be after start_date", "status_code": 400}

    for field, value in update_data.items():
        if value is not None:
            course[field] = value
    course["updated_at"] = datetime.utcnow()

    create_audit_log(store, admin_id, "COURSE_UPDATED", "COURSE", course_id, update_data)

    return _enrich_course(store, course)


def delete_course(store: dict[str, Any], course_id: str, admin_id: str) -> Optional[bool]:
    """Delete course if no enrollments."""
    if course_id not in store["courses"]:
        return None

    # Check for enrollments
    for enrollment in store["enrollments"].values():
        if enrollment.get("course_id") == course_id:
            return False

    course_name = store["courses"][course_id].get("name")
    del store["courses"][course_id]

    create_audit_log(store, admin_id, "COURSE_DELETED", "COURSE", course_id, {"name": course_name})

    return True


def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    """Add enrolled_count and available_seats to course."""
    enrolled_count = sum(
        1 for e in store["enrollments"].values() if e.get("course_id") == course["id"]
    )
    return {
        **course,
        "enrolled_count": enrolled_count,
        "available_seats": course.get("capacity", 0) - enrolled_count,
    }


# Document Functions
def upload_document(store: dict[str, Any], user_id: str, data: DocumentUploadRequest) -> dict:
    """Upload a document and return upload URL."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    s3_key = f"documents/{user_id}/{record_id}/{data.file_name}"
    expires_at = now + timedelta(minutes=15)

    record = {
        "id": record_id,
        "user_id": user_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "content_type": data.content_type,
        "file_size": data.file_size,
        "s3_key": s3_key,
        "status": "UPLOADED",  # For demo, mark as uploaded immediately
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record

    # Return upload response
    return {
        "id": record_id,
        "upload_url": f"https://s3.example.com/upload/{s3_key}",
        "expires_at": expires_at,
    }


def list_user_documents(store: dict[str, Any], user_id: str) -> dict:
    """List documents for a user."""
    items = [d for d in store["documents"].values() if d.get("user_id") == user_id]
    items.sort(key=lambda d: d.get("created_at") or datetime.min, reverse=True)

    enriched = [_enrich_document(d) for d in items]
    return {"items": enriched}


def get_document(
    store: dict[str, Any], document_id: str, user_id: str, is_admin: bool
) -> Optional[dict]:
    """Get document with download URL."""
    doc = store["documents"].get(document_id)
    if not doc:
        return None

    if not is_admin and doc.get("user_id") != user_id:
        return None

    return _enrich_document(doc)


def delete_document(store: dict[str, Any], document_id: str, user_id: str) -> Optional[bool]:
    """Delete document if application not submitted."""
    doc = store["documents"].get(document_id)
    if not doc:
        return None

    if doc.get("user_id") != user_id:
        return None

    # Check if user has a submitted application
    for app in store["applications"].values():
        if app.get("user_id") == user_id and app.get("status") != "DRAFT":
            return False

    del store["documents"][document_id]
    return True


def _enrich_document(doc: dict) -> dict:
    """Add download_url to document."""
    download_url = f"https://s3.example.com/download/{doc.get('s3_key')}"
    return {**doc, "download_url": download_url}


# Application Functions
def create_application(store: dict[str, Any], user_id: str, course_id: str) -> dict:
    """Create a new application."""
    # Check if user already has an application
    for app in store["applications"].values():
        if app.get("user_id") == user_id:
            return {"error": "User already has an application", "status_code": 400}

    # Validate course exists and is active
    course = store["courses"].get(course_id)
    if not course:
        return {"error": "Course not found", "status_code": 404}

    if course.get("status") != "ACTIVE":
        return {"error": "Course is not active", "status_code": 400}

    # Check available seats
    enrolled_count = sum(
        1 for e in store["enrollments"].values() if e.get("course_id") == course_id
    )
    if enrolled_count >= course.get("capacity", 0):
        return {"error": "No available seats", "status_code": 400}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "course_id": course_id,
        "status": "DRAFT",
        "review_comments": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    return record


def get_applications(
    store: dict[str, Any],
    user_id: str,
    is_admin: bool,
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List applications with filtering."""
    items = list(store["applications"].values())

    if not is_admin:
        items = [a for a in items if a.get("user_id") == user_id]

    if status:
        items = [a for a in items if a.get("status") == status]

    if search and is_admin:
        search_lower = search.lower()
        filtered_items = []
        for app in items:
            user = store["users"].get(app.get("user_id"))
            if user:
                if (search_lower in user.get("name", "").lower() or
                        search_lower in user.get("email", "").lower()):
                    filtered_items.append(app)
        items = filtered_items

    items.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_application_detail(store, a) for a in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_application_detail(
    store: dict[str, Any], application_id: str, user_id: str, is_admin: bool
) -> Optional[dict]:
    """Get application with full details."""
    app = store["applications"].get(application_id)
    if not app:
        return None

    if not is_admin and app.get("user_id") != user_id:
        return None

    return _enrich_application_detail(store, app)


def update_application(
    store: dict[str, Any], application_id: str, user_id: str, data: ApplicationUpdateRequest
) -> Optional[dict]:
    """Update application (only in DRAFT status)."""
    app = store["applications"].get(application_id)
    if not app:
        return None

    if app.get("user_id") != user_id:
        return None

    if app.get("status") != "DRAFT":
        return {"error": "Can only update applications in DRAFT status", "status_code": 422}

    if data.course_id:
        course = store["courses"].get(data.course_id)
        if not course:
            return {"error": "Course not found", "status_code": 404}
        if course.get("status") != "ACTIVE":
            return {"error": "Course is not active", "status_code": 400}

        enrolled_count = sum(
            1 for e in store["enrollments"].values() if e.get("course_id") == data.course_id
        )
        if enrolled_count >= course.get("capacity", 0):
            return {"error": "No available seats", "status_code": 400}

        app["course_id"] = data.course_id

    app["updated_at"] = datetime.utcnow()
    return app


def submit_application(store: dict[str, Any], application_id: str, user_id: str) -> Optional[dict]:
    """Submit application for review."""
    app = store["applications"].get(application_id)
    if not app:
        return None

    if app.get("user_id") != user_id:
        return None

    if app.get("status") != "DRAFT":
        return {"error": "Can only submit applications in DRAFT status", "status_code": 422}

    # Check all required documents
    user_docs = [d for d in store["documents"].values() if d.get("user_id") == user_id]
    doc_types = {d.get("document_type") for d in user_docs}
    required_types = {"ID_PROOF", "ADDRESS_PROOF", "EDUCATIONAL_CERTIFICATE"}

    missing = required_types - doc_types
    if missing:
        return {
            "error": f"Missing required documents: {', '.join(missing)}",
            "status_code": 422,
        }

    now = datetime.utcnow()
    app["status"] = "SUBMITTED"
    app["submitted_at"] = now
    app["updated_at"] = now

    return app


def review_application(
    store: dict[str, Any],
    application_id: str,
    admin_id: str,
    decision: str,
    comments: Optional[str],
) -> Optional[dict]:
    """Review application (admin)."""
    app = store["applications"].get(application_id)
    if not app:
        return None

    if app.get("status") not in ["SUBMITTED", "UNDER_REVIEW"]:
        return {"error": "Can only review submitted applications", "status_code": 422}

    now = datetime.utcnow()
    app["status"] = decision
    app["review_comments"] = comments
    app["reviewed_by"] = admin_id
    app["reviewed_at"] = now
    app["updated_at"] = now

    # If approved, create enrollment
    if decision == "APPROVED":
        enrollment_id = str(uuid.uuid4())
        store["enrollments"][enrollment_id] = {
            "id": enrollment_id,
            "user_id": app["user_id"],
            "course_id": app["course_id"],
            "application_id": application_id,
            "enrolled_at": now,
            "created_at": now,
        }
        create_audit_log(store, admin_id, "APPLICATION_APPROVED", "APPLICATION", application_id, {
            "user_id": app["user_id"],
            "course_id": app["course_id"],
        })
    else:
        create_audit_log(store, admin_id, "APPLICATION_REJECTED", "APPLICATION", application_id, {
            "user_id": app["user_id"],
            "comments": comments,
        })

    return app


def _enrich_application_detail(store: dict[str, Any], app: dict) -> dict:
    """Add user, course, and documents to application."""
    user = store["users"].get(app.get("user_id"))
    course = store["courses"].get(app.get("course_id"))
    user_docs = [
        _enrich_document(d) for d in store["documents"].values()
        if d.get("user_id") == app.get("user_id")
    ]

    user_clean = {k: v for k, v in (user or {}).items() if k != "password_hash"}
    course_enriched = _enrich_course(store, course) if course else {}

    return {
        **app,
        "user": user_clean,
        "course": course_enriched,
        "documents": user_docs,
    }


# Audit Log Functions
def create_audit_log(
    store: dict[str, Any],
    admin_id: str,
    action: str,
    entity_type: str,
    entity_id: str,
    details: Optional[dict] = None,
) -> dict:
    """Create an audit log entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    admin = store["users"].get(admin_id)
    admin_name = admin.get("name") if admin else None

    record = {
        "id": record_id,
        "admin_id": admin_id,
        "admin_name": admin_name,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "details": details,
        "created_at": now,
    }
    store["audit_logs"][record_id] = record
    return record


def list_audit_logs(
    store: dict[str, Any],
    action: Optional[str] = None,
    admin_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List audit logs with filtering."""
    items = list(store["audit_logs"].values())

    if action:
        items = [log for log in items if log.get("action") == action]

    if admin_id:
        items = [log for log in items if log.get("admin_id") == admin_id]

    if start_date:
        try:
            start = datetime.strptime(start_date, "%Y-%m-%d")
            items = [log for log in items if log.get("created_at") and log["created_at"] >= start]
        except ValueError:
            pass

    if end_date:
        try:
            end = datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)
            items = [log for log in items if log.get("created_at") and log["created_at"] < end]
        except ValueError:
            pass

    items.sort(key=lambda log: log.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx: start_idx + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    users = list(store["users"].values())
    applications = list(store["applications"].values())
    courses = list(store["courses"].values())

    total_students = sum(1 for u in users if u.get("role") == "STUDENT")
    pending_applications = sum(
        1 for a in applications if a.get("status") in ["SUBMITTED", "UNDER_REVIEW"]
    )
    approved_applications = sum(1 for a in applications if a.get("status") == "APPROVED")
    rejected_applications = sum(1 for a in applications if a.get("status") == "REJECTED")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "ACTIVE")

    return {
        "total_students": total_students,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "total_courses": total_courses,
        "active_courses": active_courses,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create admin user
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "name": "Admin User",
        "email": "admin@aju.edu",
        "phone": "+966501234567",
        "password_hash": hash_password("Admin@123"),
        "role": "ADMIN",
        "email_verified": True,
        "created_at": now,
        "updated_at": now,
    }

    # Create sample students
    student1_id = str(uuid.uuid4())
    store["users"][student1_id] = {
        "id": student1_id,
        "name": "Ahmed Al-Rashid",
        "email": "ahmed.rashid@student.aju.edu",
        "phone": "+966512345678",
        "password_hash": hash_password("Student@123"),
        "role": "STUDENT",
        "email_verified": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }

    student2_id = str(uuid.uuid4())
    store["users"][student2_id] = {
        "id": student2_id,
        "name": "Fatima Al-Hassan",
        "email": "fatima.hassan@student.aju.edu",
        "phone": "+966523456789",
        "password_hash": hash_password("Student@123"),
        "role": "STUDENT",
        "email_verified": True,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }

    student3_id = str(uuid.uuid4())
    store["users"][student3_id] = {
        "id": student3_id,
        "name": "Mohammed Al-Zahrani",
        "email": "mohammed.zahrani@student.aju.edu",
        "phone": "+966534567890",
        "password_hash": hash_password("Student@123"),
        "role": "STUDENT",
        "email_verified": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }

    # Create sample courses
    course1_id = str(uuid.uuid4())
    store["courses"][course1_id] = {
        "id": course1_id,
        "name": "Introduction to Computer Science",
        "description": "Fundamentals of programming, algorithms, and data structures. This course provides a comprehensive introduction to computer science concepts.",
        "capacity": 50,
        "start_date": date.today() + timedelta(days=30),
        "end_date": date.today() + timedelta(days=120),
        "status": "ACTIVE",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=60),
    }

    course2_id = str(uuid.uuid4())
    store["courses"][course2_id] = {
        "id": course2_id,
        "name": "Business Administration Fundamentals",
        "description": "Core concepts in business management, marketing, and organizational behavior. Learn essential business skills for the modern workplace.",
        "capacity": 40,
        "start_date": date.today() + timedelta(days=45),
        "end_date": date.today() + timedelta(days=135),
        "status": "ACTIVE",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=45),
    }

    course3_id = str(uuid.uuid4())
    store["courses"][course3_id] = {
        "id": course3_id,
        "name": "Arabic Language and Literature",
        "description": "Advanced study of Arabic language, poetry, and classical literature. Explore the rich heritage of Arabic writing and expression.",
        "capacity": 30,
        "start_date": date.today() + timedelta(days=60),
        "end_date": date.today() + timedelta(days=150),
        "status": "ACTIVE",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }

    course4_id = str(uuid.uuid4())
    store["courses"][course4_id] = {
        "id": course4_id,
        "name": "Islamic Studies",
        "description": "Comprehensive study of Islamic principles, history, and jurisprudence. A foundational course for understanding Islamic civilization.",
        "capacity": 60,
        "start_date": date.today() - timedelta(days=30),
        "end_date": date.today() + timedelta(days=60),
        "status": "INACTIVE",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=15),
    }

    # Create documents for student1
    doc1_id = str(uuid.uuid4())
    store["documents"][doc1_id] = {
        "id": doc1_id,
        "user_id": student1_id,
        "document_type": "ID_PROOF",
        "file_name": "national_id.pdf",
        "content_type": "application/pdf",
        "file_size": 524288,
        "s3_key": f"documents/{student1_id}/{doc1_id}/national_id.pdf",
        "status": "VERIFIED",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=27),
    }

    doc2_id = str(uuid.uuid4())
    store["documents"][doc2_id] = {
        "id": doc2_id,
        "user_id": student1_id,
        "document_type": "ADDRESS_PROOF",
        "file_name": "utility_bill.pdf",
        "content_type": "application/pdf",
        "file_size": 256000,
        "s3_key": f"documents/{student1_id}/{doc2_id}/utility_bill.pdf",
        "status": "VERIFIED",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=27),
    }

    doc3_id = str(uuid.uuid4())
    store["documents"][doc3_id] = {
        "id": doc3_id,
        "user_id": student1_id,
        "document_type": "EDUCATIONAL_CERTIFICATE",
        "file_name": "high_school_diploma.pdf",
        "content_type": "application/pdf",
        "file_size": 1048576,
        "s3_key": f"documents/{student1_id}/{doc3_id}/high_school_diploma.pdf",
        "status": "VERIFIED",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=27),
    }

    # Create documents for student2
    doc4_id = str(uuid.uuid4())
    store["documents"][doc4_id] = {
        "id": doc4_id,
        "user_id": student2_id,
        "document_type": "ID_PROOF",
        "file_name": "passport.jpg",
        "content_type": "image/jpeg",
        "file_size": 2097152,
        "s3_key": f"documents/{student2_id}/{doc4_id}/passport.jpg",
        "status": "UPLOADED",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }

    doc5_id = str(uuid.uuid4())
    store["documents"][doc5_id] = {
        "id": doc5_id,
        "user_id": student2_id,
        "document_type": "ADDRESS_PROOF",
        "file_name": "rental_agreement.pdf",
        "content_type": "application/pdf",
        "file_size": 384000,
        "s3_key": f"documents/{student2_id}/{doc5_id}/rental_agreement.pdf",
        "status": "UPLOADED",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }

    doc6_id = str(uuid.uuid4())
    store["documents"][doc6_id] = {
        "id": doc6_id,
        "user_id": student2_id,
        "document_type": "EDUCATIONAL_CERTIFICATE",
        "file_name": "bachelor_degree.pdf",
        "content_type": "application/pdf",
        "file_size": 1536000,
        "s3_key": f"documents/{student2_id}/{doc6_id}/bachelor_degree.pdf",
        "status": "UPLOADED",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }

    # Create applications
    app1_id = str(uuid.uuid4())
    store["applications"][app1_id] = {
        "id": app1_id,
        "user_id": student1_id,
        "course_id": course1_id,
        "status": "APPROVED",
        "review_comments": "All documents verified. Student meets all requirements.",
        "reviewed_by": admin_id,
        "reviewed_at": now - timedelta(days=25),
        "submitted_at": now - timedelta(days=27),
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=25),
    }

    app2_id = str(uuid.uuid4())
    store["applications"][app2_id] = {
        "id": app2_id,
        "user_id": student2_id,
        "course_id": course2_id,
        "status": "SUBMITTED",
        "review_comments": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "submitted_at": now - timedelta(days=18),
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=18),
    }

    # Create enrollment for approved application
    enrollment1_id = str(uuid.uuid4())
    store["enrollments"][enrollment1_id] = {
        "id": enrollment1_id,
        "user_id": student1_id,
        "course_id": course1_id,
        "application_id": app1_id,
        "enrolled_at": now - timedelta(days=25),
        "created_at": now - timedelta(days=25),
    }

    # Create audit logs
    audit1_id = str(uuid.uuid4())
    store["audit_logs"][audit1_id] = {
        "id": audit1_id,
        "admin_id": admin_id,
        "admin_name": "Admin User",
        "action": "COURSE_CREATED",
        "entity_type": "COURSE",
        "entity_id": course1_id,
        "details": {"name": "Introduction to Computer Science"},
        "created_at": now - timedelta(days=60),
    }

    audit2_id = str(uuid.uuid4())
    store["audit_logs"][audit2_id] = {
        "id": audit2_id,
        "admin_id": admin_id,
        "admin_name": "Admin User",
        "action": "APPLICATION_APPROVED",
        "entity_type": "APPLICATION",
        "entity_id": app1_id,
        "details": {"user_id": student1_id, "course_id": course1_id},
        "created_at": now - timedelta(days=25),
    }

    audit3_id = str(uuid.uuid4())
    store["audit_logs"][audit3_id] = {
        "id": audit3_id,
        "admin_id": admin_id,
        "admin_name": "Admin User",
        "action": "COURSE_UPDATED",
        "entity_type": "COURSE",
        "entity_id": course4_id,
        "details": {"status": "INACTIVE"},
        "created_at": now - timedelta(days=15),
    }