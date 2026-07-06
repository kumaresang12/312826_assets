import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import EmployeeCreate, EmployeeUpdate, LeaveRequestCreate, LeaveRequestUpdate

# Collection names
EMPLOYEES_COLLECTION = "employees"
LEAVE_REQUESTS_COLLECTION = "leave_requests"
LEAVE_BALANCES_COLLECTION = "leave_balances"

# Leave type entitlements (days per year)
LEAVE_ENTITLEMENTS = {
    "annual": 20,
    "sick": 12,
    "maternity": 182,
    "paternity": 14,
    "compassionate": 3
}

def calculate_business_days(start_date: date, end_date: date) -> int:
    """Calculate business days between two dates (excluding weekends)."""
    if start_date > end_date:
        return 0
    
    days = 0
    current = start_date
    while current <= end_date:
        if current.weekday() < 5:  # Monday = 0, Friday = 4
            days += 1
        current += timedelta(days=1)
    
    return days

# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    # Check for unique email and employee_number
    for employee in store[EMPLOYEES_COLLECTION].values():
        if employee["email"] == data.email:
            raise ValueError("Email already exists")
        if employee["employee_number"] == data.employee_number:
            raise ValueError("Employee number already exists")
    
    # Validate manager_id exists if provided
    if data.manager_id and data.manager_id not in store[EMPLOYEES_COLLECTION]:
        raise ValueError("Manager not found")
    
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    employee = {
        "id": employee_id,
        **data.model_dump(),
        "start_date": data.start_date.isoformat(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    employee["full_name"] = f"{data.first_name} {data.last_name}"
    employee["manager_name"] = None
    if data.manager_id:
        manager = store[EMPLOYEES_COLLECTION].get(data.manager_id)
        if manager:
            employee["manager_name"] = manager["full_name"]
    
    store[EMPLOYEES_COLLECTION][employee_id] = employee
    
    # Initialize leave balances for current year
    current_year = datetime.utcnow().year
    for leave_type, entitlement in LEAVE_ENTITLEMENTS.items():
        balance_id = str(uuid.uuid4())
        balance = {
            "id": balance_id,
            "employee_id": employee_id,
            "leave_type": leave_type,
            "year": current_year,
            "total_entitlement": float(entitlement),
            "used_days": 0.0,
            "carryover_days": 0.0,
            "created_at": now,
            "updated_at": now,
        }
        balance["remaining_days"] = balance["total_entitlement"] + balance["carryover_days"] - balance["used_days"]
        store[LEAVE_BALANCES_COLLECTION][balance_id] = balance
    
    return employee

def get_employees(store: dict[str, Any], department: str = None, role: str = None, search: str = None, 
                 page: int = 1, page_size: int = 20) -> dict:
    employees = list(store[EMPLOYEES_COLLECTION].values())
    
    # Filter by department
    if department:
        employees = [e for e in employees if e.get("department") == department]
    
    # Filter by role
    if role:
        employees = [e for e in employees if e.get("role") == role]
    
    # Search functionality
    if search:
        search_lower = search.lower()
        employees = [e for e in employees if (
            search_lower in e.get("first_name", "").lower() or
            search_lower in e.get("last_name", "").lower() or
            search_lower in e.get("email", "").lower() or
            search_lower in e.get("employee_number", "").lower()
        )]
    
    # Sort by created_at descending
    employees.sort(key=lambda e: e.get("created_at") or "", reverse=True)
    
    # Pagination
    total = len(employees)
    start = (page - 1) * page_size
    paginated = employees[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        return None
    
    # Ensure computed fields are present
    employee["full_name"] = f"{employee['first_name']} {employee['last_name']}"
    employee["manager_name"] = None
    if employee.get("manager_id"):
        manager = store[EMPLOYEES_COLLECTION].get(employee["manager_id"])
        if manager:
            employee["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
    
    return employee

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique email and employee_number if being updated
    if "email" in update_data:
        for eid, emp in store[EMPLOYEES_COLLECTION].items():
            if eid != employee_id and emp["email"] == update_data["email"]:
                raise ValueError("Email already exists")
    
    # Validate manager_id exists if provided
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store[EMPLOYEES_COLLECTION]:
            raise ValueError("Manager not found")
    
    # Update fields
    for field, value in update_data.items():
        employee[field] = value
    
    employee["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    employee["full_name"] = f"{employee['first_name']} {employee['last_name']}"
    employee["manager_name"] = None
    if employee.get("manager_id"):
        manager = store[EMPLOYEES_COLLECTION].get(employee["manager_id"])
        if manager:
            employee["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
    
    return employee

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    if employee_id not in store[EMPLOYEES_COLLECTION]:
        return False
    
    # Soft delete by setting is_active = False
    employee = store[EMPLOYEES_COLLECTION][employee_id]
    employee["is_active"] = False
    employee["updated_at"] = datetime.utcnow()
    
    # Deactivate subordinates
    for emp in store[EMPLOYEES_COLLECTION].values():
        if emp.get("manager_id") == employee_id and emp.get("is_active"):
            emp["is_active"] = False
            emp["updated_at"] = datetime.utcnow()
    
    return True

# Leave Request functions
def create_leave_request(store: dict[str, Any], employee_id: str, data: LeaveRequestCreate) -> dict:
    # Validate employee exists
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        raise ValueError("Employee not found")
    
    # Validate dates
    if data.start_date > data.end_date:
        raise ValueError("Start date must be before or equal to end date")
    
    # Calculate business days
    days_count = calculate_business_days(data.start_date, data.end_date)
    
    # Check leave balance availability (except for sick leave emergency)
    current_year = datetime.utcnow().year
    balance = None
    for bal in store[LEAVE_BALANCES_COLLECTION].values():
        if (bal["employee_id"] == employee_id and 
            bal["leave_type"] == data.leave_type and 
            bal["year"] == current_year):
            balance = bal
            break
    
    if balance and data.leave_type != "sick":
        remaining = balance["total_entitlement"] + balance["carryover_days"] - balance["used_days"]
        if days_count > remaining:
            raise ValueError("Insufficient leave balance")
    
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    request = {
        "id": request_id,
        "employee_id": employee_id,
        "employee_name": employee["full_name"],
        **data.model_dump(),
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "days_count": days_count,
        "status": "pending",
        "manager_comments": None,
        "hr_comments": None,
        "document_urls": data.document_urls or [],
        "created_at": now,
        "updated_at": now,
    }
    
    store[LEAVE_REQUESTS_COLLECTION][request_id] = request
    return request

def get_leave_requests(store: dict[str, Any], status: str = None, leave_type: str = None,
                      employee_id: str = None, start_date_from: str = None, start_date_to: str = None,
                      page: int = 1, page_size: int = 20) -> dict:
    requests = list(store[LEAVE_REQUESTS_COLLECTION].values())
    
    # Apply filters
    if status:
        requests = [r for r in requests if r.get("status") == status]
    
    if leave_type:
        requests = [r for r in requests if r.get("leave_type") == leave_type]
    
    if employee_id:
        requests = [r for r in requests if r.get("employee_id") == employee_id]
    
    if start_date_from:
        requests = [r for r in requests if r.get("start_date") >= start_date_from]
    
    if start_date_to:
        requests = [r for r in requests if r.get("start_date") <= start_date_to]
    
    # Sort by created_at descending
    requests.sort(key=lambda r: r.get("created_at") or "", reverse=True)
    
    # Pagination
    total = len(requests)
    start = (page - 1) * page_size
    paginated = requests[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[LEAVE_REQUESTS_COLLECTION].get(request_id)

def update_leave_request(store: dict[str, Any], request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    request = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    # Only allow updates if status is pending
    if request["status"] != "pending":
        raise ValueError("Can only update pending leave requests")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Update fields
    for field, value in update_data.items():
        if field in ["start_date", "end_date"] and value:
            request[field] = value.isoformat() if hasattr(value, 'isoformat') else value
        else:
            request[field] = value
    
    # Recalculate days_count if dates changed
    if "start_date" in update_data or "end_date" in update_data:
        start_date = date.fromisoformat(request["start_date"])
        end_date = date.fromisoformat(request["end_date"])
        request["days_count"] = calculate_business_days(start_date, end_date)
    
    request["updated_at"] = datetime.utcnow()
    return request

def delete_leave_request(store: dict[str, Any], request_id: str) -> bool:
    request = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return False
    
    # Cancel the request and restore balance if it was approved
    if request["status"] in ["approved", "manager_approved", "hr_approved"]:
        # Find and restore balance
        current_year = datetime.utcnow().year
        for balance in store[LEAVE_BALANCES_COLLECTION].values():
            if (balance["employee_id"] == request["employee_id"] and 
                balance["leave_type"] == request["leave_type"] and 
                balance["year"] == current_year):
                balance["used_days"] -= request["days_count"]
                balance["remaining_days"] = balance["total_entitlement"] + balance["carryover_days"] - balance["used_days"]
                balance["updated_at"] = datetime.utcnow()
                break
    
    request["status"] = "cancelled"
    request["updated_at"] = datetime.utcnow()
    return True

def approve_leave_request(store: dict[str, Any], request_id: str, comments: str = None) -> Optional[dict]:
    request = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    if request["status"] not in ["pending", "manager_approved"]:
        raise ValueError("Request cannot be approved in current status")
    
    # Determine approval workflow based on leave type
    if request["leave_type"] in ["annual", "sick"]:
        # Single-level approval (manager only)
        request["status"] = "approved"
        request["manager_comments"] = comments
        # Deduct from balance
        _deduct_leave_balance(store, request)
    else:
        # Two-level approval (manager + HR)
        if request["status"] == "pending":
            request["status"] = "manager_approved"
            request["manager_comments"] = comments
        elif request["status"] == "manager_approved":
            request["status"] = "approved"
            request["hr_comments"] = comments
            # Deduct from balance
            _deduct_leave_balance(store, request)
    
    request["updated_at"] = datetime.utcnow()
    return request

def reject_leave_request(store: dict[str, Any], request_id: str, comments: str) -> Optional[dict]:
    request = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    if request["status"] in ["rejected", "cancelled", "approved"]:
        raise ValueError("Request cannot be rejected in current status")
    
    request["status"] = "rejected"
    if request["status"] == "pending":
        request["manager_comments"] = comments
    else:
        request["hr_comments"] = comments
    
    request["updated_at"] = datetime.utcnow()
    return request

def _deduct_leave_balance(store: dict[str, Any], request: dict) -> None:
    """Deduct leave days from employee balance."""
    current_year = datetime.utcnow().year
    for balance in store[LEAVE_BALANCES_COLLECTION].values():
        if (balance["employee_id"] == request["employee_id"] and 
            balance["leave_type"] == request["leave_type"] and 
            balance["year"] == current_year):
            balance["used_days"] += request["days_count"]
            balance["remaining_days"] = balance["total_entitlement"] + balance["carryover_days"] - balance["used_days"]
            balance["updated_at"] = datetime.utcnow()
            break

# Leave Balance functions
def get_leave_balances(store: dict[str, Any], employee_id: str = None, leave_type: str = None) -> List[dict]:
    balances = list(store[LEAVE_BALANCES_COLLECTION].values())
    
    if employee_id:
        balances = [b for b in balances if b.get("employee_id") == employee_id]
    
    if leave_type:
        balances = [b for b in balances if b.get("leave_type") == leave_type]
    
    # Ensure remaining_days is calculated
    for balance in balances:
        balance["remaining_days"] = balance["total_entitlement"] + balance["carryover_days"] - balance["used_days"]
    
    return balances

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[EMPLOYEES_COLLECTION]:
        return  # Already seeded
    
    # Create sample employees
    employees_data = [
        {
            "first_name": "Alice",
            "last_name": "Johnson",
            "email": "alice.johnson@company.com",
            "employee_number": "EMP001",
            "department": "Engineering",
            "job_title": "Senior Software Engineer",
            "manager_id": None,
            "start_date": date(2022, 1, 15),
            "phone": "+1-555-0101",
            "role": "manager"
        },
        {
            "first_name": "Bob",
            "last_name": "Smith",
            "email": "bob.smith@company.com",
            "employee_number": "EMP002",
            "department": "Engineering",
            "job_title": "Software Engineer",
            "manager_id": None,  # Will be updated after Alice is created
            "start_date": date(2022, 6, 1),
            "phone": "+1-555-0102",
            "role": "employee"
        },
        {
            "first_name": "Carol",
            "last_name": "Davis",
            "email": "carol.davis@company.com",
            "employee_number": "EMP003",
            "department": "HR",
            "job_title": "HR Manager",
            "manager_id": None,
            "start_date": date(2021, 3, 10),
            "phone": "+1-555-0103",
            "role": "hr_admin"
        },
        {
            "first_name": "David",
            "last_name": "Wilson",
            "email": "david.wilson@company.com",
            "employee_number": "EMP004",
            "department": "Marketing",
            "job_title": "Marketing Specialist",
            "manager_id": None,
            "start_date": date(2023, 2, 20),
            "phone": "+1-555-0104",
            "role": "employee"
        },
        {
            "first_name": "Emma",
            "last_name": "Brown",
            "email": "emma.brown@company.com",
            "employee_number": "EMP005",
            "department": "Finance",
            "job_title": "Financial Analyst",
            "manager_id": None,
            "start_date": date(2022, 9, 5),
            "phone": "+1-555-0105",
            "role": "employee"
        }
    ]
    
    created_employees = []
    for emp_data in employees_data:
        employee = create_employee(store, EmployeeCreate(**emp_data))
        created_employees.append(employee)
    
    # Update Bob's manager to Alice
    alice_id = created_employees[0]["id"]
    bob = created_employees[1]
    bob["manager_id"] = alice_id
    bob["manager_name"] = "Alice Johnson"
    
    # Create some sample leave requests
    today = date.today()
    leave_requests_data = [
        {
            "leave_type": "annual",
            "start_date": today + timedelta(days=7),
            "end_date": today + timedelta(days=11),
            "reason": "Family vacation to the mountains",
            "emergency_contact": "spouse@email.com"
        },
        {
            "leave_type": "sick",
            "start_date": today - timedelta(days=2),
            "end_date": today - timedelta(days=1),
            "reason": "Flu symptoms",
            "emergency_contact": None
        },
        {
            "leave_type": "compassionate",
            "start_date": today + timedelta(days=14),
            "end_date": today + timedelta(days=16),
            "reason": "Funeral attendance for family member",
            "emergency_contact": "family@email.com"
        }
    ]
    
    for i, req_data in enumerate(leave_requests_data):
        employee_id = created_employees[i % len(created_employees)]["id"]
        create_leave_request(store, employee_id, LeaveRequestCreate(**req_data))