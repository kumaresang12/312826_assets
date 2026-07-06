import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional, List
from src.schemas import (
    EmployeeCreate, LeaveRequestRequest, BlackoutDateRequest,
    LeaveBalanceResponse, CalendarEventResponse, ApprovalResponse
)
from src.database import get_store

# Collection keys
EMPLOYEES_KEY = "employees"
LEAVE_REQUESTS_KEY = "leave_requests"
LEAVE_BALANCES_KEY = "leave_balances"
APPROVALS_KEY = "approvals"
BLACKOUT_DATES_KEY = "blackout_dates"

# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    # Check unique constraints
    for emp in store[EMPLOYEES_KEY].values():
        if emp["employee_id"] == data.employee_id:
            raise ValueError("Employee ID already exists")
        if emp["email"] == data.email:
            raise ValueError("Email already exists")
    
    # Validate manager exists if provided
    if data.manager_id:
        manager = store[EMPLOYEES_KEY].get(data.manager_id)
        if not manager or manager["role"] not in ["manager", "hr_admin", "system_admin"]:
            raise ValueError("Invalid manager ID")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES_KEY][record_id] = record
    
    # Initialize leave balances
    _initialize_leave_balances(store, record_id)
    
    return _enrich_employee(store, record)

def get_employees(store: dict[str, Any], search: str = None, department: str = None,
                 manager_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EMPLOYEES_KEY].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() 
                or search_lower in i.get("email", "").lower()]
    
    # Filters
    if department:
        items = [i for i in items if i.get("department") == department]
    if manager_id:
        items = [i for i in items if i.get("manager_id") == manager_id]
    
    # Sort by last name
    items.sort(key=lambda i: i.get("last_name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Enrich with manager names
    enriched = [_enrich_employee(store, emp) for emp in paginated]
    
    return {
        "employees": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    record = store[EMPLOYEES_KEY].get(employee_id)
    if not record:
        return None
    return _enrich_employee(store, record)

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeCreate) -> Optional[dict]:
    record = store[EMPLOYEES_KEY].get(employee_id)
    if not record:
        return None
    
    # Validate manager exists if provided
    if data.manager_id and data.manager_id != record.get("manager_id"):
        manager = store[EMPLOYEES_KEY].get(data.manager_id)
        if not manager or manager["role"] not in ["manager", "hr_admin", "system_admin"]:
            raise ValueError("Invalid manager ID")
    
    # Check unique constraints (excluding current record)
    for emp_id, emp in store[EMPLOYEES_KEY].items():
        if emp_id != employee_id:
            if emp["employee_id"] == data.employee_id:
                raise ValueError("Employee ID already exists")
            if emp["email"] == data.email:
                raise ValueError("Email already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_employee(store, record)

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store[EMPLOYEES_KEY]:
        return False
    
    # Cancel all pending leave requests
    for req in store[LEAVE_REQUESTS_KEY].values():
        if req["employee_id"] == employee_id and req["status"] == "pending":
            req["status"] = "cancelled"
            req["updated_at"] = datetime.utcnow()
    
    del store[EMPLOYEES_KEY][employee_id]
    return True

def get_employee_balance(store: dict[str, Any], employee_id: str) -> List[LeaveBalanceResponse]:
    current_year = date.today().year
    balances = []
    
    for balance in store[LEAVE_BALANCES_KEY].values():
        if balance["employee_id"] == employee_id and balance["year"] == current_year:
            remaining = balance["total_days"] - balance["used_days"]
            balance_response = LeaveBalanceResponse(
                leave_type=balance["leave_type"],
                total_days=balance["total_days"],
                used_days=balance["used_days"],
                remaining_days=remaining,
                accrued_this_year=balance["accrued_this_year"],
                carried_over=balance.get("carried_over", Decimal("0"))
            )
            balances.append(balance_response)
    
    return balances

# Leave Request functions
def create_leave_request(store: dict[str, Any], data: LeaveRequestRequest) -> dict:
    # Validate employee exists
    if not store[EMPLOYEES_KEY].get(data.employee_id):
        raise ValueError("Employee not found")
    
    # Validate dates
    if data.end_date < data.start_date:
        raise ValueError("End date must be after start date")
    
    # Check balance availability
    if not _check_leave_balance(store, data.employee_id, data.leave_type, data.start_date, data.end_date, data.half_day):
        raise ValueError("Insufficient leave balance")
    
    # Check blackout dates
    if _conflicts_with_blackout(store, data.employee_id, data.start_date, data.end_date):
        raise ValueError("Request conflicts with blackout dates")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    days_requested = _calculate_business_days(data.start_date, data.end_date, data.half_day)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "days_requested": days_requested,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[LEAVE_REQUESTS_KEY][record_id] = record
    
    # Create approval workflow
    _create_approval_workflow(store, record)
    
    return _enrich_leave_request(store, record)

def get_leave_requests(store: dict[str, Any], employee_id: str = None, status: str = None,
                      leave_type: str = None, start_date_from: date = None, start_date_to: date = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LEAVE_REQUESTS_KEY].values())
    
    # Filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    if start_date_from:
        items = [i for i in items if date.fromisoformat(i.get("start_date")) >= start_date_from]
    if start_date_to:
        items = [i for i in items if date.fromisoformat(i.get("start_date")) <= start_date_to]
    
    # Sort by submission date desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Enrich with employee names
    enriched = [_enrich_leave_request(store, req) for req in paginated]
    
    return {
        "leave_requests": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[LEAVE_REQUESTS_KEY].get(request_id)
    if not record:
        return None
    return _enrich_leave_request(store, record)

def update_leave_request(store: dict[str, Any], request_id: str, data: LeaveRequestRequest) -> Optional[dict]:
    record = store[LEAVE_REQUESTS_KEY].get(request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise ValueError("Only pending requests can be modified")
    
    # Validate dates
    if data.end_date < data.start_date:
        raise ValueError("End date must be after start date")
    
    # Check balance availability
    if not _check_leave_balance(store, data.employee_id, data.leave_type, data.start_date, data.end_date, data.half_day):
        raise ValueError("Insufficient leave balance")
    
    days_requested = _calculate_business_days(data.start_date, data.end_date, data.half_day)
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["days_requested"] = days_requested
    record["updated_at"] = datetime.utcnow()
    
    # Reset approvals if dates changed
    if (record["start_date"] != data.start_date or 
        record["end_date"] != data.end_date or
        record["leave_type"] != data.leave_type):
        _reset_approvals(store, request_id)
    
    return _enrich_leave_request(store, record)

def cancel_leave_request(store: dict[str, Any], request_id: str) -> bool:
    record = store[LEAVE_REQUESTS_KEY].get(request_id)
    if not record:
        return False
    
    # If previously approved, restore leave balance
    if record["status"] == "approved":
        _restore_leave_balance(store, record)
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True

def approve_leave_request(store: dict[str, Any], request_id: str, approver_id: str, comments: str = None) -> Optional[dict]:
    record = store[LEAVE_REQUESTS_KEY].get(request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise ValueError("Request is not pending")
    
    approver = store[EMPLOYEES_KEY].get(approver_id)
    if not approver:
        raise ValueError("Approver not found")
    
    # Validate approver role
    required_level = _get_required_approval_level(record["leave_type"])
    if required_level == "manager" and approver["role"] not in ["manager", "hr_admin", "system_admin"]:
        raise ValueError("Insufficient approval permissions")
    if required_level == "hr" and approver["role"] not in ["hr_admin", "system_admin"]:
        raise ValueError("Insufficient approval permissions")
    
    now = datetime.utcnow()
    record["status"] = "approved"
    record["approved_by"] = approver_id
    record["approved_at"] = now
    record["updated_at"] = now
    if comments:
        record["comments"] = comments
    
    # Update leave balance
    _deduct_leave_balance(store, record)
    
    return _enrich_leave_request(store, record)

def reject_leave_request(store: dict[str, Any], request_id: str, approver_id: str, reason: str) -> Optional[dict]:
    record = store[LEAVE_REQUESTS_KEY].get(request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise ValueError("Request is not pending")
    
    approver = store[EMPLOYEES_KEY].get(approver_id)
    if not approver:
        raise ValueError("Approver not found")
    
    now = datetime.utcnow()
    record["status"] = "rejected"
    record["rejection_reason"] = reason
    record["updated_at"] = now
    
    return _enrich_leave_request(store, record)

# Calendar functions
def get_calendar(store: dict[str, Any], start_date: date, end_date: date, 
                team_id: str = None, department: str = None) -> List[CalendarEventResponse]:
    events = []
    
    for request in store[LEAVE_REQUESTS_KEY].values():
        if request["status"] != "approved":
            continue
            
        req_start = date.fromisoformat(request["start_date"])
        req_end = date.fromisoformat(request["end_date"])
        
        # Check if request overlaps with date range
        if req_end < start_date or req_start > end_date:
            continue
        
        employee = store[EMPLOYEES_KEY].get(request["employee_id"])
        if not employee:
            continue
            
        # Filter by department
        if department and employee.get("department") != department:
            continue
            
        # Filter by team (using manager_id as team_id)
        if team_id and employee.get("manager_id") != team_id:
            continue
        
        event = CalendarEventResponse(
            employee_id=employee["id"],
            employee_name=f"{employee['first_name']} {employee['last_name']}",
            department=employee.get("department"),
            leave_type=request["leave_type"],
            start_date=req_start,
            end_date=req_end,
            status=request["status"],
            half_day=request.get("half_day", False)
        )
        events.append(event)
    
    return events

# Approval functions
def get_pending_approvals(store: dict[str, Any], approver_id: str = None, approval_level: str = None,
                         overdue_only: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPROVALS_KEY].values())
    
    # Filter pending only
    items = [i for i in items if i.get("status") == "pending"]
    
    # Filters
    if approver_id:
        items = [i for i in items if i.get("approver_id") == approver_id]
    if approval_level:
        items = [i for i in items if i.get("approval_level") == approval_level]
    if overdue_only:
        now = datetime.utcnow()
        items = [i for i in items if datetime.fromisoformat(i.get("due_at")) < now]
    
    # Sort by due date
    items.sort(key=lambda i: datetime.fromisoformat(i.get("due_at", "1900-01-01T00:00:00")))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Enrich with request details
    enriched = [_enrich_approval(store, approval) for approval in paginated]
    
    return {
        "approvals": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Blackout Date functions
def create_blackout_date(store: dict[str, Any], data: BlackoutDateRequest) -> dict:
    # Validate dates
    if data.end_date < data.start_date:
        raise ValueError("End date must be after start date")
    
    # Check for overlaps
    for blackout in store[BLACKOUT_DATES_KEY].values():
        existing_start = date.fromisoformat(blackout["start_date"])
        existing_end = date.fromisoformat(blackout["end_date"])
        
        # Check if dates overlap
        if (data.start_date <= existing_end and data.end_date >= existing_start):
            # Check if same scope (department or all)
            if (blackout.get("applies_to_all") == data.applies_to_all and 
                blackout.get("department") == data.department):
                raise ValueError("Blackout dates overlap")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_by": None,  # Would be set from authenticated user
        "created_at": now,
        "updated_at": now,
    }
    store[BLACKOUT_DATES_KEY][record_id] = record
    return record

def get_blackout_dates(store: dict[str, Any], year: int = None, department: str = None) -> List[dict]:
    items = list(store[BLACKOUT_DATES_KEY].values())
    
    # Filter by year
    if year:
        items = [i for i in items 
                if date.fromisoformat(i["start_date"]).year == year or 
                   date.fromisoformat(i["end_date"]).year == year]
    
    # Filter by department
    if department:
        items = [i for i in items 
                if i.get("applies_to_all") or i.get("department") == department]
    
    # Sort by start date
    items.sort(key=lambda i: date.fromisoformat(i["start_date"]))
    
    return items

def delete_blackout_date(store: dict[str, Any], blackout_id: str) -> bool:
    if blackout_id not in store[BLACKOUT_DATES_KEY]:
        return False
    del store[BLACKOUT_DATES_KEY][blackout_id]
    return True

# Helper functions
def _enrich_employee(store: dict[str, Any], employee: dict) -> dict:
    enriched = employee.copy()
    if employee.get("manager_id"):
        manager = store[EMPLOYEES_KEY].get(employee["manager_id"])
        if manager:
            enriched["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
    return enriched

def _enrich_leave_request(store: dict[str, Any], request: dict) -> dict:
    enriched = request.copy()
    employee = store[EMPLOYEES_KEY].get(request["employee_id"])
    if employee:
        enriched["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
    
    if request.get("approved_by"):
        approver = store[EMPLOYEES_KEY].get(request["approved_by"])
        if approver:
            enriched["approved_by"] = f"{approver['first_name']} {approver['last_name']}"
    
    return enriched

def _enrich_approval(store: dict[str, Any], approval: dict) -> dict:
    enriched = approval.copy()
    
    # Get leave request details
    request = store[LEAVE_REQUESTS_KEY].get(approval["leave_request_id"])
    if request:
        employee = store[EMPLOYEES_KEY].get(request["employee_id"])
        if employee:
            enriched["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
            enriched["department"] = employee.get("department")
        enriched["leave_type"] = request["leave_type"]
        enriched["start_date"] = request["start_date"]
        enriched["end_date"] = request["end_date"]
        enriched["days_requested"] = request["days_requested"]
        enriched["reason"] = request["reason"]
        enriched["submitted_at"] = request["created_at"]
    
    # Calculate if overdue
    due_at = datetime.fromisoformat(approval["due_at"])
    enriched["is_overdue"] = due_at < datetime.utcnow()
    
    return enriched

def _initialize_leave_balances(store: dict[str, Any], employee_id: str):
    current_year = date.today().year
    leave_types = ["annual", "sick", "maternity", "paternity", "compassionate"]
    default_allocations = {
        "annual": Decimal("20"),
        "sick": Decimal("12"),
        "maternity": Decimal("126"),  # 6 months
        "paternity": Decimal("14"),   # 2 weeks
        "compassionate": Decimal("3")
    }
    
    for leave_type in leave_types:
        balance_id = str(uuid.uuid4())
        now = datetime.utcnow()
        balance = {
            "id": balance_id,
            "employee_id": employee_id,
            "leave_type": leave_type,
            "total_days": default_allocations[leave_type],
            "used_days": Decimal("0"),
            "accrued_this_year": default_allocations[leave_type],
            "carried_over": Decimal("0"),
            "year": current_year,
            "created_at": now,
            "updated_at": now,
        }
        store[LEAVE_BALANCES_KEY][balance_id] = balance

def _calculate_business_days(start_date: date, end_date: date, half_day: bool = False) -> Decimal:
    if start_date == end_date:
        return Decimal("0.5") if half_day else Decimal("1")
    
    days = 0
    current = start_date
    while current <= end_date:
        if current.weekday() < 5:  # Monday to Friday
            days += 1
        current += timedelta(days=1)
    
    if half_day and days == 1:
        return Decimal("0.5")
    
    return Decimal(str(days))

def _check_leave_balance(store: dict[str, Any], employee_id: str, leave_type: str, 
                        start_date: date, end_date: date, half_day: bool) -> bool:
    days_requested = _calculate_business_days(start_date, end_date, half_day)
    current_year = date.today().year
    
    for balance in store[LEAVE_BALANCES_KEY].values():
        if (balance["employee_id"] == employee_id and 
            balance["leave_type"] == leave_type and 
            balance["year"] == current_year):
            remaining = balance["total_days"] - balance["used_days"]
            return remaining >= days_requested
    
    return False

def _deduct_leave_balance(store: dict[str, Any], request: dict):
    current_year = date.today().year
    
    for balance in store[LEAVE_BALANCES_KEY].values():
        if (balance["employee_id"] == request["employee_id"] and 
            balance["leave_type"] == request["leave_type"] and 
            balance["year"] == current_year):
            balance["used_days"] += request["days_requested"]
            balance["updated_at"] = datetime.utcnow()
            break

def _restore_leave_balance(store: dict[str, Any], request: dict):
    current_year = date.today().year
    
    for balance in store[LEAVE_BALANCES_KEY].values():
        if (balance["employee_id"] == request["employee_id"] and 
            balance["leave_type"] == request["leave_type"] and 
            balance["year"] == current_year):
            balance["used_days"] -= request["days_requested"]
            if balance["used_days"] < 0:
                balance["used_days"] = Decimal("0")
            balance["updated_at"] = datetime.utcnow()
            break

def _conflicts_with_blackout(store: dict[str, Any], employee_id: str, start_date: date, end_date: date) -> bool:
    employee = store[EMPLOYEES_KEY].get(employee_id)
    if not employee:
        return False
    
    for blackout in store[BLACKOUT_DATES_KEY].values():
        blackout_start = date.fromisoformat(blackout["start_date"])
        blackout_end = date.fromisoformat(blackout["end_date"])
        
        # Check if dates overlap
        if start_date <= blackout_end and end_date >= blackout_start:
            # Check if blackout applies to this employee
            if blackout.get("applies_to_all") or blackout.get("department") == employee.get("department"):
                return True
    
    return False

def _create_approval_workflow(store: dict[str, Any], request: dict):
    employee = store[EMPLOYEES_KEY].get(request["employee_id"])
    if not employee:
        return
    
    approval_levels = _get_approval_workflow(request["leave_type"])
    
    for level in approval_levels:
        approval_id = str(uuid.uuid4())
        now = datetime.utcnow()
        due_at = now + timedelta(days=3)  # 3 days to respond
        
        # Determine approver
        approver_id = None
        if level == "manager" and employee.get("manager_id"):
            approver_id = employee["manager_id"]
        
        approval = {
            "id": approval_id,
            "leave_request_id": request["id"],
            "approver_id": approver_id,
            "approval_level": level,
            "status": "pending",
            "due_at": due_at.isoformat(),
            "created_at": now,
            "updated_at": now,
        }
        store[APPROVALS_KEY][approval_id] = approval

def _get_approval_workflow(leave_type: str) -> List[str]:
    workflows = {
        "annual": ["manager"],
        "sick": ["manager"],
        "maternity": ["manager", "hr"],
        "paternity": ["manager", "hr"],
        "compassionate": ["manager", "hr"]
    }
    return workflows.get(leave_type, ["manager"])

def _get_required_approval_level(leave_type: str) -> str:
    if leave_type in ["maternity", "paternity", "compassionate"]:
        return "hr"
    return "manager"

def _reset_approvals(store: dict[str, Any], request_id: str):
    for approval in store[APPROVALS_KEY].values():
        if approval["leave_request_id"] == request_id:
            approval["status"] = "pending"
            approval["updated_at"] = datetime.utcnow()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[EMPLOYEES_KEY]:
        return  # Already seeded
    
    # Create sample employees
    now = datetime.utcnow()
    today = date.today()
    
    # HR Admin
    hr_admin_id = str(uuid.uuid4())
    hr_admin = {
        "id": hr_admin_id,
        "employee_id": "HR001",
        "first_name": "Sarah",
        "last_name": "Wilson",
        "email": "sarah.wilson@company.com",
        "phone": "+1-555-0101",
        "department": "Human Resources",
        "role": "hr_admin",
        "manager_id": None,
        "hire_date": today - timedelta(days=1095),
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES_KEY][hr_admin_id] = hr_admin
    
    # Manager
    manager_id = str(uuid.uuid4())
    manager = {
        "id": manager_id,
        "employee_id": "MGR001",
        "first_name": "John",
        "last_name": "Smith",
        "email": "john.smith@company.com",
        "phone": "+1-555-0102",
        "department": "Engineering",
        "role": "manager",
        "manager_id": hr_admin_id,
        "hire_date": today - timedelta(days=730),
        "created_at": now,
        "updated_at": now,
    }
    store[EMPLOYEES_KEY][manager_id] = manager
    
    # Employees
    employees_data = [
        {
            "id": str(uuid.uuid4()),
            "employee_id": "EMP001",
            "first_name": "Alice",
            "last_name": "Johnson",
            "email": "alice.johnson@company.com",
            "phone": "+1-555-0103",
            "department": "Engineering",
            "role": "employee",
            "manager_id": manager_id,
            "hire_date": today - timedelta(days=365),
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "employee_id": "EMP002",
            "first_name": "Bob",
            "last_name": "Davis",
            "email": "bob.davis@company.com",
            "phone": "+1-555-0104",
            "department": "Marketing",
            "role": "employee",
            "manager_id": manager_id,
            "hire_date": today - timedelta(days=180),
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "employee_id": "EMP003",
            "first_name": "Emma",
            "last_name": "Brown",
            "email": "emma.brown@company.com",
            "phone": "+1-555-0105",
            "department": "Engineering",
            "role": "employee",
            "manager_id": manager_id,
            "hire_date": today - timedelta(days=90),
            "created_at": now,
            "updated_at": now,
        }
    ]
    
    for emp_data in employees_data:
        store[EMPLOYEES_KEY][emp_data["id"]] = emp_data
        _initialize_leave_balances(store, emp_data["id"])
    
    # Initialize leave balances for managers
    _initialize_leave_balances(store, hr_admin_id)
    _initialize_leave_balances(store, manager_id)
    
    # Create sample leave requests
    alice_id = employees_data[0]["id"]
    bob_id = employees_data[1]["id"]
    
    # Alice's approved leave
    alice_request_id = str(uuid.uuid4())
    alice_request = {
        "id": alice_request_id,
        "employee_id": alice_id,
        "leave_type": "annual",
        "start_date": (today + timedelta(days=30)).isoformat(),
        "end_date": (today + timedelta(days=34)).isoformat(),
        "days_requested": Decimal("5"),
        "status": "approved",
        "reason": "Family vacation",
        "comments": "Enjoy your time off!",
        "half_day": False,
        "approved_by": manager_id,
        "approved_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    store[LEAVE_REQUESTS_KEY][alice_request_id] = alice_request
    
    # Bob's pending leave
    bob_request_id = str(uuid.uuid4())
    bob_request = {
        "id": bob_request_id,
        "employee_id": bob_id,
        "leave_type": "sick",
        "start_date": today.isoformat(),
        "end_date": (today + timedelta(days=2)).isoformat(),
        "days_requested": Decimal("3"),
        "status": "pending",
        "reason": "Flu symptoms",
        "comments": None,
        "half_day": False,
        "created_at": now,
        "updated_at": now,
    }
    store[LEAVE_REQUESTS_KEY][bob_request_id] = bob_request
    
    # Create approval for Bob's request
    approval_id = str(uuid.uuid4())
    approval = {
        "id": approval_id,
        "leave_request_id": bob_request_id,
        "approver_id": manager_id,
        "approval_level": "manager",
        "status": "pending",
        "due_at": (now + timedelta(days=3)).isoformat(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPROVALS_KEY][approval_id] = approval
    
    # Create sample blackout dates
    blackout_id = str(uuid.uuid4())
    blackout = {
        "id": blackout_id,
        "start_date": (date(today.year, 12, 24)).isoformat(),
        "end_date": (date(today.year, 12, 31)).isoformat(),
        "reason": "Year-end company closure",
        "department": None,
        "applies_to_all": True,
        "created_by": hr_admin_id,
        "created_at": now,
        "updated_at": now,
    }
    store[BLACKOUT_DATES_KEY][blackout_id] = blackout
    
    # Update Alice's leave balance (deduct approved leave)
    for balance in store[LEAVE_BALANCES_KEY].values():
        if (balance["employee_id"] == alice_id and 
            balance["leave_type"] == "annual"):
            balance["used_days"] = Decimal("5")
            balance["updated_at"] = now
            break