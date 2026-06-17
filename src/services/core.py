import uuid
import hashlib
import time
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    LoginRequest,
    EmployeeCreate,
    EmployeeUpdate,
    DepartmentCreate,
    DepartmentUpdate,
    CheckInRequest,
    CheckOutRequest,
    CorrectionCreate,
)
from src.database import get_store

EMPLOYEES = "employees"
DEPARTMENTS = "departments"
ATTENDANCE_RECORDS = "attendance_records"
CORRECTIONS = "corrections"
TOKENS = "tokens"
RATE_LIMITS = "rate_limits"

LATE_THRESHOLD_HOUR = 9
EARLY_CHECKOUT_HOUR = 17
STANDARD_WORK_HOURS = 8


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store[EMPLOYEES])
    return f"EMP-{count + 1:03d}"


def _get_department_name(store: dict[str, Any], department_id: str) -> Optional[str]:
    dept = store[DEPARTMENTS].get(department_id)
    return dept["name"] if dept else None


def _get_employee_name(store: dict[str, Any], employee_id: str) -> Optional[str]:
    emp = store[EMPLOYEES].get(employee_id)
    if emp:
        return f"{emp['first_name']} {emp['last_name']}"
    return None


def _get_employee_number(store: dict[str, Any], employee_id: str) -> Optional[str]:
    emp = store[EMPLOYEES].get(employee_id)
    return emp["employee_number"] if emp else None


def _enrich_employee(store: dict[str, Any], emp: dict) -> dict:
    emp["department_name"] = _get_department_name(store, emp.get("department_id", ""))
    return emp


def _enrich_department(store: dict[str, Any], dept: dict) -> dict:
    dept["manager_name"] = _get_employee_name(store, dept.get("manager_id", "")) if dept.get("manager_id") else None
    dept["employee_count"] = sum(
        1 for e in store[EMPLOYEES].values()
        if e.get("department_id") == dept["id"] and e.get("status") == "active"
    )
    return dept


def _enrich_attendance(store: dict[str, Any], record: dict) -> dict:
    record["employee_name"] = _get_employee_name(store, record.get("employee_id", ""))
    record["employee_number"] = _get_employee_number(store, record.get("employee_id", ""))
    emp = store[EMPLOYEES].get(record.get("employee_id", ""))
    if emp:
        record["department_name"] = _get_department_name(store, emp.get("department_id", ""))
    else:
        record["department_name"] = None
    return record


def _enrich_correction(store: dict[str, Any], correction: dict) -> dict:
    correction["employee_name"] = _get_employee_name(store, correction.get("employee_id", ""))
    correction["reviewed_by_name"] = _get_employee_name(store, correction.get("reviewed_by_id", "")) if correction.get("reviewed_by_id") else None
    return correction


def _check_rate_limit(store: dict[str, Any], key: str, interval_seconds: int = 3) -> bool:
    now = time.time()
    last_request = store[RATE_LIMITS].get(key, 0)
    if now - last_request < interval_seconds:
        return False
    store[RATE_LIMITS][key] = now
    return True


# Auth functions
def login(store: dict[str, Any], data: LoginRequest) -> Optional[dict]:
    password_hash = _hash_password(data.password)
    for emp in store[EMPLOYEES].values():
        if emp["email"] == data.email and emp.get("password_hash") == password_hash:
            if emp.get("status") != "active":
                return None
            token = str(uuid.uuid4())
            store[TOKENS][token] = emp["id"]
            enriched = _enrich_employee(store, emp.copy())
            return {
                "access_token": token,
                "token_type": "Bearer",
                "expires_in": 1800,
                "employee": enriched,
            }
    return None


# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> Optional[dict]:
    # Check department exists
    if data.department_id not in store[DEPARTMENTS]:
        return None
    # Check email uniqueness
    for emp in store[EMPLOYEES].values():
        if emp["email"] == data.email:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_number": _next_employee_number(store),
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "department_id": data.department_id,
        "role": data.role,
        "status": "active",
        "hire_date": data.hire_date,
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][record_id] = record
    return _enrich_employee(store, record.copy())


def get_employees(
    store: dict[str, Any],
    department_id: str = None,
    role: str = None,
    status: str = None,
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [_enrich_employee(store, e.copy()) for e in store[EMPLOYEES].values()]
    
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    emp = store[EMPLOYEES].get(employee_id)
    if not emp:
        return None
    return _enrich_employee(store, emp.copy())


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    emp = store[EMPLOYEES].get(employee_id)
    if not emp:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "department_id" in update_data:
        if update_data["department_id"] not in store[DEPARTMENTS]:
            return "invalid_department"
    
    for field, value in update_data.items():
        emp[field] = value
    emp["updated_at"] = datetime.utcnow()
    
    return _enrich_employee(store, emp.copy())


def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    emp = store[EMPLOYEES].get(employee_id)
    if not emp:
        return False
    # Soft delete
    emp["status"] = "inactive"
    emp["updated_at"] = datetime.utcnow()
    return True


# Department functions
def create_department(store: dict[str, Any], data: DepartmentCreate) -> Optional[dict]:
    # Check uniqueness
    for dept in store[DEPARTMENTS].values():
        if dept["name"] == data.name or dept["code"] == data.code:
            return None
    
    if data.manager_id and data.manager_id not in store[EMPLOYEES]:
        return "invalid_manager"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "code": data.code,
        "manager_id": data.manager_id,
        "created_at": now,
        "updated_at": now,
    }
    store[DEPARTMENTS][record_id] = record
    return _enrich_department(store, record.copy())


def get_departments(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [_enrich_department(store, d.copy()) for d in store[DEPARTMENTS].values()]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("code", "").lower()
        ]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    dept = store[DEPARTMENTS].get(department_id)
    if not dept:
        return None
    return _enrich_department(store, dept.copy())


def update_department(store: dict[str, Any], department_id: str, data: DepartmentUpdate) -> Optional[dict]:
    dept = store[DEPARTMENTS].get(department_id)
    if not dept:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store[EMPLOYEES]:
            return "invalid_manager"
    
    # Check uniqueness for name and code
    for other in store[DEPARTMENTS].values():
        if other["id"] == department_id:
            continue
        if "name" in update_data and other["name"] == update_data["name"]:
            return "duplicate"
        if "code" in update_data and other["code"] == update_data["code"]:
            return "duplicate"
    
    for field, value in update_data.items():
        dept[field] = value
    dept["updated_at"] = datetime.utcnow()
    
    return _enrich_department(store, dept.copy())


def delete_department(store: dict[str, Any], department_id: str) -> Optional[bool]:
    dept = store[DEPARTMENTS].get(department_id)
    if not dept:
        return None
    
    # Check if employees assigned
    for emp in store[EMPLOYEES].values():
        if emp.get("department_id") == department_id and emp.get("status") == "active":
            return "has_employees"
    
    del store[DEPARTMENTS][department_id]
    return True


# Attendance functions
def check_in(store: dict[str, Any], data: CheckInRequest) -> Optional[dict]:
    emp = store[EMPLOYEES].get(data.employee_id)
    if not emp:
        return None
    
    # Rate limit
    rate_key = f"checkin_{data.employee_id}"
    if not _check_rate_limit(store, rate_key):
        return "rate_limited"
    
    today = date.today()
    
    # Check if already checked in today
    for record in store[ATTENDANCE_RECORDS].values():
        if record.get("employee_id") == data.employee_id and record.get("date") == today:
            return "already_checked_in"
    
    now = datetime.utcnow()
    is_late = now.hour >= LATE_THRESHOLD_HOUR
    status = "late" if is_late else "present"
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "date": today,
        "check_in_time": now,
        "check_out_time": None,
        "total_hours": None,
        "status": status,
        "is_late": is_late,
        "is_early_checkout": False,
        "check_in_latitude": data.latitude,
        "check_in_longitude": data.longitude,
        "check_out_latitude": None,
        "check_out_longitude": None,
        "device_info": data.device_info,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_RECORDS][record_id] = record
    return _enrich_attendance(store, record.copy())


def check_out(store: dict[str, Any], data: CheckOutRequest) -> Optional[dict]:
    # Rate limit
    rate_key = f"checkout_{data.employee_id}"
    if not _check_rate_limit(store, rate_key):
        return "rate_limited"
    
    today = date.today()
    
    # Find today's check-in
    record = None
    for r in store[ATTENDANCE_RECORDS].values():
        if r.get("employee_id") == data.employee_id and r.get("date") == today:
            record = r
            break
    
    if not record:
        return None
    
    if record.get("check_out_time"):
        return "already_checked_out"
    
    now = datetime.utcnow()
    check_in_time = record["check_in_time"]
    
    # Calculate total hours
    if check_in_time:
        delta = now - check_in_time
        total_hours = round(delta.total_seconds() / 3600, 2)
    else:
        total_hours = 0
    
    is_early = now.hour < EARLY_CHECKOUT_HOUR and total_hours < STANDARD_WORK_HOURS
    
    record["check_out_time"] = now
    record["check_out_latitude"] = data.latitude
    record["check_out_longitude"] = data.longitude
    record["total_hours"] = total_hours
    record["is_early_checkout"] = is_early
    record["updated_at"] = now
    
    if is_early and total_hours < 4:
        record["status"] = "half_day"
    
    return _enrich_attendance(store, record.copy())


def get_attendance_records(
    store: dict[str, Any],
    employee_id: str = None,
    department_id: str = None,
    date_from: date = None,
    date_to: date = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [_enrich_attendance(store, r.copy()) for r in store[ATTENDANCE_RECORDS].values()]
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if department_id:
        emp_ids = {e["id"] for e in store[EMPLOYEES].values() if e.get("department_id") == department_id}
        items = [i for i in items if i.get("employee_id") in emp_ids]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: (i.get("date") or date.min, i.get("created_at") or datetime.min), reverse=True)
    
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


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[ATTENDANCE_RECORDS].get(record_id)
    if not record:
        return None
    return _enrich_attendance(store, record.copy())


def get_my_attendance_records(
    store: dict[str, Any],
    employee_id: str,
    date_from: date = None,
    date_to: date = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    if not date_from:
        date_from = date.today() - timedelta(days=7)
    if not date_to:
        date_to = date.today()
    
    return get_attendance_records(
        store,
        employee_id=employee_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )


def get_today_status(store: dict[str, Any], employee_id: str) -> dict:
    today = date.today()
    
    record = None
    for r in store[ATTENDANCE_RECORDS].values():
        if r.get("employee_id") == employee_id and r.get("date") == today:
            record = r
            break
    
    if not record:
        return {
            "has_checked_in": False,
            "has_checked_out": False,
            "check_in_time": None,
            "check_out_time": None,
            "total_hours": None,
            "status": "not_checked_in",
        }
    
    has_checked_in = record.get("check_in_time") is not None
    has_checked_out = record.get("check_out_time") is not None
    
    if has_checked_out:
        status = "checked_out"
    elif has_checked_in:
        status = "checked_in"
    else:
        status = "not_checked_in"
    
    return {
        "has_checked_in": has_checked_in,
        "has_checked_out": has_checked_out,
        "check_in_time": record.get("check_in_time"),
        "check_out_time": record.get("check_out_time"),
        "total_hours": record.get("total_hours"),
        "status": status,
    }


# Correction functions
def create_correction(store: dict[str, Any], data: CorrectionCreate) -> Optional[dict]:
    emp = store[EMPLOYEES].get(data.employee_id)
    if not emp:
        return None
    
    if data.attendance_record_id and data.attendance_record_id not in store[ATTENDANCE_RECORDS]:
        return "invalid_attendance"
    
    # Check date not too old
    max_days_back = 7
    if data.correction_date < date.today() - timedelta(days=max_days_back):
        return "date_too_old"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "attendance_record_id": data.attendance_record_id,
        "correction_date": data.correction_date,
        "correction_type": data.correction_type,
        "requested_check_in": data.requested_check_in,
        "requested_check_out": data.requested_check_out,
        "reason": data.reason,
        "status": "pending",
        "reviewed_by_id": None,
        "review_notes": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CORRECTIONS][record_id] = record
    return _enrich_correction(store, record.copy())


def get_corrections(
    store: dict[str, Any],
    employee_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [_enrich_correction(store, c.copy()) for c in store[CORRECTIONS].values()]
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_correction(store: dict[str, Any], correction_id: str) -> Optional[dict]:
    correction = store[CORRECTIONS].get(correction_id)
    if not correction:
        return None
    return _enrich_correction(store, correction.copy())


def approve_correction(store: dict[str, Any], correction_id: str, reviewer_id: str, notes: str = None) -> Optional[dict]:
    correction = store[CORRECTIONS].get(correction_id)
    if not correction:
        return None
    
    if correction.get("status") != "pending":
        return "not_pending"
    
    now = datetime.utcnow()
    correction["status"] = "approved"
    correction["reviewed_by_id"] = reviewer_id
    correction["review_notes"] = notes
    correction["reviewed_at"] = now
    correction["updated_at"] = now
    
    # Apply correction to attendance record
    if correction.get("attendance_record_id"):
        att_record = store[ATTENDANCE_RECORDS].get(correction["attendance_record_id"])
        if att_record:
            if correction.get("requested_check_in"):
                att_record["check_in_time"] = correction["requested_check_in"]
            if correction.get("requested_check_out"):
                att_record["check_out_time"] = correction["requested_check_out"]
            # Recalculate total hours
            if att_record.get("check_in_time") and att_record.get("check_out_time"):
                delta = att_record["check_out_time"] - att_record["check_in_time"]
                att_record["total_hours"] = round(delta.total_seconds() / 3600, 2)
            att_record["updated_at"] = now
    else:
        # Create new attendance record for manual entry
        if correction.get("correction_type") == "manual_entry":
            record_id = str(uuid.uuid4())
            new_record = {
                "id": record_id,
                "employee_id": correction["employee_id"],
                "date": correction["correction_date"],
                "check_in_time": correction.get("requested_check_in"),
                "check_out_time": correction.get("requested_check_out"),
                "total_hours": None,
                "status": "present",
                "is_late": False,
                "is_early_checkout": False,
                "device_info": None,
                "created_at": now,
                "updated_at": now,
            }
            if new_record["check_in_time"] and new_record["check_out_time"]:
                delta = new_record["check_out_time"] - new_record["check_in_time"]
                new_record["total_hours"] = round(delta.total_seconds() / 3600, 2)
            store[ATTENDANCE_RECORDS][record_id] = new_record
    
    return _enrich_correction(store, correction.copy())


def reject_correction(store: dict[str, Any], correction_id: str, reviewer_id: str, notes: str = None) -> Optional[dict]:
    correction = store[CORRECTIONS].get(correction_id)
    if not correction:
        return None
    
    if correction.get("status") != "pending":
        return "not_pending"
    
    now = datetime.utcnow()
    correction["status"] = "rejected"
    correction["reviewed_by_id"] = reviewer_id
    correction["review_notes"] = notes
    correction["reviewed_at"] = now
    correction["updated_at"] = now
    
    return _enrich_correction(store, correction.copy())


# Team functions
def get_team_attendance(
    store: dict[str, Any],
    target_date: date = None,
    department_id: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    if not target_date:
        target_date = date.today()
    
    # Get employees
    employees = list(store[EMPLOYEES].values())
    if department_id:
        employees = [e for e in employees if e.get("department_id") == department_id]
    employees = [e for e in employees if e.get("status") == "active"]
    
    # Get attendance records for target date
    records = [
        _enrich_attendance(store, r.copy())
        for r in store[ATTENDANCE_RECORDS].values()
        if r.get("date") == target_date
    ]
    
    if department_id:
        emp_ids = {e["id"] for e in employees}
        records = [r for r in records if r.get("employee_id") in emp_ids]
    
    # Calculate summary
    present_ids = {r["employee_id"] for r in records if r.get("check_in_time")}
    late_count = sum(1 for r in records if r.get("is_late"))
    
    total_employees = len(employees)
    present_count = len(present_ids)
    absent_count = total_employees - present_count
    
    records.sort(key=lambda i: i.get("check_in_time") or datetime.max, reverse=True)
    
    total = len(records)
    start = (page - 1) * page_size
    paginated = records[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        "summary": {
            "total_employees": total_employees,
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count,
        },
    }


def get_team_summary(
    store: dict[str, Any],
    date_from: date = None,
    date_to: date = None,
    department_id: str = None,
) -> dict:
    if not date_from:
        date_from = date.today() - timedelta(days=30)
    if not date_to:
        date_to = date.today()
    
    # Get employees
    employees = list(store[EMPLOYEES].values())
    if department_id:
        employees = [e for e in employees if e.get("department_id") == department_id]
    employees = [e for e in employees if e.get("status") == "active"]
    emp_ids = {e["id"] for e in employees}
    
    total_employees = len(employees)
    
    # Get attendance records in date range
    records = [
        r for r in store[ATTENDANCE_RECORDS].values()
        if r.get("date") and date_from <= r["date"] <= date_to
        and r.get("employee_id") in emp_ids
    ]
    
    # Calculate working days (unique dates with at least one record)
    working_days = len({r["date"] for r in records})
    
    # Calculate statistics
    total_late = sum(1 for r in records if r.get("is_late"))
    total_early_checkouts = sum(1 for r in records if r.get("is_early_checkout"))
    
    # Attendance rate
    expected_records = total_employees * working_days if working_days > 0 else 1
    actual_records = len([r for r in records if r.get("check_in_time")])
    attendance_rate = round((actual_records / expected_records) * 100, 2) if expected_records > 0 else 0
    
    # Pending corrections
    pending_corrections = sum(
        1 for c in store[CORRECTIONS].values()
        if c.get("status") == "pending"
        and c.get("employee_id") in emp_ids
    )
    
    return {
        "total_employees": total_employees,
        "total_working_days": working_days,
        "average_attendance_rate": attendance_rate,
        "total_late_arrivals": total_late,
        "total_early_checkouts": total_early_checkouts,
        "pending_corrections": pending_corrections,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[DEPARTMENTS]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create departments
    dept1_id = str(uuid.uuid4())
    dept2_id = str(uuid.uuid4())
    dept3_id = str(uuid.uuid4())
    
    store[DEPARTMENTS][dept1_id] = {
        "id": dept1_id,
        "name": "Engineering",
        "code": "ENG",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEPARTMENTS][dept2_id] = {
        "id": dept2_id,
        "name": "Human Resources",
        "code": "HR",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEPARTMENTS][dept3_id] = {
        "id": dept3_id,
        "name": "Marketing",
        "code": "MKT",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create employees
    emp1_id = str(uuid.uuid4())
    emp2_id = str(uuid.uuid4())
    emp3_id = str(uuid.uuid4())
    emp4_id = str(uuid.uuid4())
    emp5_id = str(uuid.uuid4())
    
    store[EMPLOYEES][emp1_id] = {
        "id": emp1_id,
        "employee_number": "EMP-001",
        "email": "john.smith@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Smith",
        "department_id": dept1_id,
        "role": "manager",
        "status": "active",
        "hire_date": today - timedelta(days=365),
        "created_at": now,
        "updated_at": now,
    }
    
    store[EMPLOYEES][emp2_id] = {
        "id": emp2_id,
        "employee_number": "EMP-002",
        "email": "jane.doe@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Jane",
        "last_name": "Doe",
        "department_id": dept1_id,
        "role": "employee",
        "status": "active",
        "hire_date": today - timedelta(days=180),
        "created_at": now,
        "updated_at": now,
    }
    
    store[EMPLOYEES][emp3_id] = {
        "id": emp3_id,
        "employee_number": "EMP-003",
        "email": "sarah.wilson@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Sarah",
        "last_name": "Wilson",
        "department_id": dept2_id,
        "role": "hr_admin",
        "status": "active",
        "hire_date": today - timedelta(days=400),
        "created_at": now,
        "updated_at": now,
    }
    
    store[EMPLOYEES][emp4_id] = {
        "id": emp4_id,
        "employee_number": "EMP-004",
        "email": "michael.brown@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Michael",
        "last_name": "Brown",
        "department_id": dept3_id,
        "role": "employee",
        "status": "active",
        "hire_date": today - timedelta(days=90),
        "created_at": now,
        "updated_at": now,
    }
    
    store[EMPLOYEES][emp5_id] = {
        "id": emp5_id,
        "employee_number": "EMP-005",
        "email": "admin@company.com",
        "password_hash": _hash_password("admin12345"),
        "first_name": "System",
        "last_name": "Admin",
        "department_id": dept2_id,
        "role": "system_admin",
        "status": "active",
        "hire_date": today - timedelta(days=730),
        "created_at": now,
        "updated_at": now,
    }
    
    # Update department managers
    store[DEPARTMENTS][dept1_id]["manager_id"] = emp1_id
    store[DEPARTMENTS][dept2_id]["manager_id"] = emp3_id
    
    # Create attendance records
    for days_ago in range(5):
        record_date = today - timedelta(days=days_ago)
        if record_date.weekday() >= 5:
            continue
        
        for emp_id in [emp1_id, emp2_id, emp3_id, emp4_id]:
            record_id = str(uuid.uuid4())
            check_in = datetime.combine(record_date, datetime.min.time().replace(hour=8, minute=30 + (hash(emp_id) % 60)))
            check_out = datetime.combine(record_date, datetime.min.time().replace(hour=17, minute=30 + (hash(emp_id) % 30)))
            
            is_late = check_in.hour >= LATE_THRESHOLD_HOUR
            total_hours = round((check_out - check_in).total_seconds() / 3600, 2)
            is_early = check_out.hour < EARLY_CHECKOUT_HOUR and total_hours < STANDARD_WORK_HOURS
            
            store[ATTENDANCE_RECORDS][record_id] = {
                "id": record_id,
                "employee_id": emp_id,
                "date": record_date,
                "check_in_time": check_in,
                "check_out_time": check_out if days_ago > 0 else None,
                "total_hours": total_hours if days_ago > 0 else None,
                "status": "late" if is_late else "present",
                "is_late": is_late,
                "is_early_checkout": is_early if days_ago > 0 else False,
                "device_info": {"browser": "Chrome", "platform": "Windows"},
                "created_at": check_in,
                "updated_at": check_out if days_ago > 0 else check_in,
            }
    
    # Create sample corrections
    correction1_id = str(uuid.uuid4())
    store[CORRECTIONS][correction1_id] = {
        "id": correction1_id,
        "employee_id": emp2_id,
        "attendance_record_id": None,
        "correction_date": today - timedelta(days=2),
        "correction_type": "missed_check_out",
        "requested_check_in": None,
        "requested_check_out": datetime.combine(today - timedelta(days=2), datetime.min.time().replace(hour=18, minute=0)),
        "reason": "Forgot to check out due to urgent client meeting",
        "status": "pending",
        "reviewed_by_id": None,
        "review_notes": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    correction2_id = str(uuid.uuid4())
    store[CORRECTIONS][correction2_id] = {
        "id": correction2_id,
        "employee_id": emp4_id,
        "attendance_record_id": None,
        "correction_date": today - timedelta(days=3),
        "correction_type": "time_adjustment",
        "requested_check_in": datetime.combine(today - timedelta(days=3), datetime.min.time().replace(hour=8, minute=0)),
        "requested_check_out": datetime.combine(today - timedelta(days=3), datetime.min.time().replace(hour=17, minute=30)),
        "reason": "System showed wrong check-in time",
        "status": "approved",
        "reviewed_by_id": emp3_id,
        "review_notes": "Verified with security logs",
        "reviewed_at": now - timedelta(hours=2),
        "created_at": now - timedelta(hours=5),
        "updated_at": now - timedelta(hours=2),
    }