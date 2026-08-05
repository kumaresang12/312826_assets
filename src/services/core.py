import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    EmployeeCreate, EmployeeUpdate,
    TravelRequestCreate, TravelRequestUpdate,
    ApprovalAction, RejectionAction
)

_EMPLOYEES = "employees"
_TRAVEL_REQUESTS = "travel_requests"
_APPROVALS = "approvals"
_ACTIVITY_LOGS = "activity_logs"


def _next_request_number(store: dict[str, Any]) -> str:
    count = len(store[_TRAVEL_REQUESTS])
    return f"TR-{count + 1:06d}"


def _compute_estimated_total(record: dict) -> float:
    flight = record.get("estimated_flight_cost", 0) or 0
    hotel = record.get("estimated_hotel_cost", 0) or 0
    car = record.get("estimated_car_cost", 0) or 0
    return float(flight + hotel + car)


def _get_full_name(employee: dict) -> str:
    return f"{employee.get('first_name', '')} {employee.get('last_name', '')}".strip()


def _get_manager_name(store: dict[str, Any], manager_id: Optional[str]) -> Optional[str]:
    if not manager_id:
        return None
    manager = store[_EMPLOYEES].get(manager_id)
    return _get_full_name(manager) if manager else None


def _enrich_employee(store: dict[str, Any], employee: dict) -> dict:
    return {
        **employee,
        "full_name": _get_full_name(employee),
        "manager_name": _get_manager_name(store, employee.get("manager_id")),
    }


def _enrich_travel_request(store: dict[str, Any], request: dict) -> dict:
    employee = store[_EMPLOYEES].get(request.get("employee_id"))
    return {
        **request,
        "employee_name": _get_full_name(employee) if employee else "",
        "employee_email": employee.get("email", "") if employee else "",
        "department": employee.get("department", "") if employee else "",
        "estimated_total": _compute_estimated_total(request),
    }


def _enrich_approval(store: dict[str, Any], approval: dict) -> dict:
    request = store[_TRAVEL_REQUESTS].get(approval.get("travel_request_id"))
    employee = store[_EMPLOYEES].get(request.get("employee_id")) if request else None
    approver = store[_EMPLOYEES].get(approval.get("approver_id"))
    
    now = datetime.utcnow()
    due_at = approval.get("due_at")
    is_overdue = False
    if due_at and approval.get("status") == "PENDING":
        if isinstance(due_at, str):
            due_at = datetime.fromisoformat(due_at.replace("Z", "+00:00").replace("+00:00", ""))
        is_overdue = now > due_at
    
    return {
        **approval,
        "request_number": request.get("request_number", "") if request else "",
        "employee_name": _get_full_name(employee) if employee else "",
        "destination": f"{request.get('destination_city', '')}, {request.get('destination_state', '')}" if request else "",
        "departure_date": request.get("departure_date") if request else None,
        "estimated_total": _compute_estimated_total(request) if request else 0,
        "approver_name": _get_full_name(approver) if approver else "",
        "is_overdue": is_overdue,
    }


def _enrich_activity_log(store: dict[str, Any], log: dict) -> dict:
    request = store[_TRAVEL_REQUESTS].get(log.get("travel_request_id"))
    performer = store[_EMPLOYEES].get(log.get("performed_by"))
    return {
        **log,
        "request_number": request.get("request_number", "") if request else "",
        "performer_name": _get_full_name(performer) if performer else "",
    }


def _create_activity_log(store: dict[str, Any], travel_request_id: str, action_type: str,
                         performed_by: str, description: str, previous_status: Optional[str] = None,
                         new_status: Optional[str] = None, details: Optional[dict] = None,
                         ip_address: Optional[str] = None) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log = {
        "id": log_id,
        "travel_request_id": travel_request_id,
        "action_type": action_type,
        "performed_by": performed_by,
        "description": description,
        "previous_status": previous_status,
        "new_status": new_status,
        "details": details,
        "ip_address": ip_address,
        "created_at": now,
    }
    store[_ACTIVITY_LOGS][log_id] = log
    return log


# Employee Functions
def create_employee(store: dict[str, Any], data: EmployeeCreate) -> dict:
    for emp in store[_EMPLOYEES].values():
        if emp.get("email") == data.email:
            return {"error": "email_exists"}
        if emp.get("employee_code") == data.employee_code:
            return {"error": "employee_code_exists"}
    
    if data.manager_id and data.manager_id not in store[_EMPLOYEES]:
        return {"error": "manager_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "violation_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_EMPLOYEES][record_id] = record
    return _enrich_employee(store, record)


def get_employees(store: dict[str, Any], search: Optional[str] = None, department: Optional[str] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EMPLOYEES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("employee_code", "").lower()]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_employee(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    record = store[_EMPLOYEES].get(employee_id)
    return _enrich_employee(store, record) if record else None


def update_employee(store: dict[str, Any], employee_id: str, data: EmployeeUpdate) -> Optional[dict]:
    record = store[_EMPLOYEES].get(employee_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        for emp in store[_EMPLOYEES].values():
            if emp.get("id") != employee_id and emp.get("email") == update_data["email"]:
                return {"error": "email_exists"}
    
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store[_EMPLOYEES]:
            return {"error": "manager_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_employee(store, record)


def delete_employee(store: dict[str, Any], employee_id: str) -> Any:
    if employee_id not in store[_EMPLOYEES]:
        return False
    
    for req in store[_TRAVEL_REQUESTS].values():
        if req.get("employee_id") == employee_id:
            return {"error": "Employee has travel requests and cannot be deleted"}
    
    for appr in store[_APPROVALS].values():
        if appr.get("approver_id") == employee_id and appr.get("status") == "PENDING":
            return {"error": "Employee is approver for pending approvals and cannot be deleted"}
    
    del store[_EMPLOYEES][employee_id]
    return True


# Travel Request Functions
def create_travel_request(store: dict[str, Any], data: TravelRequestCreate) -> dict:
    if data.employee_id not in store[_EMPLOYEES]:
        return {"error": "employee_not_found"}
    
    if data.return_date < data.departure_date:
        return {"error": "invalid_dates"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    employee = store[_EMPLOYEES].get(data.employee_id)
    
    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        **data.model_dump(),
        "status": "DRAFT",
        "policy_violations": [],
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TRAVEL_REQUESTS][record_id] = record
    
    _create_activity_log(
        store, record_id, "CREATED", data.employee_id,
        f"Travel request {record['request_number']} created",
        new_status="DRAFT"
    )
    
    return _enrich_travel_request(store, record)


def get_travel_requests(store: dict[str, Any], search: Optional[str] = None, status: Optional[str] = None,
                        employee_id: Optional[str] = None, departure_date_from: Optional[date] = None,
                        departure_date_to: Optional[date] = None, sort_by: str = "created_at",
                        order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TRAVEL_REQUESTS].values())
    
    if search:
        search_lower = search.lower()
        enriched_items = []
        for i in items:
            employee = store[_EMPLOYEES].get(i.get("employee_id"))
            emp_name = _get_full_name(employee).lower() if employee else ""
            dest = i.get("destination_city", "").lower()
            if search_lower in emp_name or search_lower in dest:
                enriched_items.append(i)
        items = enriched_items
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    
    if departure_date_from:
        items = [i for i in items if i.get("departure_date") and i.get("departure_date") >= departure_date_from]
    
    if departure_date_to:
        items = [i for i in items if i.get("departure_date") and i.get("departure_date") <= departure_date_to]
    
    reverse = (order == "desc")
    if sort_by == "estimated_total":
        items.sort(key=lambda i: _compute_estimated_total(i), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_travel_request(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_travel_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    return _enrich_travel_request(store, record) if record else None


def update_travel_request(store: dict[str, Any], request_id: str, data: TravelRequestUpdate) -> Optional[dict]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record.get("status") not in ["DRAFT", "REJECTED"]:
        return {"error": "not_editable"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    departure = update_data.get("departure_date", record.get("departure_date"))
    return_dt = update_data.get("return_date", record.get("return_date"))
    if return_dt < departure:
        return {"error": "invalid_dates"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    if record.get("status") == "REJECTED":
        record["status"] = "DRAFT"
        record["rejection_reason"] = None
    
    return _enrich_travel_request(store, record)


def delete_travel_request(store: dict[str, Any], request_id: str) -> Any:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return False
    
    if record.get("status") != "DRAFT":
        return {"error": "Only DRAFT requests can be deleted"}
    
    approvals_to_delete = [a_id for a_id, a in store[_APPROVALS].items() if a.get("travel_request_id") == request_id]
    for a_id in approvals_to_delete:
        del store[_APPROVALS][a_id]
    
    logs_to_delete = [l_id for l_id, l in store[_ACTIVITY_LOGS].items() if l.get("travel_request_id") == request_id]
    for l_id in logs_to_delete:
        del store[_ACTIVITY_LOGS][l_id]
    
    del store[_TRAVEL_REQUESTS][request_id]
    return True


def submit_travel_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record.get("status") not in ["DRAFT", "REJECTED"]:
        return {"error": "not_submittable"}
    
    today = date.today()
    min_departure = today + timedelta(days=14)
    if record.get("departure_date") < min_departure:
        return {"error": "advance_booking"}
    
    violations = []
    if record.get("departure_date") < min_departure:
        violations.append("Departure date less than 14 days in advance")
    if record.get("flight_preference") == "BUSINESS" and _compute_estimated_total(record) < 3000:
        violations.append("Business class selected for trip under $3000")
    
    record["policy_violations"] = violations
    
    estimated_total = _compute_estimated_total(record)
    previous_status = record.get("status")
    
    if estimated_total > 2000:
        new_status = "PENDING_FINANCE"
    else:
        new_status = "PENDING_MANAGER"
    
    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    
    employee = store[_EMPLOYEES].get(record.get("employee_id"))
    manager_id = employee.get("manager_id") if employee else None
    
    if not manager_id:
        finance_approvers = [e for e in store[_EMPLOYEES].values() if e.get("is_approver") and e.get("approver_type") == "FINANCE"]
        if finance_approvers:
            manager_id = finance_approvers[0]["id"]
        else:
            manager_id = record.get("employee_id")
    
    approval_type = "FINANCE" if new_status == "PENDING_FINANCE" else "MANAGER"
    sla_hours = 24 if approval_type == "FINANCE" else 48
    
    approval_id = str(uuid.uuid4())
    now = datetime.utcnow()
    approval = {
        "id": approval_id,
        "travel_request_id": request_id,
        "approval_type": approval_type,
        "approver_id": manager_id,
        "status": "PENDING",
        "due_at": now + timedelta(hours=sla_hours),
        "comments": None,
        "rejection_reason": None,
        "decided_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPROVALS][approval_id] = approval
    
    _create_activity_log(
        store, request_id, "SUBMITTED", record.get("employee_id"),
        f"Travel request {record['request_number']} submitted for approval",
        previous_status=previous_status, new_status=new_status
    )
    
    return _enrich_travel_request(store, record)


def cancel_travel_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record.get("status") in ["APPROVED", "CANCELLED"]:
        return {"error": "Cannot cancel APPROVED or already CANCELLED requests"}
    
    previous_status = record.get("status")
    record["status"] = "CANCELLED"
    record["updated_at"] = datetime.utcnow()
    
    for appr in store[_APPROVALS].values():
        if appr.get("travel_request_id") == request_id and appr.get("status") == "PENDING":
            appr["status"] = "REJECTED"
            appr["rejection_reason"] = "Request cancelled by user"
            appr["decided_at"] = datetime.utcnow()
            appr["updated_at"] = datetime.utcnow()
    
    _create_activity_log(
        store, request_id, "CANCELLED", record.get("employee_id"),
        f"Travel request {record['request_number']} cancelled",
        previous_status=previous_status, new_status="CANCELLED"
    )
    
    return _enrich_travel_request(store, record)


# Approval Functions
def get_approvals(store: dict[str, Any], status: Optional[str] = None, approval_type: Optional[str] = None,
                  approver_id: Optional[str] = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPROVALS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if approval_type:
        items = [i for i in items if i.get("approval_type") == approval_type]
    
    if approver_id:
        items = [i for i in items if i.get("approver_id") == approver_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_approval(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    record = store[_APPROVALS].get(approval_id)
    return _enrich_approval(store, record) if record else None


def approve_request(store: dict[str, Any], approval_id: str, data: ApprovalAction) -> Optional[dict]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval.get("status") != "PENDING":
        return {"error": "Approval is not pending"}
    
    now = datetime.utcnow()
    approval["status"] = "APPROVED"
    approval["comments"] = data.comments
    approval["decided_at"] = now
    approval["updated_at"] = now
    
    request = store[_TRAVEL_REQUESTS].get(approval.get("travel_request_id"))
    if request:
        previous_status = request.get("status")
        estimated_total = _compute_estimated_total(request)
        
        if approval.get("approval_type") == "MANAGER" and estimated_total > 2000:
            request["status"] = "PENDING_FINANCE"
            
            finance_approvers = [e for e in store[_EMPLOYEES].values() if e.get("is_approver") and e.get("approver_type") == "FINANCE"]
            finance_approver_id = finance_approvers[0]["id"] if finance_approvers else approval.get("approver_id")
            
            new_approval_id = str(uuid.uuid4())
            new_approval = {
                "id": new_approval_id,
                "travel_request_id": request["id"],
                "approval_type": "FINANCE",
                "approver_id": finance_approver_id,
                "status": "PENDING",
                "due_at": now + timedelta(hours=24),
                "comments": None,
                "rejection_reason": None,
                "decided_at": None,
                "created_at": now,
                "updated_at": now,
            }
            store[_APPROVALS][new_approval_id] = new_approval
        else:
            request["status"] = "APPROVED"
        
        request["updated_at"] = now
        
        _create_activity_log(
            store, request["id"], "APPROVED", approval.get("approver_id"),
            f"Travel request {request['request_number']} approved by {approval.get('approval_type')}",
            previous_status=previous_status, new_status=request["status"]
        )
    
    return _enrich_approval(store, approval)


def reject_request(store: dict[str, Any], approval_id: str, data: RejectionAction) -> Optional[dict]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval.get("status") != "PENDING":
        return {"error": "Approval is not pending"}
    
    now = datetime.utcnow()
    approval["status"] = "REJECTED"
    approval["rejection_reason"] = data.reason
    approval["comments"] = data.comments
    approval["decided_at"] = now
    approval["updated_at"] = now
    
    request = store[_TRAVEL_REQUESTS].get(approval.get("travel_request_id"))
    if request:
        previous_status = request.get("status")
        request["status"] = "REJECTED"
        request["rejection_reason"] = data.reason
        request["updated_at"] = now
        
        _create_activity_log(
            store, request["id"], "REJECTED", approval.get("approver_id"),
            f"Travel request {request['request_number']} rejected: {data.reason}",
            previous_status=previous_status, new_status="REJECTED"
        )
    
    return _enrich_approval(store, approval)


# Activity Log Functions
def get_activity_logs(store: dict[str, Any], travel_request_id: Optional[str] = None,
                      action_type: Optional[str] = None, performed_by: Optional[str] = None,
                      from_date: Optional[datetime] = None, to_date: Optional[datetime] = None,
                      sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ACTIVITY_LOGS].values())
    
    if travel_request_id:
        items = [i for i in items if i.get("travel_request_id") == travel_request_id]
    
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    
    if performed_by:
        items = [i for i in items if i.get("performed_by") == performed_by]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i.get("created_at") >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i.get("created_at") <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_activity_log(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_activity_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    record = store[_ACTIVITY_LOGS].get(log_id)
    return _enrich_activity_log(store, record) if record else None


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_EMPLOYEES]:
        return
    
    # Create employees
    ceo_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store[_EMPLOYEES][ceo_id] = {
        "id": ceo_id,
        "employee_code": "EMP001",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.johnson@company.com",
        "phone": "+1-555-0100",
        "department": "Executive",
        "job_title": "CEO",
        "manager_id": None,
        "cost_center": "CC-EXEC",
        "is_approver": True,
        "approver_type": "SENIOR_HR",
        "violation_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    finance_mgr_id = str(uuid.uuid4())
    store[_EMPLOYEES][finance_mgr_id] = {
        "id": finance_mgr_id,
        "employee_code": "EMP002",
        "first_name": "Michael",
        "last_name": "Chen",
        "email": "michael.chen@company.com",
        "phone": "+1-555-0101",
        "department": "Finance",
        "job_title": "Finance Director",
        "manager_id": ceo_id,
        "cost_center": "CC-FIN",
        "is_approver": True,
        "approver_type": "FINANCE",
        "violation_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    eng_mgr_id = str(uuid.uuid4())
    store[_EMPLOYEES][eng_mgr_id] = {
        "id": eng_mgr_id,
        "employee_code": "EMP003",
        "first_name": "Emily",
        "last_name": "Rodriguez",
        "email": "emily.rodriguez@company.com",
        "phone": "+1-555-0102",
        "department": "Engineering",
        "job_title": "Engineering Manager",
        "manager_id": ceo_id,
        "cost_center": "CC-ENG",
        "is_approver": True,
        "approver_type": "MANAGER",
        "violation_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    dev1_id = str(uuid.uuid4())
    store[_EMPLOYEES][dev1_id] = {
        "id": dev1_id,
        "employee_code": "EMP004",
        "first_name": "James",
        "last_name": "Wilson",
        "email": "james.wilson@company.com",
        "phone": "+1-555-0103",
        "department": "Engineering",
        "job_title": "Senior Developer",
        "manager_id": eng_mgr_id,
        "cost_center": "CC-ENG",
        "is_approver": False,
        "approver_type": None,
        "violation_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    dev2_id = str(uuid.uuid4())
    store[_EMPLOYEES][dev2_id] = {
        "id": dev2_id,
        "employee_code": "EMP005",
        "first_name": "Amanda",
        "last_name": "Foster",
        "email": "amanda.foster@company.com",
        "phone": "+1-555-0104",
        "department": "Engineering",
        "job_title": "Software Developer",
        "manager_id": eng_mgr_id,
        "cost_center": "CC-ENG",
        "is_approver": False,
        "approver_type": None,
        "violation_count": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create travel requests
    tr1_id = str(uuid.uuid4())
    tr1_departure = date.today() + timedelta(days=30)
    tr1_return = date.today() + timedelta(days=33)
    store[_TRAVEL_REQUESTS][tr1_id] = {
        "id": tr1_id,
        "request_number": "TR-000001",
        "employee_id": dev1_id,
        "departure_date": tr1_departure,
        "return_date": tr1_return,
        "origin_city": "San Francisco",
        "origin_state": "CA",
        "destination_city": "New York",
        "destination_state": "NY",
        "business_purpose": "Annual developer conference and client meetings",
        "cost_center": "CC-ENG",
        "project_code": "PROJ-2024-001",
        "estimated_flight_cost": 650.00,
        "estimated_hotel_cost": 450.00,
        "estimated_car_cost": None,
        "flight_preference": "ECONOMY",
        "hotel_required": True,
        "car_required": False,
        "status": "PENDING_MANAGER",
        "policy_violations": [],
        "rejection_reason": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    
    tr2_id = str(uuid.uuid4())
    tr2_departure = date.today() + timedelta(days=45)
    tr2_return = date.today() + timedelta(days=47)
    store[_TRAVEL_REQUESTS][tr2_id] = {
        "id": tr2_id,
        "request_number": "TR-000002",
        "employee_id": dev2_id,
        "departure_date": tr2_departure,
        "return_date": tr2_return,
        "origin_city": "San Francisco",
        "origin_state": "CA",
        "destination_city": "Seattle",
        "destination_state": "WA",
        "business_purpose": "Cloud infrastructure workshop",
        "cost_center": "CC-ENG",
        "project_code": None,
        "estimated_flight_cost": 280.00,
        "estimated_hotel_cost": 320.00,
        "estimated_car_cost": 150.00,
        "flight_preference": "ECONOMY",
        "hotel_required": True,
        "car_required": True,
        "status": "DRAFT",
        "policy_violations": [],
        "rejection_reason": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    tr3_id = str(uuid.uuid4())
    tr3_departure = date.today() + timedelta(days=20)
    tr3_return = date.today() + timedelta(days=22)
    store[_TRAVEL_REQUESTS][tr3_id] = {
        "id": tr3_id,
        "request_number": "TR-000003",
        "employee_id": eng_mgr_id,
        "departure_date": tr3_departure,
        "return_date": tr3_return,
        "origin_city": "San Francisco",
        "origin_state": "CA",
        "destination_city": "Austin",
        "destination_state": "TX",
        "business_purpose": "Executive leadership summit",
        "cost_center": "CC-ENG",
        "project_code": "PROJ-MGMT",
        "estimated_flight_cost": 850.00,
        "estimated_hotel_cost": 600.00,
        "estimated_car_cost": 200.00,
        "flight_preference": "PREMIUM_ECONOMY",
        "hotel_required": True,
        "car_required": True,
        "status": "PENDING_FINANCE",
        "policy_violations": [],
        "rejection_reason": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create approvals
    appr1_id = str(uuid.uuid4())
    store[_APPROVALS][appr1_id] = {
        "id": appr1_id,
        "travel_request_id": tr1_id,
        "approval_type": "MANAGER",
        "approver_id": eng_mgr_id,
        "status": "PENDING",
        "due_at": now + timedelta(hours=48),
        "comments": None,
        "rejection_reason": None,
        "decided_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    appr2_id = str(uuid.uuid4())
    store[_APPROVALS][appr2_id] = {
        "id": appr2_id,
        "travel_request_id": tr3_id,
        "approval_type": "MANAGER",
        "approver_id": ceo_id,
        "status": "APPROVED",
        "due_at": now - timedelta(hours=24),
        "comments": "Approved for leadership development",
        "rejection_reason": None,
        "decided_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=2),
    }
    
    appr3_id = str(uuid.uuid4())
    store[_APPROVALS][appr3_id] = {
        "id": appr3_id,
        "travel_request_id": tr3_id,
        "approval_type": "FINANCE",
        "approver_id": finance_mgr_id,
        "status": "PENDING",
        "due_at": now + timedelta(hours=24),
        "comments": None,
        "rejection_reason": None,
        "decided_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create activity logs
    log1_id = str(uuid.uuid4())
    store[_ACTIVITY_LOGS][log1_id] = {
        "id": log1_id,
        "travel_request_id": tr1_id,
        "action_type": "CREATED",
        "performed_by": dev1_id,
        "description": "Travel request TR-000001 created",
        "previous_status": None,
        "new_status": "DRAFT",
        "details": None,
        "ip_address": "192.168.1.100",
        "created_at": now - timedelta(days=2),
    }
    
    log2_id = str(uuid.uuid4())
    store[_ACTIVITY_LOGS][log2_id] = {
        "id": log2_id,
        "travel_request_id": tr1_id,
        "action_type": "SUBMITTED",
        "performed_by": dev1_id,
        "description": "Travel request TR-000001 submitted for approval",
        "previous_status": "DRAFT",
        "new_status": "PENDING_MANAGER",
        "details": None,
        "ip_address": "192.168.1.100",
        "created_at": now - timedelta(days=1),
    }
    
    log3_id = str(uuid.uuid4())
    store[_ACTIVITY_LOGS][log3_id] = {
        "id": log3_id,
        "travel_request_id": tr3_id,
        "action_type": "CREATED",
        "performed_by": eng_mgr_id,
        "description": "Travel request TR-000003 created",
        "previous_status": None,
        "new_status": "DRAFT",
        "details": None,
        "ip_address": "192.168.1.101",
        "created_at": now - timedelta(days=3),
    }
    
    log4_id = str(uuid.uuid4())
    store[_ACTIVITY_LOGS][log4_id] = {
        "id": log4_id,
        "travel_request_id": tr3_id,
        "action_type": "APPROVED",
        "performed_by": ceo_id,
        "description": "Travel request TR-000003 approved by MANAGER",
        "previous_status": "PENDING_MANAGER",
        "new_status": "PENDING_FINANCE",
        "details": {"comments": "Approved for leadership development"},
        "ip_address": "192.168.1.102",
        "created_at": now - timedelta(days=2),
    }