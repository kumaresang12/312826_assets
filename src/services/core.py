import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    StudentCreate, StudentUpdate,
    GuardianCreate, GuardianUpdate,
    DocumentCreate, DocumentUpdate,
    ChecklistItemCreate, ChecklistItemUpdate,
)
from src.database import get_store


STUDENTS = "students"
GUARDIANS = "guardians"
DOCUMENTS = "documents"
CHECKLIST_ITEMS = "checklist_items"

DEFAULT_CHECKLIST_TASKS = [
    {"task_name": "Complete registration form", "description": "Fill out all required registration information"},
    {"task_name": "Submit birth certificate", "description": "Provide official birth certificate document"},
    {"task_name": "Submit immunization records", "description": "Provide up-to-date immunization records"},
    {"task_name": "Submit proof of residence", "description": "Provide utility bill or lease agreement"},
    {"task_name": "Submit previous school transcript", "description": "Request and submit transcript from previous school"},
    {"task_name": "Submit photo ID", "description": "Provide a valid photo identification"},
    {"task_name": "Attend orientation session", "description": "Attend the scheduled new student orientation"},
    {"task_name": "Meet with guidance counselor", "description": "Schedule and complete meeting with assigned counselor"},
]


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[STUDENTS])
    return f"STU-{count + 1:06d}"


def _calculate_onboarding_progress(store: dict[str, Any], student_id: str) -> int:
    checklist_items = [c for c in store[CHECKLIST_ITEMS].values() if c.get("student_id") == student_id]
    documents = [d for d in store[DOCUMENTS].values() if d.get("student_id") == student_id]
    
    total_items = len(checklist_items) + 5
    completed_checklist = sum(1 for c in checklist_items if c.get("status") == "completed")
    verified_docs = sum(1 for d in documents if d.get("verification_status") == "verified")
    
    if total_items == 0:
        return 0
    
    progress = int(((completed_checklist + verified_docs) / total_items) * 100)
    return min(progress, 100)


def _update_student_progress(store: dict[str, Any], student_id: str) -> None:
    student = store[STUDENTS].get(student_id)
    if student:
        student["onboarding_progress"] = _calculate_onboarding_progress(store, student_id)
        student["updated_at"] = datetime.utcnow()


def _create_default_checklist_items(store: dict[str, Any], student_id: str) -> None:
    for idx, task in enumerate(DEFAULT_CHECKLIST_TASKS):
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        due_date = (date.today() + timedelta(days=30)).isoformat()
        record = {
            "id": record_id,
            "student_id": student_id,
            "task_name": task["task_name"],
            "description": task["description"],
            "status": "not_started",
            "due_date": due_date,
            "completed_at": None,
            "sort_order": idx,
            "created_at": now,
            "updated_at": now,
        }
        store[CHECKLIST_ITEMS][record_id] = record


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    existing_emails = [s.get("email", "").lower() for s in store[STUDENTS].values()]
    if data.email.lower() in existing_emails:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "date_of_birth": data.date_of_birth.isoformat() if isinstance(data.date_of_birth, date) else data.date_of_birth,
        "grade_level": data.grade_level,
        "phone_number": data.phone_number,
        "address": data.address,
        "status": "pending",
        "onboarding_progress": 0,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    _create_default_checklist_items(store, record_id)
    _update_student_progress(store, record_id)
    return store[STUDENTS][record_id]


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    grade_level: int = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[STUDENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if grade_level is not None:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS].get(student_id)


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[Union[dict, str]]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"]:
        existing_emails = [
            (sid, s.get("email", "").lower())
            for sid, s in store[STUDENTS].items()
        ]
        for sid, email in existing_emails:
            if email == update_data["email"].lower() and sid != student_id:
                return "email_exists"
    
    if "status" in update_data and update_data["status"] == "completed":
        docs = [d for d in store[DOCUMENTS].values() if d.get("student_id") == student_id]
        all_verified = all(d.get("verification_status") == "verified" for d in docs)
        if docs and not all_verified:
            return "documents_not_verified"
    
    for field, value in update_data.items():
        if field == "date_of_birth" and value is not None:
            record[field] = value.isoformat() if isinstance(value, date) else value
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS]:
        return False
    
    guardians_to_delete = [gid for gid, g in store[GUARDIANS].items() if g.get("student_id") == student_id]
    for gid in guardians_to_delete:
        del store[GUARDIANS][gid]
    
    docs_to_delete = [did for did, d in store[DOCUMENTS].items() if d.get("student_id") == student_id]
    for did in docs_to_delete:
        del store[DOCUMENTS][did]
    
    items_to_delete = [cid for cid, c in store[CHECKLIST_ITEMS].items() if c.get("student_id") == student_id]
    for cid in items_to_delete:
        del store[CHECKLIST_ITEMS][cid]
    
    del store[STUDENTS][student_id]
    return True


# Guardian Functions
def create_guardian(store: dict[str, Any], data: GuardianCreate) -> Optional[dict]:
    if data.student_id not in store[STUDENTS]:
        return None
    
    if data.is_primary:
        for guardian in store[GUARDIANS].values():
            if guardian.get("student_id") == data.student_id:
                guardian["is_primary"] = False
                guardian["updated_at"] = datetime.utcnow()
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "relationship": data.relationship,
        "email": data.email,
        "phone_number": data.phone_number,
        "is_primary": data.is_primary,
        "is_emergency_contact": data.is_emergency_contact,
        "created_at": now,
        "updated_at": now,
    }
    store[GUARDIANS][record_id] = record
    return record


def get_guardians(
    store: dict[str, Any],
    search: str = None,
    student_id: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[GUARDIANS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_guardian(store: dict[str, Any], guardian_id: str) -> Optional[dict]:
    return store[GUARDIANS].get(guardian_id)


def update_guardian(store: dict[str, Any], guardian_id: str, data: GuardianUpdate) -> Optional[dict]:
    record = store[GUARDIANS].get(guardian_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("is_primary"):
        student_id = record.get("student_id")
        for gid, guardian in store[GUARDIANS].items():
            if guardian.get("student_id") == student_id and gid != guardian_id:
                guardian["is_primary"] = False
                guardian["updated_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_guardian(store: dict[str, Any], guardian_id: str) -> bool:
    if guardian_id not in store[GUARDIANS]:
        return False
    del store[GUARDIANS][guardian_id]
    return True


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    if data.student_id not in store[STUDENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size_bytes": data.file_size_bytes,
        "verification_status": "pending",
        "rejection_reason": None,
        "verified_by": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DOCUMENTS][record_id] = record
    _update_student_progress(store, data.student_id)
    return record


def get_documents(
    store: dict[str, Any],
    student_id: str = None,
    document_type: str = None,
    verification_status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[DOCUMENTS].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS].get(document_id)


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("verification_status") == "verified":
        record["verified_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    _update_student_progress(store, record.get("student_id"))
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return False
    
    student_id = record.get("student_id")
    del store[DOCUMENTS][document_id]
    
    if student_id:
        _update_student_progress(store, student_id)
    return True


# ChecklistItem Functions
def create_checklist_item(store: dict[str, Any], data: ChecklistItemCreate) -> Optional[dict]:
    if data.student_id not in store[STUDENTS]:
        return None
    
    student_items = [c for c in store[CHECKLIST_ITEMS].values() if c.get("student_id") == data.student_id]
    max_sort_order = max((c.get("sort_order", 0) for c in student_items), default=-1)
    
    sort_order = data.sort_order if data.sort_order > 0 else max_sort_order + 1
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "task_name": data.task_name,
        "description": data.description,
        "status": "not_started",
        "due_date": data.due_date.isoformat() if isinstance(data.due_date, date) else data.due_date,
        "completed_at": None,
        "sort_order": sort_order,
        "created_at": now,
        "updated_at": now,
    }
    store[CHECKLIST_ITEMS][record_id] = record
    _update_student_progress(store, data.student_id)
    return record


def get_checklist_items(
    store: dict[str, Any],
    student_id: str,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [i for i in store[CHECKLIST_ITEMS].values() if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("sort_order", 0))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_checklist_item(store: dict[str, Any], checklist_item_id: str) -> Optional[dict]:
    return store[CHECKLIST_ITEMS].get(checklist_item_id)


def update_checklist_item(store: dict[str, Any], checklist_item_id: str, data: ChecklistItemUpdate) -> Optional[dict]:
    record = store[CHECKLIST_ITEMS].get(checklist_item_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("status") == "completed" and record.get("status") != "completed":
        record["completed_at"] = datetime.utcnow()
    elif update_data.get("status") and update_data.get("status") != "completed":
        record["completed_at"] = None
    
    for field, value in update_data.items():
        if field == "due_date" and value is not None:
            record[field] = value.isoformat() if isinstance(value, date) else value
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    _update_student_progress(store, record.get("student_id"))
    return record


def delete_checklist_item(store: dict[str, Any], checklist_item_id: str) -> bool:
    record = store[CHECKLIST_ITEMS].get(checklist_item_id)
    if not record:
        return False
    
    student_id = record.get("student_id")
    del store[CHECKLIST_ITEMS][checklist_item_id]
    
    if student_id:
        _update_student_progress(store, student_id)
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[STUDENTS].values())
    documents = list(store[DOCUMENTS].values())
    
    total_students = len(students)
    pending_students = sum(1 for s in students if s.get("status") == "pending")
    in_progress_students = sum(1 for s in students if s.get("status") == "in_progress")
    completed_students = sum(1 for s in students if s.get("status") == "completed")
    
    pending_documents = sum(1 for d in documents if d.get("verification_status") == "pending")
    documents_awaiting_verification = pending_documents
    
    if total_students > 0:
        average_completion_rate = sum(s.get("onboarding_progress", 0) for s in students) / total_students
    else:
        average_completion_rate = 0.0
    
    return {
        "total_students": total_students,
        "pending_students": pending_students,
        "in_progress_students": in_progress_students,
        "completed_students": completed_students,
        "pending_documents": pending_documents,
        "documents_awaiting_verification": documents_awaiting_verification,
        "average_completion_rate": round(average_completion_rate, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[STUDENTS]:
        return
    
    # Create sample students
    student1_data = StudentCreate(
        first_name="Emma",
        last_name="Johnson",
        email="emma.johnson@example.com",
        date_of_birth=date(2008, 3, 15),
        grade_level=10,
        phone_number="555-0101",
        address="123 Oak Street, Springfield, IL 62701",
        notes="Transfer student from Lincoln High"
    )
    student1 = create_student(store, student1_data)
    
    student2_data = StudentCreate(
        first_name="Michael",
        last_name="Williams",
        email="michael.williams@example.com",
        date_of_birth=date(2007, 7, 22),
        grade_level=11,
        phone_number="555-0102",
        address="456 Maple Avenue, Springfield, IL 62702",
        notes=None
    )
    student2 = create_student(store, student2_data)
    
    student3_data = StudentCreate(
        first_name="Sofia",
        last_name="Martinez",
        email="sofia.martinez@example.com",
        date_of_birth=date(2009, 11, 8),
        grade_level=9,
        phone_number="555-0103",
        address="789 Pine Road, Springfield, IL 62703",
        notes="Requires Spanish language support"
    )
    student3 = create_student(store, student3_data)
    
    student4_data = StudentCreate(
        first_name="James",
        last_name="Brown",
        email="james.brown@example.com",
        date_of_birth=date(2006, 5, 30),
        grade_level=12,
        phone_number="555-0104",
        address="321 Elm Court, Springfield, IL 62704",
        notes="Student athlete - basketball"
    )
    student4 = create_student(store, student4_data)
    
    # Create guardians for students
    guardian1_data = GuardianCreate(
        student_id=student1["id"],
        first_name="Sarah",
        last_name="Johnson",
        relationship="mother",
        email="sarah.johnson@example.com",
        phone_number="555-1001",
        is_primary=True,
        is_emergency_contact=True
    )
    create_guardian(store, guardian1_data)
    
    guardian2_data = GuardianCreate(
        student_id=student1["id"],
        first_name="Robert",
        last_name="Johnson",
        relationship="father",
        email="robert.johnson@example.com",
        phone_number="555-1002",
        is_primary=False,
        is_emergency_contact=True
    )
    create_guardian(store, guardian2_data)
    
    guardian3_data = GuardianCreate(
        student_id=student2["id"],
        first_name="Linda",
        last_name="Williams",
        relationship="mother",
        email="linda.williams@example.com",
        phone_number="555-1003",
        is_primary=True,
        is_emergency_contact=True
    )
    create_guardian(store, guardian3_data)
    
    guardian4_data = GuardianCreate(
        student_id=student3["id"],
        first_name="Carlos",
        last_name="Martinez",
        relationship="father",
        email="carlos.martinez@example.com",
        phone_number="555-1004",
        is_primary=True,
        is_emergency_contact=True
    )
    create_guardian(store, guardian4_data)
    
    guardian5_data = GuardianCreate(
        student_id=student4["id"],
        first_name="Patricia",
        last_name="Brown",
        relationship="mother",
        email="patricia.brown@example.com",
        phone_number="555-1005",
        is_primary=True,
        is_emergency_contact=True
    )
    create_guardian(store, guardian5_data)
    
    # Create documents for students
    doc1_data = DocumentCreate(
        student_id=student1["id"],
        document_type="birth_certificate",
        file_name="emma_johnson_birth_cert.pdf",
        file_url="/uploads/documents/emma_johnson_birth_cert.pdf",
        file_size_bytes=125000
    )
    doc1 = create_document(store, doc1_data)
    update_document(store, doc1["id"], DocumentUpdate(verification_status="verified", verified_by="Admin User"))
    
    doc2_data = DocumentCreate(
        student_id=student1["id"],
        document_type="immunization_record",
        file_name="emma_johnson_immunization.pdf",
        file_url="/uploads/documents/emma_johnson_immunization.pdf",
        file_size_bytes=98000
    )
    create_document(store, doc2_data)
    
    doc3_data = DocumentCreate(
        student_id=student2["id"],
        document_type="transcript",
        file_name="michael_williams_transcript.pdf",
        file_url="/uploads/documents/michael_williams_transcript.pdf",
        file_size_bytes=156000
    )
    doc3 = create_document(store, doc3_data)
    update_document(store, doc3["id"], DocumentUpdate(verification_status="verified", verified_by="Registrar"))
    
    doc4_data = DocumentCreate(
        student_id=student3["id"],
        document_type="proof_of_residence",
        file_name="martinez_utility_bill.pdf",
        file_url="/uploads/documents/martinez_utility_bill.pdf",
        file_size_bytes=87000
    )
    create_document(store, doc4_data)
    
    doc5_data = DocumentCreate(
        student_id=student4["id"],
        document_type="photo_id",
        file_name="james_brown_id.jpg",
        file_url="/uploads/documents/james_brown_id.jpg",
        file_size_bytes=45000
    )
    doc5 = create_document(store, doc5_data)
    update_document(store, doc5["id"], DocumentUpdate(verification_status="rejected", rejection_reason="Photo is blurry, please resubmit"))
    
    # Update some checklist items to show progress
    student1_items = [c for c in store[CHECKLIST_ITEMS].values() if c.get("student_id") == student1["id"]]
    if len(student1_items) >= 3:
        update_checklist_item(store, student1_items[0]["id"], ChecklistItemUpdate(status="completed"))
        update_checklist_item(store, student1_items[1]["id"], ChecklistItemUpdate(status="completed"))
        update_checklist_item(store, student1_items[2]["id"], ChecklistItemUpdate(status="in_progress"))
    
    student2_items = [c for c in store[CHECKLIST_ITEMS].values() if c.get("student_id") == student2["id"]]
    if len(student2_items) >= 2:
        update_checklist_item(store, student2_items[0]["id"], ChecklistItemUpdate(status="completed"))
        update_checklist_item(store, student2_items[1]["id"], ChecklistItemUpdate(status="in_progress"))
    
    # Update student statuses
    update_student(store, student1["id"], StudentUpdate(status="in_progress"))
    update_student(store, student2["id"], StudentUpdate(status="in_progress"))