import uuid
import hashlib
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    CreateUserRequest, UpdateUserRequest,
    CreateRequestRequest,
    CreateApprovalRuleRequest, UpdateApprovalRuleRequest,
)


# Password hashing (simple for demo - in production use bcrypt)
def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, hashed: str) -> bool:
    return _hash_password(password) == hashed


# User functions
def create_user(store: dict[str, Any], data: CreateUserRequest) -> Optional[dict]:
    users = store["users"]
    
    # Check uniqueness
    for user in users.values():
        if user["username"] == data.username or user["email"] == data.email:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "username": data.username,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "full_name": data.full_name,
        "roles": list(data.roles),
        "active": data.active,
        "created_at": now,
        "updated_at": now,
    }
    users[record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def list_users(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    active: bool = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u.get("username", "").lower() or search_lower in u.get("email", "").lower()]
    
    if role:
        items = [u for u in items if role in u.get("roles", [])]
    
    if active is not None:
        items = [u for u in items if u.get("active") == active]
    
    items.sort(key=lambda u: u.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[Any]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != user["email"]:
        for u in store["users"].values():
            if u["id"] != user_id and u["email"] == update_data["email"]:
                return "email_exists"
    
    for field, value in update_data.items():
        if field == "roles":
            user[field] = list(value)
        else:
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return user


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    
    # Check for pending approvals
    for history in store["approval_history"].values():
        if history.get("approver_id") == user_id:
            request = store["requests"].get(history.get("request_id"))
            if request and request.get("status") in ["PENDING_L1", "PENDING_L2"]:
                return False
    
    # Soft delete
    store["users"][user_id]["active"] = False
    store["users"][user_id]["updated_at"] = datetime.utcnow()
    return True


def authenticate_user(store: dict[str, Any], username: str, password: str) -> Optional[dict]:
    for user in store["users"].values():
        if user["username"] == username and user["active"]:
            if _verify_password(password, user["password_hash"]):
                token = str(uuid.uuid4())
                return {
                    "access_token": token,
                    "token_type": "Bearer",
                    "expires_in": 1800,
                    "user": user,
                }
    return None


# Request functions
def _next_request_number(store: dict[str, Any]) -> str:
    counter = store.get("request_counter", {})
    today = date.today().strftime("%Y%m%d")
    
    if "date" not in counter or counter["date"] != today:
        counter["date"] = today
        counter["count"] = 0
    
    counter["count"] = counter.get("count", 0) + 1
    store["request_counter"] = counter
    
    return f"REQ-{today}-{counter['count']:04d}"


def _get_required_levels(store: dict[str, Any], category: str, estimated_cost: float) -> list:
    rules = [r for r in store["approval_rules"].values() if r["category"] == category and r["active"]]
    
    # Find matching rule with highest threshold that is <= estimated_cost
    matching_rules = [r for r in rules if estimated_cost >= r["cost_threshold"]]
    
    if matching_rules:
        matching_rules.sort(key=lambda r: r["cost_threshold"], reverse=True)
        return list(matching_rules[0]["required_levels"])
    
    # Default to L1 + L2 if no matching rule
    return ["L1", "L2"]


def create_request(store: dict[str, Any], data: CreateRequestRequest, requester_id: str) -> dict:
    requester = store["users"].get(requester_id)
    if not requester:
        raise ValueError("Requester not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    request_number = _next_request_number(store)
    required_levels = _get_required_levels(store, data.category, data.estimated_cost)
    
    record = {
        "id": record_id,
        "request_number": request_number,
        "software_name": data.software_name,
        "category": data.category,
        "business_justification": data.business_justification,
        "estimated_cost": data.estimated_cost,
        "urgency": data.urgency,
        "status": "PENDING_L1",
        "jsm_ticket_key": f"JSM-{record_id[:8].upper()}",
        "cancellation_reason": None,
        "requester_id": requester_id,
        "requester_name": requester.get("full_name") or requester["username"],
        "required_approval_levels": required_levels,
        "created_at": now,
        "updated_at": now,
    }
    store["requests"][record_id] = record
    return record


def get_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store["requests"].get(request_id)


def get_request_detail(store: dict[str, Any], request_id: str) -> Optional[dict]:
    request = store["requests"].get(request_id)
    if not request:
        return None
    
    requester = store["users"].get(request["requester_id"])
    
    # Get approval history
    history_items = []
    for h in store["approval_history"].values():
        if h.get("request_id") == request_id:
            approver = store["users"].get(h["approver_id"])
            history_items.append({
                "id": h["id"],
                "approver_level": h["approver_level"],
                "approver_id": h["approver_id"],
                "approver_name": approver.get("full_name") or approver.get("username", "Unknown") if approver else "Unknown",
                "decision": h["decision"],
                "comments": h.get("comments"),
                "decision_date": h["decision_date"],
            })
    
    history_items.sort(key=lambda h: h["decision_date"])
    
    return {
        **request,
        "requester_email": requester.get("email", "") if requester else "",
        "approval_history": history_items,
    }


def list_requests(
    store: dict[str, Any],
    requester_id: str = None,
    status: str = None,
    category: str = None,
    urgency: str = None,
    date_from: str = None,
    date_to: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["requests"].values())
    
    if requester_id:
        items = [r for r in items if r.get("requester_id") == requester_id]
    
    if status:
        items = [r for r in items if r.get("status") == status]
    
    if category:
        items = [r for r in items if r.get("category") == category]
    
    if urgency:
        items = [r for r in items if r.get("urgency") == urgency]
    
    if date_from:
        from_date = datetime.fromisoformat(date_from)
        items = [r for r in items if r.get("created_at") and r["created_at"] >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to)
        items = [r for r in items if r.get("created_at") and r["created_at"] <= to_date]
    
    if search:
        search_lower = search.lower()
        items = [r for r in items if search_lower in r.get("request_number", "").lower() or search_lower in r.get("software_name", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "estimated_cost":
        items.sort(key=lambda r: r.get("estimated_cost") or 0, reverse=reverse)
    elif sort_by == "urgency":
        urgency_order = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1}
        items.sort(key=lambda r: urgency_order.get(r.get("urgency"), 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda r: r.get("status") or "", reverse=reverse)
    else:
        items.sort(key=lambda r: r.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def cancel_request(store: dict[str, Any], request_id: str, requester_id: str, reason: str) -> Any:
    request = store["requests"].get(request_id)
    if not request:
        return None
    
    if request["requester_id"] != requester_id:
        return "invalid_status"
    
    if request["status"] not in ["PENDING_L1", "PENDING_L2"]:
        return "invalid_status"
    
    request["status"] = "CANCELLED"
    request["cancellation_reason"] = reason
    request["updated_at"] = datetime.utcnow()
    return request


# Approval functions
def list_pending_approvals(
    store: dict[str, Any],
    approver_level: str = "L1",
    category: str = None,
    urgency: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    status_map = {"L1": "PENDING_L1", "L2": "PENDING_L2"}
    target_status = status_map.get(approver_level, "PENDING_L1")
    
    items = [r for r in store["requests"].values() if r.get("status") == target_status]
    
    if category:
        items = [r for r in items if r.get("category") == category]
    
    if urgency:
        items = [r for r in items if r.get("urgency") == urgency]
    
    if date_from:
        from_date = datetime.fromisoformat(date_from)
        items = [r for r in items if r.get("created_at") and r["created_at"] >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to)
        items = [r for r in items if r.get("created_at") and r["created_at"] <= to_date]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "estimated_cost":
        items.sort(key=lambda r: r.get("estimated_cost") or 0, reverse=reverse)
    elif sort_by == "urgency":
        urgency_order = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1}
        items.sort(key=lambda r: urgency_order.get(r.get("urgency"), 0), reverse=reverse)
    else:
        items.sort(key=lambda r: r.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def approve_request(store: dict[str, Any], request_id: str, approver_id: str, level: str, comments: str = None) -> Any:
    request = store["requests"].get(request_id)
    if not request:
        return None
    
    expected_status = "PENDING_L1" if level == "L1" else "PENDING_L2"
    if request["status"] != expected_status:
        return "invalid_status"
    
    approver = store["users"].get(approver_id)
    if not approver:
        return "invalid_status"
    
    # Create approval history record
    history_id = str(uuid.uuid4())
    now = datetime.utcnow()
    history_record = {
        "id": history_id,
        "request_id": request_id,
        "approver_level": level,
        "approver_id": approver_id,
        "decision": "APPROVED",
        "comments": comments,
        "decision_date": now,
    }
    store["approval_history"][history_id] = history_record
    
    # Update request status
    required_levels = request.get("required_approval_levels", ["L1", "L2"])
    if level == "L1" and "L2" in required_levels:
        request["status"] = "PENDING_L2"
    else:
        request["status"] = "APPROVED"
    
    request["updated_at"] = now
    return request


def reject_request(store: dict[str, Any], request_id: str, approver_id: str, level: str, comments: str = None) -> Any:
    request = store["requests"].get(request_id)
    if not request:
        return None
    
    expected_status = "PENDING_L1" if level == "L1" else "PENDING_L2"
    if request["status"] != expected_status:
        return "invalid_status"
    
    approver = store["users"].get(approver_id)
    if not approver:
        return "invalid_status"
    
    # Create approval history record
    history_id = str(uuid.uuid4())
    now = datetime.utcnow()
    history_record = {
        "id": history_id,
        "request_id": request_id,
        "approver_level": level,
        "approver_id": approver_id,
        "decision": "REJECTED",
        "comments": comments,
        "decision_date": now,
    }
    store["approval_history"][history_id] = history_record
    
    request["status"] = "REJECTED"
    request["updated_at"] = now
    return request


# Audit functions
def list_all_requests_audit(
    store: dict[str, Any],
    status: str = None,
    category: str = None,
    urgency: str = None,
    requester_id: str = None,
    approver_id: str = None,
    date_from: str = None,
    date_to: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["requests"].values())
    
    if status:
        items = [r for r in items if r.get("status") == status]
    
    if category:
        items = [r for r in items if r.get("category") == category]
    
    if urgency:
        items = [r for r in items if r.get("urgency") == urgency]
    
    if requester_id:
        items = [r for r in items if r.get("requester_id") == requester_id]
    
    if approver_id:
        request_ids_with_approver = set()
        for h in store["approval_history"].values():
            if h.get("approver_id") == approver_id:
                request_ids_with_approver.add(h.get("request_id"))
        items = [r for r in items if r["id"] in request_ids_with_approver]
    
    if date_from:
        from_date = datetime.fromisoformat(date_from)
        items = [r for r in items if r.get("created_at") and r["created_at"] >= from_date]
    
    if date_to:
        to_date = datetime.fromisoformat(date_to)
        items = [r for r in items if r.get("created_at") and r["created_at"] <= to_date]
    
    if search:
        search_lower = search.lower()
        items = [r for r in items if search_lower in r.get("request_number", "").lower() or search_lower in r.get("software_name", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "estimated_cost":
        items.sort(key=lambda r: r.get("estimated_cost") or 0, reverse=reverse)
    elif sort_by == "urgency":
        urgency_order = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1}
        items.sort(key=lambda r: urgency_order.get(r.get("urgency"), 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda r: r.get("status") or "", reverse=reverse)
    else:
        items.sort(key=lambda r: r.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated_requests = items[start:start + page_size]
    
    # Enrich with details
    detailed_items = []
    for request in paginated_requests:
        detail = get_request_detail(store, request["id"])
        if detail:
            detailed_items.append(detail)
    
    return {
        "items": detailed_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


# Approval Rules functions
def create_approval_rule(store: dict[str, Any], data: CreateApprovalRuleRequest) -> Any:
    # Check for duplicate
    for rule in store["approval_rules"].values():
        if (rule["category"] == data.category and 
            rule["cost_threshold"] == data.cost_threshold and 
            rule["active"] and data.active):
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "category": data.category,
        "cost_threshold": data.cost_threshold,
        "required_levels": list(data.required_levels),
        "active": data.active,
        "created_at": now,
        "updated_at": now,
    }
    store["approval_rules"][record_id] = record
    return record


def get_approval_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["approval_rules"].get(rule_id)


def list_approval_rules(store: dict[str, Any], category: str = None, active: bool = None) -> dict:
    items = list(store["approval_rules"].values())
    
    if category:
        items = [r for r in items if r.get("category") == category]
    
    if active is not None:
        items = [r for r in items if r.get("active") == active]
    
    items.sort(key=lambda r: r.get("created_at") or datetime.min, reverse=True)
    
    return {
        "items": items,
        "total": len(items),
    }


def update_approval_rule(store: dict[str, Any], rule_id: str, data: UpdateApprovalRuleRequest) -> Optional[dict]:
    rule = store["approval_rules"].get(rule_id)
    if not rule:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "required_levels":
            rule[field] = list(value)
        else:
            rule[field] = value
    
    rule["updated_at"] = datetime.utcnow()
    return rule


def delete_approval_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store["approval_rules"]:
        return False
    del store["approval_rules"][rule_id]
    return True


# Seed data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    # Create users
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "username": "admin",
        "email": "admin@company.com",
        "password_hash": _hash_password("Admin@123"),
        "full_name": "System Administrator",
        "roles": ["ADMIN"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    requester_id = str(uuid.uuid4())
    store["users"][requester_id] = {
        "id": requester_id,
        "username": "john.smith",
        "email": "john.smith@company.com",
        "password_hash": _hash_password("John@123"),
        "full_name": "John Smith",
        "roles": ["REQUESTER"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    approver_l1_id = str(uuid.uuid4())
    store["users"][approver_l1_id] = {
        "id": approver_l1_id,
        "username": "jane.doe",
        "email": "jane.doe@company.com",
        "password_hash": _hash_password("Jane@123"),
        "full_name": "Jane Doe",
        "roles": ["APPROVER_L1"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    approver_l2_id = str(uuid.uuid4())
    store["users"][approver_l2_id] = {
        "id": approver_l2_id,
        "username": "mike.johnson",
        "email": "mike.johnson@company.com",
        "password_hash": _hash_password("Mike@123"),
        "full_name": "Mike Johnson",
        "roles": ["APPROVER_L2"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    auditor_id = str(uuid.uuid4())
    store["users"][auditor_id] = {
        "id": auditor_id,
        "username": "sarah.wilson",
        "email": "sarah.wilson@company.com",
        "password_hash": _hash_password("Sarah@123"),
        "full_name": "Sarah Wilson",
        "roles": ["AUDITOR"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create approval rules
    rule1_id = str(uuid.uuid4())
    store["approval_rules"][rule1_id] = {
        "id": rule1_id,
        "category": "DEVELOPMENT",
        "cost_threshold": 0,
        "required_levels": ["L1"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    rule2_id = str(uuid.uuid4())
    store["approval_rules"][rule2_id] = {
        "id": rule2_id,
        "category": "DEVELOPMENT",
        "cost_threshold": 1000,
        "required_levels": ["L1", "L2"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    rule3_id = str(uuid.uuid4())
    store["approval_rules"][rule3_id] = {
        "id": rule3_id,
        "category": "SECURITY",
        "cost_threshold": 0,
        "required_levels": ["L1", "L2"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    rule4_id = str(uuid.uuid4())
    store["approval_rules"][rule4_id] = {
        "id": rule4_id,
        "category": "PRODUCTIVITY",
        "cost_threshold": 0,
        "required_levels": ["L1"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    rule5_id = str(uuid.uuid4())
    store["approval_rules"][rule5_id] = {
        "id": rule5_id,
        "category": "PRODUCTIVITY",
        "cost_threshold": 500,
        "required_levels": ["L1", "L2"],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create sample requests
    request1_id = str(uuid.uuid4())
    store["request_counter"] = {"date": date.today().strftime("%Y%m%d"), "count": 1}
    store["requests"][request1_id] = {
        "id": request1_id,
        "request_number": f"REQ-{date.today().strftime('%Y%m%d')}-0001",
        "software_name": "Visual Studio Code",
        "category": "DEVELOPMENT",
        "business_justification": "Required for code development and debugging. This IDE supports multiple programming languages and has extensive plugin support.",
        "estimated_cost": 0,
        "urgency": "MEDIUM",
        "status": "PENDING_L1",
        "jsm_ticket_key": f"JSM-{request1_id[:8].upper()}",
        "cancellation_reason": None,
        "requester_id": requester_id,
        "requester_name": "John Smith",
        "required_approval_levels": ["L1"],
        "created_at": now,
        "updated_at": now,
    }
    
    request2_id = str(uuid.uuid4())
    store["request_counter"]["count"] = 2
    store["requests"][request2_id] = {
        "id": request2_id,
        "request_number": f"REQ-{date.today().strftime('%Y%m%d')}-0002",
        "software_name": "JetBrains IntelliJ IDEA",
        "category": "DEVELOPMENT",
        "business_justification": "Enterprise Java development requires advanced IDE features. IntelliJ provides superior refactoring tools and framework support.",
        "estimated_cost": 599,
        "urgency": "HIGH",
        "status": "PENDING_L1",
        "jsm_ticket_key": f"JSM-{request2_id[:8].upper()}",
        "cancellation_reason": None,
        "requester_id": requester_id,
        "requester_name": "John Smith",
        "required_approval_levels": ["L1"],
        "created_at": now,
        "updated_at": now,
    }
    
    request3_id = str(uuid.uuid4())
    store["request_counter"]["count"] = 3
    store["requests"][request3_id] = {
        "id": request3_id,
        "request_number": f"REQ-{date.today().strftime('%Y%m%d')}-0003",
        "software_name": "CrowdStrike Falcon",
        "category": "SECURITY",
        "business_justification": "Endpoint protection platform required for security compliance. Provides advanced threat detection and incident response capabilities.",
        "estimated_cost": 2500,
        "urgency": "CRITICAL",
        "status": "PENDING_L2",
        "jsm_ticket_key": f"JSM-{request3_id[:8].upper()}",
        "cancellation_reason": None,
        "requester_id": requester_id,
        "requester_name": "John Smith",
        "required_approval_levels": ["L1", "L2"],
        "created_at": now,
        "updated_at": now,
    }
    
    # Add L1 approval for request3
    history1_id = str(uuid.uuid4())
    store["approval_history"][history1_id] = {
        "id": history1_id,
        "request_id": request3_id,
        "approver_level": "L1",
        "approver_id": approver_l1_id,
        "decision": "APPROVED",
        "comments": "Security software approved at L1 level. Forwarding to L2 for budget approval.",
        "decision_date": now,
    }
    
    request4_id = str(uuid.uuid4())
    store["request_counter"]["count"] = 4
    store["requests"][request4_id] = {
        "id": request4_id,
        "request_number": f"REQ-{date.today().strftime('%Y%m%d')}-0004",
        "software_name": "Adobe Creative Cloud",
        "category": "DESIGN",
        "business_justification": "Marketing team needs design tools for creating promotional materials and brand assets for upcoming product launches.",
        "estimated_cost": 720,
        "urgency": "LOW",
        "status": "APPROVED",
        "jsm_ticket_key": f"JSM-{request4_id[:8].upper()}",
        "cancellation_reason": None,
        "requester_id": requester_id,
        "requester_name": "John Smith",
        "required_approval_levels": ["L1", "L2"],
        "created_at": now,
        "updated_at": now,
    }
    
    # Add approvals for request4
    history2_id = str(uuid.uuid4())
    store["approval_history"][history2_id] = {
        "id": history2_id,
        "request_id": request4_id,
        "approver_level": "L1",
        "approver_id": approver_l1_id,
        "decision": "APPROVED",
        "comments": "Design tools approved for marketing needs.",
        "decision_date": now,
    }
    
    history3_id = str(uuid.uuid4())
    store["approval_history"][history3_id] = {
        "id": history3_id,
        "request_id": request4_id,
        "approver_level": "L2",
        "approver_id": approver_l2_id,
        "decision": "APPROVED",
        "comments": "Budget approved. License can be procured.",
        "decision_date": now,
    }
    
    request5_id = str(uuid.uuid4())
    store["request_counter"]["count"] = 5
    store["requests"][request5_id] = {
        "id": request5_id,
        "request_number": f"REQ-{date.today().strftime('%Y%m%d')}-0005",
        "software_name": "Slack Enterprise",
        "category": "COMMUNICATION",
        "business_justification": "Team communication platform upgrade needed for better integration with existing tools and enhanced security features.",
        "estimated_cost": 1200,
        "urgency": "MEDIUM",
        "status": "REJECTED",
        "jsm_ticket_key": f"JSM-{request5_id[:8].upper()}",
        "cancellation_reason": None,
        "requester_id": requester_id,
        "requester_name": "John Smith",
        "required_approval_levels": ["L1", "L2"],
        "created_at": now,
        "updated_at": now,
    }
    
    # Add rejection for request5
    history4_id = str(uuid.uuid4())
    store["approval_history"][history4_id] = {
        "id": history4_id,
        "request_id": request5_id,
        "approver_level": "L1",
        "approver_id": approver_l1_id,
        "decision": "REJECTED",
        "comments": "Company already has Microsoft Teams as the standard communication platform. Please use existing tools.",
        "decision_date": now,
    }