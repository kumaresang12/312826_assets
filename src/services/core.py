import uuid
import base64
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate, EmergencyContactCreate, EmergencyContactUpdate,
    AddressCreate, AddressUpdate, ImportJobCreate, DuplicateCheckRequest
)
from src.database import get_store

STUDENTS = "students"
EMERGENCY_CONTACTS = "emergency_contacts"
ADDRESSES = "addresses"
AUDIT_LOGS = "audit_logs"
IMPORT_JOBS = "import_jobs"

_student_counter = 0


def _next_student_id(store: dict[str, Any]) -> str:
    global _student_counter
    _student_counter = max(_student_counter, len(store[STUDENTS]))
    _student_counter += 1
    return f"STU-{_student_counter:06d}"


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str,
                      action: str, performed_by: str = "system",
                      old_values: Optional[dict] = None, new_values: Optional[dict] = None,
                      ip_address: Optional[str] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "performed_by": performed_by,
        "ip_address": ip_address,
        "old_values": old_values,
        "new_values": new_values,
        "created_at": now,
    }
    store[AUDIT_LOGS][record_id] = record
    return record


def _mask_ssn(ssn_encrypted: Optional[str]) -> Optional[str]:
    if not ssn_encrypted:
        return None
    if len(ssn_encrypted) >= 4:
        return f"XXX-XX-{ssn_encrypted[-4:]}"
    return "XXX-XX-****"


def _serialize_dates(data: dict) -> dict:
    result = {}
    for k, v in data.items():
        if isinstance(v, (date, datetime)):
            result[k] = v.isoformat() if isinstance(v, datetime) else v.isoformat()
        elif isinstance(v, dict):
            result[k] = _serialize_dates(v)
        else:
            result[k] = v
    return result


# Student operations
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    record_id = str(uuid.uuid4())
    student_id = _next_student_id(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    
    _create_audit_log(store, "student", record_id, "create",
                      new_values=_serialize_dates({k: v for k, v in record.items() 
                                                   if k not in ["ssn_encrypted", "medical_notes_encrypted"]}))
    return record


def get_students(store: dict[str, Any], search: str = None, gender: str = None,
                 ethnicity: str = None, grade_level: str = None, status: str = None,
                 primary_language: str = None, sort_by: str = "last_name",
                 order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("student_id", "").lower() or
            (i.get("ssn_encrypted") and search_lower in i.get("ssn_encrypted", "")[-4:])
        )]
    
    if gender:
        items = [i for i in items if i.get("gender") == gender]
    if ethnicity:
        items = [i for i in items if i.get("ethnicity") == ethnicity]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if status:
        items = [i for i in items if i.get("status") == status]
    if primary_language:
        items = [i for i in items if primary_language.lower() in (i.get("primary_language") or "").lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    _create_audit_log(store, "student", student_id, "read")
    
    contacts = [c for c in store[EMERGENCY_CONTACTS].values() if c.get("student_id") == student_id]
    contacts.sort(key=lambda x: x.get("priority", 999))
    
    addresses = [a for a in store[ADDRESSES].values() if a.get("student_id") == student_id]
    addresses.sort(key=lambda x: (not x.get("is_current", False), x.get("effective_date") or date.min), reverse=True)
    
    result = {**record}
    result["ssn_masked"] = _mask_ssn(record.get("ssn_encrypted"))
    result["emergency_contacts"] = contacts
    result["addresses"] = addresses
    
    return result


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    old_values = _serialize_dates({k: v for k, v in record.items() 
                                   if k not in ["ssn_encrypted", "medical_notes_encrypted"]})
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    new_values = _serialize_dates({k: v for k, v in record.items() 
                                   if k not in ["ssn_encrypted", "medical_notes_encrypted"]})
    
    _create_audit_log(store, "student", student_id, "update",
                      old_values=old_values, new_values=new_values)
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS]:
        return False
    
    contacts_to_delete = [c["id"] for c in store[EMERGENCY_CONTACTS].values() 
                          if c.get("student_id") == student_id]
    for contact_id in contacts_to_delete:
        del store[EMERGENCY_CONTACTS][contact_id]
    
    addresses_to_delete = [a["id"] for a in store[ADDRESSES].values() 
                           if a.get("student_id") == student_id]
    for address_id in addresses_to_delete:
        del store[ADDRESSES][address_id]
    
    _create_audit_log(store, "student", student_id, "delete")
    del store[STUDENTS][student_id]
    return True


def export_students(store: dict[str, Any], status: str = None, grade_level: str = None) -> str:
    items = list(store[STUDENTS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    output = io.StringIO()
    fieldnames = ["student_id", "first_name", "middle_name", "last_name", "suffix",
                  "preferred_name", "date_of_birth", "gender", "ethnicity",
                  "primary_language", "secondary_language", "grade_level",
                  "enrollment_date", "status", "special_accommodations"]
    
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    
    for item in items:
        row = {k: item.get(k, "") for k in fieldnames}
        if row.get("date_of_birth"):
            row["date_of_birth"] = row["date_of_birth"].isoformat() if isinstance(row["date_of_birth"], date) else row["date_of_birth"]
        if row.get("enrollment_date"):
            row["enrollment_date"] = row["enrollment_date"].isoformat() if isinstance(row["enrollment_date"], date) else row["enrollment_date"]
        writer.writerow(row)
    
    _create_audit_log(store, "student", "", "export", 
                      new_values={"count": len(items), "filters": {"status": status, "grade_level": grade_level}})
    
    return output.getvalue()


def check_duplicate_student(store: dict[str, Any], data: DuplicateCheckRequest) -> dict:
    items = list(store[STUDENTS].values())
    potential_duplicates = []
    
    for item in items:
        name_dob_match = (
            item.get("first_name", "").lower() == data.first_name.lower() and
            item.get("last_name", "").lower() == data.last_name.lower() and
            item.get("date_of_birth") == data.date_of_birth
        )
        
        ssn_match = False
        if data.ssn_last_four and item.get("ssn_encrypted"):
            ssn_match = item.get("ssn_encrypted", "")[-4:] == data.ssn_last_four
        
        if name_dob_match or ssn_match:
            potential_duplicates.append(item)
    
    return {
        "has_potential_duplicates": len(potential_duplicates) > 0,
        "potential_duplicates": potential_duplicates
    }


# Emergency Contact operations
def create_emergency_contact(store: dict[str, Any], student_id: str, data: EmergencyContactCreate) -> Optional[dict]:
    if student_id not in store[STUDENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[EMERGENCY_CONTACTS][record_id] = record
    
    _create_audit_log(store, "emergency_contact", record_id, "create",
                      new_values=_serialize_dates(record))
    return record


def list_student_emergency_contacts(store: dict[str, Any], student_id: str) -> Optional[list]:
    if student_id not in store[STUDENTS]:
        return None
    
    contacts = [c for c in store[EMERGENCY_CONTACTS].values() if c.get("student_id") == student_id]
    contacts.sort(key=lambda x: x.get("priority", 999))
    return contacts


def update_emergency_contact(store: dict[str, Any], contact_id: str, data: EmergencyContactUpdate) -> Optional[dict]:
    record = store[EMERGENCY_CONTACTS].get(contact_id)
    if not record:
        return None
    
    old_values = _serialize_dates(dict(record))
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "emergency_contact", contact_id, "update",
                      old_values=old_values, new_values=_serialize_dates(dict(record)))
    return record


def delete_emergency_contact(store: dict[str, Any], contact_id: str) -> bool:
    if contact_id not in store[EMERGENCY_CONTACTS]:
        return False
    
    _create_audit_log(store, "emergency_contact", contact_id, "delete")
    del store[EMERGENCY_CONTACTS][contact_id]
    return True


# Address operations
def create_address(store: dict[str, Any], student_id: str, data: AddressCreate) -> Optional[dict]:
    if student_id not in store[STUDENTS]:
        return None
    
    if data.is_current:
        for addr in store[ADDRESSES].values():
            if addr.get("student_id") == student_id and addr.get("address_type") == data.address_type:
                addr["is_current"] = False
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[ADDRESSES][record_id] = record
    
    _create_audit_log(store, "address", record_id, "create",
                      new_values=_serialize_dates(record))
    return record


def list_student_addresses(store: dict[str, Any], student_id: str) -> Optional[list]:
    if student_id not in store[STUDENTS]:
        return None
    
    addresses = [a for a in store[ADDRESSES].values() if a.get("student_id") == student_id]
    addresses.sort(key=lambda x: (not x.get("is_current", False), x.get("effective_date") or date.min), reverse=True)
    return addresses


def update_address(store: dict[str, Any], address_id: str, data: AddressUpdate) -> Optional[dict]:
    record = store[ADDRESSES].get(address_id)
    if not record:
        return None
    
    old_values = _serialize_dates(dict(record))
    
    update_data = data.model_dump(exclude_unset=True)
    
    if update_data.get("is_current") is True:
        student_id = record.get("student_id")
        address_type = update_data.get("address_type", record.get("address_type"))
        for addr in store[ADDRESSES].values():
            if (addr["id"] != address_id and addr.get("student_id") == student_id and 
                addr.get("address_type") == address_type):
                addr["is_current"] = False
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "address", address_id, "update",
                      old_values=old_values, new_values=_serialize_dates(dict(record)))
    return record


def delete_address(store: dict[str, Any], address_id: str) -> bool:
    if address_id not in store[ADDRESSES]:
        return False
    
    _create_audit_log(store, "address", address_id, "delete")
    del store[ADDRESSES][address_id]
    return True


# Audit Log operations
def list_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                    action: str = None, performed_by: str = None,
                    date_from: date = None, date_to: date = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AUDIT_LOGS].values())
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if action:
        items = [i for i in items if i.get("action") == action]
    if performed_by:
        items = [i for i in items if performed_by.lower() in (i.get("performed_by") or "").lower()]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


# Import Job operations
def create_import_job(store: dict[str, Any], data: ImportJobCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "file_name": data.file_name,
        "status": "pending",
        "total_records": 0,
        "processed_records": 0,
        "successful_records": 0,
        "failed_records": 0,
        "error_details": [],
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[IMPORT_JOBS][record_id] = record
    
    _process_import_job(store, record_id, data)
    
    _create_audit_log(store, "import_job", record_id, "import",
                      new_values={"file_name": data.file_name})
    
    return store[IMPORT_JOBS][record_id]


def _process_import_job(store: dict[str, Any], job_id: str, data: ImportJobCreate) -> None:
    job = store[IMPORT_JOBS][job_id]
    job["status"] = "processing"
    job["started_at"] = datetime.utcnow()
    
    try:
        decoded = base64.b64decode(data.file_content_base64).decode("utf-8")
        reader = csv.DictReader(io.StringIO(decoded))
        rows = list(reader)
        
        job["total_records"] = len(rows)
        error_details = []
        
        for idx, row in enumerate(rows, start=1):
            job["processed_records"] = idx
            try:
                student_data = StudentCreate(
                    first_name=row.get("first_name", ""),
                    last_name=row.get("last_name", ""),
                    date_of_birth=date.fromisoformat(row.get("date_of_birth", "")),
                    gender=row.get("gender", "prefer_not_to_say"),
                    grade_level=row.get("grade_level", "k"),
                    middle_name=row.get("middle_name") or None,
                    preferred_name=row.get("preferred_name") or None,
                    ethnicity=row.get("ethnicity") or None,
                    primary_language=row.get("primary_language") or "English",
                    status=row.get("status") or "active",
                )
                
                if data.skip_duplicates:
                    dup_check = check_duplicate_student(store, DuplicateCheckRequest(
                        first_name=student_data.first_name,
                        last_name=student_data.last_name,
                        date_of_birth=student_data.date_of_birth
                    ))
                    if dup_check["has_potential_duplicates"]:
                        error_details.append({"row": idx, "error": "Duplicate student found"})
                        job["failed_records"] += 1
                        continue
                
                create_student(store, student_data)
                job["successful_records"] += 1
                
            except Exception as e:
                error_details.append({"row": idx, "error": str(e)})
                job["failed_records"] += 1
        
        job["error_details"] = error_details
        job["status"] = "completed"
        
    except Exception as e:
        job["status"] = "failed"
        job["error_details"] = [{"row": 0, "error": str(e)}]
    
    job["completed_at"] = datetime.utcnow()
    job["updated_at"] = datetime.utcnow()


def get_import_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    return store[IMPORT_JOBS].get(job_id)


def list_import_jobs(store: dict[str, Any], status: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[IMPORT_JOBS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


# Dashboard operations
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[STUDENTS].values())
    import_jobs = list(store[IMPORT_JOBS].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    
    students_by_grade = {}
    for s in students:
        grade = s.get("grade_level", "unknown")
        students_by_grade[grade] = students_by_grade.get(grade, 0) + 1
    
    students_by_status = {}
    for s in students:
        status = s.get("status", "unknown")
        students_by_status[status] = students_by_status.get(status, 0) + 1
    
    students_by_ethnicity = {}
    for s in students:
        ethnicity = s.get("ethnicity") or "not_specified"
        students_by_ethnicity[ethnicity] = students_by_ethnicity.get(ethnicity, 0) + 1
    
    today = date.today()
    thirty_days_ago = today - timedelta(days=30)
    seven_days_ago = today - timedelta(days=7)
    
    recent_enrollments = sum(
        1 for s in students
        if s.get("enrollment_date") and s["enrollment_date"] >= thirty_days_ago
    )
    
    pending_imports = sum(1 for j in import_jobs if j.get("status") == "pending")
    
    recent_updates = sum(
        1 for s in students
        if s.get("updated_at") and s["updated_at"].date() >= seven_days_ago
    )
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "students_by_grade": students_by_grade,
        "students_by_status": students_by_status,
        "students_by_ethnicity": students_by_ethnicity,
        "recent_enrollments": recent_enrollments,
        "pending_imports": pending_imports,
        "recent_updates": recent_updates,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[STUDENTS]:
        return
    
    today = date.today()
    
    # Create sample students
    student1 = create_student(store, StudentCreate(
        first_name="Emma",
        middle_name="Rose",
        last_name="Johnson",
        date_of_birth=date(2015, 3, 15),
        gender="female",
        ethnicity="white",
        primary_language="English",
        grade_level="3",
        enrollment_date=today - timedelta(days=365),
        status="active",
        special_accommodations="Requires reading assistance"
    ))
    
    student2 = create_student(store, StudentCreate(
        first_name="Marcus",
        last_name="Williams",
        date_of_birth=date(2012, 7, 22),
        gender="male",
        ethnicity="black",
        primary_language="English",
        secondary_language="Spanish",
        grade_level="6",
        enrollment_date=today - timedelta(days=730),
        status="active"
    ))
    
    student3 = create_student(store, StudentCreate(
        first_name="Sofia",
        middle_name="Isabel",
        last_name="Garcia",
        preferred_name="Sofi",
        date_of_birth=date(2010, 11, 8),
        gender="female",
        ethnicity="hispanic_latino",
        primary_language="Spanish",
        secondary_language="English",
        grade_level="8",
        enrollment_date=today - timedelta(days=1095),
        status="active"
    ))
    
    student4 = create_student(store, StudentCreate(
        first_name="Aiden",
        last_name="Chen",
        date_of_birth=date(2018, 5, 30),
        gender="male",
        ethnicity="asian",
        primary_language="Mandarin",
        secondary_language="English",
        grade_level="k",
        enrollment_date=today - timedelta(days=60),
        status="active"
    ))
    
    student5 = create_student(store, StudentCreate(
        first_name="Jordan",
        last_name="Taylor",
        date_of_birth=date(2006, 9, 12),
        gender="non_binary",
        ethnicity="two_or_more",
        primary_language="English",
        grade_level="12",
        enrollment_date=today - timedelta(days=1460),
        status="active"
    ))
    
    # Create emergency contacts for students
    create_emergency_contact(store, student1["id"], EmergencyContactCreate(
        first_name="Robert",
        last_name="Johnson",
        relationship="parent",
        phone_primary="555-123-4567",
        phone_secondary="555-987-6543",
        email="robert.johnson@email.com",
        priority=1,
        is_authorized_pickup=True
    ))
    
    create_emergency_contact(store, student1["id"], EmergencyContactCreate(
        first_name="Sarah",
        last_name="Johnson",
        relationship="parent",
        phone_primary="555-234-5678",
        email="sarah.johnson@email.com",
        priority=2,
        is_authorized_pickup=True
    ))
    
    create_emergency_contact(store, student2["id"], EmergencyContactCreate(
        first_name="Michelle",
        last_name="Williams",
        relationship="parent",
        phone_primary="555-345-6789",
        email="michelle.w@email.com",
        priority=1,
        is_authorized_pickup=True
    ))
    
    create_emergency_contact(store, student3["id"], EmergencyContactCreate(
        first_name="Carlos",
        last_name="Garcia",
        relationship="parent",
        phone_primary="555-456-7890",
        email="carlos.garcia@email.com",
        priority=1,
        is_authorized_pickup=True
    ))
    
    create_emergency_contact(store, student3["id"], EmergencyContactCreate(
        first_name="Maria",
        last_name="Garcia",
        relationship="grandparent",
        phone_primary="555-567-8901",
        priority=2,
        is_authorized_pickup=True,
        notes="Spanish speaking only"
    ))
    
    # Create addresses for students
    create_address(store, student1["id"], AddressCreate(
        address_type="home",
        street_line1="123 Maple Street",
        street_line2="Apt 4B",
        city="Springfield",
        state="IL",
        postal_code="62701",
        country="USA",
        is_current=True,
        effective_date=today - timedelta(days=365)
    ))
    
    create_address(store, student2["id"], AddressCreate(
        address_type="home",
        street_line1="456 Oak Avenue",
        city="Springfield",
        state="IL",
        postal_code="62702",
        country="USA",
        is_current=True,
        effective_date=today - timedelta(days=730)
    ))
    
    create_address(store, student3["id"], AddressCreate(
        address_type="home",
        street_line1="789 Pine Road",
        city="Springfield",
        state="IL",
        postal_code="62703",
        country="USA",
        is_current=True,
        effective_date=today - timedelta(days=1095)
    ))
    
    create_address(store, student3["id"], AddressCreate(
        address_type="mailing",
        street_line1="PO Box 1234",
        city="Springfield",
        state="IL",
        postal_code="62704",
        country="USA",
        is_current=True,
        effective_date=today - timedelta(days=500)
    ))
    
    create_address(store, student4["id"], AddressCreate(
        address_type="home",
        street_line1="321 Elm Street",
        city="Springfield",
        state="IL",
        postal_code="62705",
        country="USA",
        is_current=True,
        effective_date=today - timedelta(days=60)
    ))
    
    create_address(store, student5["id"], AddressCreate(
        address_type="home",
        street_line1="555 Cedar Lane",
        city="Springfield",
        state="IL",
        postal_code="62706",
        country="USA",
        is_current=True,
        effective_date=today - timedelta(days=1460)
    ))