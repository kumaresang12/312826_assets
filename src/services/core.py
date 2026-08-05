import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    TicketCreate, TicketUpdate, CommentCreate,
    AgentCreate, AgentUpdate, ProductCreate, ProductUpdate,
    SupervisorReviewCreate
)

# Priority calculation matrix
PRIORITY_MATRIX = {
    ("Critical", "Technical Issue"): 100,
    ("Critical", "Security"): 100,
    ("Critical", "Performance"): 95,
    ("Critical", "Feature Request"): 90,
    ("Critical", "Account/Billing"): 90,
    ("Critical", "Integration"): 90,
    ("Critical", "Other"): 85,
    ("High", "Technical Issue"): 70,
    ("High", "Security"): 70,
    ("High", "Performance"): 65,
    ("High", "Feature Request"): 60,
    ("High", "Account/Billing"): 60,
    ("High", "Integration"): 60,
    ("High", "Other"): 55,
    ("Medium", "Technical Issue"): 50,
    ("Medium", "Security"): 50,
    ("Medium", "Performance"): 45,
    ("Medium", "Feature Request"): 40,
    ("Medium", "Account/Billing"): 40,
    ("Medium", "Integration"): 40,
    ("Medium", "Other"): 35,
    ("Low", "Technical Issue"): 20,
    ("Low", "Security"): 20,
    ("Low", "Performance"): 18,
    ("Low", "Feature Request"): 15,
    ("Low", "Account/Billing"): 15,
    ("Low", "Integration"): 15,
    ("Low", "Other"): 10,
}

# SLA hours by priority label
SLA_HOURS = {
    "P1-A": {"first_response": 0.5, "resolution": 4},
    "P1-B": {"first_response": 1, "resolution": 8},
    "P2-A": {"first_response": 2, "resolution": 24},
    "P2-B": {"first_response": 4, "resolution": 48},
    "P3-A": {"first_response": 8, "resolution": 72},
    "P3-B": {"first_response": 16, "resolution": 120},
    "P4": {"first_response": 24, "resolution": 168},
}

# Valid state transitions
VALID_TRANSITIONS = {
    "NEW": ["PENDING_SUPERVISOR", "READY_FOR_AGENT", "IN_PROGRESS"],
    "PENDING_SUPERVISOR": ["SUPERVISOR_APPROVED", "SUPERVISOR_REJECTED", "ESCALATED"],
    "SUPERVISOR_APPROVED": ["READY_FOR_AGENT", "IN_PROGRESS"],
    "SUPERVISOR_REJECTED": ["NEW", "CLOSED"],
    "ESCALATED": ["PENDING_SUPERVISOR", "IN_PROGRESS", "CLOSED"],
    "READY_FOR_AGENT": ["IN_PROGRESS"],
    "IN_PROGRESS": ["RESOLVED", "ESCALATED", "PENDING_SUPERVISOR"],
    "RESOLVED": ["CLOSED", "IN_PROGRESS"],
    "CLOSED": [],
}

# Customer-facing status mapping
CUSTOMER_FACING_STATUS_MAP = {
    "NEW": "Submitted",
    "PENDING_SUPERVISOR": "Submitted",
    "SUPERVISOR_APPROVED": "Under Review",
    "SUPERVISOR_REJECTED": "Under Review",
    "ESCALATED": "Under Review",
    "READY_FOR_AGENT": "Under Review",
    "IN_PROGRESS": "In Progress",
    "RESOLVED": "Resolved",
    "CLOSED": "Closed",
}


def _calculate_priority_score(severity: str, category: str) -> int:
    return PRIORITY_MATRIX.get((severity, category), 30)


def _get_priority_label(score: int) -> str:
    if score >= 100:
        return "P1-A"
    elif score >= 90:
        return "P1-B"
    elif score >= 70:
        return "P2-A"
    elif score >= 60:
        return "P2-B"
    elif score >= 50:
        return "P3-A"
    elif score >= 40:
        return "P3-B"
    else:
        return "P4"


def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store["tickets"])
    return f"TKT-{count + 1:06d}"


def _get_product_name(store: dict[str, Any], product_id: str) -> Optional[str]:
    product = store["products"].get(product_id)
    return product["name"] if product else None


def _get_agent_name(store: dict[str, Any], agent_id: str) -> Optional[str]:
    agent = store["agents"].get(agent_id)
    return agent["name"] if agent else None


def _calculate_waiting_time_minutes(created_at: datetime) -> int:
    diff = datetime.utcnow() - created_at
    return int(diff.total_seconds() / 60)


def _is_sla_breached(ticket: dict) -> bool:
    if ticket["status"] in ["RESOLVED", "CLOSED"]:
        return False
    waiting_minutes = _calculate_waiting_time_minutes(ticket["created_at"])
    sla_hours = ticket.get("sla_hours_first_response", 24)
    if not ticket.get("first_response_at"):
        return waiting_minutes > (sla_hours * 60)
    resolution_sla_hours = ticket.get("sla_hours_resolution", 168)
    return waiting_minutes > (resolution_sla_hours * 60)


def _enrich_ticket(store: dict[str, Any], ticket: dict) -> dict:
    enriched = ticket.copy()
    enriched["product_name"] = _get_product_name(store, ticket.get("product_id", ""))
    enriched["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_agent_id", "")) if ticket.get("assigned_agent_id") else None
    enriched["customer_facing_status"] = CUSTOMER_FACING_STATUS_MAP.get(ticket["status"], "Submitted")
    enriched["waiting_time_minutes"] = _calculate_waiting_time_minutes(ticket["created_at"])
    enriched["is_sla_breached"] = _is_sla_breached(ticket)
    return enriched


def _count_assigned_tickets(store: dict[str, Any], agent_id: str) -> int:
    count = 0
    for ticket in store["tickets"].values():
        if ticket.get("assigned_agent_id") == agent_id and ticket["status"] not in ["RESOLVED", "CLOSED"]:
            count += 1
    return count


def _count_product_tickets(store: dict[str, Any], product_id: str) -> int:
    count = 0
    for ticket in store["tickets"].values():
        if ticket.get("product_id") == product_id:
            count += 1
    return count


# Product Functions
def create_product(store: dict[str, Any], data: ProductCreate) -> dict:
    for product in store["products"].values():
        if product["name"].lower() == data.name.lower():
            return {"error": "Product name already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["products"][record_id] = record
    return {**record, "ticket_count": 0}


def get_product(store: dict[str, Any], product_id: str) -> Optional[dict]:
    product = store["products"].get(product_id)
    if not product:
        return None
    return {**product, "ticket_count": _count_product_tickets(store, product_id)}


def list_products(
    store: dict[str, Any],
    search: str = None,
    is_active: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["products"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [{**p, "ticket_count": _count_product_tickets(store, p["id"])} for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_product(store: dict[str, Any], product_id: str, data: ProductUpdate) -> Optional[dict]:
    product = store["products"].get(product_id)
    if not product:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        for p in store["products"].values():
            if p["id"] != product_id and p["name"].lower() == update_data["name"].lower():
                return {"error": "Product name already exists", "status_code": 400}
    
    for field, value in update_data.items():
        product[field] = value
    product["updated_at"] = datetime.utcnow()
    
    return {**product, "ticket_count": _count_product_tickets(store, product_id)}


def delete_product(store: dict[str, Any], product_id: str) -> Any:
    if product_id not in store["products"]:
        return False
    
    ticket_count = _count_product_tickets(store, product_id)
    if ticket_count > 0:
        return {"error": "Cannot delete product with existing tickets", "status_code": 422}
    
    del store["products"][product_id]
    return True


# Agent Functions
def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    for agent in store["agents"].values():
        if agent["email"].lower() == data.email.lower():
            return {"error": "Email already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return {**record, "assigned_ticket_count": 0}


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    return {**agent, "assigned_ticket_count": _count_assigned_tickets(store, agent_id)}


def list_agents(
    store: dict[str, Any],
    search: str = None,
    is_active: bool = None,
    role: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [{**a, "assigned_ticket_count": _count_assigned_tickets(store, a["id"])} for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        for a in store["agents"].values():
            if a["id"] != agent_id and a["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists", "status_code": 400}
    
    for field, value in update_data.items():
        agent[field] = value
    agent["updated_at"] = datetime.utcnow()
    
    return {**agent, "assigned_ticket_count": _count_assigned_tickets(store, agent_id)}


def delete_agent(store: dict[str, Any], agent_id: str) -> Any:
    if agent_id not in store["agents"]:
        return False
    
    ticket_count = _count_assigned_tickets(store, agent_id)
    if ticket_count > 0:
        return {"error": "Cannot delete agent with assigned tickets", "status_code": 422}
    
    del store["agents"][agent_id]
    return True


# Ticket Functions
def create_ticket(store: dict[str, Any], data: TicketCreate) -> dict:
    if data.product_id not in store["products"]:
        return {"error": "Product not found", "status_code": 404}
    
    # Check for duplicate (same email + similar title within 5 minutes)
    now = datetime.utcnow()
    five_minutes_ago = now - timedelta(minutes=5)
    for ticket in store["tickets"].values():
        if (ticket.get("reporter_email", "").lower() == data.reporter_email.lower() and
            ticket.get("title", "").lower() == data.title.lower() and
            ticket.get("created_at") > five_minutes_ago):
            return {"error": "Duplicate ticket detected", "status_code": 400}
    
    priority_score = _calculate_priority_score(data.severity, data.category)
    priority_label = _get_priority_label(priority_score)
    requires_supervisor_review = priority_score >= 70
    sla = SLA_HOURS.get(priority_label, SLA_HOURS["P4"])
    
    initial_status = "PENDING_SUPERVISOR" if requires_supervisor_review else "NEW"
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        **data.model_dump(),
        "status": initial_status,
        "priority_score": priority_score,
        "priority_label": priority_label,
        "requires_supervisor_review": requires_supervisor_review,
        "sla_hours_first_response": sla["first_response"],
        "sla_hours_resolution": sla["resolution"],
        "assigned_agent_id": None,
        "supervisor_review_status": "PENDING" if requires_supervisor_review else None,
        "supervisor_review_notes": None,
        "supervisor_reviewer_id": None,
        "supervisor_reviewed_at": None,
        "resolution_summary": None,
        "first_response_at": None,
        "resolved_at": None,
        "closed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tickets"][record_id] = record
    return _enrich_ticket(store, record)


def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    return _enrich_ticket(store, ticket)


def list_tickets(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority_label: str = None,
    category: str = None,
    severity: str = None,
    assigned_agent_id: str = None,
    requires_supervisor_review: bool = None,
    sort_by: str = "priority_score",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["tickets"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or search_lower in i.get("description", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority_label:
        items = [i for i in items if i.get("priority_label") == priority_label]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if assigned_agent_id:
        items = [i for i in items if i.get("assigned_agent_id") == assigned_agent_id]
    
    if requires_supervisor_review is not None:
        items = [i for i in items if i.get("requires_supervisor_review") == requires_supervisor_review]
    
    reverse = (order == "desc")
    if sort_by == "waiting_time":
        items.sort(key=lambda i: _calculate_waiting_time_minutes(i["created_at"]), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_ticket(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdate) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "product_id" in update_data and update_data["product_id"] not in store["products"]:
        return {"error": "Product not found", "status_code": 404}
    
    recalculate_priority = False
    if "severity" in update_data or "category" in update_data:
        recalculate_priority = True
    
    for field, value in update_data.items():
        ticket[field] = value
    
    if recalculate_priority:
        severity = ticket.get("severity")
        category = ticket.get("category")
        priority_score = _calculate_priority_score(severity, category)
        priority_label = _get_priority_label(priority_score)
        ticket["priority_score"] = priority_score
        ticket["priority_label"] = priority_label
        ticket["requires_supervisor_review"] = priority_score >= 70
        sla = SLA_HOURS.get(priority_label, SLA_HOURS["P4"])
        ticket["sla_hours_first_response"] = sla["first_response"]
        ticket["sla_hours_resolution"] = sla["resolution"]
    
    ticket["updated_at"] = datetime.utcnow()
    return _enrich_ticket(store, ticket)


def delete_ticket(store: dict[str, Any], ticket_id: str) -> bool:
    if ticket_id not in store["tickets"]:
        return False
    
    # Delete associated comments
    comments_to_delete = [cid for cid, c in store["comments"].items() if c.get("ticket_id") == ticket_id]
    for cid in comments_to_delete:
        del store["comments"][cid]
    
    del store["tickets"][ticket_id]
    return True


def assign_ticket(store: dict[str, Any], ticket_id: str, agent_id: str) -> Any:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    agent = store["agents"].get(agent_id)
    if not agent:
        return {"error": "Agent not found", "status_code": 404}
    
    if not agent.get("is_active"):
        return {"error": "Agent is not active", "status_code": 422}
    
    if ticket.get("requires_supervisor_review") and ticket.get("supervisor_review_status") != "APPROVED":
        return {"error": "Ticket requires supervisor approval before assignment", "status_code": 422}
    
    ticket["assigned_agent_id"] = agent_id
    ticket["updated_at"] = datetime.utcnow()
    
    if ticket["status"] in ["NEW", "READY_FOR_AGENT", "SUPERVISOR_APPROVED"]:
        ticket["status"] = "IN_PROGRESS"
        if not ticket.get("first_response_at"):
            ticket["first_response_at"] = datetime.utcnow()
    
    return _enrich_ticket(store, ticket)


def transition_ticket_status(store: dict[str, Any], ticket_id: str, new_status: str, resolution_summary: str = None) -> Any:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    current_status = ticket["status"]
    valid_next = VALID_TRANSITIONS.get(current_status, [])
    
    if new_status not in valid_next:
        return {"error": f"Cannot transition from {current_status} to {new_status}", "status_code": 422}
    
    if new_status in ["IN_PROGRESS", "RESOLVED"]:
        if ticket.get("requires_supervisor_review") and ticket.get("supervisor_review_status") != "APPROVED":
            return {"error": "Ticket requires supervisor approval", "status_code": 422}
    
    now = datetime.utcnow()
    ticket["status"] = new_status
    ticket["updated_at"] = now
    
    if new_status == "IN_PROGRESS" and not ticket.get("first_response_at"):
        ticket["first_response_at"] = now
    
    if new_status == "RESOLVED":
        ticket["resolved_at"] = now
        if resolution_summary:
            ticket["resolution_summary"] = resolution_summary
    
    if new_status == "CLOSED":
        ticket["closed_at"] = now
    
    return _enrich_ticket(store, ticket)


# Comment Functions
def list_ticket_comments(store: dict[str, Any], ticket_id: str) -> dict:
    if ticket_id not in store["tickets"]:
        return {"error": "Ticket not found"}
    
    comments = [c for c in store["comments"].values() if c.get("ticket_id") == ticket_id]
    comments.sort(key=lambda c: c.get("created_at", datetime.min))
    
    return {
        "items": comments,
        "total": len(comments),
    }


def create_ticket_comment(store: dict[str, Any], ticket_id: str, data: CommentCreate) -> dict:
    if ticket_id not in store["tickets"]:
        return {"error": "Ticket not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "ticket_id": ticket_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["comments"][record_id] = record
    
    # Update ticket's first_response_at if this is the first response
    ticket = store["tickets"][ticket_id]
    if not ticket.get("first_response_at") and not data.is_internal:
        ticket["first_response_at"] = now
        ticket["updated_at"] = now
    
    return record


# Supervisor Review Functions
def list_supervisor_reviews(
    store: dict[str, Any],
    review_status: str = None,
    priority_label: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [t for t in store["tickets"].values() if t.get("requires_supervisor_review")]
    
    if review_status:
        items = [i for i in items if i.get("supervisor_review_status") == review_status]
    else:
        items = [i for i in items if i.get("supervisor_review_status") == "PENDING"]
    
    if priority_label:
        items = [i for i in items if i.get("priority_label") == priority_label]
    
    items.sort(key=lambda i: (-(i.get("priority_score") or 0), i.get("created_at") or datetime.min))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_ticket(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def submit_supervisor_review(store: dict[str, Any], ticket_id: str, data: SupervisorReviewCreate) -> Any:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    if not ticket.get("requires_supervisor_review"):
        return {"error": "Ticket does not require supervisor review", "status_code": 422}
    
    reviewer = store["agents"].get(data.reviewer_id)
    if not reviewer:
        return {"error": "Reviewer not found", "status_code": 404}
    
    if reviewer.get("role") != "supervisor":
        return {"error": "Reviewer must be a supervisor", "status_code": 422}
    
    now = datetime.utcnow()
    ticket["supervisor_reviewer_id"] = data.reviewer_id
    ticket["supervisor_reviewed_at"] = now
    ticket["supervisor_review_notes"] = data.notes
    ticket["updated_at"] = now
    
    if data.decision == "APPROVE":
        ticket["supervisor_review_status"] = "APPROVED"
        ticket["status"] = "SUPERVISOR_APPROVED"
        if data.assign_to_agent_id:
            agent = store["agents"].get(data.assign_to_agent_id)
            if agent and agent.get("is_active"):
                ticket["assigned_agent_id"] = data.assign_to_agent_id
                ticket["status"] = "IN_PROGRESS"
                if not ticket.get("first_response_at"):
                    ticket["first_response_at"] = now
    elif data.decision == "REJECT":
        ticket["supervisor_review_status"] = "REJECTED"
        ticket["status"] = "SUPERVISOR_REJECTED"
    elif data.decision == "ESCALATE":
        ticket["supervisor_review_status"] = "ESCALATED"
        ticket["status"] = "ESCALATED"
    
    return _enrich_ticket(store, ticket)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tickets = list(store["tickets"].values())
    total = len(tickets)
    
    open_statuses = ["NEW", "PENDING_SUPERVISOR", "SUPERVISOR_APPROVED", "READY_FOR_AGENT", "IN_PROGRESS", "ESCALATED"]
    open_tickets = sum(1 for t in tickets if t.get("status") in open_statuses)
    pending_review = sum(1 for t in tickets if t.get("status") == "PENDING_SUPERVISOR")
    in_progress = sum(1 for t in tickets if t.get("status") == "IN_PROGRESS")
    
    today = datetime.utcnow().date()
    resolved_today = sum(1 for t in tickets if t.get("resolved_at") and t["resolved_at"].date() == today)
    
    sla_breached = sum(1 for t in tickets if _is_sla_breached(t))
    
    tickets_by_priority = {"P1-A": 0, "P1-B": 0, "P2-A": 0, "P2-B": 0, "P3-A": 0, "P3-B": 0, "P4": 0}
    for t in tickets:
        label = t.get("priority_label", "P4")
        if label in tickets_by_priority:
            tickets_by_priority[label] += 1
    
    tickets_by_status = {}
    for t in tickets:
        status = t.get("status", "NEW")
        tickets_by_status[status] = tickets_by_status.get(status, 0) + 1
    
    response_times = []
    resolution_times = []
    for t in tickets:
        if t.get("first_response_at") and t.get("created_at"):
            diff = (t["first_response_at"] - t["created_at"]).total_seconds() / 3600
            response_times.append(diff)
        if t.get("resolved_at") and t.get("created_at"):
            diff = (t["resolved_at"] - t["created_at"]).total_seconds() / 3600
            resolution_times.append(diff)
    
    avg_first_response_hours = round(sum(response_times) / len(response_times), 2) if response_times else 0.0
    avg_resolution_hours = round(sum(resolution_times) / len(resolution_times), 2) if resolution_times else 0.0
    
    return {
        "total_tickets": total,
        "open_tickets": open_tickets,
        "pending_review": pending_review,
        "in_progress": in_progress,
        "resolved_today": resolved_today,
        "sla_breached": sla_breached,
        "tickets_by_priority": tickets_by_priority,
        "tickets_by_status": tickets_by_status,
        "avg_first_response_hours": avg_first_response_hours,
        "avg_resolution_hours": avg_resolution_hours,
    }


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    if store["products"]:
        return
    
    # Create Products
    product1 = create_product(store, ProductCreate(
        name="Enterprise CRM Suite",
        description="Complete customer relationship management platform",
        current_version="4.2.1",
        modules=["Sales", "Marketing", "Support", "Analytics"],
        is_active=True
    ))
    
    product2 = create_product(store, ProductCreate(
        name="CloudSync Pro",
        description="Cloud-based file synchronization and backup solution",
        current_version="2.8.0",
        modules=["Sync", "Backup", "Sharing", "Admin"],
        is_active=True
    ))
    
    product3 = create_product(store, ProductCreate(
        name="DataVault Analytics",
        description="Business intelligence and data visualization platform",
        current_version="3.1.5",
        modules=["Dashboards", "Reports", "ETL", "Connectors"],
        is_active=True
    ))
    
    # Create Agents
    supervisor1 = create_agent(store, AgentCreate(
        name="Sarah Mitchell",
        email="sarah.mitchell@support.com",
        phone="+1-555-0101",
        role="supervisor",
        is_active=True
    ))
    
    supervisor2 = create_agent(store, AgentCreate(
        name="Michael Chen",
        email="michael.chen@support.com",
        phone="+1-555-0102",
        role="supervisor",
        is_active=True
    ))
    
    agent1 = create_agent(store, AgentCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@support.com",
        phone="+1-555-0201",
        role="agent",
        is_active=True
    ))
    
    agent2 = create_agent(store, AgentCreate(
        name="James Wilson",
        email="james.wilson@support.com",
        phone="+1-555-0202",
        role="agent",
        is_active=True
    ))
    
    agent3 = create_agent(store, AgentCreate(
        name="Lisa Thompson",
        email="lisa.thompson@support.com",
        phone="+1-555-0203",
        role="agent",
        is_active=True
    ))
    
    # Create Tickets
    p1_id = product1["id"] if isinstance(product1, dict) and "id" in product1 else ""
    p2_id = product2["id"] if isinstance(product2, dict) and "id" in product2 else ""
    p3_id = product3["id"] if isinstance(product3, dict) and "id" in product3 else ""
    
    ticket1 = create_ticket(store, TicketCreate(
        title="Critical: Database connection failures in production",
        description="Our production environment is experiencing intermittent database connection failures causing service outages. This is affecting all customers using the Sales module.",
        category="Technical Issue",
        severity="Critical",
        product_id=p1_id,
        product_version="4.2.1",
        product_module="Sales",
        reporter_name="John Davis",
        reporter_email="john.davis@acmecorp.com",
        reporter_phone="+1-555-1001",
        screenshot_urls=["https://storage.example.com/screenshots/db-error-001.png"]
    ))
    
    ticket2 = create_ticket(store, TicketCreate(
        title="Request: Add bulk export feature to Reports",
        description="We need the ability to export multiple reports at once in various formats (PDF, Excel, CSV). Currently we have to export each report individually which is time-consuming.",
        category="Feature Request",
        severity="Medium",
        product_id=p3_id,
        product_version="3.1.5",
        product_module="Reports",
        reporter_name="Amanda Foster",
        reporter_email="amanda.foster@globaltech.com",
        reporter_phone="+1-555-1002"
    ))
    
    ticket3 = create_ticket(store, TicketCreate(
        title="Sync failures with large files over 2GB",
        description="When attempting to sync files larger than 2GB, the sync process fails with a timeout error. This happens consistently across multiple client devices.",
        category="Performance",
        severity="High",
        product_id=p2_id,
        product_version="2.8.0",
        product_module="Sync",
        reporter_name="Robert Martinez",
        reporter_email="robert.martinez@bigdata.io",
        reporter_phone="+1-555-1003",
        screenshot_urls=["https://storage.example.com/screenshots/sync-timeout.png", "https://storage.example.com/screenshots/sync-log.png"]
    ))
    
    ticket4 = create_ticket(store, TicketCreate(
        title="Billing invoice shows incorrect tax calculation",
        description="Our monthly invoice shows sales tax being calculated incorrectly. We are in a tax-exempt zone but are being charged 8% sales tax.",
        category="Account/Billing",
        severity="Medium",
        product_id=p1_id,
        product_version="4.2.1",
        reporter_name="Patricia Lee",
        reporter_email="patricia.lee@nonprofit.org",
        reporter_phone="+1-555-1004"
    ))
    
    ticket5 = create_ticket(store, TicketCreate(
        title="Security: Potential XSS vulnerability in dashboard",
        description="Our security team has identified a potential cross-site scripting vulnerability in the custom dashboard widget feature. User-supplied JavaScript is not being properly sanitized.",
        category="Security",
        severity="Critical",
        product_id=p3_id,
        product_version="3.1.5",
        product_module="Dashboards",
        reporter_name="David Chang",
        reporter_email="david.chang@securebank.com",
        reporter_phone="+1-555-1005"
    ))
    
    # Add some comments to tickets
    if isinstance(ticket1, dict) and "id" in ticket1:
        create_ticket_comment(store, ticket1["id"], CommentCreate(
            content="We are investigating this issue with high priority. Initial analysis suggests a connection pool exhaustion problem.",
            author_name="Emily Rodriguez",
            is_internal=False
        ))
        create_ticket_comment(store, ticket1["id"], CommentCreate(
            content="Customer confirmed they have 500+ concurrent users. Need to check connection pool limits.",
            author_name="Emily Rodriguez",
            is_internal=True
        ))
    
    if isinstance(ticket3, dict) and "id" in ticket3:
        create_ticket_comment(store, ticket3["id"], CommentCreate(
            content="Thank you for reporting this issue. We are reviewing the sync logs to identify the root cause.",
            author_name="James Wilson",
            is_internal=False
        ))