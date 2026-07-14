import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import CreateLeaveRequest, UpdateLeaveRequest

def _calculate_duration_days(start_date: date, end_date: date) -> int:
    """Calculate business days between start and end date (excluding weekends)."""
    current = start_date
    business_days = 0
    while current <= end_date:
        if current.weekday() < 5:  # Monday = 0, Friday = 4
            business_days += 1
        current += timedelta(days=1)
    return business_days

def _get_employee_name(store: dict[str, Any], employee_id: str) -> str:
    """Get employee name by ID."""
    employee = store["employees"].get(employee_id)
    return employee["name"] if employee else "Unknown Employee"

def _create_approval_task(store: dict[str, Any], request_id: str, approver_id: str, level: int = 1) -> dict:
    """Create an approval task."""
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task = {
        "id": task_id,
        "request_id": request_id,
        "approver_id": approver_id,
        "approval_level": level,
        "status": "pending",
        "decision_at": None,
        "comments": None,
        "created_at": now
    }
    store["approval_tasks"][task_id] = task
    return task

def _find_manager(store: dict[str, Any], employee_id: str) -> Optional[str]:
    """Find manager for an employee."""
    employee = store["employees"].get(employee_id)
    return employee.get("manager_id") if employee else None

def create_leave_request(store: dict[str, Any], data: CreateLeaveRequest) -> dict:
    """Create a new leave request."""
    # Use first employee as current user for demo
    employees = list(store["employees"].values())
    if not employees:
        raise ValueError("No employees found")
    
    current_employee = employees[0]
    employee_id = current_employee["id"]
    
    # Validate dates
    if data.end_date < data.start_date:
        raise ValueError("End date must be after start date")
    
    # Check for overlapping requests
    existing_requests = [r for r in store["leave_requests"].values() 
                        if r["employee_id"] == employee_id and r["status"] in ["pending", "approved"]]
    
    for req in existing_requests:
        req_start = date.fromisoformat(req["start_date"]) if isinstance(req["start_date"], str) else req["start_date"]
        req_end = date.fromisoformat(req["end_date"]) if isinstance(req["end_date"], str) else req["end_date"]
        if not (data.end_date < req_start or data.start_date > req_end):
            raise ValueError("Overlapping leave request exists")
    
    duration_days = _calculate_duration_days(data.start_date, data.end_date)
    
    # Check leave balance
    balance_key = f"{employee_id}_{data.leave_type}"
    balance = None
    for bal in store["leave_balances"].values():
        if bal["employee_id"] == employee_id and bal["leave_type"] == data.leave_type:
            balance = bal
            break
    
    if balance and balance["balance_available"] < duration_days:
        raise ValueError("Insufficient leave balance")
    
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    request = {
        "id": request_id,
        "employee_id": employee_id,
        "employee_name": current_employee["name"],
        "leave_type": data.leave_type,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "duration_days": duration_days,
        "reason": data.reason,
        "status": "pending",
        "attachment_url": data.attachment_url,
        "created_at": now,
        "updated_at": now
    }
    
    store["leave_requests"][request_id] = request
    
    # Update balance
    if balance:
        balance["balance_pending"] += duration_days
        balance["balance_available"] -= duration_days
        balance["last_synced"] = now
    
    # Create approval task for manager (auto-approve sick leave <= 3 days)
    manager_id = _find_manager(store, employee_id)
    if data.leave_type == "sick" and duration_days <= 3:
        request["status"] = "approved"
        if balance:
            balance["balance_used"] += duration_days
            balance["balance_pending"] -= duration_days
    elif manager_id:
        _create_approval_task(store, request_id, manager_id)
    
    return request

def get_leave_requests(store: dict[str, Any], employee_id: Optional[str] = None,
                      status: Optional[str] = None, leave_type: Optional[str] = None,
                      start_date: Optional[date] = None, end_date: Optional[date] = None,
                      page: int = 1, page_size: int = 20) -> dict:
    """Get paginated leave requests with filtering."""
    items = list(store["leave_requests"].values())
    
    # Apply filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    if start_date:
        items = [i for i in items if date.fromisoformat(i["start_date"]) >= start_date]
    if end_date:
        items = [i for i in items if date.fromisoformat(i["end_date"]) <= end_date]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    """Get a single leave request by ID."""
    return store["leave_requests"].get(request_id)

def update_leave_request(store: dict[str, Any], request_id: str, data: UpdateLeaveRequest) -> Optional[dict]:
    """Update a leave request (only if pending)."""
    request = store["leave_requests"].get(request_id)
    if not request:
        return None
    
    if request["status"] != "pending":
        raise ValueError("Can only update pending leave requests")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    
    # Recalculate duration if dates changed
    if "start_date" in update_data or "end_date" in update_data:
        start_date = date.fromisoformat(update_data.get("start_date", request["start_date"]))
        end_date = date.fromisoformat(update_data.get("end_date", request["end_date"]))
        
        if end_date < start_date:
            raise ValueError("End date must be after start date")
        
        duration_days = _calculate_duration_days(start_date, end_date)
        update_data["duration_days"] = duration_days
        update_data["start_date"] = start_date.isoformat()
        update_data["end_date"] = end_date.isoformat()
    
    for field, value in update_data.items():
        request[field] = value
    
    request["updated_at"] = datetime.utcnow()
    return request

def delete_leave_request(store: dict[str, Any], request_id: str) -> bool:
    """Cancel a leave request (soft delete)."""
    request = store["leave_requests"].get(request_id)
    if not request:
        return False
    
    if request["status"] != "pending":
        raise ValueError("Can only cancel pending leave requests")
    
    request["status"] = "cancelled"
    request["updated_at"] = datetime.utcnow()
    
    # Update balance
    employee_id = request["employee_id"]
    leave_type = request["leave_type"]
    duration_days = request["duration_days"]
    
    for balance in store["leave_balances"].values():
        if balance["employee_id"] == employee_id and balance["leave_type"] == leave_type:
            balance["balance_available"] += duration_days
            balance["balance_pending"] -= duration_days
            balance["last_synced"] = datetime.utcnow()
            break
    
    return True

def get_approval_tasks(store: dict[str, Any], approver_id: str, status: Optional[str] = None,
                      page: int = 1, page_size: int = 20) -> dict:
    """Get approval tasks for an approver."""
    items = []
    
    for task in store["approval_tasks"].values():
        if task["approver_id"] != approver_id:
            continue
        if status and task["status"] != status:
            continue
        
        # Embed leave request
        leave_request = store["leave_requests"].get(task["request_id"])
        if leave_request:
            task_with_request = {**task, "leave_request": leave_request}
            items.append(task_with_request)
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def approve_task(store: dict[str, Any], task_id: str, comments: Optional[str] = None) -> Optional[dict]:
    """Approve an approval task."""
    task = store["approval_tasks"].get(task_id)
    if not task or task["status"] != "pending":
        return None
    
    now = datetime.utcnow()
    task["status"] = "approved"
    task["decision_at"] = now
    task["comments"] = comments
    
    # Update leave request status
    request = store["leave_requests"].get(task["request_id"])
    if request:
        request["status"] = "approved"
        request["updated_at"] = now
        
        # Update balance
        employee_id = request["employee_id"]
        leave_type = request["leave_type"]
        duration_days = request["duration_days"]
        
        for balance in store["leave_balances"].values():
            if balance["employee_id"] == employee_id and balance["leave_type"] == leave_type:
                balance["balance_used"] += duration_days
                balance["balance_pending"] -= duration_days
                balance["last_synced"] = now
                break
    
    # Embed leave request in response
    if request:
        task["leave_request"] = request
    
    return task

def reject_task(store: dict[str, Any], task_id: str, comments: str) -> Optional[dict]:
    """Reject an approval task."""
    task = store["approval_tasks"].get(task_id)
    if not task or task["status"] != "pending":
        return None
    
    now = datetime.utcnow()
    task["status"] = "rejected"
    task["decision_at"] = now
    task["comments"] = comments
    
    # Update leave request status
    request = store["leave_requests"].get(task["request_id"])
    if request:
        request["status"] = "rejected"
        request["updated_at"] = now
        
        # Restore balance
        employee_id = request["employee_id"]
        leave_type = request["leave_type"]
        duration_days = request["duration_days"]
        
        for balance in store["leave_balances"].values():
            if balance["employee_id"] == employee_id and balance["leave_type"] == leave_type:
                balance["balance_available"] += duration_days
                balance["balance_pending"] -= duration_days
                balance["last_synced"] = now
                break
    
    # Embed leave request in response
    if request:
        task["leave_request"] = request
    
    return task

def get_leave_balances(store: dict[str, Any], employee_id: str) -> List[dict]:
    """Get leave balances for an employee."""
    balances = []
    for balance in store["leave_balances"].values():
        if balance["employee_id"] == employee_id:
            balances.append(balance)
    
    # Sort by leave type
    balances.sort(key=lambda x: x["leave_type"])
    return balances

def search_employees(store: dict[str, Any], query: Optional[str] = None,
                    department: Optional[str] = None, limit: int = 10) -> List[dict]:
    """Search employees by name/email and department."""
    items = list(store["employees"].values())
    
    if query:
        query_lower = query.lower()
        items = [i for i in items 
                if query_lower in i.get("name", "").lower() or 
                   query_lower in i.get("email", "").lower()]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Sort by name
    items.sort(key=lambda x: x.get("name", ""))
    
    return items[:limit]

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["employees"]:
        return  # Already seeded
    
    # Create employees
    now = datetime.utcnow()
    
    manager_id = str(uuid.uuid4())
    manager = {
        "id": manager_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "department": "Engineering",
        "manager_id": None
    }
    store["employees"][manager_id] = manager
    
    employee1_id = str(uuid.uuid4())
    employee1 = {
        "id": employee1_id,
        "name": "John Smith",
        "email": "john.smith@company.com", 
        "department": "Engineering",
        "manager_id": manager_id
    }
    store["employees"][employee1_id] = employee1
    
    employee2_id = str(uuid.uuid4())
    employee2 = {
        "id": employee2_id,
        "name": "Emily Davis",
        "email": "emily.davis@company.com",
        "department": "Marketing",
        "manager_id": manager_id
    }
    store["employees"][employee2_id] = employee2
    
    employee3_id = str(uuid.uuid4())
    employee3 = {
        "id": employee3_id,
        "name": "Michael Brown",
        "email": "michael.brown@company.com",
        "department": "Sales",
        "manager_id": manager_id
    }
    store["employees"][employee3_id] = employee3
    
    # Create leave balances for all employees
    leave_types = ["annual", "sick", "casual", "sabbatical", "maternity", "paternity"]
    
    for emp_id in [employee1_id, employee2_id, employee3_id, manager_id]:
        for leave_type in leave_types:
            balance_available = 20.0 if leave_type == "annual" else 10.0
            if leave_type in ["sabbatical", "maternity", "paternity"]:
                balance_available = 90.0 if leave_type != "sabbatical" else 30.0
            
            balance = {
                "employee_id": emp_id,
                "leave_type": leave_type,
                "balance_available": balance_available,
                "balance_used": 0.0,
                "balance_pending": 0.0,
                "last_synced": now
            }
            balance_key = f"{emp_id}_{leave_type}"
            store["leave_balances"][balance_key] = balance
    
    # Create sample leave requests
    request1_id = str(uuid.uuid4())
    request1 = {
        "id": request1_id,
        "employee_id": employee1_id,
        "employee_name": employee1["name"],
        "leave_type": "annual",
        "start_date": (date.today() + timedelta(days=30)).isoformat(),
        "end_date": (date.today() + timedelta(days=34)).isoformat(),
        "duration_days": 5,
        "reason": "Family vacation",
        "status": "pending",
        "attachment_url": None,
        "created_at": now,
        "updated_at": now
    }
    store["leave_requests"][request1_id] = request1
    
    request2_id = str(uuid.uuid4()) 
    request2 = {
        "id": request2_id,
        "employee_id": employee2_id,
        "employee_name": employee2["name"],
        "leave_type": "sick",
        "start_date": (date.today() - timedelta(days=5)).isoformat(),
        "end_date": (date.today() - timedelta(days=3)).isoformat(),
        "duration_days": 3,
        "reason": "Medical appointment",
        "status": "approved",
        "attachment_url": None,
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=3)
    }
    store["leave_requests"][request2_id] = request2
    
    # Create approval task for first request
    task_id = str(uuid.uuid4())
    task = {
        "id": task_id,
        "request_id": request1_id,
        "approver_id": manager_id,
        "approval_level": 1,
        "status": "pending",
        "decision_at": None,
        "comments": None,
        "created_at": now
    }
    store["approval_tasks"][task_id] = task
    
    # Update balances for approved request
    balance_key = f"{employee2_id}_sick"
    if balance_key in store["leave_balances"]:
        store["leave_balances"][balance_key]["balance_used"] = 3.0
        store["leave_balances"][balance_key]["balance_available"] = 7.0
    
    # Update balance for pending request
    balance_key = f"{employee1_id}_annual" 
    if balance_key in store["leave_balances"]:
        store["leave_balances"][balance_key]["balance_pending"] = 5.0
        store["leave_balances"][balance_key]["balance_available"] = 15.0