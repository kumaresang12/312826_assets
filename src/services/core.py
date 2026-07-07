import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, LeaveRequestCreate, LeaveRequestUpdate
)

_EMPLOYEES_COLLECTION = "employees"
_LEAVE_REQUESTS_COLLECTION = "leave_requests"
_LEAVE_TYPES_COLLECTION = "leave_types"
_LEAVE_BALANCES_COLLECTION = "leave_balances"

# Business days calculation helper
def calculate_business_days(start_date: date, end_date: date) -> int:
    """Calculate business days between two dates, excluding weekends."""
    business_days = 0
    current_date = start_date
    while current_date <= end_date:
        if current_date.weekday() < 5:  # Monday=0, Sunday=6
            business_days += 1
        current_date += timedelta(days=1)
    return business_days

def _next_request_number(store: dict[str, Any]) -> str:
    """Generate next leave request number in format LR-YYYY-NNNNN."""
    year = datetime.utcnow().year
    count = len(store[_LEAVE_REQUESTS_COLLECTION])
    return f"LR-{year}-{count + 1:05d}"

# Employee CRUD operations
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    # Check if email already exists
    for employee in store[_EMPLOYEES_COLLECTION].values():
        if employee["email"] == data.email:
            raise ValueError("Email already exists")
    
    # Validate manager exists if provided
    if data.manager_id:
        if data.manager_id not in store[_EMPLOYEES_COLLECTION]:
            raise ValueError("Manager not found")
    
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": employee_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_EMPLOYEES_COLLECTION][employee_id] = record
    
    # Initialize leave balances for current year
    current_year = datetime.utcnow().year
    leave_types = ["ANNUAL", "SICK", "MATERNITY", "PATERNITY", "PERSONAL"]
    
    for leave_type in leave_types:
        balance_id = str(uuid.uuid4())
        balance = {
            "id": balance_id,
            "employee_id": employee_id,
            "leave_type": leave_type,
            "year": current_year,
            "total_allocated": Decimal("25.0") if leave_type == "ANNUAL" else Decimal("10.0"),
            "used": Decimal("0.0"),
            "pending": Decimal("0.0"),
            "carry_over_from_previous": Decimal("0.0"),
            "created_at": now,
            "updated_at": now,
        }
        store[_LEAVE_BALANCES_COLLECTION][balance_id] = balance
    
    # Add manager name to response
    manager_name = None
    if data.manager_id:
        manager = store[_EMPLOYEES_COLLECTION].get(data.manager_id)
        if manager:
            manager_name = manager["name"]
    
    return {**record, "manager_name": manager_name}

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store[_EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        return None
    
    # Add manager name
    manager_name = None
    if employee.get("manager_id"):
        manager = store[_EMPLOYEES_COLLECTION].get(employee["manager_id"])
        if manager:
            manager_name = manager["name"]
    
    return {**employee, "manager_name": manager_name}

def get_employees(store: dict[str, Any], department: str = None, manager_id: str = None, 
                  search: str = None, sort_by: str = "name", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EMPLOYEES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in i.get("name", "").lower() or 
                search_lower in i.get("email", "").lower()]
    
    # Department filter
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Manager filter
    if manager_id:
        items = [i for i in items if i.get("manager_id") == manager_id]
    
    # Add manager names
    for item in items:
        manager_name = None
        if item.get("manager_id"):
            manager = store[_EMPLOYEES_COLLECTION].get(item["manager_id"])
            if manager:
                manager_name = manager["name"]
        item["manager_name"] = manager_name
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    employee = store[_EMPLOYEES_COLLECTION].get(employee_id)
    if not employee:
        return None
    
    # Check email uniqueness if email is being updated
    if data.email and data.email != employee["email"]:
        for other_employee in store[_EMPLOYEES_COLLECTION].values():
            if other_employee["id"] != employee_id and other_employee["email"] == data.email:
                raise ValueError("Email already exists")
    
    # Validate manager exists and prevent self-reference
    if data.manager_id:
        if data.manager_id == employee_id:
            raise ValueError("Employee cannot be their own manager")
        if data.manager_id not in store[_EMPLOYEES_COLLECTION]:
            raise ValueError("Manager not found")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        employee[field] = value
    
    employee["updated_at"] = datetime.utcnow()
    
    # Add manager name
    manager_name = None
    if employee.get("manager_id"):
        manager = store[_EMPLOYEES_COLLECTION].get(employee["manager_id"])
        if manager:
            manager_name = manager["name"]
    
    return {**employee, "manager_name": manager_name}

# Leave Request CRUD operations
def create_leave_request(store: dict[str, Any], data: LeaveRequestCreate) -> dict:
    # Validate employee exists
    employee = store[_EMPLOYEES_COLLECTION].get(data.employee_id if hasattr(data, 'employee_id') else None)
    if not employee:
        # For demo purposes, use first employee as default
        employees = list(store[_EMPLOYEES_COLLECTION].values())
        if not employees:
            raise ValueError("No employees found")
        employee = employees[0]
        employee_id = employee["id"]
    else:
        employee_id = data.employee_id
    
    # Validate dates
    if data.end_date < data.start_date:
        raise ValueError("End date must be after start date")
    
    # Calculate business days
    business_days = calculate_business_days(data.start_date, data.end_date)
    
    # Check leave balance availability
    balance = _get_or_create_leave_balance(store, employee_id, data.leave_type, datetime.utcnow().year)
    available = balance["total_allocated"] - balance["used"] - balance["pending"]
    if Decimal(str(business_days)) > available:
        raise ValueError("Insufficient leave balance")
    
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": request_id,
        "request_number": _next_request_number(store),
        "employee_id": employee_id,
        "employee_name": employee["name"],
        **data.model_dump(exclude={"employee_id"} if hasattr(data, 'employee_id') else set()),
        "status": "SUBMITTED",
        "business_days": business_days,
        "manager_id": employee.get("manager_id"),
        "manager_name": None,
        "manager_comments": None,
        "approved_at": None,
        "rejected_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add manager name
    if employee.get("manager_id"):
        manager = store[_EMPLOYEES_COLLECTION].get(employee["manager_id"])
        if manager:
            record["manager_name"] = manager["name"]
    
    # Reserve balance as pending
    balance["pending"] += Decimal(str(business_days))
    balance["updated_at"] = now
    
    store[_LEAVE_REQUESTS_COLLECTION][request_id] = record
    return record

def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[_LEAVE_REQUESTS_COLLECTION].get(request_id)

def get_leave_requests(store: dict[str, Any], status: str = None, leave_type: str = None,
                       employee_id: str = None, start_date: str = None, end_date: str = None,
                       sort_by: str = "created_at", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LEAVE_REQUESTS_COLLECTION].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if start_date:
        try:
            filter_date = datetime.fromisoformat(start_date).date()
            items = [i for i in items if i.get("start_date") >= filter_date]
        except ValueError:
            pass
    
    if end_date:
        try:
            filter_date = datetime.fromisoformat(end_date).date()
            items = [i for i in items if i.get("end_date") <= filter_date]
        except ValueError:
            pass
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def update_leave_request(store: dict[str, Any], request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    request = store[_LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    # Only allow updates for DRAFT or SUBMITTED status
    if request["status"] not in ["DRAFT", "SUBMITTED"]:
        raise ValueError("Cannot update approved or rejected requests")
    
    # If dates are being updated, recalculate business days and check balance
    old_business_days = request["business_days"]
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        request[field] = value
    
    # Recalculate business days if dates changed
    if data.start_date or data.end_date:
        if data.end_date and data.start_date and data.end_date < data.start_date:
            raise ValueError("End date must be after start date")
        
        new_business_days = calculate_business_days(request["start_date"], request["end_date"])
        request["business_days"] = new_business_days
        
        # Update balance reservations
        if new_business_days != old_business_days:
            balance = _get_or_create_leave_balance(
                store, request["employee_id"], request["leave_type"], datetime.utcnow().year
            )
            balance["pending"] = balance["pending"] - Decimal(str(old_business_days)) + Decimal(str(new_business_days))
            balance["updated_at"] = datetime.utcnow()
    
    request["updated_at"] = datetime.utcnow()
    return request

def delete_leave_request(store: dict[str, Any], request_id: str) -> bool:
    request = store[_LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return False
    
    # Only allow deletion for DRAFT status
    if request["status"] != "DRAFT":
        raise ValueError("Can only delete draft requests")
    
    # Release pending balance
    balance = _get_or_create_leave_balance(
        store, request["employee_id"], request["leave_type"], datetime.utcnow().year
    )
    balance["pending"] -= Decimal(str(request["business_days"]))
    balance["updated_at"] = datetime.utcnow()
    
    del store[_LEAVE_REQUESTS_COLLECTION][request_id]
    return True

def approve_leave_request(store: dict[str, Any], request_id: str, comments: Optional[str] = None) -> Optional[dict]:
    request = store[_LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    if request["status"] != "SUBMITTED":
        raise ValueError("Can only approve submitted requests")
    
    now = datetime.utcnow()
    
    # Update request status
    request["status"] = "APPROVED"
    request["manager_comments"] = comments
    request["approved_at"] = now
    request["updated_at"] = now
    
    # Convert pending balance to used
    balance = _get_or_create_leave_balance(
        store, request["employee_id"], request["leave_type"], datetime.utcnow().year
    )
    business_days = Decimal(str(request["business_days"]))
    balance["pending"] -= business_days
    balance["used"] += business_days
    balance["updated_at"] = now
    
    return request

def reject_leave_request(store: dict[str, Any], request_id: str, comments: str) -> Optional[dict]:
    request = store[_LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    if request["status"] != "SUBMITTED":
        raise ValueError("Can only reject submitted requests")
    
    now = datetime.utcnow()
    
    # Update request status
    request["status"] = "REJECTED"
    request["manager_comments"] = comments
    request["rejected_at"] = now
    request["updated_at"] = now
    
    # Release pending balance
    balance = _get_or_create_leave_balance(
        store, request["employee_id"], request["leave_type"], datetime.utcnow().year
    )
    balance["pending"] -= Decimal(str(request["business_days"]))
    balance["updated_at"] = now
    
    return request

# Leave Balance operations
def get_employee_leave_balance(store: dict[str, Any], employee_id: str, year: Optional[int] = None) -> Optional[List[dict]]:
    # Check if employee exists
    if employee_id not in store[_EMPLOYEES_COLLECTION]:
        return None
    
    if year is None:
        year = datetime.utcnow().year
    
    balances = []
    leave_types = ["ANNUAL", "SICK", "MATERNITY", "PATERNITY", "PERSONAL"]
    
    for leave_type in leave_types:
        balance = _get_or_create_leave_balance(store, employee_id, leave_type, year)
        available = balance["total_allocated"] + balance["carry_over_from_previous"] - balance["used"] - balance["pending"]
        
        balance_response = {
            "leave_type": leave_type,
            "total_allocated": balance["total_allocated"],
            "used": balance["used"],
            "pending": balance["pending"],
            "available": available,
            "year": year
        }
        balances.append(balance_response)
    
    return balances

def _get_or_create_leave_balance(store: dict[str, Any], employee_id: str, leave_type: str, year: int) -> dict:
    """Get or create leave balance record for employee/leave_type/year."""
    # Find existing balance
    for balance in store[_LEAVE_BALANCES_COLLECTION].values():
        if (balance["employee_id"] == employee_id and 
            balance["leave_type"] == leave_type and 
            balance["year"] == year):
            return balance
    
    # Create new balance
    balance_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    balance = {
        "id": balance_id,
        "employee_id": employee_id,
        "leave_type": leave_type,
        "year": year,
        "total_allocated": Decimal("25.0") if leave_type == "ANNUAL" else Decimal("10.0"),
        "used": Decimal("0.0"),
        "pending": Decimal("0.0"),
        "carry_over_from_previous": Decimal("0.0"),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_LEAVE_BALANCES_COLLECTION][balance_id] = balance
    return balance

# Leave Types operations
def get_leave_types(store: dict[str, Any]) -> List[dict]:
    return list(store[_LEAVE_TYPES_COLLECTION].values())

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed leave types first
    if not store[_LEAVE_TYPES_COLLECTION]:
        leave_types = [
            {
                "code": "ANNUAL",
                "name": "Annual Leave",
                "max_days_per_year": 25,
                "carry_over_allowed": True,
                "max_carry_over_days": 5
            },
            {
                "code": "SICK",
                "name": "Sick Leave",
                "max_days_per_year": 10,
                "carry_over_allowed": False,
                "max_carry_over_days": None
            },
            {
                "code": "MATERNITY",
                "name": "Maternity Leave",
                "max_days_per_year": 90,
                "carry_over_allowed": False,
                "max_carry_over_days": None
            },
            {
                "code": "PATERNITY",
                "name": "Paternity Leave",
                "max_days_per_year": 14,
                "carry_over_allowed": False,
                "max_carry_over_days": None
            },
            {
                "code": "PERSONAL",
                "name": "Personal Leave",
                "max_days_per_year": 5,
                "carry_over_allowed": False,
                "max_carry_over_days": None
            }
        ]
        
        for leave_type in leave_types:
            store[_LEAVE_TYPES_COLLECTION][leave_type["code"]] = leave_type
    
    # Seed employees
    if not store[_EMPLOYEES_COLLECTION]:
        # Manager
        manager_data = EmployeeCreate(
            name="Sarah Johnson",
            email="sarah.johnson@company.com",
            department="Engineering",
            hire_date=date(2020, 1, 15)
        )
        manager = create_employee(store, manager_data)
        manager_id = manager["id"]
        
        # Team members
        employees_data = [
            EmployeeCreate(
                name="John Smith",
                email="john.smith@company.com",
                department="Engineering",
                manager_id=manager_id,
                hire_date=date(2022, 3, 10)
            ),
            EmployeeCreate(
                name="Emily Davis",
                email="emily.davis@company.com",
                department="Engineering",
                manager_id=manager_id,
                hire_date=date(2021, 7, 20)
            ),
            EmployeeCreate(
                name="Michael Brown",
                email="michael.brown@company.com",
                department="Marketing",
                hire_date=date(2023, 1, 5)
            )
        ]
        
        for emp_data in employees_data:
            create_employee(store, emp_data)
    
    # Seed some leave requests
    if not store[_LEAVE_REQUESTS_COLLECTION]:
        employees = list(store[_EMPLOYEES_COLLECTION].values())
        if employees:
            today = date.today()
            
            # Create some sample leave requests
            requests_data = [
                LeaveRequestCreate(
                    start_date=today + timedelta(days=10),
                    end_date=today + timedelta(days=14),
                    leave_type="ANNUAL",
                    reason="Family vacation"
                ),
                LeaveRequestCreate(
                    start_date=today + timedelta(days=20),
                    end_date=today + timedelta(days=20),
                    leave_type="PERSONAL",
                    reason="Medical appointment"
                )
            ]
            
            for req_data in requests_data:
                try:
                    create_leave_request(store, req_data)
                except ValueError:
                    # Skip if validation fails
                    pass