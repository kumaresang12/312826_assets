import uuid
import base64
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import ApplicationCreateRequest, ApplicationUpdateRequest, DocumentCreateRequest, StudentUpdateRequest
from src.database import get_store

_APPLICATIONS = "applications"
_DOCUMENTS = "documents"
_STUDENTS = "students"

def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_APPLICATIONS])
    return f"APP-{count + 1:04d}"

def _next_student_id(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS])
    return f"STU-{count + 1:04d}"

def _calculate_admission_score(gpa: Optional[float], sat_score: Optional[int], act_score: Optional[int]) -> Optional[float]:
    """Calculate admission score based on GPA and test scores (0-100 scale)"""
    if not gpa:
        return None
    
    score = gpa * 20  # Base score from GPA (0-80)
    
    # Add test score bonus
    if sat_score:
        # SAT bonus: 0-20 points (1600 = 20, 400 = 0)
        sat_bonus = ((sat_score - 400) / 1200) * 20
        score += sat_bonus
    elif act_score:
        # ACT bonus: 0-20 points (36 = 20, 1 = 0)
        act_bonus = ((act_score - 1) / 35) * 20
        score += act_bonus
    
    return min(100.0, max(0.0, score))

def _guess_mime_type(filename: str) -> str:
    """Guess MIME type from filename extension"""
    ext = filename.lower().split('.')[-1] if '.' in filename else ''
    mime_map = {
        'pdf': 'application/pdf',
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'doc': 'application/msword',
        'txt': 'text/plain'
    }
    return mime_map.get(ext, 'application/octet-stream')

# Application CRUD
def create_application(store: dict[str, Any], data: ApplicationCreateRequest) -> dict:
    # Check for duplicate email
    for app in store[_APPLICATIONS].values():
        if app["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "status": "submitted",
        "admission_score": _calculate_admission_score(data.gpa, data.sat_score, data.act_score),
        "admin_notes": None,
        "submitted_at": now,
        "decision_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)

def get_applications(store: dict[str, Any], status: str = None, program: str = None,
                    search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATIONS].values())

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Program filter
    if program:
        items = [i for i in items if i.get("program") == program]

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("application_number", "")).lower()
        )]

    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "applications": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdateRequest) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Track if status changed to admitted/rejected for decision_date
    old_status = record.get("status")
    new_status = update_data.get("status", old_status)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set decision_date if status changed to admitted/rejected
    if old_status != new_status and new_status in ["admitted", "rejected"]:
        record["decision_date"] = datetime.utcnow()
    
    # Recalculate admission score if academic fields changed
    if any(field in update_data for field in ["gpa", "sat_score", "act_score"]):
        record["admission_score"] = _calculate_admission_score(
            record.get("gpa"), record.get("sat_score"), record.get("act_score")
        )
    
    record["updated_at"] = datetime.utcnow()
    return record

# Document CRUD
def create_document(store: dict[str, Any], data: DocumentCreateRequest) -> dict:
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Application not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate file size from base64 data
    try:
        file_data = base64.b64decode(data.file_data)
        file_size = len(file_data)
    except Exception:
        file_size = len(data.file_data) * 3 // 4  # Estimate
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "document_type": data.document_type,
        "filename": data.filename,
        "file_size": file_size,
        "mime_type": _guess_mime_type(data.filename),
        "status": "uploaded",
        "description": data.description,
        "upload_url": f"/api/v1/documents/{record_id}/download",
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS].get(document_id)

def get_application_documents(store: dict[str, Any], application_id: str) -> list[dict]:
    return [doc for doc in store[_DOCUMENTS].values() 
            if doc.get("application_id") == application_id]

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True

# Student CRUD
def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[_STUDENTS].get(student_id)

def get_students(store: dict[str, Any], program: str = None, enrollment_status: str = None,
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS].values())

    # Program filter
    if program:
        items = [i for i in items if i.get("program") == program]
    
    # Enrollment status filter
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("student_id", "")).lower()
        )]

    # Sort by enrollment_date DESC
    items.sort(key=lambda i: i.get("enrollment_date") or date.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "students": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    students = list(store[_STUDENTS].values())
    documents = list(store[_DOCUMENTS].values())
    
    total_applications = len(applications)
    pending_review = sum(1 for app in applications if app.get("status") == "under_review")
    admitted_students = sum(1 for app in applications if app.get("status") == "admitted")
    enrolled_students = sum(1 for student in students if student.get("enrollment_status") == "enrolled")
    documents_pending = sum(1 for doc in documents if doc.get("status") in ["uploaded", "processing"])
    
    # Calculate average processing days
    completed_apps = [app for app in applications 
                     if app.get("decision_date") and app.get("submitted_at")]
    if completed_apps:
        total_days = sum(
            (app["decision_date"] - app["submitted_at"]).days
            for app in completed_apps
        )
        avg_processing_days = total_days / len(completed_apps)
    else:
        avg_processing_days = 0.0
    
    # Applications by status
    applications_by_status = {}
    for app in applications:
        status = app.get("status", "unknown")
        applications_by_status[status] = applications_by_status.get(status, 0) + 1
    
    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "admitted_students": admitted_students,
        "enrolled_students": enrolled_students,
        "documents_pending": documents_pending,
        "avg_processing_days": avg_processing_days,
        "applications_by_status": applications_by_status
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_APPLICATIONS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create sample applications
    applications_data = [
        {
            "first_name": "Emma", "last_name": "Johnson", "email": "emma.johnson@email.com",
            "phone": "+1-555-0101", "program": "Computer Science", "gpa": 3.8,
            "sat_score": 1450, "essay": "I am passionate about technology and innovation..."
        },
        {
            "first_name": "Michael", "last_name": "Chen", "email": "michael.chen@email.com", 
            "phone": "+1-555-0102", "program": "Engineering", "gpa": 3.9,
            "act_score": 32, "essay": "Engineering has always been my calling..."
        },
        {
            "first_name": "Sarah", "last_name": "Williams", "email": "sarah.williams@email.com",
            "phone": "+1-555-0103", "program": "Business Administration", "gpa": 3.7,
            "sat_score": 1380, "essay": "My entrepreneurial spirit drives me to succeed..."
        },
        {
            "first_name": "David", "last_name": "Rodriguez", "email": "david.rodriguez@email.com",
            "phone": "+1-555-0104", "program": "Mathematics", "gpa": 4.0,
            "act_score": 35, "essay": "Mathematics is the language of the universe..."
        }
    ]
    
    app_records = []
    for i, app_data in enumerate(applications_data):
        app_id = str(uuid.uuid4())
        status = ["submitted", "under_review", "admitted", "rejected"][i % 4]
        
        record = {
            "id": app_id,
            "application_number": f"APP-{i+1:04d}",
            **app_data,
            "date_of_birth": today - timedelta(days=365*19 + i*30),
            "address": f"{100+i*10} Main St, City, State 12345",
            "status": status,
            "admission_score": _calculate_admission_score(app_data["gpa"], app_data.get("sat_score"), app_data.get("act_score")),
            "admin_notes": "Initial review completed" if status != "submitted" else None,
            "submitted_at": now - timedelta(days=30-i*5),
            "decision_date": now - timedelta(days=10-i*2) if status in ["admitted", "rejected"] else None,
            "created_at": now - timedelta(days=35-i*5),
            "updated_at": now - timedelta(days=15-i*3),
        }
        store[_APPLICATIONS][app_id] = record
        app_records.append(record)
    
    # Create sample documents for first two applications
    for i, app in enumerate(app_records[:2]):
        doc_id = str(uuid.uuid4())
        document = {
            "id": doc_id,
            "application_id": app["id"],
            "document_type": "transcript",
            "filename": f"transcript_{app['last_name'].lower()}.pdf",
            "file_size": 250000 + i * 50000,
            "mime_type": "application/pdf",
            "status": "verified",
            "description": "Official high school transcript",
            "upload_url": f"/api/v1/documents/{doc_id}/download",
            "created_at": app["created_at"] + timedelta(days=1),
            "updated_at": app["updated_at"],
        }
        store[_DOCUMENTS][doc_id] = document
    
    # Create sample students from admitted applications
    for app in app_records:
        if app["status"] == "admitted":
            student_id = str(uuid.uuid4())
            student = {
                "id": student_id,
                "student_id": f"STU-{len(store[_STUDENTS]) + 1:04d}",
                "first_name": app["first_name"],
                "last_name": app["last_name"],
                "email": app["email"],
                "phone": app["phone"],
                "date_of_birth": app["date_of_birth"],
                "address": app["address"],
                "program": app["program"],
                "enrollment_status": "enrolled",
                "enrollment_date": today - timedelta(days=60),
                "gpa": app["gpa"],
                "credit_hours": 15,
                "emergency_contact": f"Emergency contact for {app['first_name']}",
                "advisor_notes": "Student is performing well in coursework",
                "created_at": app["decision_date"] + timedelta(days=5) if app["decision_date"] else now,
                "updated_at": now - timedelta(days=5),
            }
            store[_STUDENTS][student_id] = student