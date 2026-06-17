import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest, TaskAssignRequest, TaskStatusUpdateRequest,
    PatientCreateRequest, PatientUpdateRequest,
    MedicationCreateRequest, MedicationUpdateRequest, MedicationReviewRequest
)
from src.database import get_store

TASKS_COLLECTION = "tasks"
PATIENTS_COLLECTION = "patients"
MEDICATIONS_COLLECTION = "medications"
USERS_COLLECTION = "users"


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[TASKS_COLLECTION])
    return f"TASK-{count + 1:03d}"


def _compute_is_overdue(task: dict) -> bool:
    if task.get("status") in ["COMPLETED", "CANCELLED"]:
        return False
    due_date = task.get("due_date")
    if due_date:
        if isinstance(due_date, datetime):
            return due_date < datetime.utcnow()
        elif isinstance(due_date, str):
            try:
                dt = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
                return dt < datetime.utcnow()
            except:
                return False
    return False


def _compute_is_active(medication: dict) -> bool:
    end_date = medication.get("end_date")
    if end_date is None:
        return True
    if isinstance(end_date, date):
        return end_date > date.today()
    return True


def _get_active_medication_count(store: dict[str, Any], patient_id: str) -> int:
    count = 0
    for med in store[MEDICATIONS_COLLECTION].values():
        if med.get("patient_id") == patient_id and _compute_is_active(med):
            count += 1
    return count


def _get_current_task_count(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for task in store[TASKS_COLLECTION].values():
        if task.get("assigned_user_id") == user_id and task.get("status") not in ["COMPLETED", "CANCELLED"]:
            count += 1
    return count


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    patient = store[PATIENTS_COLLECTION].get(task.get("patient_id"), {})
    medication = store[MEDICATIONS_COLLECTION].get(task.get("medication_id")) if task.get("medication_id") else None
    user = store[USERS_COLLECTION].get(task.get("assigned_user_id")) if task.get("assigned_user_id") else None
    
    return {
        **task,
        "patient_name": f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip(),
        "patient_mrn": patient.get("mrn", ""),
        "medication_name": medication.get("drug_name") if medication else None,
        "assigned_user_name": user.get("full_name") if user else None,
        "is_overdue": _compute_is_overdue(task),
    }


def _enrich_patient(store: dict[str, Any], patient: dict) -> dict:
    return {
        **patient,
        "full_name": f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip(),
        "active_medication_count": _get_active_medication_count(store, patient.get("id")),
    }


def _enrich_medication(medication: dict) -> dict:
    return {
        **medication,
        "is_active": _compute_is_active(medication),
    }


def _enrich_user(store: dict[str, Any], user: dict) -> dict:
    return {
        **user,
        "current_task_count": _get_current_task_count(store, user.get("id")),
    }


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    patient = store[PATIENTS_COLLECTION].get(data.patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    if data.medication_id:
        medication = store[MEDICATIONS_COLLECTION].get(data.medication_id)
        if not medication:
            return {"error": "Medication not found"}
    
    if data.assigned_user_id:
        user = store[USERS_COLLECTION].get(data.assigned_user_id)
        if not user:
            return {"error": "User not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        "title": data.title,
        "description": data.description,
        "task_type": data.task_type,
        "status": "NEW",
        "priority": data.priority,
        "patient_id": data.patient_id,
        "medication_id": data.medication_id,
        "assigned_user_id": data.assigned_user_id,
        "due_date": data.due_date,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def list_tasks(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority: str = None,
    task_type: str = None,
    assigned_user_id: str = None,
    due_date_from: date = None,
    due_date_to: date = None,
    my_tasks: bool = None,
    overdue_only: bool = None,
    urgent_only: bool = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 25,
) -> dict:
    items = [_enrich_task(store, task) for task in store[TASKS_COLLECTION].values()]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("patient_name", "")).lower()
            or search_lower in str(i.get("medication_name", "")).lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    if assigned_user_id:
        items = [i for i in items if i.get("assigned_user_id") == assigned_user_id]
    
    if due_date_from:
        items = [
            i for i in items
            if i.get("due_date") and (
                i["due_date"].date() >= due_date_from if isinstance(i["due_date"], datetime) else True
            )
        ]
    
    if due_date_to:
        items = [
            i for i in items
            if i.get("due_date") and (
                i["due_date"].date() <= due_date_to if isinstance(i["due_date"], datetime) else True
            )
        ]
    
    if overdue_only:
        items = [i for i in items if i.get("is_overdue")]
    
    if urgent_only:
        items = [i for i in items if i.get("priority") in ["CRITICAL", "HIGH"]]
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["title", "description", "priority", "due_date", "notes"]:
            task[field] = value
    
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    store[TASKS_COLLECTION][task_id]["status"] = "CANCELLED"
    store[TASKS_COLLECTION][task_id]["updated_at"] = datetime.utcnow()
    return True


def assign_task(store: dict[str, Any], task_id: str, data: TaskAssignRequest) -> dict:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return {"error": "Task not found"}
    
    user = store[USERS_COLLECTION].get(data.assigned_user_id)
    if not user:
        return {"error": "User not found"}
    
    if not user.get("is_available", True):
        return {"error": "User is not available"}
    
    task["assigned_user_id"] = data.assigned_user_id
    if data.reason:
        existing_notes = task.get("notes") or ""
        task["notes"] = f"{existing_notes}\nAssignment: {data.reason}".strip()
    task["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdateRequest) -> dict:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return {"error": "Task not found"}
    
    current_status = task.get("status")
    new_status = data.status
    
    valid_transitions = {
        "NEW": ["IN_PROGRESS", "ON_HOLD", "CANCELLED"],
        "IN_PROGRESS": ["PENDING_REVIEW", "ON_HOLD", "CANCELLED"],
        "PENDING_REVIEW": ["COMPLETED", "IN_PROGRESS"],
        "ON_HOLD": ["NEW", "IN_PROGRESS", "PENDING_REVIEW", "CANCELLED"],
        "COMPLETED": ["ON_HOLD"],
        "CANCELLED": [],
        "OVERDUE": ["IN_PROGRESS", "ON_HOLD", "CANCELLED"],
    }
    
    if new_status not in valid_transitions.get(current_status, []):
        return {"error": f"Invalid status transition from {current_status} to {new_status}"}
    
    task["status"] = new_status
    if data.reason:
        existing_notes = task.get("notes") or ""
        task["notes"] = f"{existing_notes}\nStatus change: {data.reason}".strip()
    task["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, task)


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreateRequest) -> dict:
    for patient in store[PATIENTS_COLLECTION].values():
        if patient.get("mrn") == data.mrn:
            return {"error": "MRN already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "date_of_birth": data.date_of_birth,
        "mrn": data.mrn,
        "phone": data.phone,
        "email": data.email,
        "allergies": data.allergies,
        "active_conditions": data.active_conditions,
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS_COLLECTION][record_id] = record
    return _enrich_patient(store, record)


def list_patients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 25,
) -> dict:
    items = [_enrich_patient(store, patient) for patient in store[PATIENTS_COLLECTION].values()]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("mrn", "")).lower()
        ]
    
    items.sort(key=lambda i: i.get("last_name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return None
    return _enrich_patient(store, patient)


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdateRequest) -> Optional[dict]:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["first_name", "last_name", "phone", "email", "allergies", "active_conditions"]:
            patient[field] = value
    
    patient["updated_at"] = datetime.utcnow()
    return _enrich_patient(store, patient)


# Medication Functions
def add_patient_medication(store: dict[str, Any], patient_id: str, data: MedicationCreateRequest) -> dict:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "patient_id": patient_id,
        "drug_name": data.drug_name,
        "dosage": data.dosage,
        "frequency": data.frequency,
        "route": data.route,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "indication": data.indication,
        "prescriber_name": data.prescriber_name,
        "pharmacy_notes": data.pharmacy_notes,
        "review_status": "PENDING",
        "last_reviewed_at": None,
        "last_reviewed_by": None,
        "has_interaction_alert": False,
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICATIONS_COLLECTION][record_id] = record
    return _enrich_medication(record)


def list_patient_medications(store: dict[str, Any], patient_id: str, active_only: bool = True) -> dict:
    patient = store[PATIENTS_COLLECTION].get(patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    items = []
    for med in store[MEDICATIONS_COLLECTION].values():
        if med.get("patient_id") == patient_id:
            enriched = _enrich_medication(med)
            if not active_only or enriched.get("is_active"):
                items.append(enriched)
    
    return {"items": items}


def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    medication = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not medication:
        return None
    return _enrich_medication(medication)


def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdateRequest) -> Optional[dict]:
    medication = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not medication:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["dosage", "frequency", "route", "end_date", "indication", "pharmacy_notes"]:
            medication[field] = value
    
    medication["updated_at"] = datetime.utcnow()
    return _enrich_medication(medication)


def delete_medication(store: dict[str, Any], medication_id: str) -> bool:
    medication = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not medication:
        return False
    medication["end_date"] = date.today()
    medication["updated_at"] = datetime.utcnow()
    return True


def submit_medication_review(store: dict[str, Any], medication_id: str, data: MedicationReviewRequest) -> dict:
    medication = store[MEDICATIONS_COLLECTION].get(medication_id)
    if not medication:
        return {"error": "Medication not found"}
    
    action_to_status = {
        "APPROVE": "APPROVED",
        "FLAG_DISCONTINUE": "FLAGGED",
        "ADJUST_DOSE": "ADJUSTED",
        "REQUEST_INFO": medication.get("review_status", "PENDING"),
        "ESCALATE": medication.get("review_status", "PENDING"),
    }
    
    medication["review_status"] = action_to_status.get(data.action, medication.get("review_status"))
    medication["last_reviewed_at"] = datetime.utcnow()
    medication["last_reviewed_by"] = "System User"
    
    if data.action == "ADJUST_DOSE":
        if data.new_dosage:
            medication["dosage"] = data.new_dosage
        if data.new_frequency:
            medication["frequency"] = data.new_frequency
    
    existing_notes = medication.get("pharmacy_notes") or ""
    medication["pharmacy_notes"] = f"{existing_notes}\nReview ({data.action}): {data.justification}".strip()
    medication["updated_at"] = datetime.utcnow()
    
    return _enrich_medication(medication)


# User Functions
def list_users(
    store: dict[str, Any],
    role: str = None,
    available_only: bool = False,
    page: int = 1,
    page_size: int = 25,
) -> dict:
    items = [_enrich_user(store, user) for user in store[USERS_COLLECTION].values()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if available_only:
        items = [i for i in items if i.get("is_available")]
    
    items.sort(key=lambda i: i.get("full_name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    return _enrich_user(store, user)


def get_user_workload(store: dict[str, Any], user_id: str) -> dict:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return {"error": "User not found"}
    
    user_tasks = [
        task for task in store[TASKS_COLLECTION].values()
        if task.get("assigned_user_id") == user_id
    ]
    
    today = date.today()
    total_tasks = len([t for t in user_tasks if t.get("status") not in ["COMPLETED", "CANCELLED"]])
    new_tasks = len([t for t in user_tasks if t.get("status") == "NEW"])
    in_progress_tasks = len([t for t in user_tasks if t.get("status") == "IN_PROGRESS"])
    overdue_tasks = len([t for t in user_tasks if _compute_is_overdue(t)])
    
    completed_today = 0
    for task in user_tasks:
        if task.get("status") == "COMPLETED":
            updated = task.get("updated_at")
            if isinstance(updated, datetime) and updated.date() == today:
                completed_today += 1
    
    return {
        "user_id": user_id,
        "total_tasks": total_tasks,
        "new_tasks": new_tasks,
        "in_progress_tasks": in_progress_tasks,
        "overdue_tasks": overdue_tasks,
        "completed_today": completed_today,
        "avg_completion_time_hours": None,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[TASKS_COLLECTION].values())
    
    total_tasks = len(tasks)
    new_tasks = len([t for t in tasks if t.get("status") == "NEW"])
    in_progress_tasks = len([t for t in tasks if t.get("status") == "IN_PROGRESS"])
    pending_review_tasks = len([t for t in tasks if t.get("status") == "PENDING_REVIEW"])
    completed_tasks = len([t for t in tasks if t.get("status") == "COMPLETED"])
    overdue_tasks = len([t for t in tasks if _compute_is_overdue(t)])
    critical_priority_tasks = len([t for t in tasks if t.get("priority") == "CRITICAL"])
    high_priority_tasks = len([t for t in tasks if t.get("priority") == "HIGH"])
    
    today = date.today()
    week_end = today + timedelta(days=7)
    
    tasks_due_today = 0
    tasks_due_this_week = 0
    
    for task in tasks:
        if task.get("status") not in ["COMPLETED", "CANCELLED"]:
            due_date = task.get("due_date")
            if due_date:
                if isinstance(due_date, datetime):
                    due_d = due_date.date()
                else:
                    due_d = due_date
                
                if due_d == today:
                    tasks_due_today += 1
                if today <= due_d <= week_end:
                    tasks_due_this_week += 1
    
    return {
        "total_tasks": total_tasks,
        "new_tasks": new_tasks,
        "in_progress_tasks": in_progress_tasks,
        "pending_review_tasks": pending_review_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "critical_priority_tasks": critical_priority_tasks,
        "high_priority_tasks": high_priority_tasks,
        "tasks_due_today": tasks_due_today,
        "tasks_due_this_week": tasks_due_this_week,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return
    
    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[USERS_COLLECTION][user1_id] = {
        "id": user1_id,
        "email": "dr.sarah.johnson@hospital.org",
        "full_name": "Dr. Sarah Johnson",
        "role": "PHYSICIAN",
        "is_available": True,
        "created_at": now,
    }
    
    store[USERS_COLLECTION][user2_id] = {
        "id": user2_id,
        "email": "nurse.michael.chen@hospital.org",
        "full_name": "Michael Chen, RN",
        "role": "NURSE",
        "is_available": True,
        "created_at": now,
    }
    
    store[USERS_COLLECTION][user3_id] = {
        "id": user3_id,
        "email": "pharm.emily.davis@hospital.org",
        "full_name": "Emily Davis, PharmD",
        "role": "PHARMACIST",
        "is_available": True,
        "created_at": now,
    }
    
    store[USERS_COLLECTION][user4_id] = {
        "id": user4_id,
        "email": "coord.james.wilson@hospital.org",
        "full_name": "James Wilson",
        "role": "CARE_COORDINATOR",
        "is_available": False,
        "created_at": now,
    }
    
    # Create patients
    patient1_id = str(uuid.uuid4())
    patient2_id = str(uuid.uuid4())
    patient3_id = str(uuid.uuid4())
    
    store[PATIENTS_COLLECTION][patient1_id] = {
        "id": patient1_id,
        "first_name": "Robert",
        "last_name": "Martinez",
        "date_of_birth": date(1958, 3, 15),
        "mrn": "MRN-001234",
        "phone": "(555) 123-4567",
        "email": "robert.martinez@email.com",
        "allergies": "Penicillin, Sulfa drugs",
        "active_conditions": "Type 2 Diabetes, Hypertension, Hyperlipidemia",
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATIENTS_COLLECTION][patient2_id] = {
        "id": patient2_id,
        "first_name": "Margaret",
        "last_name": "Thompson",
        "date_of_birth": date(1945, 7, 22),
        "mrn": "MRN-002345",
        "phone": "(555) 234-5678",
        "email": "margaret.thompson@email.com",
        "allergies": "None known",
        "active_conditions": "Atrial Fibrillation, CHF, CKD Stage 3",
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATIENTS_COLLECTION][patient3_id] = {
        "id": patient3_id,
        "first_name": "David",
        "last_name": "Kim",
        "date_of_birth": date(1972, 11, 8),
        "mrn": "MRN-003456",
        "phone": "(555) 345-6789",
        "email": "david.kim@email.com",
        "allergies": "Codeine",
        "active_conditions": "Asthma, GERD",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create medications
    med1_id = str(uuid.uuid4())
    med2_id = str(uuid.uuid4())
    med3_id = str(uuid.uuid4())
    med4_id = str(uuid.uuid4())
    med5_id = str(uuid.uuid4())
    
    store[MEDICATIONS_COLLECTION][med1_id] = {
        "id": med1_id,
        "patient_id": patient1_id,
        "drug_name": "Metformin",
        "dosage": "1000mg",
        "frequency": "Twice daily",
        "route": "ORAL",
        "start_date": date.today() - timedelta(days=180),
        "end_date": None,
        "indication": "Type 2 Diabetes management",
        "prescriber_name": "Dr. Sarah Johnson",
        "pharmacy_notes": None,
        "review_status": "APPROVED",
        "last_reviewed_at": now - timedelta(days=30),
        "last_reviewed_by": "Emily Davis, PharmD",
        "has_interaction_alert": False,
        "created_at": now - timedelta(days=180),
        "updated_at": now - timedelta(days=30),
    }
    
    store[MEDICATIONS_COLLECTION][med2_id] = {
        "id": med2_id,
        "patient_id": patient1_id,
        "drug_name": "Lisinopril",
        "dosage": "20mg",
        "frequency": "Once daily",
        "route": "ORAL",
        "start_date": date.today() - timedelta(days=365),
        "end_date": None,
        "indication": "Hypertension",
        "prescriber_name": "Dr. Sarah Johnson",
        "pharmacy_notes": "Monitor potassium levels",
        "review_status": "APPROVED",
        "last_reviewed_at": now - timedelta(days=60),
        "last_reviewed_by": "Emily Davis, PharmD",
        "has_interaction_alert": False,
        "created_at": now - timedelta(days=365),
        "updated_at": now - timedelta(days=60),
    }
    
    store[MEDICATIONS_COLLECTION][med3_id] = {
        "id": med3_id,
        "patient_id": patient2_id,
        "drug_name": "Warfarin",
        "dosage": "5mg",
        "frequency": "Once daily",
        "route": "ORAL",
        "start_date": date.today() - timedelta(days=90),
        "end_date": None,
        "indication": "Atrial Fibrillation - stroke prevention",
        "prescriber_name": "Dr. Sarah Johnson",
        "pharmacy_notes": "INR target 2.0-3.0, check weekly",
        "review_status": "PENDING",
        "last_reviewed_at": None,
        "last_reviewed_by": None,
        "has_interaction_alert": True,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store[MEDICATIONS_COLLECTION][med4_id] = {
        "id": med4_id,
        "patient_id": patient2_id,
        "drug_name": "Furosemide",
        "dosage": "40mg",
        "frequency": "Once daily",
        "route": "ORAL",
        "start_date": date.today() - timedelta(days=60),
        "end_date": None,
        "indication": "CHF - fluid management",
        "prescriber_name": "Dr. Sarah Johnson",
        "pharmacy_notes": "Monitor electrolytes",
        "review_status": "APPROVED",
        "last_reviewed_at": now - timedelta(days=14),
        "last_reviewed_by": "Emily Davis, PharmD",
        "has_interaction_alert": False,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=14),
    }
    
    store[MEDICATIONS_COLLECTION][med5_id] = {
        "id": med5_id,
        "patient_id": patient3_id,
        "drug_name": "Albuterol Inhaler",
        "dosage": "90mcg",
        "frequency": "As needed",
        "route": "INHALATION",
        "start_date": date.today() - timedelta(days=730),
        "end_date": None,
        "indication": "Asthma rescue",
        "prescriber_name": "Dr. Sarah Johnson",
        "pharmacy_notes": None,
        "review_status": "APPROVED",
        "last_reviewed_at": now - timedelta(days=90),
        "last_reviewed_by": "Emily Davis, PharmD",
        "has_interaction_alert": False,
        "created_at": now - timedelta(days=730),
        "updated_at": now - timedelta(days=90),
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[TASKS_COLLECTION][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Review Warfarin dosing for Margaret Thompson",
        "description": "Patient's INR has been fluctuating. Need to review current dosing and consider adjustment.",
        "task_type": "MEDICATION_REVIEW",
        "status": "NEW",
        "priority": "HIGH",
        "patient_id": patient2_id,
        "medication_id": med3_id,
        "assigned_user_id": user3_id,
        "due_date": datetime.utcnow() + timedelta(days=1),
        "notes": "INR was 3.8 on last check",
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=2),
    }
    
    store[TASKS_COLLECTION][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Prior Authorization - Metformin ER for Robert Martinez",
        "description": "Insurance requires PA for extended-release formulation. Patient requested switch from immediate release.",
        "task_type": "PRIOR_AUTHORIZATION",
        "status": "IN_PROGRESS",
        "priority": "MEDIUM",
        "patient_id": patient1_id,
        "medication_id": med1_id,
        "assigned_user_id": user4_id,
        "due_date": datetime.utcnow() + timedelta(days=3),
        "notes": "Submitted PA to insurance on file",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=4),
    }
    
    store[TASKS_COLLECTION][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "New Prescription - Omeprazole for David Kim",
        "description": "Patient reports increased GERD symptoms. Consider adding PPI therapy.",
        "task_type": "NEW_PRESCRIPTION",
        "status": "PENDING_REVIEW",
        "priority": "MEDIUM",
        "patient_id": patient3_id,
        "medication_id": None,
        "assigned_user_id": user1_id,
        "due_date": datetime.utcnow() + timedelta(days=2),
        "notes": "Patient tried antacids without relief",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=6),
    }
    
    store[TASKS_COLLECTION][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Dosage Adjustment - Furosemide for Margaret Thompson",
        "description": "Patient showing signs of over-diuresis. Consider reducing dose.",
        "task_type": "DOSAGE_ADJUSTMENT",
        "status": "NEW",
        "priority": "CRITICAL",
        "patient_id": patient2_id,
        "medication_id": med4_id,
        "assigned_user_id": user1_id,
        "due_date": datetime.utcnow() - timedelta(hours=6),
        "notes": "Potassium was 3.2, patient reports dizziness",
        "created_at": now - timedelta(hours=8),
        "updated_at": now - timedelta(hours=8),
    }
    
    store[TASKS_COLLECTION][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Renewal Request - Albuterol Inhaler for David Kim",
        "description": "Patient's inhaler prescription expires in 7 days. Renew as needed.",
        "task_type": "RENEWAL_REQUEST",
        "status": "NEW",
        "priority": "LOW",
        "patient_id": patient3_id,
        "medication_id": med5_id,
        "assigned_user_id": user2_id,
        "due_date": datetime.utcnow() + timedelta(days=7),
        "notes": None,
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(hours=1),
    }