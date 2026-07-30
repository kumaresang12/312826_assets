import uuid
import csv
import io
import re
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import StudentCreate, StudentUpdate
from src.database import get_store, get_counters

_STUDENTS = "students"
_AUDIT_LOGS = "audit_logs"


def _generate_student_id() -> str:
    counters = get_counters()
    counters["student_sequence"] += 1
    year = datetime.utcnow().year
    return f"AJU-{year}-{counters['student_sequence']:05d}"


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for student_id, student in store[_STUDENTS].items():
        if student.get("email", "").lower() == email_lower:
            if exclude_id is None or student_id != exclude_id:
                return False
    return True


def _create_audit_log(store: dict[str, Any], entity_id: str, action: str, changes: dict) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log = {
        "id": log_id,
        "entity_type": "STUDENT",
        "entity_id": entity_id,
        "action": action,
        "changes": changes,
        "performed_at": now,
    }
    store[_AUDIT_LOGS][log_id] = log
    return log


def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    if not _check_email_unique(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    student_id = _generate_student_id()
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        "full_name": data.full_name,
        "email": data.email.lower(),
        "phone_number": data.phone_number,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    
    _create_audit_log(store, record_id, "CREATE", {"after": record.copy()})
    
    return record


def get_student(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store[_STUDENTS].get(entity_id)


def list_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_STUDENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("full_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("student_id", "").lower()
        ]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_student(store: dict[str, Any], entity_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[_STUDENTS].get(entity_id)
    if not record:
        return None
    
    before = record.copy()
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"]:
        if not _check_email_unique(store, update_data["email"], exclude_id=entity_id):
            return {"error": "Email already exists"}
        update_data["email"] = update_data["email"].lower()
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, entity_id, "UPDATE", {"before": before, "after": record.copy()})
    
    return record


def delete_student(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store[_STUDENTS]:
        return False
    
    deleted_record = store[_STUDENTS].pop(entity_id)
    _create_audit_log(store, entity_id, "DELETE", {"before": deleted_record})
    
    return True


def import_students_csv(store: dict[str, Any], csv_content: str) -> dict:
    errors = []
    rows_to_import = []
    
    try:
        reader = csv.DictReader(io.StringIO(csv_content))
        required_fields = {"full_name", "email", "phone_number"}
        
        if not reader.fieldnames:
            return {
                "total_rows": 0,
                "successful": 0,
                "failed": 0,
                "errors": [{"row": 0, "field": None, "message": "Empty CSV file or missing headers"}]
            }
        
        fieldnames_lower = {f.lower().strip() for f in reader.fieldnames}
        missing = required_fields - fieldnames_lower
        if missing:
            return {
                "total_rows": 0,
                "successful": 0,
                "failed": 0,
                "errors": [{"row": 0, "field": None, "message": f"Missing required columns: {', '.join(missing)}"}]
            }
        
        field_map = {}
        for f in reader.fieldnames:
            field_map[f] = f.lower().strip()
        
        emails_in_batch = set()
        
        for row_num, row in enumerate(reader, start=2):
            row_data = {field_map[k]: v.strip() if v else "" for k, v in row.items()}
            row_errors = []
            
            full_name = row_data.get("full_name", "")
            if not full_name:
                row_errors.append({"row": row_num, "field": "full_name", "message": "Full name is required"})
            elif len(full_name) < 2 or len(full_name) > 100:
                row_errors.append({"row": row_num, "field": "full_name", "message": "Full name must be 2-100 characters"})
            elif not re.match(r"^[a-zA-Z\s]+$", full_name):
                row_errors.append({"row": row_num, "field": "full_name", "message": "Full name must contain only letters and spaces"})
            
            email = row_data.get("email", "")
            if not email:
                row_errors.append({"row": row_num, "field": "email", "message": "Email is required"})
            elif not re.match(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$", email):
                row_errors.append({"row": row_num, "field": "email", "message": "Invalid email format"})
            else:
                email_lower = email.lower()
                if not _check_email_unique(store, email_lower):
                    row_errors.append({"row": row_num, "field": "email", "message": "Email already exists in database"})
                elif email_lower in emails_in_batch:
                    row_errors.append({"row": row_num, "field": "email", "message": "Duplicate email in CSV"})
                else:
                    emails_in_batch.add(email_lower)
            
            phone = row_data.get("phone_number", "")
            phone_digits = re.sub(r"[^0-9]", "", phone)
            if not phone_digits:
                row_errors.append({"row": row_num, "field": "phone_number", "message": "Phone number is required"})
            elif not re.match(r"^[0-9]{10,15}$", phone_digits):
                row_errors.append({"row": row_num, "field": "phone_number", "message": "Phone number must be 10-15 digits"})
            
            if row_errors:
                errors.extend(row_errors)
            else:
                rows_to_import.append({
                    "full_name": full_name,
                    "email": email.lower(),
                    "phone_number": phone_digits,
                })
        
        total_rows = len(rows_to_import) + len(set(e["row"] for e in errors))
        
        if errors:
            return {
                "total_rows": total_rows,
                "successful": 0,
                "failed": len(set(e["row"] for e in errors)),
                "errors": errors,
            }
        
        imported_ids = []
        for row_data in rows_to_import:
            record_id = str(uuid.uuid4())
            student_id = _generate_student_id()
            now = datetime.utcnow()
            
            record = {
                "id": record_id,
                "student_id": student_id,
                "full_name": row_data["full_name"],
                "email": row_data["email"],
                "phone_number": row_data["phone_number"],
                "created_at": now,
                "updated_at": now,
            }
            store[_STUDENTS][record_id] = record
            imported_ids.append(record_id)
        
        if imported_ids:
            _create_audit_log(
                store,
                imported_ids[0],
                "IMPORT",
                {"imported_count": len(imported_ids), "imported_ids": imported_ids}
            )
        
        return {
            "total_rows": len(rows_to_import),
            "successful": len(rows_to_import),
            "failed": 0,
            "errors": [],
        }
    
    except csv.Error as e:
        return {
            "total_rows": 0,
            "successful": 0,
            "failed": 0,
            "errors": [{"row": 0, "field": None, "message": f"CSV parsing error: {str(e)}"}],
        }


def export_students_csv(store: dict[str, Any]) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow(["student_id", "full_name", "email", "phone_number", "created_at"])
    
    students = sorted(store[_STUDENTS].values(), key=lambda x: x.get("created_at", ""), reverse=True)
    for student in students:
        created_at = student.get("created_at")
        if isinstance(created_at, datetime):
            created_str = created_at.isoformat() + "Z"
        else:
            created_str = str(created_at) if created_at else ""
        
        writer.writerow([
            student.get("student_id", ""),
            student.get("full_name", ""),
            student.get("email", ""),
            student.get("phone_number", ""),
            created_str,
        ])
    
    return output.getvalue()


def list_audit_logs(
    store: dict[str, Any],
    entity_id: Optional[str] = None,
    action: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_AUDIT_LOGS].values())
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("performed_at") and i["performed_at"].date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("performed_at") and i["performed_at"].date() <= to_date]
        except ValueError:
            pass
    
    items.sort(key=lambda i: i.get("performed_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    total = len(students)
    
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    week_ago = today - timedelta(days=7)
    week_start = datetime.combine(week_ago, datetime.min.time())
    month_ago = today - timedelta(days=30)
    month_start = datetime.combine(month_ago, datetime.min.time())
    
    registrations_today = sum(
        1 for s in students
        if s.get("created_at") and s["created_at"] >= today_start
    )
    
    registrations_this_week = sum(
        1 for s in students
        if s.get("created_at") and s["created_at"] >= week_start
    )
    
    registrations_this_month = sum(
        1 for s in students
        if s.get("created_at") and s["created_at"] >= month_start
    )
    
    return {
        "total_students": total,
        "registrations_today": registrations_today,
        "registrations_this_week": registrations_this_week,
        "registrations_this_month": registrations_this_month,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_STUDENTS]:
        return
    
    sample_students = [
        {"full_name": "John Smith", "email": "john.smith@university.edu", "phone_number": "1234567890"},
        {"full_name": "Emily Johnson", "email": "emily.johnson@university.edu", "phone_number": "2345678901"},
        {"full_name": "Michael Brown", "email": "michael.brown@university.edu", "phone_number": "3456789012"},
        {"full_name": "Sarah Davis", "email": "sarah.davis@university.edu", "phone_number": "4567890123"},
        {"full_name": "David Wilson", "email": "david.wilson@university.edu", "phone_number": "5678901234"},
    ]
    
    for student_data in sample_students:
        create_student(store, StudentCreate(**student_data))