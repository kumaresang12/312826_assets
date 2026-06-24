import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    DepartmentCreate, DepartmentUpdate,
    StaffCreate, StaffUpdate,
    PatientCreate, PatientUpdate,
    ClinicalNoteCreate, ClinicalNoteUpdate,
    TaskCreate, TaskUpdate,
    MedicationCreate, MedicationUpdate,
    MedicationAdministrationCreate, MedicationAdministrationUpdate
)

# Collection names
DEPARTMENTS = "departments"
STAFF = "staff"
PATIENTS = "patients"
CLINICAL_NOTES = "clinical_notes"
TASKS = "tasks"
MEDICATIONS = "medications"
MEDICATION_ADMINISTRATIONS = "medication_administrations"

# Counters for sequential IDs
_counters: dict[str, int] = {
    "patient_mrn": 0,
    "staff_employee_id": 0,
}


def _next_mrn(store: dict[str, Any]) -> str:
    _counters["patient_mrn"] = len(store[PATIENTS]) + 1
    return f"PAT-{_counters['patient_mrn']:06d}"


def _next_employee_id(store: dict[str, Any]) -> str:
    _counters["staff_employee_id"] = len(store[STAFF]) + 1
    return f"EMP-{_counters['staff_employee_id']:06d}"


# ========== DEPARTMENT FUNCTIONS ==========
def create_department(store: dict[str, Any], data: DepartmentCreate) -> Optional[dict]:
    # Check uniqueness
    for dept in store[DEPARTMENTS].values():
        if dept["name"].lower() == data.name.lower() or dept["code"].lower() == data.code.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DEPARTMENTS][record_id] = record
    return _enrich_department(store, record)


def get_departments(store: dict[str, Any], search: str = None, is_active: bool = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DEPARTMENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_department(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    record = store[DEPARTMENTS].get(department_id)
    if not record:
        return None
    return _enrich_department(store, record)


def update_department(store: dict[str, Any], department_id: str, data: DepartmentUpdate) -> Optional[Any]:
    record = store[DEPARTMENTS].get(department_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check uniqueness for name/code changes
    if "name" in update_data or "code" in update_data:
        for dept in store[DEPARTMENTS].values():
            if dept["id"] == department_id:
                continue
            if "name" in update_data and dept["name"].lower() == update_data["name"].lower():
                return "duplicate"
            if "code" in update_data and dept["code"].lower() == update_data["code"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_department(store, record)


def delete_department(store: dict[str, Any], department_id: str) -> str:
    if department_id not in store[DEPARTMENTS]:
        return "not_found"
    
    # Check for assigned patients or staff
    for patient in store[PATIENTS].values():
        if patient.get("department_id") == department_id:
            return "has_references"
    for staff in store[STAFF].values():
        if staff.get("department_id") == department_id:
            return "has_references"
    
    del store[DEPARTMENTS][department_id]
    return "deleted"


def _enrich_department(store: dict[str, Any], dept: dict) -> dict:
    patient_count = sum(1 for p in store[PATIENTS].values() if p.get("department_id") == dept["id"])
    staff_count = sum(1 for s in store[STAFF].values() if s.get("department_id") == dept["id"])
    return {**dept, "patient_count": patient_count, "staff_count": staff_count}


# ========== STAFF FUNCTIONS ==========
def create_staff(store: dict[str, Any], data: StaffCreate) -> Any:
    # Validate department
    if data.department_id not in store[DEPARTMENTS]:
        return "department_not_found"
    
    # Check email uniqueness
    for staff in store[STAFF].values():
        if staff["email"].lower() == data.email.lower():
            return "email_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_employee_id(store),
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[STAFF][record_id] = record
    return _enrich_staff(store, record)


def get_staff_list(store: dict[str, Any], search: str = None, role: str = None,
                   department_id: str = None, is_active: bool = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STAFF].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_staff(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_staff_member(store: dict[str, Any], staff_id: str) -> Optional[dict]:
    record = store[STAFF].get(staff_id)
    if not record:
        return None
    return _enrich_staff(store, record)


def update_staff(store: dict[str, Any], staff_id: str, data: StaffUpdate) -> Any:
    record = store[STAFF].get(staff_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness
    if "email" in update_data:
        for staff in store[STAFF].values():
            if staff["id"] != staff_id and staff["email"].lower() == update_data["email"].lower():
                return "email_exists"
    
    # Validate department if changed
    if "department_id" in update_data and update_data["department_id"] not in store[DEPARTMENTS]:
        return "department_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_staff(store, record)


def delete_staff(store: dict[str, Any], staff_id: str) -> str:
    if staff_id not in store[STAFF]:
        return "not_found"
    
    # Check for assigned tasks
    for task in store[TASKS].values():
        if task.get("assigned_to_id") == staff_id or task.get("created_by_id") == staff_id:
            return "has_references"
    
    # Check for assigned patients
    for patient in store[PATIENTS].values():
        if patient.get("assigned_doctor_id") == staff_id:
            return "has_references"
    
    del store[STAFF][staff_id]
    return "deleted"


def _enrich_staff(store: dict[str, Any], staff: dict) -> dict:
    dept = store[DEPARTMENTS].get(staff.get("department_id"), {})
    return {**staff, "department_name": dept.get("name", "")}


def _get_staff_name(store: dict[str, Any], staff_id: str) -> str:
    staff = store[STAFF].get(staff_id)
    if staff:
        return f"{staff.get('first_name', '')} {staff.get('last_name', '')}".strip()
    return ""


# ========== PATIENT FUNCTIONS ==========
def create_patient(store: dict[str, Any], data: PatientCreate) -> Any:
    # Validate department
    if data.department_id not in store[DEPARTMENTS]:
        return "department_not_found"
    
    # Validate assigned doctor if provided
    if data.assigned_doctor_id:
        doctor = store[STAFF].get(data.assigned_doctor_id)
        if not doctor:
            return "doctor_not_found"
        if doctor.get("role") != "doctor":
            return "doctor_invalid_role"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "status": "admitted",
        "admission_date": data.admission_date or now,
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS][record_id] = record
    return _enrich_patient(store, record)


def get_patients(store: dict[str, Any], search: str = None, status: str = None,
                 department_id: str = None, assigned_doctor_id: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("mrn", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    
    if assigned_doctor_id:
        items = [i for i in items if i.get("assigned_doctor_id") == assigned_doctor_id]
    
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('last_name', '')} {i.get('first_name', '')}".lower(), reverse=reverse)
    elif sort_by == "admission_date":
        items.sort(key=lambda i: i.get("admission_date") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_patient(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    return _enrich_patient(store, record)


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Any:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate department if changed
    if "department_id" in update_data and update_data["department_id"] not in store[DEPARTMENTS]:
        return "department_not_found"
    
    # Validate assigned doctor if changed
    if "assigned_doctor_id" in update_data and update_data["assigned_doctor_id"]:
        doctor = store[STAFF].get(update_data["assigned_doctor_id"])
        if not doctor:
            return "doctor_not_found"
        if doctor.get("role") != "doctor":
            return "doctor_invalid_role"
    
    for field, value in update_data.items():
        if field != "mrn":  # MRN is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_patient(store, record)


def delete_patient(store: dict[str, Any], patient_id: str) -> bool:
    if patient_id not in store[PATIENTS]:
        return False
    
    # Cascade delete clinical notes
    notes_to_delete = [nid for nid, n in store[CLINICAL_NOTES].items() if n.get("patient_id") == patient_id]
    for nid in notes_to_delete:
        del store[CLINICAL_NOTES][nid]
    
    # Cascade delete tasks
    tasks_to_delete = [tid for tid, t in store[TASKS].items() if t.get("patient_id") == patient_id]
    for tid in tasks_to_delete:
        del store[TASKS][tid]
    
    # Cascade delete medications and their administrations
    meds_to_delete = [mid for mid, m in store[MEDICATIONS].items() if m.get("patient_id") == patient_id]
    for mid in meds_to_delete:
        admins_to_delete = [aid for aid, a in store[MEDICATION_ADMINISTRATIONS].items() if a.get("medication_id") == mid]
        for aid in admins_to_delete:
            del store[MEDICATION_ADMINISTRATIONS][aid]
        del store[MEDICATIONS][mid]
    
    del store[PATIENTS][patient_id]
    return True


def _enrich_patient(store: dict[str, Any], patient: dict) -> dict:
    dept = store[DEPARTMENTS].get(patient.get("department_id"), {})
    doctor_name = None
    if patient.get("assigned_doctor_id"):
        doctor_name = _get_staff_name(store, patient["assigned_doctor_id"])
    return {
        **patient,
        "department_name": dept.get("name", ""),
        "assigned_doctor_name": doctor_name
    }


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip()
    return ""


# ========== CLINICAL NOTE FUNCTIONS ==========
def create_clinical_note(store: dict[str, Any], data: ClinicalNoteCreate) -> Any:
    # Validate patient
    if data.patient_id not in store[PATIENTS]:
        return "patient_not_found"
    
    # Use first available staff as author (hardcoded for now)
    author_id = None
    for staff_id, staff in store[STAFF].items():
        if staff.get("role") in ["doctor", "nurse"]:
            author_id = staff_id
            break
    
    if not author_id and store[STAFF]:
        author_id = list(store[STAFF].keys())[0]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "author_id": author_id,
        "signed_at": now if data.is_signed else None,
        "created_at": now,
        "updated_at": now,
    }
    store[CLINICAL_NOTES][record_id] = record
    return _enrich_clinical_note(store, record)


def get_clinical_notes(store: dict[str, Any], patient_id: str = None, author_id: str = None,
                       note_type: str = None, search: str = None, sort_by: str = "created_at",
                       order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLINICAL_NOTES].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if author_id:
        items = [i for i in items if i.get("author_id") == author_id]
    
    if note_type:
        items = [i for i in items if i.get("note_type") == note_type]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("content", "").lower()]
    
    reverse = (order == "desc")
    if sort_by == "note_type":
        items.sort(key=lambda i: i.get("note_type", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_clinical_note(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_clinical_note(store: dict[str, Any], note_id: str) -> Optional[dict]:
    record = store[CLINICAL_NOTES].get(note_id)
    if not record:
        return None
    return _enrich_clinical_note(store, record)


def update_clinical_note(store: dict[str, Any], note_id: str, data: ClinicalNoteUpdate) -> Optional[dict]:
    record = store[CLINICAL_NOTES].get(note_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set signed_at when signing
    if "is_signed" in update_data and update_data["is_signed"] and not record.get("signed_at"):
        record["signed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_clinical_note(store, record)


def delete_clinical_note(store: dict[str, Any], note_id: str) -> bool:
    if note_id not in store[CLINICAL_NOTES]:
        return False
    del store[CLINICAL_NOTES][note_id]
    return True


def _enrich_clinical_note(store: dict[str, Any], note: dict) -> dict:
    patient_name = _get_patient_name(store, note.get("patient_id", ""))
    author_name = _get_staff_name(store, note.get("author_id", ""))
    return {**note, "patient_name": patient_name, "author_name": author_name}


# ========== TASK FUNCTIONS ==========
def create_task(store: dict[str, Any], data: TaskCreate) -> Any:
    # Validate patient
    if data.patient_id not in store[PATIENTS]:
        return "patient_not_found"
    
    # Validate assigned to
    if data.assigned_to_id not in store[STAFF]:
        return "assigned_to_not_found"
    
    # Use first available staff as creator
    created_by_id = None
    for staff_id in store[STAFF].keys():
        created_by_id = staff_id
        break
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_by_id": created_by_id,
        "status": "assigned",
        "completed_at": None,
        "completion_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS][record_id] = record
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], patient_id: str = None, assigned_to_id: str = None,
              created_by_id: str = None, status: str = None, priority: str = None,
              search: str = None, sort_by: str = "due_date", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TASKS].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    
    if created_by_id:
        items = [i for i in items if i.get("created_by_id") == created_by_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or
                 search_lower in (i.get("description") or "").lower()]
    
    reverse = (order == "desc")
    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    
    if sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority", "low"), 3), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or datetime.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Any:
    record = store[TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assigned_to if changed
    if "assigned_to_id" in update_data and update_data["assigned_to_id"] not in store[STAFF]:
        return "assigned_to_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set completed_at when completing
    if "status" in update_data and update_data["status"] == "completed" and not record.get("completed_at"):
        record["completed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    record = store[TASKS].get(task_id)
    if not record:
        return None
    
    record["status"] = status
    if status == "completed" and not record.get("completed_at"):
        record["completed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS]:
        return False
    del store[TASKS][task_id]
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    patient_name = _get_patient_name(store, task.get("patient_id", ""))
    created_by_name = _get_staff_name(store, task.get("created_by_id", ""))
    assigned_to_name = _get_staff_name(store, task.get("assigned_to_id", ""))
    
    is_overdue = False
    if task.get("due_date") and task.get("status") not in ["completed", "verified"]:
        due_date = task["due_date"]
        if isinstance(due_date, datetime):
            is_overdue = due_date < datetime.utcnow()
    
    return {
        **task,
        "patient_name": patient_name,
        "created_by_name": created_by_name,
        "assigned_to_name": assigned_to_name,
        "is_overdue": is_overdue
    }


# ========== MEDICATION FUNCTIONS ==========
def create_medication(store: dict[str, Any], data: MedicationCreate) -> Any:
    # Validate patient
    if data.patient_id not in store[PATIENTS]:
        return "patient_not_found"
    
    # Use first doctor as prescriber
    prescribed_by_id = None
    for staff_id, staff in store[STAFF].items():
        if staff.get("role") == "doctor":
            prescribed_by_id = staff_id
            break
    
    if not prescribed_by_id and store[STAFF]:
        prescribed_by_id = list(store[STAFF].keys())[0]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "prescribed_by_id": prescribed_by_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICATIONS][record_id] = record
    return _enrich_medication(store, record)


def get_medications(store: dict[str, Any], patient_id: str = None, status: str = None,
                    search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MEDICATIONS].values())
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("medication_name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_medication(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_medication(store: dict[str, Any], medication_id: str) -> Optional[dict]:
    record = store[MEDICATIONS].get(medication_id)
    if not record:
        return None
    return _enrich_medication(store, record)


def update_medication(store: dict[str, Any], medication_id: str, data: MedicationUpdate) -> Optional[dict]:
    record = store[MEDICATIONS].get(medication_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-complete if end_date has passed
    if record.get("end_date") and isinstance(record["end_date"], datetime):
        if record["end_date"] < datetime.utcnow() and record.get("status") == "active":
            record["status"] = "completed"
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_medication(store, record)


def delete_medication(store: dict[str, Any], medication_id: str) -> bool:
    if medication_id not in store[MEDICATIONS]:
        return False
    
    # Cascade delete administrations
    admins_to_delete = [aid for aid, a in store[MEDICATION_ADMINISTRATIONS].items()
                        if a.get("medication_id") == medication_id]
    for aid in admins_to_delete:
        del store[MEDICATION_ADMINISTRATIONS][aid]
    
    del store[MEDICATIONS][medication_id]
    return True


def _enrich_medication(store: dict[str, Any], medication: dict) -> dict:
    patient_name = _get_patient_name(store, medication.get("patient_id", ""))
    prescribed_by_name = _get_staff_name(store, medication.get("prescribed_by_id", ""))
    return {**medication, "patient_name": patient_name, "prescribed_by_name": prescribed_by_name}


# ========== MEDICATION ADMINISTRATION FUNCTIONS ==========
def create_medication_administration(store: dict[str, Any], data: MedicationAdministrationCreate) -> Any:
    # Validate medication
    medication = store[MEDICATIONS].get(data.medication_id)
    if not medication:
        return "medication_not_found"
    
    if medication.get("status") != "active":
        return "medication_not_active"
    
    # Set administered_by if administered
    administered_by_id = None
    if data.status == "administered":
        for staff_id, staff in store[STAFF].items():
            if staff.get("role") == "nurse":
                administered_by_id = staff_id
                break
        if not administered_by_id and store[STAFF]:
            administered_by_id = list(store[STAFF].keys())[0]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "administered_by_id": administered_by_id,
        "administered_time": data.administered_time or (now if data.status == "administered" else None),
        "created_at": now,
        "updated_at": now,
    }
    store[MEDICATION_ADMINISTRATIONS][record_id] = record
    return _enrich_medication_administration(store, record)


def get_medication_administrations(store: dict[str, Any], medication_id: str = None,
                                   patient_id: str = None, administered_by_id: str = None,
                                   status: str = None, scheduled_from: datetime = None,
                                   scheduled_to: datetime = None, page: int = 1,
                                   page_size: int = 20) -> dict:
    items = list(store[MEDICATION_ADMINISTRATIONS].values())
    
    if medication_id:
        items = [i for i in items if i.get("medication_id") == medication_id]
    
    if patient_id:
        # Filter by patient through medication
        patient_med_ids = {m["id"] for m in store[MEDICATIONS].values() if m.get("patient_id") == patient_id}
        items = [i for i in items if i.get("medication_id") in patient_med_ids]
    
    if administered_by_id:
        items = [i for i in items if i.get("administered_by_id") == administered_by_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if scheduled_from:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"] >= scheduled_from]
    
    if scheduled_to:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"] <= scheduled_to]
    
    items.sort(key=lambda i: i.get("scheduled_time") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_medication_administration(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_medication_administration(store: dict[str, Any], administration_id: str) -> Optional[dict]:
    record = store[MEDICATION_ADMINISTRATIONS].get(administration_id)
    if not record:
        return None
    return _enrich_medication_administration(store, record)


def update_medication_administration(store: dict[str, Any], administration_id: str,
                                     data: MedicationAdministrationUpdate) -> Optional[dict]:
    record = store[MEDICATION_ADMINISTRATIONS].get(administration_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set administered_by and time when status changes to administered
    if "status" in update_data and update_data["status"] == "administered":
        if not record.get("administered_time"):
            record["administered_time"] = datetime.utcnow()
        if not record.get("administered_by_id"):
            for staff_id, staff in store[STAFF].items():
                if staff.get("role") == "nurse":
                    record["administered_by_id"] = staff_id
                    break
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_medication_administration(store, record)


def _enrich_medication_administration(store: dict[str, Any], admin: dict) -> dict:
    medication = store[MEDICATIONS].get(admin.get("medication_id"), {})
    patient_id = medication.get("patient_id", "")
    patient_name = _get_patient_name(store, patient_id)
    medication_name = medication.get("medication_name", "")
    administered_by_name = None
    if admin.get("administered_by_id"):
        administered_by_name = _get_staff_name(store, admin["administered_by_id"])
    
    return {
        **admin,
        "medication_name": medication_name,
        "patient_id": patient_id,
        "patient_name": patient_name,
        "administered_by_name": administered_by_name
    }


# ========== DASHBOARD FUNCTIONS ==========
def get_dashboard_summary(store: dict[str, Any], department_id: str = None) -> dict:
    patients = list(store[PATIENTS].values())
    staff = list(store[STAFF].values())
    tasks = list(store[TASKS].values())
    medications = list(store[MEDICATIONS].values())
    administrations = list(store[MEDICATION_ADMINISTRATIONS].values())
    
    if department_id:
        patients = [p for p in patients if p.get("department_id") == department_id]
        staff = [s for s in staff if s.get("department_id") == department_id]
        patient_ids = {p["id"] for p in patients}
        tasks = [t for t in tasks if t.get("patient_id") in patient_ids]
        medications = [m for m in medications if m.get("patient_id") in patient_ids]
    
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)
    week_ago = now - timedelta(days=7)
    
    total_patients = len(patients)
    admitted_patients = sum(1 for p in patients if p.get("status") == "admitted")
    total_staff = len(staff)
    active_doctors = sum(1 for s in staff if s.get("role") == "doctor" and s.get("is_active", True))
    active_nurses = sum(1 for s in staff if s.get("role") == "nurse" and s.get("is_active", True))
    
    pending_tasks = sum(1 for t in tasks if t.get("status") in ["assigned", "in_progress"])
    overdue_tasks = sum(1 for t in tasks if t.get("due_date") and
                        isinstance(t["due_date"], datetime) and
                        t["due_date"] < now and
                        t.get("status") not in ["completed", "verified"])
    
    # Medications due today - count active medications that have administrations scheduled today
    medication_ids = {m["id"] for m in medications if m.get("status") == "active"}
    medications_due_today = sum(1 for a in administrations
                                 if a.get("medication_id") in medication_ids and
                                 a.get("scheduled_time") and
                                 isinstance(a["scheduled_time"], datetime) and
                                 today_start <= a["scheduled_time"] < today_end)
    
    recent_admissions = sum(1 for p in patients
                            if p.get("admission_date") and
                            isinstance(p["admission_date"], datetime) and
                            p["admission_date"] >= week_ago and
                            p.get("status") == "admitted")
    
    recent_discharges = sum(1 for p in patients
                            if p.get("status") == "discharged" and
                            p.get("updated_at") and
                            isinstance(p["updated_at"], datetime) and
                            p["updated_at"] >= week_ago)
    
    return {
        "total_patients": total_patients,
        "admitted_patients": admitted_patients,
        "total_staff": total_staff,
        "active_doctors": active_doctors,
        "active_nurses": active_nurses,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "medications_due_today": medications_due_today,
        "recent_admissions": recent_admissions,
        "recent_discharges": recent_discharges
    }


# ========== SEED DATA ==========
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[DEPARTMENTS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create departments
    dept1_id = str(uuid.uuid4())
    dept2_id = str(uuid.uuid4())
    dept3_id = str(uuid.uuid4())
    
    store[DEPARTMENTS][dept1_id] = {
        "id": dept1_id, "name": "Emergency Department", "code": "ED",
        "description": "Emergency and trauma care", "floor": "1", "phone_extension": "1001",
        "is_active": True, "created_at": now, "updated_at": now
    }
    store[DEPARTMENTS][dept2_id] = {
        "id": dept2_id, "name": "Internal Medicine", "code": "IM",
        "description": "General medical care", "floor": "3", "phone_extension": "3001",
        "is_active": True, "created_at": now, "updated_at": now
    }
    store[DEPARTMENTS][dept3_id] = {
        "id": dept3_id, "name": "Cardiology", "code": "CARD",
        "description": "Heart and cardiovascular care", "floor": "4", "phone_extension": "4001",
        "is_active": True, "created_at": now, "updated_at": now
    }
    
    # Create staff
    staff1_id = str(uuid.uuid4())
    staff2_id = str(uuid.uuid4())
    staff3_id = str(uuid.uuid4())
    staff4_id = str(uuid.uuid4())
    
    store[STAFF][staff1_id] = {
        "id": staff1_id, "employee_id": "EMP-000001", "first_name": "Sarah", "last_name": "Johnson",
        "email": "sarah.johnson@hospital.com", "phone": "555-0101", "role": "doctor",
        "department_id": dept1_id, "specialty": "Emergency Medicine", "license_number": "MD12345",
        "is_active": True, "created_at": now, "updated_at": now
    }
    store[STAFF][staff2_id] = {
        "id": staff2_id, "employee_id": "EMP-000002", "first_name": "Michael", "last_name": "Chen",
        "email": "michael.chen@hospital.com", "phone": "555-0102", "role": "doctor",
        "department_id": dept2_id, "specialty": "Internal Medicine", "license_number": "MD12346",
        "is_active": True, "created_at": now, "updated_at": now
    }
    store[STAFF][staff3_id] = {
        "id": staff3_id, "employee_id": "EMP-000003", "first_name": "Emily", "last_name": "Williams",
        "email": "emily.williams@hospital.com", "phone": "555-0103", "role": "nurse",
        "department_id": dept1_id, "specialty": None, "license_number": "RN54321",
        "is_active": True, "created_at": now, "updated_at": now
    }
    store[STAFF][staff4_id] = {
        "id": staff4_id, "employee_id": "EMP-000004", "first_name": "James", "last_name": "Brown",
        "email": "james.brown@hospital.com", "phone": "555-0104", "role": "nurse",
        "department_id": dept2_id, "specialty": None, "license_number": "RN54322",
        "is_active": True, "created_at": now, "updated_at": now
    }
    
    # Create patients
    patient1_id = str(uuid.uuid4())
    patient2_id = str(uuid.uuid4())
    patient3_id = str(uuid.uuid4())
    
    from datetime import date
    
    store[PATIENTS][patient1_id] = {
        "id": patient1_id, "mrn": "PAT-000001", "first_name": "John", "last_name": "Smith",
        "date_of_birth": date(1965, 3, 15), "gender": "male", "department_id": dept1_id,
        "assigned_doctor_id": staff1_id, "room_number": "101", "bed_number": "A",
        "status": "admitted", "admission_date": now - timedelta(days=2),
        "diagnosis": "Chest pain - rule out MI", "allergies": "Penicillin",
        "emergency_contact_name": "Jane Smith", "emergency_contact_phone": "555-0201",
        "created_at": now - timedelta(days=2), "updated_at": now
    }
    store[PATIENTS][patient2_id] = {
        "id": patient2_id, "mrn": "PAT-000002", "first_name": "Maria", "last_name": "Garcia",
        "date_of_birth": date(1978, 7, 22), "gender": "female", "department_id": dept2_id,
        "assigned_doctor_id": staff2_id, "room_number": "305", "bed_number": "B",
        "status": "admitted", "admission_date": now - timedelta(days=1),
        "diagnosis": "Pneumonia", "allergies": None,
        "emergency_contact_name": "Carlos Garcia", "emergency_contact_phone": "555-0202",
        "created_at": now - timedelta(days=1), "updated_at": now
    }
    store[PATIENTS][patient3_id] = {
        "id": patient3_id, "mrn": "PAT-000003", "first_name": "Robert", "last_name": "Taylor",
        "date_of_birth": date(1952, 11, 8), "gender": "male", "department_id": dept3_id,
        "assigned_doctor_id": staff2_id, "room_number": "402", "bed_number": "A",
        "status": "admitted", "admission_date": now - timedelta(hours=6),
        "diagnosis": "Atrial fibrillation", "allergies": "Aspirin, Sulfa drugs",
        "emergency_contact_name": "Susan Taylor", "emergency_contact_phone": "555-0203",
        "created_at": now - timedelta(hours=6), "updated_at": now
    }
    
    # Create clinical notes
    note1_id = str(uuid.uuid4())
    note2_id = str(uuid.uuid4())
    
    store[CLINICAL_NOTES][note1_id] = {
        "id": note1_id, "patient_id": patient1_id, "author_id": staff1_id,
        "note_type": "admission", "content": "58-year-old male presenting with chest pain for 3 hours. ECG shows ST depression in leads V4-V6. Troponin pending. Started on aspirin, heparin drip, and nitro.",
        "is_signed": True, "signed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=2), "updated_at": now - timedelta(days=2)
    }
    store[CLINICAL_NOTES][note2_id] = {
        "id": note2_id, "patient_id": patient2_id, "author_id": staff2_id,
        "note_type": "admission", "content": "45-year-old female with productive cough, fever, and shortness of breath for 5 days. CXR shows right lower lobe infiltrate. Started on IV antibiotics.",
        "is_signed": True, "signed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1), "updated_at": now - timedelta(days=1)
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    
    store[TASKS][task1_id] = {
        "id": task1_id, "patient_id": patient1_id, "created_by_id": staff1_id,
        "assigned_to_id": staff3_id, "title": "Repeat troponin in 6 hours",
        "description": "Draw troponin level at 1800", "priority": "high", "status": "assigned",
        "due_date": now + timedelta(hours=2), "completed_at": None, "completion_notes": None,
        "created_at": now - timedelta(hours=4), "updated_at": now - timedelta(hours=4)
    }
    store[TASKS][task2_id] = {
        "id": task2_id, "patient_id": patient2_id, "created_by_id": staff2_id,
        "assigned_to_id": staff4_id, "title": "Respiratory assessment",
        "description": "Assess respiratory status and oxygen requirements", "priority": "medium",
        "status": "in_progress", "due_date": now + timedelta(hours=1),
        "completed_at": None, "completion_notes": None,
        "created_at": now - timedelta(hours=2), "updated_at": now - timedelta(hours=1)
    }
    store[TASKS][task3_id] = {
        "id": task3_id, "patient_id": patient3_id, "created_by_id": staff2_id,
        "assigned_to_id": staff3_id, "title": "Continuous cardiac monitoring",
        "description": "Ensure telemetry is properly connected and monitored", "priority": "urgent",
        "status": "assigned", "due_date": now + timedelta(minutes=30),
        "completed_at": None, "completion_notes": None,
        "created_at": now - timedelta(hours=5), "updated_at": now - timedelta(hours=5)
    }
    
    # Create medications
    med1_id = str(uuid.uuid4())
    med2_id = str(uuid.uuid4())
    med3_id = str(uuid.uuid4())
    
    store[MEDICATIONS][med1_id] = {
        "id": med1_id, "patient_id": patient1_id, "prescribed_by_id": staff1_id,
        "medication_name": "Heparin", "dosage": "18 units/kg/hr", "route": "iv",
        "frequency": "Continuous infusion", "start_date": now - timedelta(days=2),
        "end_date": None, "status": "active", "instructions": "Titrate per protocol",
        "is_high_risk": True, "created_at": now - timedelta(days=2), "updated_at": now
    }
    store[MEDICATIONS][med2_id] = {
        "id": med2_id, "patient_id": patient2_id, "prescribed_by_id": staff2_id,
        "medication_name": "Ceftriaxone", "dosage": "1g", "route": "iv",
        "frequency": "Every 24 hours", "start_date": now - timedelta(days=1),
        "end_date": now + timedelta(days=6), "status": "active",
        "instructions": "Infuse over 30 minutes", "is_high_risk": False,
        "created_at": now - timedelta(days=1), "updated_at": now
    }
    store[MEDICATIONS][med3_id] = {
        "id": med3_id, "patient_id": patient3_id, "prescribed_by_id": staff2_id,
        "medication_name": "Metoprolol", "dosage": "25mg", "route": "oral",
        "frequency": "Twice daily", "start_date": now - timedelta(hours=6),
        "end_date": None, "status": "active", "instructions": "Take with food",
        "is_high_risk": False, "created_at": now - timedelta(hours=6), "updated_at": now
    }
    
    # Create medication administrations
    admin1_id = str(uuid.uuid4())
    admin2_id = str(uuid.uuid4())
    
    store[MEDICATION_ADMINISTRATIONS][admin1_id] = {
        "id": admin1_id, "medication_id": med2_id, "administered_by_id": staff4_id,
        "scheduled_time": now - timedelta(hours=12),
        "administered_time": now - timedelta(hours=12),
        "status": "administered", "notes": "Patient tolerated well",
        "created_at": now - timedelta(hours=12), "updated_at": now - timedelta(hours=12)
    }
    store[MEDICATION_ADMINISTRATIONS][admin2_id] = {
        "id": admin2_id, "medication_id": med3_id, "administered_by_id": None,
        "scheduled_time": now + timedelta(hours=2), "administered_time": None,
        "status": "held", "notes": "Pending - patient NPO for procedure",
        "created_at": now - timedelta(hours=1), "updated_at": now - timedelta(hours=1)
    }
    
    # Update counters based on seeded data
    _counters["patient_mrn"] = 3
    _counters["staff_employee_id"] = 4