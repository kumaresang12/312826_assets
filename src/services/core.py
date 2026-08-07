import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    TicketCreate, TicketUpdate,
    CommentCreate,
    AgentCreate, AgentUpdate,
    CategoryCreate, CategoryUpdate,
    CustomerCreate, CustomerUpdate
)
from src.database import get_store

# SLA times by priority in hours
SLA_HOURS = {"p1": 4, "p2": 8, "p3": 24, "p4": 72}
# Default max queue size by tier
TIER_QUEUE_SIZE = {"t1": 10, "t2": 8, "t3": 6}

# Valid status transitions
VALID_TRANSITIONS = {
    "new": ["open"],
    "open": ["in_progress"],
    "in_progress": ["waiting_on_customer", "escalated", "resolved"],
    "waiting_on_customer": ["in_progress"],
    "escalated": ["resolved"],
    "resolved": ["closed", "open"],
    "closed": []
}


def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store["tickets"]) + 1
    return f"TKT-{count:05d}"


def _calculate_sla_due(priority: str, customer_tier: str, created_at: datetime) -> datetime:
    hours = SLA_HOURS.get(priority, 72)
    if customer_tier == "premium":
        hours = hours * 0.75
    return created_at + timedelta(hours=hours)


def _calculate_sla_status(sla_due_at: Optional[datetime]) -> str:
    if sla_due_at is None:
        return "on_track"
    now = datetime.utcnow()
    if now > sla_due_at:
        return "breached"
    remaining = (sla_due_at - now).total_seconds()
    total = (sla_due_at - (sla_due_at - timedelta(hours=1))).total_seconds()
    if total == 0:
        return "on_track"
    total_sla = SLA_HOURS.get("p4", 72) * 3600
    percent_remaining = remaining / total_sla
    if percent_remaining > 0.2:
        return "on_track"
    elif percent_remaining > 0.1:
        return "warning"
    elif percent_remaining > 0:
        return "critical"
    return "breached"


def _get_agent_queue_count(store: dict[str, Any], agent_id: str) -> int:
    count = 0
    for ticket in store["tickets"].values():
        if ticket.get("assigned_agent_id") == agent_id and ticket.get("status") not in ["resolved", "closed"]:
            count += 1
    return count


def _get_customer_ticket_count(store: dict[str, Any], customer_id: str) -> int:
    count = 0
    for ticket in store["tickets"].values():
        if ticket.get("customer_id") == customer_id:
            count += 1
    return count


def _enrich_ticket(store: dict[str, Any], ticket: dict) -> dict:
    enriched = dict(ticket)
    customer = store["customers"].get(ticket.get("customer_id"))
    enriched["customer_name"] = customer.get("name") if customer else None
    agent = store["agents"].get(ticket.get("assigned_agent_id")) if ticket.get("assigned_agent_id") else None
    enriched["assigned_agent_name"] = agent.get("name") if agent else None
    category = store["categories"].get(ticket.get("category_id"))
    enriched["category_name"] = category.get("name") if category else None
    enriched["sla_status"] = _calculate_sla_status(ticket.get("sla_due_at"))
    return enriched


def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    enriched = dict(agent)
    enriched["current_queue_count"] = _get_agent_queue_count(store, agent["id"])
    return enriched


def _enrich_customer(store: dict[str, Any], customer: dict) -> dict:
    enriched = dict(customer)
    enriched["total_tickets"] = _get_customer_ticket_count(store, customer["id"])
    return enriched


def _enrich_category(store: dict[str, Any], category: dict) -> dict:
    enriched = dict(category)
    parent = store["categories"].get(category.get("parent_id")) if category.get("parent_id") else None
    enriched["parent_name"] = parent.get("name") if parent else None
    return enriched


# Ticket Operations
def create_ticket(store: dict[str, Any], data: TicketCreate) -> dict:
    customer = store["customers"].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found", "status_code": 404}
    category = store["categories"].get(data.category_id)
    if not category:
        return {"error": "Category not found", "status_code": 404}
    
    priority = data.priority or category.get("default_priority") or "p3"
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "subject": data.subject,
        "description": data.description,
        "status": "new",
        "priority": priority,
        "source_channel": data.source_channel,
        "customer_id": data.customer_id,
        "assigned_agent_id": None,
        "category_id": data.category_id,
        "sla_due_at": _calculate_sla_due(priority, customer.get("tier", "basic"), now),
        "sla_paused_at": None,
        "sla_elapsed_seconds": 0,
        "resolution_summary": None,
        "resolution_category": None,
        "resolved_at": None,
        "closed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tickets"][record_id] = record
    return _enrich_ticket(store, record)


def list_tickets(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_agent_id: Optional[str] = None,
    customer_id: Optional[str] = None,
    category_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["tickets"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("ticket_number", "").lower() or search_lower in i.get("subject", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assigned_agent_id:
        items = [i for i in items if i.get("assigned_agent_id") == assigned_agent_id]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    reverse = (order == "desc")
    if sort_by == "sla_due_at":
        items.sort(key=lambda i: i.get(sort_by) or datetime.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_ticket(store, t) for t in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if ticket:
        return _enrich_ticket(store, ticket)
    return None


def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdate) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    if data.category_id:
        category = store["categories"].get(data.category_id)
        if not category:
            return {"error": "Category not found", "status_code": 404}
    
    old_priority = ticket.get("priority")
    for field, value in data.model_dump(exclude_unset=True).items():
        ticket[field] = value
    
    if data.priority and data.priority != old_priority:
        customer = store["customers"].get(ticket["customer_id"])
        ticket["sla_due_at"] = _calculate_sla_due(
            data.priority,
            customer.get("tier", "basic") if customer else "basic",
            ticket["created_at"]
        )
    
    ticket["updated_at"] = datetime.utcnow()
    return _enrich_ticket(store, ticket)


def delete_ticket(store: dict[str, Any], ticket_id: str) -> bool:
    if ticket_id not in store["tickets"]:
        return False
    
    comments_to_delete = [c_id for c_id, c in store["comments"].items() if c.get("ticket_id") == ticket_id]
    for c_id in comments_to_delete:
        del store["comments"][c_id]
    
    del store["tickets"][ticket_id]
    return True


def assign_ticket(store: dict[str, Any], ticket_id: str, agent_id: str) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    agent = store["agents"].get(agent_id)
    if not agent:
        return {"error": "Agent not found", "status_code": 404}
    
    if not agent.get("is_available", True):
        return {"error": "Agent is not available", "status_code": 422}
    
    current_queue = _get_agent_queue_count(store, agent_id)
    if current_queue >= agent.get("max_queue_size", 10):
        return {"error": "Agent queue is full", "status_code": 422}
    
    ticket["assigned_agent_id"] = agent_id
    if ticket["status"] == "new":
        ticket["status"] = "open"
    ticket["updated_at"] = datetime.utcnow()
    
    return _enrich_ticket(store, ticket)


def update_ticket_status(
    store: dict[str, Any],
    ticket_id: str,
    status: str,
    resolution_summary: Optional[str] = None,
    resolution_category: Optional[str] = None
) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    current_status = ticket.get("status")
    valid_next = VALID_TRANSITIONS.get(current_status, [])
    
    if status not in valid_next:
        return {"error": f"Invalid status transition from {current_status} to {status}", "status_code": 422}
    
    if status == "resolved":
        if not resolution_summary or len(resolution_summary) < 50:
            return {"error": "Resolution summary is required (min 50 characters)", "status_code": 422}
        if not resolution_category:
            return {"error": "Resolution category is required", "status_code": 422}
        ticket["resolution_summary"] = resolution_summary
        ticket["resolution_category"] = resolution_category
        ticket["resolved_at"] = datetime.utcnow()
    
    if status == "closed":
        ticket["closed_at"] = datetime.utcnow()
    
    if status == "waiting_on_customer":
        ticket["sla_paused_at"] = datetime.utcnow()
    elif current_status == "waiting_on_customer" and ticket.get("sla_paused_at"):
        elapsed = (datetime.utcnow() - ticket["sla_paused_at"]).total_seconds()
        ticket["sla_elapsed_seconds"] = ticket.get("sla_elapsed_seconds", 0) + elapsed
        ticket["sla_paused_at"] = None
        if ticket.get("sla_due_at"):
            ticket["sla_due_at"] = ticket["sla_due_at"] + timedelta(seconds=elapsed)
    
    ticket["status"] = status
    ticket["updated_at"] = datetime.utcnow()
    
    return _enrich_ticket(store, ticket)


# Comment Operations
def list_ticket_comments(store: dict[str, Any], ticket_id: str, include_internal: bool = False) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    comments = [c for c in store["comments"].values() if c.get("ticket_id") == ticket_id]
    
    if not include_internal:
        comments = [c for c in comments if not c.get("is_internal", False)]
    
    comments.sort(key=lambda c: c.get("created_at") or datetime.min)
    
    return {
        "items": comments,
        "total": len(comments)
    }


def create_comment(store: dict[str, Any], ticket_id: str, data: CommentCreate) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "ticket_id": ticket_id,
        "content": data.content,
        "author_name": data.author_name,
        "is_internal": data.is_internal,
        "created_at": now,
    }
    store["comments"][record_id] = record
    return record


# Agent Operations
def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    for agent in store["agents"].values():
        if agent.get("email") == data.email:
            return {"error": "Email already exists", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    max_queue = data.max_queue_size if data.max_queue_size else TIER_QUEUE_SIZE.get(data.tier, 10)
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "tier": data.tier,
        "skills": data.skills or [],
        "max_queue_size": max_queue,
        "is_available": data.is_available,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return _enrich_agent(store, record)


def list_agents(
    store: dict[str, Any],
    search: Optional[str] = None,
    tier: Optional[str] = None,
    is_available: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    
    enriched = [_enrich_agent(store, a) for a in items]
    
    reverse = (order == "desc")
    if sort_by == "current_queue_count":
        enriched.sort(key=lambda i: i.get("current_queue_count", 0), reverse=reverse)
    else:
        enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if agent:
        return _enrich_agent(store, agent)
    return None


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if data.email:
        for other_agent in store["agents"].values():
            if other_agent.get("email") == data.email and other_agent["id"] != agent_id:
                return {"error": "Email already exists", "status_code": 422}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    return _enrich_agent(store, agent)


def delete_agent(store: dict[str, Any], agent_id: str) -> Optional[bool]:
    if agent_id not in store["agents"]:
        return None
    
    for ticket in store["tickets"].values():
        if ticket.get("assigned_agent_id") == agent_id and ticket.get("status") not in ["resolved", "closed"]:
            return {"error": "Cannot delete agent with assigned tickets", "status_code": 422}
    
    del store["agents"][agent_id]
    return True


# Category Operations
def create_category(store: dict[str, Any], data: CategoryCreate) -> dict:
    if data.level == 1 and data.parent_id:
        return {"error": "Level 1 categories cannot have a parent", "status_code": 422}
    
    if data.level > 1 and not data.parent_id:
        return {"error": "Level 2 and 3 categories must have a parent", "status_code": 422}
    
    if data.parent_id:
        parent = store["categories"].get(data.parent_id)
        if not parent:
            return {"error": "Parent category not found", "status_code": 404}
        if parent.get("level") != data.level - 1:
            return {"error": f"Parent must be level {data.level - 1}", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "level": data.level,
        "parent_id": data.parent_id,
        "default_priority": data.default_priority,
        "created_at": now,
        "updated_at": now,
    }
    store["categories"][record_id] = record
    return _enrich_category(store, record)


def list_categories(
    store: dict[str, Any],
    parent_id: Optional[str] = None,
    level: Optional[int] = None
) -> dict:
    items = list(store["categories"].values())
    
    if parent_id:
        items = [i for i in items if i.get("parent_id") == parent_id]
    
    if level:
        items = [i for i in items if i.get("level") == level]
    
    enriched = [_enrich_category(store, c) for c in items]
    
    return {
        "items": enriched,
        "total": len(enriched)
    }


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store["categories"].get(category_id)
    if category:
        return _enrich_category(store, category)
    return None


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    category = store["categories"].get(category_id)
    if not category:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        category[field] = value
    
    category["updated_at"] = datetime.utcnow()
    return _enrich_category(store, category)


def delete_category(store: dict[str, Any], category_id: str) -> Optional[bool]:
    if category_id not in store["categories"]:
        return None
    
    for cat in store["categories"].values():
        if cat.get("parent_id") == category_id:
            return {"error": "Cannot delete category with child categories", "status_code": 422}
    
    for ticket in store["tickets"].values():
        if ticket.get("category_id") == category_id:
            return {"error": "Cannot delete category with tickets", "status_code": 422}
    
    del store["categories"][category_id]
    return True


# Customer Operations
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    for customer in store["customers"].values():
        if customer.get("email") == data.email:
            return {"error": "Email already exists", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "company": data.company,
        "tier": data.tier,
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    return _enrich_customer(store, record)


def list_customers(
    store: dict[str, Any],
    search: Optional[str] = None,
    tier: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["customers"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    enriched = [_enrich_customer(store, c) for c in items]
    
    reverse = (order == "desc")
    enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store["customers"].get(customer_id)
    if customer:
        return _enrich_customer(store, customer)
    return None


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    customer = store["customers"].get(customer_id)
    if not customer:
        return None
    
    if data.email:
        for other_customer in store["customers"].values():
            if other_customer.get("email") == data.email and other_customer["id"] != customer_id:
                return {"error": "Email already exists", "status_code": 422}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        customer[field] = value
    
    customer["updated_at"] = datetime.utcnow()
    return _enrich_customer(store, customer)


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[bool]:
    if customer_id not in store["customers"]:
        return None
    
    for ticket in store["tickets"].values():
        if ticket.get("customer_id") == customer_id:
            return {"error": "Cannot delete customer with tickets", "status_code": 422}
    
    del store["customers"][customer_id]
    return True


# Dashboard Operations
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tickets = list(store["tickets"].values())
    agents = list(store["agents"].values())
    
    total_tickets = len(tickets)
    open_statuses = ["new", "open", "in_progress", "waiting_on_customer", "escalated"]
    open_tickets = sum(1 for t in tickets if t.get("status") in open_statuses)
    
    by_priority = {"p1": 0, "p2": 0, "p3": 0, "p4": 0}
    for t in tickets:
        priority = t.get("priority")
        if priority in by_priority:
            by_priority[priority] += 1
    
    by_status = {
        "new": 0, "open": 0, "in_progress": 0,
        "waiting_on_customer": 0, "escalated": 0, "resolved": 0, "closed": 0
    }
    for t in tickets:
        status = t.get("status")
        if status in by_status:
            by_status[status] += 1
    
    resolved_tickets = [t for t in tickets if t.get("status") in ["resolved", "closed"]]
    sla_compliant = 0
    total_resolution_hours = 0.0
    
    for t in resolved_tickets:
        resolved_at = t.get("resolved_at")
        sla_due_at = t.get("sla_due_at")
        created_at = t.get("created_at")
        
        if resolved_at and sla_due_at and resolved_at <= sla_due_at:
            sla_compliant += 1
        
        if resolved_at and created_at:
            hours = (resolved_at - created_at).total_seconds() / 3600
            total_resolution_hours += hours
    
    sla_compliance_rate = (sla_compliant / len(resolved_tickets) * 100) if resolved_tickets else 100.0
    avg_resolution_hours = (total_resolution_hours / len(resolved_tickets)) if resolved_tickets else 0.0
    
    available_agents = sum(1 for a in agents if a.get("is_available", True))
    total_agents = len(agents)
    
    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "tickets_by_priority": by_priority,
        "tickets_by_status": by_status,
        "sla_compliance_rate": round(sla_compliance_rate, 2),
        "avg_resolution_hours": round(avg_resolution_hours, 2),
        "available_agents": available_agents,
        "total_agents": total_agents
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["customers"]:
        return
    
    # Create customers
    c1 = create_customer(store, CustomerCreate(
        name="Acme Corporation",
        email="support@acme.com",
        phone="+1-555-0101",
        company="Acme Corp",
        tier="premium"
    ))
    c2 = create_customer(store, CustomerCreate(
        name="TechStart Inc",
        email="help@techstart.io",
        phone="+1-555-0102",
        company="TechStart",
        tier="basic"
    ))
    c3 = create_customer(store, CustomerCreate(
        name="Global Solutions",
        email="contact@globalsol.com",
        phone="+1-555-0103",
        company="Global Solutions Ltd",
        tier="premium"
    ))
    
    # Create agents
    a1 = create_agent(store, AgentCreate(
        name="Sarah Johnson",
        email="sarah.johnson@support.com",
        tier="t1",
        skills=["billing", "general"],
        is_available=True
    ))
    a2 = create_agent(store, AgentCreate(
        name="Michael Chen",
        email="michael.chen@support.com",
        tier="t2",
        skills=["technical", "networking"],
        is_available=True
    ))
    a3 = create_agent(store, AgentCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@support.com",
        tier="t3",
        skills=["security", "architecture", "escalations"],
        is_available=True
    ))
    
    # Create categories
    cat1 = create_category(store, CategoryCreate(
        name="Technical Support",
        description="Technical issues and troubleshooting",
        level=1,
        default_priority="p2"
    ))
    cat2 = create_category(store, CategoryCreate(
        name="Billing",
        description="Billing and payment inquiries",
        level=1,
        default_priority="p3"
    ))
    cat3 = create_category(store, CategoryCreate(
        name="Network Issues",
        description="Network connectivity problems",
        level=2,
        parent_id=cat1["id"],
        default_priority="p2"
    ))
    cat4 = create_category(store, CategoryCreate(
        name="Software Bugs",
        description="Application bugs and errors",
        level=2,
        parent_id=cat1["id"],
        default_priority="p1"
    ))
    
    # Create tickets
    t1 = create_ticket(store, TicketCreate(
        subject="Unable to login to dashboard",
        description="I have been trying to login to my account dashboard but keep getting an error message saying 'Invalid credentials' even though I am sure my password is correct.",
        customer_id=c1["id"],
        category_id=cat4["id"],
        priority="p1",
        source_channel="web"
    ))
    
    t2 = create_ticket(store, TicketCreate(
        subject="Billing discrepancy on last invoice",
        description="The amount charged on my last invoice does not match what I expected based on my subscription plan. Please review and correct if needed.",
        customer_id=c2["id"],
        category_id=cat2["id"],
        priority="p3",
        source_channel="email"
    ))
    
    t3 = create_ticket(store, TicketCreate(
        subject="VPN connection keeps dropping",
        description="My VPN connection to your servers drops every 15-20 minutes. This is severely impacting my work productivity and needs urgent attention.",
        customer_id=c3["id"],
        category_id=cat3["id"],
        priority="p2",
        source_channel="phone"
    ))
    
    # Assign some tickets
    assign_ticket(store, t1["id"], a2["id"])
    assign_ticket(store, t3["id"], a3["id"])
    
    # Add comments
    create_comment(store, t1["id"], CommentCreate(
        content="I have tried resetting my password but the issue persists. Please help urgently.",
        author_name="Acme Corporation",
        is_internal=False
    ))
    create_comment(store, t1["id"], CommentCreate(
        content="Checking authentication logs for this user. Will update shortly.",
        author_name="Michael Chen",
        is_internal=True
    ))