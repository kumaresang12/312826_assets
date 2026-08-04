import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from src.schemas import (
    LeaveRequestCreate, LeaveRequestUpdate,
    LeaveBalanceUpdate,
    LeaveTypeCreate, LeaveTypeUpdate
)
from src.database import get_store

# Collection keys
LEAVE_REQUESTS_COLLECTION = "leave_requests"
LEAVE_BALANCES_COLLECTION = "leave_balances"
LEAVE_TYPES_COLLECTION = "leave_types"
EMPLOYEES_COLLECTION = "employees"
APPROVAL_ITEMS_COLLECTION = "approval_items"

def _calculate_business_days(start_date: date, end_date: date, half_day_type: Optional[str] = None) -> Decimal:
    """Calculate business days between two dates, accounting for half days."""
    if start_date > end_date:
        return Decimal("0")
    
    # Simple business days calculation (excluding weekends)
    current = start_date
    days = Decimal("0")
    
    while current <= end_date:
        # Skip weekends (Saturday=5, Sunday=6)
        if current.weekday() < 5:
            days += Decimal("1")
        current += timedelta(days=1)
    
    # Adjust for half day
    if half_day_type in ["morning", "afternoon"] and days > 0:
        days -= Decimal("0.5")
    
    return days

def _get_employee_name(store: dict[str, Any], employee_id: str) -> Optional[str]:
    """Get employee name by ID."""
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    return employee.get("name") if employee else None

def _get_leave_type_name(store: dict[str, Any], leave_type_id: str) -> Optional[str]:
    """Get leave type name by ID."""
    leave_type = store[LEAVE_TYPES_COLLECTION].get(leave_type_id)
    return leave_type.get("name") if leave_type else None

# Leave Request functions
def create_leave_request(store: dict[str, Any], data: LeaveRequestCreate) -> dict:
    """Create a new leave request."""
    # Verify employee exists (using a dummy employee for now)
    employee_id = "550e8400-e29b-41d4-a716-446655440000"  # Default employee
    
    # Verify leave type exists
    if data.leave_type_id not in store[LEAVE_TYPES_COLLECTION]:
        raise ValueError("Leave type not found")
    
    # Calculate duration
    duration_days = _calculate_business_days(data.start_date, data.end_date, data.half_day_type)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "employee_id": employee_id,
        "employee_name": _get_employee_name(store, employee_id),
        "leave_type_name": _get_leave_type_name(store, data.leave_type_id),
        "duration_days": duration_days,
        "status": "draft",
        **data.model_dump(),
        "approver_comments": None,
        "workday_absence_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[LEAVE_REQUESTS_COLLECTION][record_id] = record
    return record

def get_leave_requests(store: dict[str, Any], status: Optional[str] = None,
                      leave_type: Optional[str] = None, employee_id: Optional[str] = None,
                      date_from: Optional[str] = None, date_to: Optional[str] = None,
                      page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated leave requests."""
    items = list(store[LEAVE_REQUESTS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if leave_type:
        items = [i for i in items if i.get("leave_type_id") == leave_type]
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if date_from:
        filter_date = datetime.fromisoformat(date_from).date()
        items = [i for i in items if i.get("start_date") >= filter_date]
    if date_to:
        filter_date = datetime.fromisoformat(date_to).date()
        items = [i for i in items if i.get("end_date") <= filter_date]
    
    # Sort by creation date (newest first)
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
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
    """Get a leave request by ID."""
    return store[LEAVE_REQUESTS_COLLECTION].get(request_id)

def update_leave_request(store: dict[str, Any], request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    """Update a leave request."""
    record = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not record:
        return None
    
    # Only allow updates when status is draft or returned
    if record.get("status") not in ["draft", "returned"]:
        raise ValueError("Leave request cannot be updated in current status")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate duration if dates changed
    if "start_date" in update_data or "end_date" in update_data:
        record["duration_days"] = _calculate_business_days(
            record["start_date"], record["end_date"], record.get("half_day_type")
        )
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_leave_request(store: dict[str, Any], request_id: str) -> bool:
    """Delete a leave request (only if status is draft)."""
    record = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not record:
        return False
    
    if record.get("status") != "draft":
        raise ValueError("Only draft leave requests can be deleted")
    
    del store[LEAVE_REQUESTS_COLLECTION][request_id]
    return True

def approve_leave_request(store: dict[str, Any], request_id: str, comments: Optional[str] = None) -> Optional[dict]:
    """Approve a leave request."""
    record = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not record:
        return None
    
    record["status"] = "approved"
    record["approver_comments"] = comments
    record["workday_absence_id"] = f"WD-{str(uuid.uuid4())[:8]}"  # Simulate Workday sync
    record["updated_at"] = datetime.utcnow()
    
    return record

def reject_leave_request(store: dict[str, Any], request_id: str, reason: str, comments: Optional[str] = None) -> Optional[dict]:
    """Reject a leave request."""
    record = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not record:
        return None
    
    record["status"] = "rejected"
    record["approver_comments"] = f"Reason: {reason}"
    if comments:
        record["approver_comments"] += f" | Comments: {comments}"
    record["updated_at"] = datetime.utcnow()
    
    return record

# Leave Balance functions
def create_leave_balance(store: dict[str, Any], employee_id: str, leave_type_id: str) -> dict:
    """Create a new leave balance."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "employee_id": employee_id,
        "leave_type_id": leave_type_id,
        "employee_name": _get_employee_name(store, employee_id),
        "leave_type_name": _get_leave_type_name(store, leave_type_id),
        "accrued_balance": Decimal("0"),
        "used_balance": Decimal("0"),
        "pending_balance": Decimal("0"),
        "available_balance": Decimal("0"),
        "manual_adjustment": Decimal("0"),
        "workday_sync_status": "pending",
        "last_sync_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[LEAVE_BALANCES_COLLECTION][record_id] = record
    return record

def get_leave_balances(store: dict[str, Any], employee_id: Optional[str] = None,
                      leave_type: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated leave balances."""
    items = list(store[LEAVE_BALANCES_COLLECTION].values())
    
    # Apply filters
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if leave_type:
        items = [i for i in items if i.get("leave_type_id") == leave_type]
    
    # Calculate available balance for each item
    for item in items:
        item["available_balance"] = (
            item["accrued_balance"] - item["used_balance"] - 
            item["pending_balance"] + item.get("manual_adjustment", Decimal("0"))
        )
    
    # Sort by creation date
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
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

def get_leave_balance(store: dict[str, Any], balance_id: str) -> Optional[dict]:
    """Get a leave balance by ID."""
    balance = store[LEAVE_BALANCES_COLLECTION].get(balance_id)
    if balance:
        balance["available_balance"] = (
            balance["accrued_balance"] - balance["used_balance"] - 
            balance["pending_balance"] + balance.get("manual_adjustment", Decimal("0"))
        )
    return balance

def update_leave_balance(store: dict[str, Any], balance_id: str, data: LeaveBalanceUpdate) -> Optional[dict]:
    """Update a leave balance (admin only)."""
    record = store[LEAVE_BALANCES_COLLECTION].get(balance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate available balance
    record["available_balance"] = (
        record["accrued_balance"] - record["used_balance"] - 
        record["pending_balance"] + record.get("manual_adjustment", Decimal("0"))
    )
    
    record["updated_at"] = datetime.utcnow()
    return record

# Leave Type functions
def create_leave_type(store: dict[str, Any], data: LeaveTypeCreate) -> dict:
    """Create a new leave type."""
    # Check for unique code
    existing_codes = [lt.get("code") for lt in store[LEAVE_TYPES_COLLECTION].values()]
    if data.code in existing_codes:
        raise ValueError("Leave type code already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[LEAVE_TYPES_COLLECTION][record_id] = record
    return record

def get_leave_types(store: dict[str, Any], active_only: bool = True, region: Optional[str] = None) -> list[dict]:
    """Get leave types with optional filtering."""
    items = list(store[LEAVE_TYPES_COLLECTION].values())
    
    # Apply filters
    if active_only:
        items = [i for i in items if i.get("is_active", True)]
    if region:
        items = [i for i in items if i.get("region") == region]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    return items

def get_leave_type(store: dict[str, Any], type_id: str) -> Optional[dict]:
    """Get a leave type by ID."""
    return store[LEAVE_TYPES_COLLECTION].get(type_id)

def update_leave_type(store: dict[str, Any], type_id: str, data: LeaveTypeUpdate) -> Optional[dict]:
    """Update a leave type."""
    record = store[LEAVE_TYPES_COLLECTION].get(type_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_leave_type(store: dict[str, Any], type_id: str) -> bool:
    """Delete a leave type."""
    if type_id not in store[LEAVE_TYPES_COLLECTION]:
        return False
    
    # Check if any leave balances reference this type
    referenced = any(
        lb.get("leave_type_id") == type_id
        for lb in store[LEAVE_BALANCES_COLLECTION].values()
    )
    if referenced:
        raise ValueError("Cannot delete leave type that has associated balances")
    
    del store[LEAVE_TYPES_COLLECTION][type_id]
    return True

# Approval Queue functions
def get_approval_queue(store: dict[str, Any], status: Optional[str] = None,
                      page: int = 1, page_size: int = 20) -> dict:
    """Get approval queue items."""
    # Get pending leave requests
    items = []
    for req in store[LEAVE_REQUESTS_COLLECTION].values():
        if req.get("status") in ["submitted", "pending_approval"]:
            # Calculate SLA due date (3 business days from submission)
            submitted_at = req.get("updated_at", req.get("created_at"))
            sla_due_at = submitted_at + timedelta(days=3)
            is_overdue = datetime.utcnow() > sla_due_at
            
            # Filter by status if provided
            if status == "overdue" and not is_overdue:
                continue
            if status == "pending" and is_overdue:
                continue
            
            approval_item = {
                "id": req["id"],
                "leave_request_id": req["id"],
                "employee_name": req.get("employee_name", "Unknown Employee"),
                "leave_type_name": req.get("leave_type_name", "Unknown Type"),
                "start_date": req["start_date"],
                "end_date": req["end_date"],
                "duration_days": req.get("duration_days", Decimal("0")),
                "reason": req["reason"],
                "submitted_at": submitted_at,
                "sla_due_at": sla_due_at,
                "is_overdue": is_overdue
            }
            items.append(approval_item)
    
    # Sort by SLA due date (most urgent first)
    items.sort(key=lambda i: i["sla_due_at"])
    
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

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed employees first
    if not store[EMPLOYEES_COLLECTION]:
        employees = [
            {"id": "550e8400-e29b-41d4-a716-446655440000", "name": "John Smith", "email": "john.smith@company.com"},
            {"id": "550e8400-e29b-41d4-a716-446655440001", "name": "Sarah Johnson", "email": "sarah.johnson@company.com"},
            {"id": "550e8400-e29b-41d4-a716-446655440002", "name": "Mike Chen", "email": "mike.chen@company.com"},
            {"id": "550e8400-e29b-41d4-a716-446655440003", "name": "Lisa Rodriguez", "email": "lisa.rodriguez@company.com"},
        ]
        for emp in employees:
            store[EMPLOYEES_COLLECTION][emp["id"]] = emp
    
    # Seed leave types
    if not store[LEAVE_TYPES_COLLECTION]:
        from src.schemas import LeaveTypeCreate
        
        leave_types_data = [
            {
                "name": "Annual Leave", "code": "ANNUAL", "description": "Paid annual vacation leave",
                "accrual_method": "annual", "accrual_rate": Decimal("20"), "max_balance": Decimal("30"),
                "carryover_limit": Decimal("5"), "region": "US", "requires_approval": True, "is_active": True
            },
            {
                "name": "Sick Leave", "code": "SICK", "description": "Paid sick leave for medical appointments",
                "accrual_method": "monthly", "accrual_rate": Decimal("1"), "max_balance": Decimal("15"),
                "carryover_limit": Decimal("0"), "region": "US", "requires_approval": False, "is_active": True
            },
            {
                "name": "Personal Leave", "code": "PERSONAL", "description": "Unpaid personal time off",
                "accrual_method": "manual", "accrual_rate": None, "max_balance": Decimal("10"),
                "carryover_limit": Decimal("0"), "region": "US", "requires_approval": True, "is_active": True
            },
            {
                "name": "Maternity Leave", "code": "MATERNITY", "description": "Paid maternity leave",
                "accrual_method": "formula", "accrual_rate": Decimal("12"), "max_balance": Decimal("12"),
                "carryover_limit": Decimal("0"), "region": "US", "requires_approval": True, "is_active": True
            },
        ]
        
        for lt_data in leave_types_data:
            lt_create = LeaveTypeCreate(**lt_data)
            create_leave_type(store, lt_create)
    
    # Seed leave balances
    if not store[LEAVE_BALANCES_COLLECTION]:
        employee_ids = list(store[EMPLOYEES_COLLECTION].keys())
        leave_type_ids = list(store[LEAVE_TYPES_COLLECTION].keys())
        
        for emp_id in employee_ids:
            for lt_id in leave_type_ids:
                balance = create_leave_balance(store, emp_id, lt_id)
                # Set some sample accrued balances
                balance["accrued_balance"] = Decimal("15")
                balance["used_balance"] = Decimal("3")
                balance["available_balance"] = Decimal("12")
    
    # Seed some leave requests
    if not store[LEAVE_REQUESTS_COLLECTION]:
        from src.schemas import LeaveRequestCreate
        
        employee_ids = list(store[EMPLOYEES_COLLECTION].keys())
        leave_type_ids = list(store[LEAVE_TYPES_COLLECTION].keys())
        today = date.today()
        
        requests_data = [
            {
                "leave_type_id": leave_type_ids[0], "start_date": today + timedelta(days=7),
                "end_date": today + timedelta(days=11), "reason": "Family vacation to Hawaii",
                "comments": "Will have limited internet access", "half_day_type": None
            },
            {
                "leave_type_id": leave_type_ids[1], "start_date": today + timedelta(days=2),
                "end_date": today + timedelta(days=2), "reason": "Doctor appointment",
                "comments": None, "half_day_type": "morning"
            },
            {
                "leave_type_id": leave_type_ids[2], "start_date": today + timedelta(days=14),
                "end_date": today + timedelta(days=16), "reason": "Personal matters to attend to",
                "comments": "Will check emails periodically", "half_day_type": None
            },
        ]
        
        for req_data in requests_data:
            req_create = LeaveRequestCreate(**req_data)
            request = create_leave_request(store, req_create)
            # Set some to submitted status for approval queue
            if len(store[LEAVE_REQUESTS_COLLECTION]) <= 2:
                request["status"] = "submitted"