import uuid
import base64
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ReviewActionRequest,
    ProgramCreate, ProgramUpdate, DocumentCreate
)

_APPLICATIONS = "applications"
_PROGRAMS = "programs"
_DOCUMENTS = "documents"


def _get_program_name(store: dict[str, Any], program_id: str) -> Optional[str]:
    program = store[_PROGRAMS].get(program_id)
    return program["name"] if program else None


def _next_application_number(store: dict[str, Any]) -> str:
    year = datetime.utcnow().year
    count = sum(1 for app in store[_APPLICATIONS].values() 
                if app["application_number"].startswith(f"APP-{year}"))
    return f"APP-{year}{count + 1:05d}"


def _calculate_age(dob: date) -> int:
    today = date.today()
    age = today.year - dob.year
    if (today.month, today.day) < (dob.month, dob.day):
        age -= 1
    return age


def _is_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for app_id, app in store[_APPLICATIONS].items():
        if app["email"].lower() == email.lower() and app_id != exclude_id:
            return False
    return True


def _is_national_id_unique(store: dict[str, Any], national_id: str, exclude_id: Optional[str] = None) -> bool:
    if not national_id:
        return True
    for app_id, app in store[_APPLICATIONS].items():
        if app.get("national_id") and app["national_id"] == national_id and app_id != exclude_id:
            return False
    return True


def _is_program_code_unique(store: dict[str, Any], code: str, exclude_id: Optional[str] = None) -> bool:
    for prog_id, prog in store[_PROGRAMS].items():
        if prog["code"].lower() == code.lower() and prog_id != exclude_id:
            return False
    return True


def _get_mime_type(file_name: str) -> str:
    ext = file_name.lower().split(".")[-1] if "." in file_name else ""
    mime_map = {
        "pdf": "application/pdf",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "png": "image/png"
    }
    return mime_map.get(ext, "application/octet-stream")


# Application CRUD
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # Validate program exists
    if data.program_id not in store[_PROGRAMS]:
        return {"error": True, "status_code": 404, "message": "Program not found"}
    
    # Validate email uniqueness
    if not _is_email_unique(store, data.email):
        return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    # Validate national_id uniqueness
    if data.national_id and not _is_national_id_unique(store, data.national_id):
        return {"error": True, "status_code": 422, "message": "National ID already exists"}
    
    # Validate age
    age = _calculate_age(data.date_of_birth)
    if age < 16:
        return {"error": True, "status_code": 422, "message": "Applicant must be at least 16 years old"}
    if age > 120:
        return {"error": True, "status_code": 422, "message": "Invalid date of birth"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "status": "DRAFT",
        **data.model_dump(),
        "review_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    record["program_name"] = _get_program_name(store, data.program_id)
    
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store[_APPLICATIONS].get(application_id)
    if app:
        app["program_name"] = _get_program_name(store, app["program_id"])
    return app


def list_applications(
    store: dict[str, Any],
    status: Optional[str] = None,
    program_id: Optional[str] = None,
    intake_term: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    # Add program_name to each item
    for item in items:
        item["program_name"] = _get_program_name(store, item["program_id"])
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by program_id
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    
    # Filter by intake_term
    if intake_term:
        items = [i for i in items if i.get("intake_term") == intake_term]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("application_number", "")).lower()
        )]
    
    # Sort
    if sort_by == "applicant_name":
        items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")), reverse=(order == "desc"))
    else:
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


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Check status allows updates
    if record["status"] not in ["DRAFT"]:
        return {"error": True, "status_code": 422, "message": "Application can only be updated in DRAFT status"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate program_id if changed
    if "program_id" in update_data and update_data["program_id"] not in store[_PROGRAMS]:
        return {"error": True, "status_code": 404, "message": "Program not found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    if "program_id" in update_data:
        record["program_name"] = _get_program_name(store, record["program_id"])
    
    return record


def delete_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "DRAFT":
        return {"error": True, "message": "Only draft applications can be deleted"}
    
    # Delete associated documents
    docs_to_delete = [doc_id for doc_id, doc in store[_DOCUMENTS].items() 
                      if doc["application_id"] == application_id]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    del store[_APPLICATIONS][application_id]
    return {"success": True}


def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "DRAFT":
        return {"error": True, "message": "Only draft applications can be submitted"}
    
    # Validate required fields
    required_fields = ["first_name", "last_name", "email", "phone", "date_of_birth", 
                       "gender", "nationality", "program_id", "intake_term"]
    for field in required_fields:
        if not record.get(field):
            return {"error": True, "message": f"Missing required field: {field}"}
    
    # Validate guardian fields if age < 18
    age = _calculate_age(record["date_of_birth"])
    if age < 18:
        if not record.get("guardian_name"):
            return {"error": True, "message": "Guardian name is required for applicants under 18"}
        if not record.get("guardian_relationship"):
            return {"error": True, "message": "Guardian relationship is required for applicants under 18"}
        if not record.get("guardian_phone"):
            return {"error": True, "message": "Guardian phone is required for applicants under 18"}
    
    # Validate transfer student fields
    if record.get("is_transfer_student") and not record.get("previous_institution"):
        return {"error": True, "message": "Previous institution is required for transfer students"}
    
    record["status"] = "SUBMITTED"
    record["updated_at"] = datetime.utcnow()
    record["program_name"] = _get_program_name(store, record["program_id"])
    
    return record


def review_application(store: dict[str, Any], application_id: str, data: ReviewActionRequest) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["PENDING_REVIEW", "IN_REVIEW", "SUBMITTED"]:
        return {"error": True, "message": "Application is not in a reviewable status"}
    
    if data.action == "APPROVE":
        record["status"] = "APPROVED"
    elif data.action == "REJECT":
        record["status"] = "REJECTED"
    elif data.action == "REQUEST_CHANGES":
        record["status"] = "DRAFT"
    
    if data.notes:
        record["review_notes"] = data.notes
    
    record["updated_at"] = datetime.utcnow()
    record["program_name"] = _get_program_name(store, record["program_id"])
    
    return record


# Program CRUD
def create_program(store: dict[str, Any], data: ProgramCreate) -> dict:
    if not _is_program_code_unique(store, data.code):
        return {"error": True, "message": "Program code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PROGRAMS][record_id] = record
    return record


def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    return store[_PROGRAMS].get(program_id)


def list_programs(
    store: dict[str, Any],
    search: Optional[str] = None,
    level: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PROGRAMS].values())
    
    # Filter by level
    if level:
        items = [i for i in items if i.get("level") == level]
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("code", "")).lower() or
            search_lower in str(i.get("name", "")).lower()
        )]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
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


def update_program(store: dict[str, Any], program_id: str, data: ProgramUpdate) -> Optional[dict]:
    record = store[_PROGRAMS].get(program_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    record = store[_PROGRAMS].get(program_id)
    if not record:
        return None
    
    # Check if any applications reference this program
    for app in store[_APPLICATIONS].values():
        if app.get("program_id") == program_id:
            return {"error": True, "message": "Cannot delete program with existing applications"}
    
    del store[_PROGRAMS][program_id]
    return {"success": True}


# Document CRUD
def upload_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Validate application exists
    if data.application_id not in store[_APPLICATIONS]:
        return {"error": True, "status_code": 404, "message": "Application not found"}
    
    # Decode base64 to get file size
    try:
        file_content = base64.b64decode(data.file_content_base64)
        file_size = len(file_content)
    except Exception:
        return {"error": True, "status_code": 422, "message": "Invalid base64 content"}
    
    # Validate file size (5MB max)
    if file_size > 5 * 1024 * 1024:
        return {"error": True, "status_code": 422, "message": "File size exceeds 5MB limit"}
    
    # Validate mime type
    mime_type = _get_mime_type(data.file_name)
    if mime_type not in ["application/pdf", "image/jpeg", "image/png"]:
        return {"error": True, "status_code": 422, "message": "Only PDF, JPG, and PNG files are allowed"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_size_bytes": file_size,
        "mime_type": mime_type,
        "file_path": f"/uploads/{record_id}/{data.file_name}",
        "scan_status": "PENDING",
        "description": data.description,
        "uploaded_at": now,
    }
    
    store[_DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS].get(document_id)


def list_documents(
    store: dict[str, Any],
    application_id: str,
    document_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [doc for doc in store[_DOCUMENTS].values() 
             if doc["application_id"] == application_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Sort by uploaded_at desc
    items.sort(key=lambda i: i.get("uploaded_at") or "", reverse=True)
    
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


def delete_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    # Check if application is in DRAFT status
    app = store[_APPLICATIONS].get(record["application_id"])
    if app and app["status"] != "DRAFT":
        return {"error": True, "message": "Documents can only be deleted when application is in DRAFT status"}
    
    del store[_DOCUMENTS][document_id]
    return {"success": True}


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    items = list(store[_APPLICATIONS].values())
    total = len(items)
    
    status_counts = {}
    for item in items:
        status = item.get("status", "DRAFT")
        status_counts[status] = status_counts.get(status, 0) + 1
    
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)
    
    applications_this_week = sum(
        1 for item in items
        if item.get("created_at") and item["created_at"] >= week_ago
    )
    
    applications_this_month = sum(
        1 for item in items
        if item.get("created_at") and item["created_at"] >= month_ago
    )
    
    return {
        "total_applications": total,
        "draft_count": status_counts.get("DRAFT", 0),
        "submitted_count": status_counts.get("SUBMITTED", 0),
        "pending_review_count": status_counts.get("PENDING_REVIEW", 0),
        "approved_count": status_counts.get("APPROVED", 0),
        "rejected_count": status_counts.get("REJECTED", 0),
        "applications_this_week": applications_this_week,
        "applications_this_month": applications_this_month,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_PROGRAMS]:
        return
    
    # Create sample programs
    programs_data = [
        ProgramCreate(
            code="CS-BSC",
            name="Bachelor of Science in Computer Science",
            description="A comprehensive program covering software development, algorithms, and computer systems.",
            level="UNDERGRADUATE",
            duration_months=48,
            tuition_fee=15000.00,
            is_active=True
        ),
        ProgramCreate(
            code="MBA-GEN",
            name="Master of Business Administration",
            description="A graduate program focusing on business management and leadership skills.",
            level="GRADUATE",
            duration_months=24,
            tuition_fee=25000.00,
            is_active=True
        ),
        ProgramCreate(
            code="PHD-ENG",
            name="Doctor of Philosophy in Engineering",
            description="Advanced research program in engineering disciplines.",
            level="DOCTORAL",
            duration_months=60,
            tuition_fee=30000.00,
            is_active=True
        ),
        ProgramCreate(
            code="CERT-DS",
            name="Certificate in Data Science",
            description="Short-term certificate program covering data analysis and machine learning basics.",
            level="CERTIFICATE",
            duration_months=6,
            tuition_fee=3000.00,
            is_active=True
        ),
    ]
    
    program_ids = []
    for prog_data in programs_data:
        result = create_program(store, prog_data)
        program_ids.append(result["id"])
    
    # Create sample applications
    applications_data = [
        ApplicationCreate(
            first_name="John",
            middle_name="Michael",
            last_name="Smith",
            email="john.smith@email.com",
            phone="+1234567890",
            date_of_birth=date(2000, 5, 15),
            gender="MALE",
            nationality="United States",
            national_id="US123456789",
            current_address="123 Main St, New York, NY 10001",
            permanent_address="456 Oak Ave, Boston, MA 02101",
            program_id=program_ids[0],
            intake_term="Fall 2024",
            is_transfer_student=False,
            highest_qualification="HIGH_SCHOOL",
            payment_method="SELF_PAY"
        ),
        ApplicationCreate(
            first_name="Emily",
            last_name="Johnson",
            email="emily.johnson@email.com",
            phone="+1987654321",
            date_of_birth=date(1995, 8, 22),
            gender="FEMALE",
            nationality="Canada",
            current_address="789 Maple Dr, Toronto, ON M5V 1A1",
            program_id=program_ids[1],
            intake_term="Spring 2024",
            is_transfer_student=True,
            previous_institution="University of Toronto",
            highest_qualification="BACHELOR",
            payment_method="SCHOLARSHIP"
        ),
        ApplicationCreate(
            first_name="Wei",
            last_name="Zhang",
            email="wei.zhang@email.com",
            phone="+8613912345678",
            date_of_birth=date(1990, 12, 3),
            gender="MALE",
            nationality="China",
            national_id="CN987654321",
            current_address="100 Beijing Rd, Beijing, China",
            program_id=program_ids[2],
            intake_term="Fall 2024",
            is_transfer_student=False,
            highest_qualification="MASTER",
            payment_method="SPONSOR",
            sponsor_name="Chinese Scholarship Council"
        ),
        ApplicationCreate(
            first_name="Sofia",
            last_name="Martinez",
            email="sofia.martinez@email.com",
            phone="+34612345678",
            date_of_birth=date(2006, 3, 10),
            gender="FEMALE",
            nationality="Spain",
            current_address="Calle Mayor 25, Madrid, Spain",
            program_id=program_ids[3],
            intake_term="Summer 2024",
            is_transfer_student=False,
            highest_qualification="HIGH_SCHOOL",
            guardian_name="Carlos Martinez",
            guardian_relationship="PARENT",
            guardian_phone="+34698765432",
            guardian_email="carlos.martinez@email.com",
            payment_method="SELF_PAY"
        ),
    ]
    
    for app_data in applications_data:
        create_application(store, app_data)