import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import CreateLeaveRequest, UpdateLeaveRequest, UpdateLeaveBalance
from src.database import get_store

# Employee functions
def create_employee(store: dict[str, Any], data: dict) -> dict:
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate employee number
    count = len(store["employees"])
    employee_number = f"EMP{count + 1:05d}"
    
    record = {
        "id": employee_id,
        "employee_number": employee_number,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["employees"][employee_id] = record
    return record

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store["employees"].get(employee_id)
    if not employee:
        return None
    
    # Add manager name if manager_id exists
    if employee.get("manager_id"):
        manager = store["employees"].get(employee["manager_id"])
        if manager:
            employee["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
    
    return employee

def get_employees(store: dict[str, Any], department: str = None, manager_id: str = None,
                  status: str = None, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["employees"].values())
    
    # Apply filters
    if department:
        items = [i for i in items if i.get("department") == department]
    if manager_id:
        items = [i for i in items if i.get("manager_id") == manager_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    # Add manager names
    for item in items:
        if item.get("manager_id"):
            manager = store["employees"].get(item["manager_id"])
            if manager:
                item["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Leave Request functions
def _next_request_number(store: dict[str, Any]) -> str:
    """Generate next request number in format LR-YYYY-MM-XXXXX"""
    now = datetime.utcnow()
    prefix = f"LR-{now.year}-{now.month:02d}"
    
    # Count existing requests for this month
    existing = [r for r in store["leave_requests"].values() 
                if r.get("request_number", "").startswith(prefix)]
    count = len(existing) + 1
    
    return f"{prefix}-{count:05d}"

def _calculate_business_days(start_date: date, end_date: date, leave_type: str) -> int:
    """Calculate number of business/calendar days between dates"""
    if start_date > end_date:
        return 0
    
    days = (end_date - start_date).days + 1
    
    if leave_type == "ANNUAL":
        # For annual leave, exclude weekends
        business_days = 0
        current = start_date
        while current <= end_date:
            if current.weekday() < 5:  # Monday = 0, Sunday = 6
                business_days += 1
            current += timedelta(days=1)
        return business_days
    else:
        # For SICK and UNPAID, count all calendar days
        return days

def _apply_provisional_hold(store: dict[str, Any], employee_id: str, leave_type: str, days: int):
    """Apply provisional balance hold"""
    balance = store["leave_balances"].get(employee_id)
    if not balance:
        return
    
    if leave_type == "ANNUAL":
        balance["annual_provisional_hold"] = balance.get("annual_provisional_hold", Decimal("0")) + Decimal(str(days))
    elif leave_type == "SICK":
        balance["sick_provisional_hold"] = balance.get("sick_provisional_hold", Decimal("0")) + Decimal(str(days))
    elif leave_type == "UNPAID":
        balance["unpaid_provisional_hold"] = balance.get("unpaid_provisional_hold", Decimal("0")) + Decimal(str(days))

def _release_provisional_hold(store: dict[str, Any], employee_id: str, leave_type: str, days: int):
    """Release provisional balance hold"""
    balance = store["leave_balances"].get(employee_id)
    if not balance:
        return
    
    if leave_type == "ANNUAL":
        current = balance.get("annual_provisional_hold", Decimal("0"))
        balance["annual_provisional_hold"] = max(Decimal("0"), current - Decimal(str(days)))
    elif leave_type == "SICK":
        current = balance.get("sick_provisional_hold", Decimal("0"))
        balance["sick_provisional_hold"] = max(Decimal("0"), current - Decimal(str(days)))
    elif leave_type == "UNPAID":
        current = balance.get("unpaid_provisional_hold", Decimal("0"))
        balance["unpaid_provisional_hold"] = max(Decimal("0"), current - Decimal(str(days)))

def create_leave_request(store: dict[str, Any], data: CreateLeaveRequest) -> dict:
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate request number
    request_number = _next_request_number(store)
    
    # Calculate days requested
    days_requested = _calculate_business_days(data.start_date, data.end_date, data.leave_type)
    
    # For demo purposes, use first employee as the requesting employee
    employees = list(store["employees"].values())
    if not employees:
        raise ValueError("No employees found")
    employee = employees[0]
    
    record = {
        "id": request_id,
        "request_number": request_number,
        "employee_id": employee["id"],
        **data.model_dump(),
        "status": "SUBMITTED",
        "days_requested": days_requested,
        "manager_approval_notes": None,
        "hr_approval_notes": None,
        "rejection_reason": None,
        "approved_by_manager_id": None,
        "approved_by_hr_id": None,
        "manager_approved_at": None,
        "hr_approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Apply provisional hold
    _apply_provisional_hold(store, employee["id"], data.leave_type, days_requested)
    
    store["leave_requests"][request_id] = record
    return record

def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    request = store["leave_requests"].get(request_id)
    if not request:
        return None
    
    # Add employee details
    employee = store["employees"].get(request["employee_id"])
    if employee:
        request["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
        request["employee_department"] = employee["department"]
    
    return request

def get_leave_requests(store: dict[str, Any], status: str = None, leave_type: str = None,
                      employee_id: str = None, start_date_from: str = None, start_date_to: str = None,
                      sort_by: str = "created_at", order: str = "desc", 
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["leave_requests"].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if start_date_from:
        filter_date = datetime.strptime(start_date_from, "%Y-%m-%d").date()
        items = [i for i in items if i.get("start_date") >= filter_date]
    if start_date_to:
        filter_date = datetime.strptime(start_date_to, "%Y-%m-%d").date()
        items = [i for i in items if i.get("start_date") <= filter_date]
    
    # Add employee details
    for item in items:
        employee = store["employees"].get(item["employee_id"])
        if employee:
            item["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
            item["employee_department"] = employee["department"]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_leave_request(store: dict[str, Any], request_id: str, data: UpdateLeaveRequest) -> Optional[dict]:
    request = store["leave_requests"].get(request_id)
    if not request:
        return None
    
    # Only allow updates if status is SUBMITTED
    if request["status"] != "SUBMITTED":
        return request
    
    # Release old provisional hold
    _release_provisional_hold(store, request["employee_id"], request["leave_type"], request["days_requested"])
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        request[field] = value
    
    # Recalculate days if dates changed
    if "start_date" in update_data or "end_date" in update_data:
        request["days_requested"] = _calculate_business_days(request["start_date"], request["end_date"], request["leave_type"])
    
    # Apply new provisional hold
    _apply_provisional_hold(store, request["employee_id"], request["leave_type"], request["days_requested"])
    
    request["updated_at"] = datetime.utcnow()
    return request

def delete_leave_request(store: dict[str, Any], request_id: str) -> bool:
    request = store["leave_requests"].get(request_id)
    if not request:
        return False
    
    # Only allow deletion if status is SUBMITTED
    if request["status"] != "SUBMITTED":
        return False
    
    # Release provisional hold
    _release_provisional_hold(store, request["employee_id"], request["leave_type"], request["days_requested"])
    
    del store["leave_requests"][request_id]
    return True

def approve_leave_request(store: dict[str, Any], request_id: str, approval_notes: str) -> Optional[dict]:
    request = store["leave_requests"].get(request_id)
    if not request:
        return None
    
    now = datetime.utcnow()
    
    # Progress through approval workflow
    if request["status"] == "SUBMITTED":
        request["status"] = "PENDING_MANAGER_REVIEW"
    elif request["status"] == "PENDING_MANAGER_REVIEW":
        request["status"] = "MANAGER_APPROVED"
        request["manager_approval_notes"] = approval_notes
        request["approved_by_manager_id"] = list(store["employees"].keys())[0]  # Demo: use first employee as manager
        request["manager_approved_at"] = now
    elif request["status"] == "MANAGER_APPROVED":
        request["status"] = "PENDING_HR_REVIEW"
    elif request["status"] == "PENDING_HR_REVIEW":
        request["status"] = "HR_APPROVED"
        request["hr_approval_notes"] = approval_notes
        request["approved_by_hr_id"] = list(store["employees"].keys())[0]  # Demo: use first employee as HR
        request["hr_approved_at"] = now
        
        # Convert provisional hold to actual usage
        _release_provisional_hold(store, request["employee_id"], request["leave_type"], request["days_requested"])
        _apply_actual_usage(store, request["employee_id"], request["leave_type"], request["days_requested"])
    
    request["updated_at"] = now
    return request

def reject_leave_request(store: dict[str, Any], request_id: str, rejection_reason: str) -> Optional[dict]:
    request = store["leave_requests"].get(request_id)
    if not request:
        return None
    
    # Release provisional hold
    _release_provisional_hold(store, request["employee_id"], request["leave_type"], request["days_requested"])
    
    request["status"] = "REJECTED"
    request["rejection_reason"] = rejection_reason
    request["updated_at"] = datetime.utcnow()
    
    return request

def _apply_actual_usage(store: dict[str, Any], employee_id: str, leave_type: str, days: int):
    """Apply actual leave usage to balance"""
    balance = store["leave_balances"].get(employee_id)
    if not balance:
        return
    
    if leave_type == "ANNUAL":
        balance["annual_used_ytd"] = balance.get("annual_used_ytd", Decimal("0")) + Decimal(str(days))
    elif leave_type == "SICK":
        balance["sick_used_ytd"] = balance.get("sick_used_ytd", Decimal("0")) + Decimal(str(days))
    elif leave_type == "UNPAID":
        balance["unpaid_used_ytd"] = balance.get("unpaid_used_ytd", Decimal("0")) + Decimal(str(days))

# Leave Balance functions
def create_leave_balance(store: dict[str, Any], employee_id: str, data: dict) -> dict:
    now = datetime.utcnow()
    
    record = {
        "employee_id": employee_id,
        **data,
        "annual_provisional_hold": Decimal("0"),
        "sick_provisional_hold": Decimal("0"),
        "unpaid_provisional_hold": Decimal("0"),
        "last_updated": now,
        "updated_by": employee_id,
    }
    
    # Calculate available balances
    record["annual_available"] = (
        record["annual_opening"] + record["annual_accrued_ytd"] - 
        record["annual_used_ytd"] - record["annual_provisional_hold"]
    )
    record["sick_available"] = (
        record["sick_opening"] + record["sick_accrued_ytd"] - 
        record["sick_used_ytd"] - record["sick_provisional_hold"]
    )
    
    store["leave_balances"][employee_id] = record
    return record

def get_employee_leave_balance(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    balance = store["leave_balances"].get(employee_id)
    if not balance:
        return None
    
    # Add employee details
    employee = store["employees"].get(employee_id)
    if employee:
        balance["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
        balance["employee_department"] = employee["department"]
    
    # Recalculate available balances with current provisional holds
    balance["annual_available"] = (
        balance["annual_opening"] + balance["annual_accrued_ytd"] - 
        balance["annual_used_ytd"] - balance.get("annual_provisional_hold", Decimal("0"))
    )
    balance["sick_available"] = (
        balance["sick_opening"] + balance["sick_accrued_ytd"] - 
        balance["sick_used_ytd"] - balance.get("sick_provisional_hold", Decimal("0"))
    )
    
    return balance

def get_leave_balances(store: dict[str, Any], employee_id: str = None, department: str = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["leave_balances"].values())
    
    # Apply filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    # Add employee details and filter by department
    filtered_items = []
    for item in items:
        employee = store["employees"].get(item["employee_id"])
        if employee:
            item["employee_name"] = f"{employee['first_name']} {employee['last_name']}"
            item["employee_department"] = employee["department"]
            
            if not department or employee["department"] == department:
                # Recalculate available balances
                item["annual_available"] = (
                    item["annual_opening"] + item["annual_accrued_ytd"] - 
                    item["annual_used_ytd"] - item.get("annual_provisional_hold", Decimal("0"))
                )
                item["sick_available"] = (
                    item["sick_opening"] + item["sick_accrued_ytd"] - 
                    item["sick_used_ytd"] - item.get("sick_provisional_hold", Decimal("0"))
                )
                filtered_items.append(item)
    
    # Sort by employee name
    filtered_items.sort(key=lambda i: i.get("employee_name", ""))
    
    # Paginate
    total = len(filtered_items)
    start = (page - 1) * page_size
    paginated = filtered_items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_leave_balance(store: dict[str, Any], employee_id: str, data: UpdateLeaveBalance) -> Optional[dict]:
    balance = store["leave_balances"].get(employee_id)
    if not balance:
        return None
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        balance[field] = value
    
    # Recalculate available balances
    balance["annual_available"] = (
        balance["annual_opening"] + balance["annual_accrued_ytd"] - 
        balance["annual_used_ytd"] - balance.get("annual_provisional_hold", Decimal("0"))
    )
    balance["sick_available"] = (
        balance["sick_opening"] + balance["sick_accrued_ytd"] - 
        balance["sick_used_ytd"] - balance.get("sick_provisional_hold", Decimal("0"))
    )
    
    balance["last_updated"] = datetime.utcnow()
    balance["updated_by"] = employee_id
    
    return balance

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed employees
    if not store["employees"]:
        employees_data = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "email": "john.smith@company.com",
                "department": "Engineering",
                "manager_id": None,
                "status": "ACTIVE",
                "fte": 1.0,
                "hire_date": date(2022, 1, 15)
            },
            {
                "first_name": "Sarah",
                "last_name": "Johnson",
                "email": "sarah.johnson@company.com", 
                "department": "Marketing",
                "manager_id": None,
                "status": "ACTIVE",
                "fte": 1.0,
                "hire_date": date(2021, 6, 1)
            },
            {
                "first_name": "Mike",
                "last_name": "Davis",
                "email": "mike.davis@company.com",
                "department": "Sales", 
                "manager_id": None,
                "status": "ACTIVE",
                "fte": 0.8,
                "hire_date": date(2023, 3, 10)
            },
            {
                "first_name": "Emma",
                "last_name": "Wilson",
                "email": "emma.wilson@company.com",
                "department": "HR",
                "manager_id": None,
                "status": "ACTIVE", 
                "fte": 1.0,
                "hire_date": date(2020, 9, 5)
            }
        ]
        
        employee_ids = []
        for emp_data in employees_data:
            employee = create_employee(store, emp_data)
            employee_ids.append(employee["id"])
        
        # Set manager relationships
        employees = list(store["employees"].values())
        if len(employees) >= 4:
            employees[1]["manager_id"] = employees[0]["id"]  # Sarah reports to John
            employees[2]["manager_id"] = employees[0]["id"]  # Mike reports to John
    
    # Seed leave balances
    if not store["leave_balances"]:
        for employee_id in store["employees"].keys():
            balance_data = {
                "annual_opening": Decimal("20.0"),
                "annual_accrued_ytd": Decimal("15.5"),
                "annual_used_ytd": Decimal("8.5"),
                "sick_opening": Decimal("10.0"),
                "sick_accrued_ytd": Decimal("7.5"),
                "sick_used_ytd": Decimal("2.0"),
                "unpaid_used_ytd": Decimal("0.0")
            }
            create_leave_balance(store, employee_id, balance_data)
    
    # Seed sample leave requests
    if not store["leave_requests"]:
        employees = list(store["employees"].values())
        if employees:
            # Create sample requests
            today = date.today()
            
            sample_requests = [
                CreateLeaveRequest(
                    leave_type="ANNUAL",
                    start_date=today + timedelta(days=30),
                    end_date=today + timedelta(days=34),
                    reason="Family vacation to the beach with kids during summer holidays"
                ),
                CreateLeaveRequest(
                    leave_type="SICK",
                    start_date=today - timedelta(days=2),
                    end_date=today - timedelta(days=1),
                    reason="Recovering from flu symptoms and high fever - doctor recommended rest"
                ),
                CreateLeaveRequest(
                    leave_type="ANNUAL", 
                    start_date=today + timedelta(days=60),
                    end_date=today + timedelta(days=67),
                    reason="Wedding anniversary celebration trip to Europe with spouse"
                )
            ]
            
            for req_data in sample_requests:
                create_leave_request(store, req_data)