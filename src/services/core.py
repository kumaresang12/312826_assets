import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    LeaveRequestCreate, LeaveRequestUpdate, LeaveBalanceUpdate
)
from src.database import get_store

_EMPLOYEES = "employees"
_LEAVE_TYPES = "leave_types"
_LEAVE_REQUESTS = "leave_requests"
_LEAVE_BALANCES = "leave_balances"
_NOTIFICATIONS = "notifications"

def create_employee(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[_EMPLOYEES][record_id] = record
    return record

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store[_EMPLOYEES].get(employee_id)
    if not employee:
        return None
    
    # Populate manager_name
    manager_name = None
    if employee.get("manager_id"):
        manager = store[_EMPLOYEES].get(employee["manager_id"])
        if manager:
            manager_name = f"{manager['first_name']} {manager['last_name']}"
    
    return {**employee, "manager_name": manager_name}

def get_employees(store: dict[str, Any], search: str = None, department: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EMPLOYEES].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
               search_lower in i.get('email', '').lower()
        ]
    
    # Department filter
    if department:
        items = [i for i in items if i.get('department') == department]
    
    # Sort by name
    items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}")
    
    # Add manager names
    for item in items:
        manager_name = None
        if item.get("manager_id"):
            manager = store[_EMPLOYEES].get(item["manager_id"])
            if manager:
                manager_name = f"{manager['first_name']} {manager['last_name']}"
        item["manager_name"] = manager_name
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "employees": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def create_leave_type(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[_LEAVE_TYPES][record_id] = record
    return record

def get_leave_types(store: dict[str, Any]) -> dict:
    items = list(store[_LEAVE_TYPES].values())
    items.sort(key=lambda i: i.get('name', ''))
    return {"leave_types": items}

def _calculate_business_days(start_date: date, end_date: date, half_day: bool = False) -> Decimal:
    """Calculate business days between two dates."""
    if start_date > end_date:
        return Decimal('0')
    
    days = 0
    current = start_date
    while current <= end_date:
        if current.weekday() < 5:  # Monday = 0, Sunday = 6
            days += 1
        current += timedelta(days=1)
    
    result = Decimal(str(days))
    if half_day and result > 0:
        result -= Decimal('0.5')
    
    return max(result, Decimal('0.5'))

def create_leave_request(store: dict[str, Any], data: LeaveRequestCreate) -> dict:
    # Validate employee exists
    if not store[_EMPLOYEES].get("emp1"):  # Use first employee for demo
        employee_id = list(store[_EMPLOYEES].keys())[0] if store[_EMPLOYEES] else None
    else:
        employee_id = "emp1"
    
    if not employee_id:
        raise ValueError("No employees found")
    
    # Validate leave type exists
    leave_type_found = any(lt.get('code') == data.leave_type for lt in store[_LEAVE_TYPES].values())
    if not leave_type_found:
        raise ValueError(f"Leave type {data.leave_type} not found")
    
    # Calculate total days
    total_days = _calculate_business_days(data.start_date, data.end_date, data.half_day)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": employee_id,
        **data.model_dump(),
        "total_days": total_days,
        "status": "DRAFT",
        "approver_id": None,
        "approver_name": None,
        "approval_comments": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LEAVE_REQUESTS][record_id] = record
    
    # Create notification
    _create_notification(store, employee_id, "leave_request_submitted", 
                        "Leave Request Submitted", 
                        f"Your leave request for {data.leave_type} has been submitted.", 
                        record_id)
    
    return _populate_leave_request_names(store, record)

def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    request = store[_LEAVE_REQUESTS].get(request_id)
    if not request:
        return None
    return _populate_leave_request_names(store, request)

def _populate_leave_request_names(store: dict[str, Any], request: dict) -> dict:
    """Populate employee_name and approver_name in leave request."""
    employee_name = ""
    if request.get("employee_id"):
        employee = store[_EMPLOYEES].get(request["employee_id"])
        if employee:
            employee_name = f"{employee['first_name']} {employee['last_name']}"
    
    approver_name = None
    if request.get("approver_id"):
        approver = store[_EMPLOYEES].get(request["approver_id"])
        if approver:
            approver_name = f"{approver['first_name']} {approver['last_name']}"
    
    return {**request, "employee_name": employee_name, "approver_name": approver_name}

def get_leave_requests(store: dict[str, Any], status: str = None, leave_type: str = None,
                      employee_id: str = None, start_date: str = None, end_date: str = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LEAVE_REQUESTS].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get('status') == status]
    if leave_type:
        items = [i for i in items if i.get('leave_type') == leave_type]
    if employee_id:
        items = [i for i in items if i.get('employee_id') == employee_id]
    if start_date:
        start_filter = datetime.strptime(start_date, '%Y-%m-%d').date()
        items = [i for i in items if i.get('start_date') >= start_filter]
    if end_date:
        end_filter = datetime.strptime(end_date, '%Y-%m-%d').date()
        items = [i for i in items if i.get('end_date') <= end_filter]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get('created_at', datetime.min), reverse=True)
    
    # Populate names
    items = [_populate_leave_request_names(store, item) for item in items]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "requests": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_leave_request(store: dict[str, Any], request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    request = store[_LEAVE_REQUESTS].get(request_id)
    if not request:
        return None
    
    # Only allow updates if status is DRAFT
    if request.get('status') != 'DRAFT':
        raise ValueError("Can only update requests in DRAFT status")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        request[field] = value
    
    # Recalculate total_days if dates changed
    if 'start_date' in update_data or 'end_date' in update_data or 'half_day' in update_data:
        request['total_days'] = _calculate_business_days(
            request['start_date'], request['end_date'], request.get('half_day', False)
        )
    
    request['updated_at'] = datetime.utcnow()
    
    return _populate_leave_request_names(store, request)

def approve_leave_request(store: dict[str, Any], request_id: str, comments: str) -> Optional[dict]:
    request = store[_LEAVE_REQUESTS].get(request_id)
    if not request:
        return None
    
    # Get first employee as approver for demo
    approver_id = list(store[_EMPLOYEES].keys())[0] if store[_EMPLOYEES] else None
    if not approver_id:
        raise ValueError("No approver found")
    
    now = datetime.utcnow()
    request.update({
        'status': 'APPROVED',
        'approver_id': approver_id,
        'approval_comments': comments,
        'approved_at': now,
        'updated_at': now
    })
    
    # Create notification
    _create_notification(store, request['employee_id'], "leave_request_approved",
                        "Leave Request Approved",
                        f"Your leave request has been approved. Comments: {comments}",
                        request_id)
    
    return _populate_leave_request_names(store, request)

def reject_leave_request(store: dict[str, Any], request_id: str, comments: str) -> Optional[dict]:
    request = store[_LEAVE_REQUESTS].get(request_id)
    if not request:
        return None
    
    # Get first employee as approver for demo
    approver_id = list(store[_EMPLOYEES].keys())[0] if store[_EMPLOYEES] else None
    if not approver_id:
        raise ValueError("No approver found")
    
    now = datetime.utcnow()
    request.update({
        'status': 'DENIED',
        'approver_id': approver_id,
        'approval_comments': comments,
        'approved_at': now,
        'updated_at': now
    })
    
    # Create notification
    _create_notification(store, request['employee_id'], "leave_request_denied",
                        "Leave Request Denied",
                        f"Your leave request has been denied. Comments: {comments}",
                        request_id)
    
    return _populate_leave_request_names(store, request)

def create_leave_balance(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[_LEAVE_BALANCES][record_id] = record
    return record

def get_leave_balances(store: dict[str, Any], employee_id: str = None, leave_type: str = None) -> dict:
    items = list(store[_LEAVE_BALANCES].values())
    
    # Filters
    if employee_id:
        items = [i for i in items if i.get('employee_id') == employee_id]
    if leave_type:
        items = [i for i in items if i.get('leave_type') == leave_type]
    
    # Calculate computed fields and populate employee names
    for item in items:
        _calculate_balance_fields(store, item)
        employee = store[_EMPLOYEES].get(item['employee_id'])
        if employee:
            item['employee_name'] = f"{employee['first_name']} {employee['last_name']}"
        else:
            item['employee_name'] = "Unknown Employee"
    
    return {"balances": items}

def _calculate_balance_fields(store: dict[str, Any], balance: dict) -> None:
    """Calculate used_days, pending_days, and available_days for a balance record."""
    employee_id = balance['employee_id']
    leave_type = balance['leave_type']
    fiscal_year = balance['fiscal_year']
    
    # Get all leave requests for this employee/leave_type/fiscal_year
    requests = [
        req for req in store[_LEAVE_REQUESTS].values()
        if (req.get('employee_id') == employee_id and 
            req.get('leave_type') == leave_type and
            req.get('start_date') and
            req['start_date'].year == fiscal_year)
    ]
    
    used_days = sum(
        req.get('total_days', 0) for req in requests 
        if req.get('status') == 'APPROVED'
    )
    
    pending_days = sum(
        req.get('total_days', 0) for req in requests
        if req.get('status') in ['SUBMITTED', 'MANAGER_REVIEW']
    )
    
    annual_allocation = balance.get('annual_allocation', Decimal('0'))
    carryover_days = balance.get('carryover_days', Decimal('0'))
    
    balance['used_days'] = Decimal(str(used_days))
    balance['pending_days'] = Decimal(str(pending_days))
    balance['available_days'] = annual_allocation + carryover_days - Decimal(str(used_days)) - Decimal(str(pending_days))

def update_leave_balance(store: dict[str, Any], balance_id: str, data: LeaveBalanceUpdate) -> Optional[dict]:
    balance = store[_LEAVE_BALANCES].get(balance_id)
    if not balance:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        balance[field] = value
    
    balance['updated_at'] = datetime.utcnow()
    
    _calculate_balance_fields(store, balance)
    
    # Populate employee name
    employee = store[_EMPLOYEES].get(balance['employee_id'])
    if employee:
        balance['employee_name'] = f"{employee['first_name']} {employee['last_name']}"
    else:
        balance['employee_name'] = "Unknown Employee"
    
    return balance

def get_dashboard_stats(store: dict[str, Any], employee_id: str = None, period: str = "current_month") -> dict:
    requests = list(store[_LEAVE_REQUESTS].values())
    
    # Filter by employee if specified
    if employee_id:
        requests = [r for r in requests if r.get('employee_id') == employee_id]
    
    # Filter by period (simplified - using created_at for demo)
    now = datetime.utcnow()
    if period == "current_month":
        start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        requests = [r for r in requests if r.get('created_at', now) >= start_date]
    
    pending_requests = sum(1 for r in requests if r.get('status') in ['SUBMITTED', 'MANAGER_REVIEW'])
    approved_requests = sum(1 for r in requests if r.get('status') == 'APPROVED')
    
    # Calculate total days used/remaining from leave balances
    balances = list(store[_LEAVE_BALANCES].values())
    if employee_id:
        balances = [b for b in balances if b.get('employee_id') == employee_id]
    
    total_leave_days_used = Decimal('0')
    total_leave_days_remaining = Decimal('0')
    
    for balance in balances:
        _calculate_balance_fields(store, balance)
        total_leave_days_used += balance.get('used_days', Decimal('0'))
        total_leave_days_remaining += balance.get('available_days', Decimal('0'))
    
    # Team members on leave today (simplified)
    today = date.today()
    team_on_leave_today = sum(
        1 for r in requests
        if (r.get('status') == 'APPROVED' and
            r.get('start_date') <= today <= r.get('end_date'))
    )
    
    return {
        "pending_requests": pending_requests,
        "approved_requests": approved_requests,
        "total_leave_days_used": float(total_leave_days_used),
        "total_leave_days_remaining": float(total_leave_days_remaining),
        "team_on_leave_today": team_on_leave_today
    }

def _create_notification(store: dict[str, Any], employee_id: str, notification_type: str,
                        title: str, message: str, related_request_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": employee_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "is_read": False,
        "related_request_id": related_request_id,
        "created_at": now,
        "updated_at": now,
    }
    store[_NOTIFICATIONS][record_id] = record
    return record

def get_notifications(store: dict[str, Any], employee_id: str = None, read: bool = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_NOTIFICATIONS].values())
    
    # Filters
    if employee_id:
        items = [i for i in items if i.get('employee_id') == employee_id]
    if read is not None:
        items = [i for i in items if i.get('is_read') == read]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get('created_at', datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "notifications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def mark_notification_read(store: dict[str, Any], notification_id: str) -> bool:
    notification = store[_NOTIFICATIONS].get(notification_id)
    if not notification:
        return False
    
    notification['is_read'] = True
    notification['updated_at'] = datetime.utcnow()
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed employees
    if not store[_EMPLOYEES]:
        emp1_id = str(uuid.uuid4())
        emp2_id = str(uuid.uuid4())
        emp3_id = str(uuid.uuid4())
        
        create_employee(store, {
            "employee_id": "EMP001",
            "first_name": "John",
            "last_name": "Smith",
            "email": "john.smith@company.com",
            "department": "Engineering",
            "position": "Senior Developer",
            "manager_id": None,
            "hire_date": date(2020, 1, 15),
            "status": "active"
        })
        
        create_employee(store, {
            "employee_id": "EMP002", 
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@company.com",
            "department": "Human Resources",
            "position": "HR Manager",
            "manager_id": None,
            "hire_date": date(2019, 3, 20),
            "status": "active"
        })
        
        create_employee(store, {
            "employee_id": "EMP003",
            "first_name": "Mike",
            "last_name": "Davis", 
            "email": "mike.davis@company.com",
            "department": "Engineering",
            "position": "Junior Developer",
            "manager_id": list(store[_EMPLOYEES].keys())[0],  # John as manager
            "hire_date": date(2021, 6, 10),
            "status": "active"
        })
    
    # Seed leave types
    if not store[_LEAVE_TYPES]:
        create_leave_type(store, {
            "name": "Annual Leave",
            "code": "ANNUAL",
            "is_paid": True,
            "requires_documentation": False,
            "notice_period_days": 7,
            "max_consecutive_days": 20
        })
        
        create_leave_type(store, {
            "name": "Sick Leave",
            "code": "SICK",
            "is_paid": True,
            "requires_documentation": True,
            "notice_period_days": 0,
            "max_consecutive_days": 10
        })
        
        create_leave_type(store, {
            "name": "Personal Leave",
            "code": "PERSONAL",
            "is_paid": False,
            "requires_documentation": False,
            "notice_period_days": 3,
            "max_consecutive_days": 5
        })
    
    # Seed leave balances
    if not store[_LEAVE_BALANCES]:
        current_year = date.today().year
        employees = list(store[_EMPLOYEES].keys())
        leave_types = ["ANNUAL", "SICK", "PERSONAL"]
        
        for emp_id in employees:
            for leave_type in leave_types:
                if leave_type == "ANNUAL":
                    allocation = Decimal('25')
                elif leave_type == "SICK":
                    allocation = Decimal('10')
                else:
                    allocation = Decimal('5')
                
                create_leave_balance(store, {
                    "employee_id": emp_id,
                    "leave_type": leave_type,
                    "fiscal_year": current_year,
                    "annual_allocation": allocation,
                    "carryover_days": Decimal('2')
                })