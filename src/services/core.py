import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    EmployeeCreate, EmployeeUpdate, CheckInRequest, CheckOutRequest,
    LeaveRequestCreate, LeaveRequestUpdate, LeaveDecisionRequest, LeaveBalanceUpdate
)

EMPLOYEES = "employees"
ATTENDANCE = "attendance"
LEAVE_REQUESTS = "leave_requests"
LEAVE_BALANCES = "leave_balances"


def _get_manager_name(store: dict[str, Any], manager_id: Optional[str]) -> Optional[str]:
    if not manager_id:
        return None
    manager = store[EMPLOYEES].get(manager_id)
    return manager["full_name"] if manager else None


def _get_employee_name(store: dict[str, Any], employee_id: str) -> str:
    employee = store[EMPLOYEES].get(employee_id)
    return employee["full_name"] if employee else "Unknown"


def _calculate_business_days(start_date: date, end_date: date) -> int:
    if end_date < start_date:
        return 0
    total_days = 0
    current = start_date
    while current <= end_date:
        if current.weekday() < 5:
            total_days += 1
        current += timedelta(days=1)
    return total_days


def _enrich_employee(store: dict[str, Any], record: dict) -> dict:
    enriched = record.copy()
    enriched["manager_name"] = _get_manager_name(store, record.get("manager_id"))
    return enriched


def _enrich_attendance(store: dict[str, Any], record: dict) -> dict:
    enriched = record.copy()
    enriched["employee_name"] = _get_employee_name(store, record.get("employee_id"))
    return enriched


def _enrich_leave_request(store: dict[str, Any], record: dict) -> dict:
    enriched = record.copy()
    enriched["employee_name"] = _get_employee_name(store, record.get("employee_id"))
    enriched["reviewer_name"] = _get_employee_name(store, record.get("reviewer_id")) if record.get("reviewer_id") else None
    return enriched


def _enrich_leave_balance(store: dict[str, Any], record: dict) -> dict:
    enriched = record.copy()
    enriched["employee_name"] = _get_employee_name(store, record.get("employee_id"))
    enriched["annual_remaining"] = enriched["annual_total"] - enriched["annual_used"]
    enriched["sick_remaining"] = enriched["sick_total"] - enriched["sick_used"]
    enriched["personal_remaining"] = enriched["personal_total"] - enriched["personal_used"]
    return enriched


# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    for emp in store[EMPLOYEES].values():
        if emp["email"].lower() == data.email.lower():
            return {"error": "Email already exists", "status_code": 400}
    
    if data.manager_id:
        if data.manager_id not in store[EMPLOYEES]:
            return {"error": "Manager not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "full_name": data.full_name,
        "department": data.department,
        "role": data.role,
        "manager_id": data.manager_id,
        "phone": data.phone,
        "hire_date": data.hire_date,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][record_id] = record
    
    current_year = datetime.utcnow().year
    balance_id = str(uuid.uuid4())
    balance = {
        "id": balance_id,
        "employee_id": record_id,
        "year": current_year,
        "annual_total": 20.0,
        "annual_used": 0.0,
        "sick_total": 10.0,
        "sick_used": 0.0,
        "personal_total": 5.0,
        "personal_used": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[LEAVE_BALANCES][balance_id] = balance
    
    return _enrich_employee(store, record)


def get_employees(
    store: dict[str, Any],
    search: str = None,
    department: str = None,
    role: str = None,
    status: str = None,
    sort_by: str = "full_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[EMPLOYEES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("full_name", "").lower() or search_lower in i.get("email", "").lower()]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_employee(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    record = store[EMPLOYEES].get(employee_id)
    if not record:
        return None
    return _enrich_employee(store, record)


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    record = store[EMPLOYEES].get(employee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store[EMPLOYEES]:
            return {"error": "Manager not found", "status_code": 404}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_employee(store, record)


def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    record = store[EMPLOYEES].get(employee_id)
    if not record:
        return False
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Attendance functions
def check_in(store: dict[str, Any], data: CheckInRequest) -> dict:
    if data.employee_id not in store[EMPLOYEES]:
        return {"error": "Employee not found", "status_code": 404}
    
    today = date.today()
    for att in store[ATTENDANCE].values():
        if att["employee_id"] == data.employee_id and att["date"] == today:
            return {"error": "Already checked in today", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "date": today,
        "check_in_time": now,
        "check_out_time": None,
        "hours_worked": None,
        "status": "checked_in",
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE][record_id] = record
    
    return _enrich_attendance(store, record)


def check_out(store: dict[str, Any], attendance_id: str, data: CheckOutRequest) -> Optional[dict]:
    record = store[ATTENDANCE].get(attendance_id)
    if not record:
        return None
    
    if record["status"] != "checked_in":
        return {"error": "Not checked in or already checked out", "status_code": 422}
    
    now = datetime.utcnow()
    check_in_time = record["check_in_time"]
    
    if isinstance(check_in_time, datetime):
        delta = now - check_in_time
        hours_worked = round(delta.total_seconds() / 3600, 2)
    else:
        hours_worked = 0.0
    
    record["check_out_time"] = now
    record["hours_worked"] = hours_worked
    record["status"] = "checked_out"
    if data.notes:
        existing_notes = record.get("notes") or ""
        record["notes"] = f"{existing_notes} | Checkout: {data.notes}" if existing_notes else data.notes
    record["updated_at"] = now
    
    return _enrich_attendance(store, record)


def get_attendance_records(
    store: dict[str, Any],
    employee_id: str = None,
    date_from: str = None,
    date_to: str = None,
    status: str = None,
    sort_by: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ATTENDANCE].values())
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("date") and i["date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("date") and i["date"] <= to_date]
        except ValueError:
            pass
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_attendance(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_attendance_summary(store: dict[str, Any], date_str: str = None) -> dict:
    if date_str:
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            target_date = date.today()
    else:
        target_date = date.today()
    
    active_employees = [e for e in store[EMPLOYEES].values() if e.get("status") == "active"]
    total_employees = len(active_employees)
    
    today_attendance = [a for a in store[ATTENDANCE].values() if a.get("date") == target_date]
    
    checked_in = sum(1 for a in today_attendance if a.get("status") == "checked_in")
    checked_out = sum(1 for a in today_attendance if a.get("status") == "checked_out")
    
    employees_with_attendance = {a["employee_id"] for a in today_attendance}
    absent = total_employees - len(employees_with_attendance)
    
    approved_leaves = [
        lr for lr in store[LEAVE_REQUESTS].values()
        if lr.get("status") == "approved"
        and lr.get("start_date") <= target_date <= lr.get("end_date")
    ]
    on_leave = len(approved_leaves)
    
    completed_records = [a for a in today_attendance if a.get("hours_worked") is not None]
    if completed_records:
        avg_hours = round(sum(a["hours_worked"] for a in completed_records) / len(completed_records), 2)
    else:
        avg_hours = None
    
    return {
        "date": target_date,
        "total_employees": total_employees,
        "checked_in": checked_in,
        "checked_out": checked_out,
        "absent": max(0, absent - on_leave),
        "on_leave": on_leave,
        "average_hours_worked": avg_hours
    }


# Leave Request functions
def create_leave_request(store: dict[str, Any], data: LeaveRequestCreate) -> dict:
    if data.employee_id not in store[EMPLOYEES]:
        return {"error": "Employee not found", "status_code": 404}
    
    if data.end_date < data.start_date:
        return {"error": "End date must be after start date", "status_code": 400}
    
    total_days = _calculate_business_days(data.start_date, data.end_date)
    if total_days <= 0:
        return {"error": "Leave must include at least one business day", "status_code": 400}
    
    for lr in store[LEAVE_REQUESTS].values():
        if (lr["employee_id"] == data.employee_id and
            lr["status"] == "approved" and
            not (data.end_date < lr["start_date"] or data.start_date > lr["end_date"])):
            return {"error": "Overlapping approved leave exists", "status_code": 400}
    
    if data.leave_type != "unpaid":
        current_year = data.start_date.year
        balance = None
        for b in store[LEAVE_BALANCES].values():
            if b["employee_id"] == data.employee_id and b["year"] == current_year:
                balance = b
                break
        
        if balance:
            leave_type_total = f"{data.leave_type}_total"
            leave_type_used = f"{data.leave_type}_used"
            remaining = balance.get(leave_type_total, 0) - balance.get(leave_type_used, 0)
            if total_days > remaining:
                return {"error": f"Insufficient {data.leave_type} leave balance", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": data.employee_id,
        "leave_type": data.leave_type,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "total_days": total_days,
        "reason": data.reason,
        "status": "pending",
        "reviewer_id": None,
        "reviewer_comment": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[LEAVE_REQUESTS][record_id] = record
    
    return _enrich_leave_request(store, record)


def get_leave_requests(
    store: dict[str, Any],
    employee_id: str = None,
    status: str = None,
    leave_type: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[LEAVE_REQUESTS].values())
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("start_date") and i["start_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("start_date") and i["start_date"] <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_leave_request(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_leave_request(store: dict[str, Any], leave_request_id: str) -> Optional[dict]:
    record = store[LEAVE_REQUESTS].get(leave_request_id)
    if not record:
        return None
    return _enrich_leave_request(store, record)


def update_leave_request(store: dict[str, Any], leave_request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    record = store[LEAVE_REQUESTS].get(leave_request_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "changes_requested"]:
        return {"error": "Cannot update reviewed leave request", "status_code": 422}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    if "start_date" in update_data or "end_date" in update_data:
        record["total_days"] = _calculate_business_days(record["start_date"], record["end_date"])
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_leave_request(store, record)


def delete_leave_request(store: dict[str, Any], leave_request_id: str) -> Optional[bool]:
    record = store[LEAVE_REQUESTS].get(leave_request_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "changes_requested"]:
        return {"error": "Cannot delete reviewed leave request", "status_code": 422}
    
    del store[LEAVE_REQUESTS][leave_request_id]
    return True


def approve_leave_request(store: dict[str, Any], leave_request_id: str, data: LeaveDecisionRequest) -> Optional[dict]:
    record = store[LEAVE_REQUESTS].get(leave_request_id)
    if not record:
        return None
    
    if data.reviewer_id not in store[EMPLOYEES]:
        return {"error": "Reviewer not found", "status_code": 404}
    
    if record["status"] in ["approved", "rejected"]:
        return {"error": "Leave request already reviewed", "status_code": 422}
    
    if record["leave_type"] != "unpaid":
        current_year = record["start_date"].year
        for b in store[LEAVE_BALANCES].values():
            if b["employee_id"] == record["employee_id"] and b["year"] == current_year:
                leave_type_used = f"{record['leave_type']}_used"
                b[leave_type_used] = b.get(leave_type_used, 0) + record["total_days"]
                b["updated_at"] = datetime.utcnow()
                break
    
    now = datetime.utcnow()
    record["status"] = "approved"
    record["reviewer_id"] = data.reviewer_id
    record["reviewer_comment"] = data.comment
    record["reviewed_at"] = now
    record["updated_at"] = now
    
    return _enrich_leave_request(store, record)


def reject_leave_request(store: dict[str, Any], leave_request_id: str, data: LeaveDecisionRequest) -> Optional[dict]:
    record = store[LEAVE_REQUESTS].get(leave_request_id)
    if not record:
        return None
    
    if data.reviewer_id not in store[EMPLOYEES]:
        return {"error": "Reviewer not found", "status_code": 404}
    
    if record["status"] in ["approved", "rejected"]:
        return {"error": "Leave request already reviewed", "status_code": 422}
    
    now = datetime.utcnow()
    record["status"] = "rejected"
    record["reviewer_id"] = data.reviewer_id
    record["reviewer_comment"] = data.comment
    record["reviewed_at"] = now
    record["updated_at"] = now
    
    return _enrich_leave_request(store, record)


def request_changes_leave_request(store: dict[str, Any], leave_request_id: str, data: LeaveDecisionRequest) -> Optional[dict]:
    record = store[LEAVE_REQUESTS].get(leave_request_id)
    if not record:
        return None
    
    if data.reviewer_id not in store[EMPLOYEES]:
        return {"error": "Reviewer not found", "status_code": 404}
    
    if record["status"] in ["approved", "rejected"]:
        return {"error": "Leave request already reviewed", "status_code": 422}
    
    now = datetime.utcnow()
    record["status"] = "changes_requested"
    record["reviewer_id"] = data.reviewer_id
    record["reviewer_comment"] = data.comment
    record["reviewed_at"] = now
    record["updated_at"] = now
    
    return _enrich_leave_request(store, record)


# Leave Balance functions
def get_leave_balances(
    store: dict[str, Any],
    employee_id: str = None,
    year: int = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[LEAVE_BALANCES].values())
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if year:
        items = [i for i in items if i.get("year") == year]
    
    items.sort(key=lambda i: (i.get("year", 0), i.get("created_at") or datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_leave_balance(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_leave_balance(store: dict[str, Any], employee_id: str, year: int = None) -> Optional[dict]:
    if employee_id not in store[EMPLOYEES]:
        return None
    
    target_year = year or datetime.utcnow().year
    
    for b in store[LEAVE_BALANCES].values():
        if b["employee_id"] == employee_id and b["year"] == target_year:
            return _enrich_leave_balance(store, b)
    
    now = datetime.utcnow()
    balance_id = str(uuid.uuid4())
    balance = {
        "id": balance_id,
        "employee_id": employee_id,
        "year": target_year,
        "annual_total": 20.0,
        "annual_used": 0.0,
        "sick_total": 10.0,
        "sick_used": 0.0,
        "personal_total": 5.0,
        "personal_used": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[LEAVE_BALANCES][balance_id] = balance
    
    return _enrich_leave_balance(store, balance)


def update_leave_balance(store: dict[str, Any], employee_id: str, data: LeaveBalanceUpdate) -> Optional[dict]:
    if employee_id not in store[EMPLOYEES]:
        return None
    
    target_year = data.year or datetime.utcnow().year
    
    balance = None
    for b in store[LEAVE_BALANCES].values():
        if b["employee_id"] == employee_id and b["year"] == target_year:
            balance = b
            break
    
    if not balance:
        now = datetime.utcnow()
        balance_id = str(uuid.uuid4())
        balance = {
            "id": balance_id,
            "employee_id": employee_id,
            "year": target_year,
            "annual_total": 20.0,
            "annual_used": 0.0,
            "sick_total": 10.0,
            "sick_used": 0.0,
            "personal_total": 5.0,
            "personal_used": 0.0,
            "created_at": now,
            "updated_at": now,
        }
        store[LEAVE_BALANCES][balance_id] = balance
    
    update_data = data.model_dump(exclude_unset=True)
    update_data.pop("year", None)
    
    for field, value in update_data.items():
        balance[field] = value
    balance["updated_at"] = datetime.utcnow()
    
    return _enrich_leave_balance(store, balance)


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[EMPLOYEES]:
        return
    
    now = datetime.utcnow()
    current_year = now.year
    
    admin_id = str(uuid.uuid4())
    admin = {
        "id": admin_id,
        "email": "admin@company.com",
        "full_name": "Sarah Johnson",
        "department": "Human Resources",
        "role": "admin",
        "manager_id": None,
        "phone": "+1-555-0101",
        "hire_date": date.today() - timedelta(days=1095),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][admin_id] = admin
    
    manager_id = str(uuid.uuid4())
    manager = {
        "id": manager_id,
        "email": "michael.chen@company.com",
        "full_name": "Michael Chen",
        "department": "Engineering",
        "role": "manager",
        "manager_id": admin_id,
        "phone": "+1-555-0102",
        "hire_date": date.today() - timedelta(days=730),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][manager_id] = manager
    
    emp1_id = str(uuid.uuid4())
    emp1 = {
        "id": emp1_id,
        "email": "emily.davis@company.com",
        "full_name": "Emily Davis",
        "department": "Engineering",
        "role": "employee",
        "manager_id": manager_id,
        "phone": "+1-555-0103",
        "hire_date": date.today() - timedelta(days=365),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][emp1_id] = emp1
    
    emp2_id = str(uuid.uuid4())
    emp2 = {
        "id": emp2_id,
        "email": "james.wilson@company.com",
        "full_name": "James Wilson",
        "department": "Marketing",
        "role": "employee",
        "manager_id": admin_id,
        "phone": "+1-555-0104",
        "hire_date": date.today() - timedelta(days=180),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][emp2_id] = emp2
    
    emp3_id = str(uuid.uuid4())
    emp3 = {
        "id": emp3_id,
        "email": "lisa.martinez@company.com",
        "full_name": "Lisa Martinez",
        "department": "Engineering",
        "role": "employee",
        "manager_id": manager_id,
        "phone": None,
        "hire_date": date.today() - timedelta(days=90),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES][emp3_id] = emp3
    
    for emp_id in [admin_id, manager_id, emp1_id, emp2_id, emp3_id]:
        balance_id = str(uuid.uuid4())
        balance = {
            "id": balance_id,
            "employee_id": emp_id,
            "year": current_year,
            "annual_total": 20.0,
            "annual_used": 0.0,
            "sick_total": 10.0,
            "sick_used": 0.0,
            "personal_total": 5.0,
            "personal_used": 0.0,
            "created_at": now,
            "updated_at": now,
        }
        store[LEAVE_BALANCES][balance_id] = balance
    
    att1_id = str(uuid.uuid4())
    att1 = {
        "id": att1_id,
        "employee_id": emp1_id,
        "date": date.today(),
        "check_in_time": datetime.combine(date.today(), datetime.min.time()) + timedelta(hours=8, minutes=30),
        "check_out_time": None,
        "hours_worked": None,
        "status": "checked_in",
        "notes": "Working on project deadline",
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE][att1_id] = att1
    
    att2_id = str(uuid.uuid4())
    yesterday = date.today() - timedelta(days=1)
    att2 = {
        "id": att2_id,
        "employee_id": manager_id,
        "date": yesterday,
        "check_in_time": datetime.combine(yesterday, datetime.min.time()) + timedelta(hours=9),
        "check_out_time": datetime.combine(yesterday, datetime.min.time()) + timedelta(hours=17, minutes=30),
        "hours_worked": 8.5,
        "status": "checked_out",
        "notes": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[ATTENDANCE][att2_id] = att2
    
    lr1_id = str(uuid.uuid4())
    lr1 = {
        "id": lr1_id,
        "employee_id": emp2_id,
        "leave_type": "annual",
        "start_date": date.today() + timedelta(days=14),
        "end_date": date.today() + timedelta(days=18),
        "total_days": 5,
        "reason": "Family vacation",
        "status": "pending",
        "reviewer_id": None,
        "reviewer_comment": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[LEAVE_REQUESTS][lr1_id] = lr1
    
    lr2_id = str(uuid.uuid4())
    lr2 = {
        "id": lr2_id,
        "employee_id": emp1_id,
        "leave_type": "sick",
        "start_date": date.today() - timedelta(days=7),
        "end_date": date.today() - timedelta(days=6),
        "total_days": 2,
        "reason": "Doctor appointment and recovery",
        "status": "approved",
        "reviewer_id": manager_id,
        "reviewer_comment": "Get well soon!",
        "reviewed_at": now - timedelta(days=8),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=8),
    }
    store[LEAVE_REQUESTS][lr2_id] = lr2
    
    for b in store[LEAVE_BALANCES].values():
        if b["employee_id"] == emp1_id and b["year"] == current_year:
            b["sick_used"] = 2.0
            break