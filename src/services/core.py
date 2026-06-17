import uuid
import hashlib
from datetime import datetime, date, time, timedelta
from typing import Any, Optional

from src.schemas import (
    EmployeeCreateRequest,
    EmployeeUpdateRequest,
    CheckInRequest,
    CheckOutRequest,
    CorrectionRequestCreateRequest,
    CorrectionRequestUpdateRequest,
    DepartmentCreateRequest,
    DepartmentUpdateRequest,
)
from src.database import get_store

LATE_THRESHOLD = time(9, 0, 0)
EARLY_CHECKOUT_THRESHOLD = time(17, 0, 0)


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _next_employee_number(store: dict[str, Any]) -> str:
    count = len(store["employees"])
    return f"EMP-{count + 1:03d}"


def _get_employee_name(store: dict[str, Any], employee_id: str) -> Optional[str]:
    employee = store["employees"].get(employee_id)
    if employee:
        return f"{employee['first_name']} {employee['last_name']}"
    return None


def _get_department_name(store: dict[str, Any], department_id: str) -> Optional[str]:
    department = store["departments"].get(department_id)
    if department:
        return department["name"]
    return None


def _count_employees_in_department(store: dict[str, Any], department_id: str) -> int:
    count = 0
    for emp in store["employees"].values():
        if emp.get("department_id") == department_id and emp.get("status") == "active":
            count += 1
    return count


# Auth functions
def authenticate_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    password_hash = _hash_password(password)
    for emp in store["employees"].values():
        if emp["email"] == email and emp["password_hash"] == password_hash:
            return {
                "access_token": str(uuid.uuid4()),
                "token_type": "Bearer",
                "expires_in": 1800,
                "employee_id": emp["id"],
                "role": emp["role"],
            }
    return None


# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeCreateRequest) -> Any:
    for emp in store["employees"].values():
        if emp["email"] == data.email:
            return None
    
    if data.department_id not in store["departments"]:
        return "Department not found"
    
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
        "phone": data.phone,
        "hire_date": data.hire_date,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    record["department_name"] = _get_department_name(store, data.department_id)
    store["employees"][record_id] = record
    return record


def get_employees(
    store: dict[str, Any],
    department_id: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["employees"].values())
    
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("employee_number", "").lower()
        ]
    
    for item in items:
        item["department_name"] = _get_department_name(store, item.get("department_id", ""))
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    record = store["employees"].get(employee_id)
    if record:
        record["department_name"] = _get_department_name(store, record.get("department_id", ""))
    return record


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdateRequest) -> Any:
    record = store["employees"].get(employee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "department_id" in update_data and update_data["department_id"]:
        if update_data["department_id"] not in store["departments"]:
            return "Department not found"
    
    for field, value in update_data.items():
        if field not in ["email", "employee_number"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["department_name"] = _get_department_name(store, record.get("department_id", ""))
    return record


def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store["employees"]:
        return False
    store["employees"][employee_id]["status"] = "inactive"
    store["employees"][employee_id]["updated_at"] = datetime.utcnow()
    return True


# Attendance functions
def check_in(store: dict[str, Any], data: CheckInRequest) -> Any:
    if data.employee_id not in store["employees"]:
        return {"error": "Employee not found", "code": 404}
    
    today = date.today()
    for record in store["attendance_records"].values():
        if record["employee_id"] == data.employee_id and record["date"] == today:
            if record.get("check_in_time"):
                return {"error": "Already checked in today", "code": 409}
    
    now = datetime.utcnow()
    current_time = now.time()
    status = "late" if current_time > LATE_THRESHOLD else "present"
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "date": today,
        "check_in_time": now,
        "check_out_time": None,
        "duration_minutes": None,
        "status": status,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    record["employee_name"] = _get_employee_name(store, data.employee_id)
    store["attendance_records"][record_id] = record
    return record


def check_out(store: dict[str, Any], data: CheckOutRequest) -> Any:
    if data.employee_id not in store["employees"]:
        return {"error": "Employee not found", "code": 404}
    
    today = date.today()
    today_record = None
    for record in store["attendance_records"].values():
        if record["employee_id"] == data.employee_id and record["date"] == today:
            today_record = record
            break
    
    if not today_record:
        return {"error": "No check-in record found for today", "code": 404}
    
    if today_record.get("check_out_time"):
        return {"error": "Already checked out today", "code": 409}
    
    now = datetime.utcnow()
    current_time = now.time()
    
    today_record["check_out_time"] = now
    
    check_in_time = today_record["check_in_time"]
    duration = now - check_in_time
    today_record["duration_minutes"] = int(duration.total_seconds() / 60)
    
    if current_time < EARLY_CHECKOUT_THRESHOLD:
        today_record["status"] = "early_checkout"
    
    if data.notes:
        existing_notes = today_record.get("notes") or ""
        today_record["notes"] = f"{existing_notes} | Checkout: {data.notes}" if existing_notes else data.notes
    
    today_record["updated_at"] = now
    today_record["employee_name"] = _get_employee_name(store, data.employee_id)
    return today_record


def get_today_attendance(store: dict[str, Any], employee_id: str) -> dict:
    today = date.today()
    today_record = None
    
    for record in store["attendance_records"].values():
        if record["employee_id"] == employee_id and record["date"] == today:
            today_record = record
            break
    
    if not today_record:
        return {
            "has_checked_in": False,
            "has_checked_out": False,
            "check_in_time": None,
            "check_out_time": None,
            "duration_minutes": None,
            "status": "not_checked_in",
        }
    
    has_checked_in = today_record.get("check_in_time") is not None
    has_checked_out = today_record.get("check_out_time") is not None
    
    if has_checked_out:
        status = "checked_out"
    elif has_checked_in:
        status = "checked_in"
    else:
        status = "not_checked_in"
    
    return {
        "has_checked_in": has_checked_in,
        "has_checked_out": has_checked_out,
        "check_in_time": today_record.get("check_in_time"),
        "check_out_time": today_record.get("check_out_time"),
        "duration_minutes": today_record.get("duration_minutes"),
        "status": status,
    }


def get_attendance_records(
    store: dict[str, Any],
    employee_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["attendance_records"].values())
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if date_from is None:
        date_from = date.today() - timedelta(days=7)
    
    items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    for item in items:
        item["employee_name"] = _get_employee_name(store, item.get("employee_id", ""))
    
    items.sort(key=lambda i: (i.get("date") or date.min, i.get("created_at") or datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if record:
        record["employee_name"] = _get_employee_name(store, record.get("employee_id", ""))
    return record


# Correction Request functions
def create_correction_request(store: dict[str, Any], data: CorrectionRequestCreateRequest) -> Any:
    if data.employee_id not in store["employees"]:
        return "Employee not found"
    
    if data.attendance_record_id not in store["attendance_records"]:
        return "Attendance record not found"
    
    attendance_record = store["attendance_records"][data.attendance_record_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "attendance_record_id": data.attendance_record_id,
        "attendance_date": attendance_record.get("date"),
        "correction_type": data.correction_type,
        "requested_check_in_time": data.requested_check_in_time,
        "requested_check_out_time": data.requested_check_out_time,
        "reason": data.reason,
        "status": "pending",
        "reviewed_by": None,
        "reviewer_name": None,
        "reviewer_notes": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    record["employee_name"] = _get_employee_name(store, data.employee_id)
    store["correction_requests"][record_id] = record
    return record


def get_correction_requests(
    store: dict[str, Any],
    employee_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["correction_requests"].values())
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    for item in items:
        item["employee_name"] = _get_employee_name(store, item.get("employee_id", ""))
        if item.get("reviewed_by"):
            item["reviewer_name"] = _get_employee_name(store, item["reviewed_by"])
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_correction_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store["correction_requests"].get(request_id)
    if record:
        record["employee_name"] = _get_employee_name(store, record.get("employee_id", ""))
        if record.get("reviewed_by"):
            record["reviewer_name"] = _get_employee_name(store, record["reviewed_by"])
    return record


def update_correction_request(
    store: dict[str, Any], request_id: str, data: CorrectionRequestUpdateRequest
) -> Any:
    record = store["correction_requests"].get(request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return "Correction request has already been processed"
    
    now = datetime.utcnow()
    record["status"] = data.status
    record["reviewer_notes"] = data.reviewer_notes
    record["reviewed_at"] = now
    record["updated_at"] = now
    
    if data.status == "approved":
        attendance_record = store["attendance_records"].get(record["attendance_record_id"])
        if attendance_record:
            if record.get("requested_check_in_time"):
                attendance_record["check_in_time"] = record["requested_check_in_time"]
            if record.get("requested_check_out_time"):
                attendance_record["check_out_time"] = record["requested_check_out_time"]
            
            if attendance_record.get("check_in_time") and attendance_record.get("check_out_time"):
                duration = attendance_record["check_out_time"] - attendance_record["check_in_time"]
                attendance_record["duration_minutes"] = int(duration.total_seconds() / 60)
            
            check_in = attendance_record.get("check_in_time")
            if check_in:
                if check_in.time() > LATE_THRESHOLD:
                    attendance_record["status"] = "late"
                else:
                    attendance_record["status"] = "present"
            
            check_out = attendance_record.get("check_out_time")
            if check_out and check_out.time() < EARLY_CHECKOUT_THRESHOLD:
                attendance_record["status"] = "early_checkout"
            
            attendance_record["updated_at"] = now
    
    record["employee_name"] = _get_employee_name(store, record.get("employee_id", ""))
    return record


# Department functions
def create_department(store: dict[str, Any], data: DepartmentCreateRequest) -> Any:
    for dept in store["departments"].values():
        if dept["name"].lower() == data.name.lower():
            return None
    
    if data.manager_id and data.manager_id not in store["employees"]:
        return "Manager not found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "manager_id": data.manager_id,
        "created_at": now,
        "updated_at": now,
    }
    record["manager_name"] = _get_employee_name(store, data.manager_id) if data.manager_id else None
    record["employee_count"] = 0
    store["departments"][record_id] = record
    return record


def get_departments(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["departments"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    for item in items:
        item["employee_count"] = _count_employees_in_department(store, item["id"])
        if item.get("manager_id"):
            item["manager_name"] = _get_employee_name(store, item["manager_id"])
        else:
            item["manager_name"] = None
    
    items.sort(key=lambda i: i.get("name", "").lower())
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    record = store["departments"].get(department_id)
    if record:
        record["employee_count"] = _count_employees_in_department(store, department_id)
        if record.get("manager_id"):
            record["manager_name"] = _get_employee_name(store, record["manager_id"])
        else:
            record["manager_name"] = None
    return record


def update_department(store: dict[str, Any], department_id: str, data: DepartmentUpdateRequest) -> Any:
    record = store["departments"].get(department_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        for dept_id, dept in store["departments"].items():
            if dept_id != department_id and dept["name"].lower() == update_data["name"].lower():
                return "Department name already exists"
    
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store["employees"]:
            return "Manager not found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["employee_count"] = _count_employees_in_department(store, department_id)
    if record.get("manager_id"):
        record["manager_name"] = _get_employee_name(store, record["manager_id"])
    else:
        record["manager_name"] = None
    return record


def delete_department(store: dict[str, Any], department_id: str) -> Any:
    if department_id not in store["departments"]:
        return None
    
    active_count = _count_employees_in_department(store, department_id)
    if active_count > 0:
        return "Cannot delete department with active employees"
    
    del store["departments"][department_id]
    return True


# Dashboard functions
def get_dashboard_summary(
    store: dict[str, Any],
    date: Optional[date] = None,
    department_id: Optional[str] = None,
) -> dict:
    target_date = date or date.today() if date is None else date
    if target_date is None:
        from datetime import date as date_type
        target_date = date_type.today()
    
    employees = list(store["employees"].values())
    if department_id:
        employees = [e for e in employees if e.get("department_id") == department_id]
    
    active_employees = [e for e in employees if e.get("status") == "active"]
    total_employees = len(active_employees)
    
    employee_ids = {e["id"] for e in active_employees}
    
    attendance_records = [
        r for r in store["attendance_records"].values()
        if r.get("date") == target_date and r.get("employee_id") in employee_ids
    ]
    
    checked_in_count = sum(1 for r in attendance_records if r.get("check_in_time"))
    checked_out_count = sum(1 for r in attendance_records if r.get("check_out_time"))
    late_count = sum(1 for r in attendance_records if r.get("status") == "late")
    
    employees_with_records = {r["employee_id"] for r in attendance_records}
    absent_count = total_employees - len(employees_with_records)
    
    pending_corrections = sum(
        1 for cr in store["correction_requests"].values()
        if cr.get("status") == "pending"
    )
    
    return {
        "date": target_date,
        "total_employees": total_employees,
        "checked_in_count": checked_in_count,
        "checked_out_count": checked_out_count,
        "late_count": late_count,
        "absent_count": absent_count,
        "pending_corrections": pending_corrections,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["departments"]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create departments
    eng_dept_id = str(uuid.uuid4())
    store["departments"][eng_dept_id] = {
        "id": eng_dept_id,
        "name": "Engineering",
        "description": "Software development and engineering team",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    hr_dept_id = str(uuid.uuid4())
    store["departments"][hr_dept_id] = {
        "id": hr_dept_id,
        "name": "Human Resources",
        "description": "HR and people operations",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    sales_dept_id = str(uuid.uuid4())
    store["departments"][sales_dept_id] = {
        "id": sales_dept_id,
        "name": "Sales",
        "description": "Sales and business development",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create employees
    admin_id = str(uuid.uuid4())
    store["employees"][admin_id] = {
        "id": admin_id,
        "employee_number": "EMP-001",
        "email": "admin@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "System",
        "last_name": "Administrator",
        "department_id": hr_dept_id,
        "role": "system_admin",
        "phone": "+1-555-0100",
        "hire_date": today - timedelta(days=365),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    hr_manager_id = str(uuid.uuid4())
    store["employees"][hr_manager_id] = {
        "id": hr_manager_id,
        "employee_number": "EMP-002",
        "email": "sarah.johnson@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Sarah",
        "last_name": "Johnson",
        "department_id": hr_dept_id,
        "role": "hr_admin",
        "phone": "+1-555-0101",
        "hire_date": today - timedelta(days=300),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    eng_manager_id = str(uuid.uuid4())
    store["employees"][eng_manager_id] = {
        "id": eng_manager_id,
        "employee_number": "EMP-003",
        "email": "john.smith@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Smith",
        "department_id": eng_dept_id,
        "role": "manager",
        "phone": "+1-555-0102",
        "hire_date": today - timedelta(days=200),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    developer_id = str(uuid.uuid4())
    store["employees"][developer_id] = {
        "id": developer_id,
        "employee_number": "EMP-004",
        "email": "mike.wilson@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Mike",
        "last_name": "Wilson",
        "department_id": eng_dept_id,
        "role": "employee",
        "phone": "+1-555-0103",
        "hire_date": today - timedelta(days=100),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    sales_rep_id = str(uuid.uuid4())
    store["employees"][sales_rep_id] = {
        "id": sales_rep_id,
        "employee_number": "EMP-005",
        "email": "emily.davis@company.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Emily",
        "last_name": "Davis",
        "department_id": sales_dept_id,
        "role": "employee",
        "phone": "+1-555-0104",
        "hire_date": today - timedelta(days=50),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Update department managers
    store["departments"][hr_dept_id]["manager_id"] = hr_manager_id
    store["departments"][eng_dept_id]["manager_id"] = eng_manager_id
    
    # Create attendance records
    yesterday = today - timedelta(days=1)
    
    # Yesterday's attendance for developer
    record1_id = str(uuid.uuid4())
    check_in_time = datetime.combine(yesterday, time(8, 45, 0))
    check_out_time = datetime.combine(yesterday, time(17, 30, 0))
    duration = int((check_out_time - check_in_time).total_seconds() / 60)
    store["attendance_records"][record1_id] = {
        "id": record1_id,
        "employee_id": developer_id,
        "date": yesterday,
        "check_in_time": check_in_time,
        "check_out_time": check_out_time,
        "duration_minutes": duration,
        "status": "present",
        "notes": None,
        "created_at": check_in_time,
        "updated_at": check_out_time,
    }
    
    # Yesterday's late attendance for sales rep
    record2_id = str(uuid.uuid4())
    late_check_in = datetime.combine(yesterday, time(9, 30, 0))
    late_check_out = datetime.combine(yesterday, time(18, 0, 0))
    late_duration = int((late_check_out - late_check_in).total_seconds() / 60)
    store["attendance_records"][record2_id] = {
        "id": record2_id,
        "employee_id": sales_rep_id,
        "date": yesterday,
        "check_in_time": late_check_in,
        "check_out_time": late_check_out,
        "duration_minutes": late_duration,
        "status": "late",
        "notes": "Traffic delay",
        "created_at": late_check_in,
        "updated_at": late_check_out,
    }
    
    # Today's check-in for developer (no checkout yet)
    record3_id = str(uuid.uuid4())
    today_check_in = datetime.combine(today, time(8, 50, 0))
    store["attendance_records"][record3_id] = {
        "id": record3_id,
        "employee_id": developer_id,
        "date": today,
        "check_in_time": today_check_in,
        "check_out_time": None,
        "duration_minutes": None,
        "status": "present",
        "notes": None,
        "created_at": today_check_in,
        "updated_at": today_check_in,
    }
    
    # Create a correction request
    correction_id = str(uuid.uuid4())
    store["correction_requests"][correction_id] = {
        "id": correction_id,
        "employee_id": sales_rep_id,
        "attendance_record_id": record2_id,
        "attendance_date": yesterday,
        "correction_type": "check_in",
        "requested_check_in_time": datetime.combine(yesterday, time(8, 55, 0)),
        "requested_check_out_time": None,
        "reason": "Arrived on time but forgot to check in immediately due to urgent meeting",
        "status": "pending",
        "reviewed_by": None,
        "reviewer_name": None,
        "reviewer_notes": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }