import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate,
    DocumentCreate, DocumentUpdate, 
    HousingApplicationCreate, HousingApplicationUpdate,
    AppointmentCreate, AppointmentUpdate,
    PaymentCreate,
    StudentProgressTask, StudentProgressResponse,
    DashboardStatsResponse
)

_STUDENTS_COLLECTION = "students"
_DOCUMENTS_COLLECTION = "documents"
_HOUSING_APPLICATIONS_COLLECTION = "housing_applications"
_APPOINTMENTS_COLLECTION = "appointments"
_ADVISORS_COLLECTION = "advisors"
_PAYMENTS_COLLECTION = "payments"

def _next_student_number(store: dict[str, Any]) -> str:
    """Generate next sequential student number."""
    count = len(store[_STUDENTS_COLLECTION])
    return f"STU-{count + 1:06d}"

def _validate_student_exists(store: dict[str, Any], student_id: str) -> bool:
    """Check if student exists."""
    return student_id in store[_STUDENTS_COLLECTION]

def _validate_advisor_exists(store: dict[str, Any], advisor_id: str) -> bool:
    """Check if advisor exists."""
    return advisor_id in store[_ADVISORS_COLLECTION]

def _update_advisor_advisee_count(store: dict[str, Any], advisor_id: str) -> None:
    """Update current advisee count for advisor."""
    if advisor_id not in store[_ADVISORS_COLLECTION]:
        return
    
    count = sum(
        1 for student in store[_STUDENTS_COLLECTION].values()
        if student.get("advisor_id") == advisor_id and student.get("status") != "withdrawn"
    )
    store[_ADVISORS_COLLECTION][advisor_id]["current_advisees"] = count

# Student CRUD operations
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    """Create new student with auto-generated student number."""
    # Check email uniqueness
    for student in store[_STUDENTS_COLLECTION].values():
        if student.get("email") == data.email:
            raise ValueError("Email already exists")
    
    # Validate advisor exists if provided
    if data.advisor_id and not _validate_advisor_exists(store, data.advisor_id):
        raise ValueError("Advisor not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "status": "admitted",
        "admission_offer_accepted": False,
        "deposit_paid": False,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS_COLLECTION][record_id] = record
    
    # Update advisor advisee count if advisor assigned
    if data.advisor_id:
        _update_advisor_advisee_count(store, data.advisor_id)
    
    return record

def get_students(store: dict[str, Any], search: str = None, status: str = None, 
                population: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List students with filtering and pagination."""
    items = list(store[_STUDENTS_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower())
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if population:
        items = [i for i in items if i.get("population") == population]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID."""
    return store[_STUDENTS_COLLECTION].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    """Update student."""
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    old_advisor_id = record.get("advisor_id")
    
    # Apply updates
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "advisor_id" and value and not _validate_advisor_exists(store, value):
            raise ValueError("Advisor not found")
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update advisor counts if advisor changed
    new_advisor_id = record.get("advisor_id")
    if old_advisor_id != new_advisor_id:
        if old_advisor_id:
            _update_advisor_advisee_count(store, old_advisor_id)
        if new_advisor_id:
            _update_advisor_advisee_count(store, new_advisor_id)
    
    return record

def get_student_progress(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Calculate student onboarding progress."""
    student = get_student(store, student_id)
    if not student:
        return None
    
    tasks = []
    completed_count = 0
    
    # Task 1: Admission offer accepted
    offer_status = "completed" if student.get("admission_offer_accepted") else "pending"
    if offer_status == "completed":
        completed_count += 1
    tasks.append({
        "task_name": "Accept Admission Offer",
        "status": offer_status,
        "due_date": None,
        "completed_at": student.get("updated_at") if offer_status == "completed" else None
    })
    
    # Task 2: Enrollment deposit paid
    deposit_status = "completed" if student.get("deposit_paid") else "pending"
    if deposit_status == "completed":
        completed_count += 1
    tasks.append({
        "task_name": "Pay Enrollment Deposit",
        "status": deposit_status,
        "due_date": None,
        "completed_at": student.get("updated_at") if deposit_status == "completed" else None
    })
    
    # Task 3: Submit required documents
    student_docs = [d for d in store[_DOCUMENTS_COLLECTION].values() if d.get("student_id") == student_id]
    required_docs = ["transcript", "immunization"]
    if student.get("population") == "international":
        required_docs.append("visa")
    
    docs_submitted = len([d for d in student_docs if d.get("document_type") in required_docs and d.get("status") in ["submitted", "approved"]])
    docs_status = "completed" if docs_submitted >= len(required_docs) else "in_progress" if docs_submitted > 0 else "pending"
    if docs_status == "completed":
        completed_count += 1
    tasks.append({
        "task_name": "Submit Required Documents",
        "status": docs_status,
        "due_date": None,
        "completed_at": None
    })
    
    # Task 4: Submit housing application (if needed)
    housing_apps = [h for h in store[_HOUSING_APPLICATIONS_COLLECTION].values() if h.get("student_id") == student_id]
    housing_status = "completed" if any(h.get("status") in ["submitted", "approved"] for h in housing_apps) else "pending"
    if housing_status == "completed":
        completed_count += 1
    tasks.append({
        "task_name": "Submit Housing Application",
        "status": housing_status,
        "due_date": None,
        "completed_at": None
    })
    
    # Task 5: Schedule advisor meeting
    appointments = [a for a in store[_APPOINTMENTS_COLLECTION].values() if a.get("student_id") == student_id]
    meeting_status = "completed" if any(a.get("status") in ["scheduled", "completed"] for a in appointments) else "pending"
    if meeting_status == "completed":
        completed_count += 1
    tasks.append({
        "task_name": "Schedule Advisor Meeting",
        "status": meeting_status,
        "due_date": None,
        "completed_at": None
    })
    
    completion_percentage = int((completed_count / len(tasks)) * 100)
    
    return {
        "student_id": student_id,
        "completion_percentage": completion_percentage,
        "tasks": tasks
    }

# Document CRUD operations
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    """Create new document."""
    if not _validate_student_exists(store, data.student_id):
        raise ValueError("Student not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "review_notes": None,
        "reviewed_by": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_documents(store: dict[str, Any], student_id: str = None, document_type: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List documents with filtering and pagination."""
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Get document by ID."""
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    """Update document status and review fields."""
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    # Apply updates
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Set reviewed_at if status changed
    if "status" in data.model_dump(exclude_unset=True):
        record["reviewed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    """Delete document."""
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

# Housing Application CRUD operations
def create_housing_application(store: dict[str, Any], data: HousingApplicationCreate) -> dict:
    """Create housing application."""
    if not _validate_student_exists(store, data.student_id):
        raise ValueError("Student not found")
    
    # Check for existing application
    existing = [h for h in store[_HOUSING_APPLICATIONS_COLLECTION].values() 
               if h.get("student_id") == data.student_id]
    if existing:
        raise ValueError("Student already has a housing application")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "assigned_housing": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_HOUSING_APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_housing_applications(store: dict[str, Any], student_id: str = None, status: str = None,
                           page: int = 1, page_size: int = 20) -> dict:
    """List housing applications with filtering and pagination."""
    items = list(store[_HOUSING_APPLICATIONS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_housing_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get housing application by ID."""
    return store[_HOUSING_APPLICATIONS_COLLECTION].get(application_id)

def update_housing_application(store: dict[str, Any], application_id: str, data: HousingApplicationUpdate) -> Optional[dict]:
    """Update housing application."""
    record = store[_HOUSING_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Apply updates
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Appointment CRUD operations
def create_appointment(store: dict[str, Any], data: AppointmentCreate) -> dict:
    """Schedule new appointment."""
    if not _validate_student_exists(store, data.student_id):
        raise ValueError("Student not found")
    
    if not _validate_advisor_exists(store, data.advisor_id):
        raise ValueError("Advisor not found")
    
    # Check for conflicts (same advisor, same date/time)
    existing_appointments = [
        a for a in store[_APPOINTMENTS_COLLECTION].values()
        if (a.get("advisor_id") == data.advisor_id and 
            a.get("scheduled_date") == data.scheduled_date and
            a.get("scheduled_time") == data.scheduled_time and
            a.get("status") == "scheduled")
    ]
    if existing_appointments:
        raise ValueError("Time slot already booked")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "notes": None,
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store[_APPOINTMENTS_COLLECTION][record_id] = record
    return record

def get_appointments(store: dict[str, Any], student_id: str = None, advisor_id: str = None,
                    status: str = None, date_from: date = None, date_to: date = None,
                    page: int = 1, page_size: int = 20) -> dict:
    """List appointments with filtering and pagination."""
    items = list(store[_APPOINTMENTS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if advisor_id:
        items = [i for i in items if i.get("advisor_id") == advisor_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_date") and i["scheduled_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_date") and i["scheduled_date"] <= date_to]
    
    # Sort by scheduled_date, scheduled_time
    items.sort(key=lambda i: (i.get("scheduled_date") or date.min, i.get("scheduled_time") or ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    """Get appointment by ID."""
    return store[_APPOINTMENTS_COLLECTION].get(appointment_id)

def update_appointment(store: dict[str, Any], appointment_id: str, data: AppointmentUpdate) -> Optional[dict]:
    """Update appointment."""
    record = store[_APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return None
    
    # Check for scheduling conflicts if date/time changed
    update_data = data.model_dump(exclude_unset=True)
    if "scheduled_date" in update_data or "scheduled_time" in update_data:
        new_date = update_data.get("scheduled_date", record.get("scheduled_date"))
        new_time = update_data.get("scheduled_time", record.get("scheduled_time"))
        
        # Check conflicts
        existing_appointments = [
            a for a in store[_APPOINTMENTS_COLLECTION].values()
            if (a.get("id") != appointment_id and
                a.get("advisor_id") == record.get("advisor_id") and
                a.get("scheduled_date") == new_date and
                a.get("scheduled_time") == new_time and
                a.get("status") == "scheduled")
        ]
        if existing_appointments:
            raise ValueError("Time slot already booked")
    
    # Apply updates
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    """Cancel appointment (soft delete)."""
    record = store[_APPOINTMENTS_COLLECTION].get(appointment_id)
    if not record:
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True

# Advisor operations
def get_advisors(store: dict[str, Any], search: str = None, department: str = None,
                available_only: bool = None, page: int = 1, page_size: int = 20) -> dict:
    """List advisors with filtering and pagination."""
    items = list(store[_ADVISORS_COLLECTION].values())
    
    # Update advisee counts
    for advisor in items:
        _update_advisor_advisee_count(store, advisor["id"])
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in i.get("first_name", "").lower() or
                search_lower in i.get("last_name", "").lower() or
                search_lower in i.get("email", "").lower())
        ]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if available_only:
        items = [i for i in items if i.get("is_available") and i.get("current_advisees", 0) < i.get("max_advisees", 25)]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name") or "", i.get("first_name") or ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_advisor(store: dict[str, Any], advisor_id: str) -> Optional[dict]:
    """Get advisor by ID."""
    advisor = store[_ADVISORS_COLLECTION].get(advisor_id)
    if advisor:
        _update_advisor_advisee_count(store, advisor_id)
    return advisor

def get_advisor_advisees(store: dict[str, Any], advisor_id: str, status: str = None,
                        page: int = 1, page_size: int = 20) -> Optional[dict]:
    """Get advisees assigned to advisor."""
    if not _validate_advisor_exists(store, advisor_id):
        return None
    
    items = [
        s for s in store[_STUDENTS_COLLECTION].values()
        if s.get("advisor_id") == advisor_id
    ]
    
    # Apply status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by last_name, first_name
    items.sort(key=lambda i: (i.get("last_name") or "", i.get("first_name") or ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

# Payment operations
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    """Process enrollment deposit payment."""
    if not _validate_student_exists(store, data.student_id):
        raise ValueError("Student not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "transaction_id": f"TXN-{str(uuid.uuid4())[:8].upper()}",
        "status": "completed",  # Simulate successful payment
        "failure_reason": None,
        "processed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_PAYMENTS_COLLECTION][record_id] = record
    
    # Update student deposit_paid status if enrollment deposit
    if data.payment_type == "enrollment_deposit":
        student = store[_STUDENTS_COLLECTION].get(data.student_id)
        if student:
            student["deposit_paid"] = True
            student["updated_at"] = now
    
    return record

def get_payments(store: dict[str, Any], student_id: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    """List payments with filtering and pagination."""
    items = list(store[_PAYMENTS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    students = list(store[_STUDENTS_COLLECTION].values())
    documents = list(store[_DOCUMENTS_COLLECTION].values())
    
    total_students = len(students)
    enrolled_students = len([s for s in students if s.get("status") == "enrolled"])
    pending_documents = len([d for d in documents if d.get("status") == "pending"])
    
    # Calculate completed onboarding (students with 100% progress)
    completed_onboarding = 0
    total_completion_time = 0
    completed_students = 0
    
    from src.database import get_store
    store_ref = get_store()
    
    for student in students:
        progress = get_student_progress(store_ref, student["id"])
        if progress and progress["completion_percentage"] == 100:
            completed_onboarding += 1
            # Simulate completion time (days since created)
            days_since_created = (datetime.utcnow() - student.get("created_at", datetime.utcnow())).days
            total_completion_time += max(days_since_created, 1)
            completed_students += 1
    
    average_completion_time = total_completion_time / max(completed_students, 1)
    completion_rate = (completed_onboarding / max(total_students, 1)) * 100
    
    return {
        "total_students": total_students,
        "enrolled_students": enrolled_students,
        "pending_documents": pending_documents,
        "completed_onboarding": completed_onboarding,
        "average_completion_time": round(average_completion_time, 1),
        "completion_rate": round(completion_rate, 1)
    }

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed advisors first
    if not store[_ADVISORS_COLLECTION]:
        advisors_data = [
            {
                "first_name": "Dr. Sarah", "last_name": "Johnson", "email": "sarah.johnson@university.edu",
                "phone": "(555) 123-4567", "department": "Computer Science", "title": "Academic Advisor",
                "office_location": "Tech Building 201", "max_advisees": 30, "is_available": True
            },
            {
                "first_name": "Prof. Michael", "last_name": "Chen", "email": "michael.chen@university.edu",
                "phone": "(555) 234-5678", "department": "Engineering", "title": "Senior Advisor",
                "office_location": "Engineering Hall 305", "max_advisees": 25, "is_available": True
            },
            {
                "first_name": "Dr. Emily", "last_name": "Rodriguez", "email": "emily.rodriguez@university.edu",
                "phone": "(555) 345-6789", "department": "Business", "title": "Academic Advisor",
                "office_location": "Business Center 120", "max_advisees": 35, "is_available": True
            }
        ]
        
        for advisor_data in advisors_data:
            advisor_id = str(uuid.uuid4())
            now = datetime.utcnow()
            advisor = {
                "id": advisor_id,
                **advisor_data,
                "current_advisees": 0,
                "created_at": now,
                "updated_at": now,
            }
            store[_ADVISORS_COLLECTION][advisor_id] = advisor
    
    # Seed students
    if not store[_STUDENTS_COLLECTION]:
        advisor_ids = list(store[_ADVISORS_COLLECTION].keys())
        students_data = [
            {
                "first_name": "Alice", "last_name": "Williams", "email": "alice.williams@student.edu",
                "phone": "(555) 111-2222", "population": "domestic",
                "date_of_birth": date(2000, 5, 15), "address": "123 Main St, City, State 12345",
                "emergency_contact_name": "Mary Williams", "emergency_contact_phone": "(555) 111-3333",
                "advisor_id": advisor_ids[0] if advisor_ids else None
            },
            {
                "first_name": "Robert", "last_name": "Davis", "email": "robert.davis@student.edu",
                "phone": "(555) 222-3333", "population": "international",
                "date_of_birth": date(1999, 8, 20), "address": "456 Oak Ave, City, State 12345",
                "emergency_contact_name": "John Davis", "emergency_contact_phone": "(555) 222-4444",
                "advisor_id": advisor_ids[1] if len(advisor_ids) > 1 else None
            },
            {
                "first_name": "Maria", "last_name": "Garcia", "email": "maria.garcia@student.edu",
                "phone": "(555) 333-4444", "population": "transfer",
                "date_of_birth": date(2001, 12, 3), "address": "789 Pine Rd, City, State 12345",
                "emergency_contact_name": "Carlos Garcia", "emergency_contact_phone": "(555) 333-5555",
                "advisor_id": advisor_ids[2] if len(advisor_ids) > 2 else None
            },
            {
                "first_name": "David", "last_name": "Kim", "email": "david.kim@student.edu",
                "phone": "(555) 444-5555", "population": "graduate",
                "date_of_birth": date(1998, 3, 10), "address": "321 Elm St, City, State 12345",
                "emergency_contact_name": "Jennifer Kim", "emergency_contact_phone": "(555) 444-6666",
                "advisor_id": advisor_ids[0] if advisor_ids else None
            }
        ]
        
        student_ids = []
        for student_data in students_data:
            from src.schemas import StudentCreate
            student_create = StudentCreate(**student_data)
            student = create_student(store, student_create)
            student_ids.append(student["id"])
    
    # Seed documents
    if not store[_DOCUMENTS_COLLECTION]:
        student_ids = list(store[_STUDENTS_COLLECTION].keys())
        if student_ids:
            documents_data = [
                {
                    "student_id": student_ids[0], "document_type": "transcript",
                    "filename": "transcript_williams.pdf", "file_size": 245680,
                    "file_url": "https://storage.example.com/docs/transcript_williams.pdf"
                },
                {
                    "student_id": student_ids[1], "document_type": "visa",
                    "filename": "visa_davis.pdf", "file_size": 189340,
                    "file_url": "https://storage.example.com/docs/visa_davis.pdf"
                },
                {
                    "student_id": student_ids[2], "document_type": "immunization",
                    "filename": "immunization_garcia.pdf", "file_size": 156230,
                    "file_url": "https://storage.example.com/docs/immunization_garcia.pdf"
                }
            ]
            
            for doc_data in documents_data:
                from src.schemas import DocumentCreate
                doc_create = DocumentCreate(**doc_data)
                create_document(store, doc_create)
    
    # Seed housing applications
    if not store[_HOUSING_APPLICATIONS_COLLECTION]:
        student_ids = list(store[_STUDENTS_COLLECTION].keys())
        if student_ids:
            housing_data = [
                {
                    "student_id": student_ids[0], "housing_preference": "dormitory",
                    "meal_plan": "full", "roommate_preference": "Quiet, non-smoking",
                    "special_requirements": "Ground floor room preferred"
                },
                {
                    "student_id": student_ids[1], "housing_preference": "apartment",
                    "meal_plan": "partial", "roommate_preference": "International student preferred",
                    "special_requirements": "Kitchen access required"
                }
            ]
            
            for housing in housing_data:
                from src.schemas import HousingApplicationCreate
                housing_create = HousingApplicationCreate(**housing)
                create_housing_application(store, housing_create)
    
    # Seed appointments
    if not store[_APPOINTMENTS_COLLECTION]:
        student_ids = list(store[_STUDENTS_COLLECTION].keys())
        advisor_ids = list(store[_ADVISORS_COLLECTION].keys())
        if student_ids and advisor_ids:
            today = date.today()
            appointments_data = [
                {
                    "student_id": student_ids[0], "advisor_id": advisor_ids[0],
                    "scheduled_date": today + timedelta(days=3), "scheduled_time": "10:00",
                    "duration_minutes": 30, "meeting_type": "in_person",
                    "meeting_location": "Tech Building 201", "agenda": "Course selection and academic planning"
                },
                {
                    "student_id": student_ids[1], "advisor_id": advisor_ids[1],
                    "scheduled_date": today + timedelta(days=5), "scheduled_time": "14:00",
                    "duration_minutes": 45, "meeting_type": "video",
                    "meeting_location": "Zoom Meeting", "agenda": "International student orientation"
                }
            ]
            
            for appt_data in appointments_data:
                from src.schemas import AppointmentCreate
                appt_create = AppointmentCreate(**appt_data)
                create_appointment(store, appt_create)
    
    # Seed payments
    if not store[_PAYMENTS_COLLECTION]:
        student_ids = list(store[_STUDENTS_COLLECTION].keys())
        if student_ids:
            payments_data = [
                {
                    "student_id": student_ids[0], "amount": 500.00,
                    "payment_type": "enrollment_deposit", "payment_method": "credit_card"
                },
                {
                    "student_id": student_ids[1], "amount": 750.00,
                    "payment_type": "housing_deposit", "payment_method": "bank_transfer"
                }
            ]
            
            for payment_data in payments_data:
                from src.schemas import PaymentCreate
                payment_create = PaymentCreate(**payment_data)
                create_payment(store, payment_create)