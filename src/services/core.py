import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    TicketCreate, TicketUpdate, CommentCreate,
    AgentCreate, AgentUpdate
)

TICKETS_COLLECTION = "tickets"
COMMENTS_COLLECTION = "comments"
AGENTS_COLLECTION = "agents"
TICKET_COUNTER_COLLECTION = "ticket_counter"

# SLA times in hours based on priority
SLA_CONFIG = {
    "p1": {"response": 0.5, "resolution": 4},
    "p2": {"response": 2, "resolution": 24},
    "p3": {"response": 8, "resolution": 72},
    "p4": {"response": 24, "resolution": 240},
}

OPEN_STATUSES = ["new", "assigned", "in_progress", "pending_customer", "pending_internal", "escalated", "reopened"]


def _generate_ticket_number(store: dict[str, Any]) -> str:
    """Generate ticket number in format TKT-YYYYMMDD-XXXXX"""
    today = datetime.utcnow().strftime("%Y%m%d")
    counter_key = f"counter_{today}"
    
    if counter_key not in store[TICKET_COUNTER_COLLECTION]:
        store[TICKET_COUNTER_COLLECTION][counter_key] = 0
    
    store[TICKET_COUNTER_COLLECTION][counter_key] += 1
    sequence = store[TICKET_COUNTER_COLLECTION][counter_key]
    
    return f"TKT-{today}-{sequence:05d}"


def _calculate_sla(priority: str, created_at: datetime) -> tuple[datetime, datetime]:
    """Calculate SLA response and resolution deadlines"""
    config = SLA_CONFIG.get(priority, SLA_CONFIG["p3"])
    response_at = created_at + timedelta(hours=config["response"])
    resolution_at = created_at + timedelta(hours=config["resolution"])
    return response_at, resolution_at


def _get_agent_name(store: dict[str, Any], agent_id: Optional[str]) -> Optional[str]:
    """Get agent name by ID"""
    if not agent_id:
        return None
    agent = store[AGENTS_COLLECTION].get(agent_id)
    return agent["name"] if agent else None


def _count_agent_tickets(store: dict[str, Any], agent_id: str) -> int:
    """Count active tickets assigned to an agent"""
    count = 0
    for ticket in store[TICKETS_COLLECTION].values():
        if ticket.get("assigned_agent_id") == agent_id and ticket.get("status") in OPEN_STATUSES:
            count += 1
    return count


def _enrich_ticket(store: dict[str, Any], ticket: dict) -> dict:
    """Add computed fields to ticket"""
    ticket_copy = dict(ticket)
    ticket_copy["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_agent_id"))
    return ticket_copy


def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    """Add computed fields to agent"""
    agent_copy = dict(agent)
    agent_copy["current_tickets"] = _count_agent_tickets(store, agent["id"])
    return agent_copy


# Ticket Functions
def create_ticket(store: dict[str, Any], data: TicketCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    priority = data.priority or "p3"
    sla_response_at, sla_resolution_at = _calculate_sla(priority, now)
    
    record = {
        "id": record_id,
        "ticket_number": _generate_ticket_number(store),
        "subject": data.subject,
        "description": data.description,
        "customer_name": data.customer_name,
        "customer_email": data.customer_email,
        "customer_phone": data.customer_phone,
        "channel": data.channel,
        "status": "new",
        "category": data.category,
        "priority": priority,
        "support_tier": "l1",
        "assigned_agent_id": None,
        "tags": [],
        "resolution_notes": None,
        "sla_response_at": sla_response_at,
        "sla_resolution_at": sla_resolution_at,
        "first_response_at": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TICKETS_COLLECTION][record_id] = record
    return _enrich_ticket(store, record)


def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if ticket:
        return _enrich_ticket(store, ticket)
    return None


def list_tickets(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    assigned_agent_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TICKETS_COLLECTION].values())
    
    # Search in subject and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("subject", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by assigned agent
    if assigned_agent_id:
        items = [i for i in items if i.get("assigned_agent_id") == assigned_agent_id]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "priority":
        priority_order = {"p1": 1, "p2": 2, "p3": 3, "p4": 4}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "p4"), 4), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich tickets
    enriched = [_enrich_ticket(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdate) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Recalculate SLA if priority changes
    if "priority" in update_data and update_data["priority"] != ticket["priority"]:
        sla_response_at, sla_resolution_at = _calculate_sla(
            update_data["priority"], ticket["created_at"]
        )
        ticket["sla_response_at"] = sla_response_at
        ticket["sla_resolution_at"] = sla_resolution_at
    
    for field, value in update_data.items():
        ticket[field] = value
    
    ticket["updated_at"] = datetime.utcnow()
    return _enrich_ticket(store, ticket)


def delete_ticket(store: dict[str, Any], ticket_id: str) -> bool:
    if ticket_id not in store[TICKETS_COLLECTION]:
        return False
    
    # Delete associated comments
    comments_to_delete = [
        cid for cid, c in store[COMMENTS_COLLECTION].items()
        if c.get("ticket_id") == ticket_id
    ]
    for cid in comments_to_delete:
        del store[COMMENTS_COLLECTION][cid]
    
    del store[TICKETS_COLLECTION][ticket_id]
    return True


def assign_ticket(store: dict[str, Any], ticket_id: str, agent_id: str) -> Union[dict, str, None]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return "Agent not found"
    
    if not agent.get("is_available", True):
        return "Agent is not available"
    
    current_tickets = _count_agent_tickets(store, agent_id)
    if current_tickets >= agent.get("max_tickets", 10):
        return "Agent has reached maximum ticket capacity"
    
    ticket["assigned_agent_id"] = agent_id
    ticket["status"] = "assigned"
    ticket["updated_at"] = datetime.utcnow()
    
    return _enrich_ticket(store, ticket)


def escalate_ticket(store: dict[str, Any], ticket_id: str, reason: str) -> Union[dict, str, None]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    current_tier = ticket.get("support_tier", "l1")
    tier_order = ["l1", "l2", "l3"]
    
    if current_tier == "l3":
        return "Ticket is already at highest support tier"
    
    current_index = tier_order.index(current_tier)
    new_tier = tier_order[current_index + 1]
    
    ticket["support_tier"] = new_tier
    ticket["status"] = "escalated"
    ticket["assigned_agent_id"] = None
    ticket["updated_at"] = datetime.utcnow()
    
    return _enrich_ticket(store, ticket)


def resolve_ticket(store: dict[str, Any], ticket_id: str, resolution_notes: str) -> Union[dict, str, None]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    if ticket.get("status") == "closed":
        return "Ticket is already closed"
    
    now = datetime.utcnow()
    ticket["status"] = "resolved"
    ticket["resolution_notes"] = resolution_notes
    ticket["resolved_at"] = now
    ticket["updated_at"] = now
    
    return _enrich_ticket(store, ticket)


# Comment Functions
def list_ticket_comments(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    if ticket_id not in store[TICKETS_COLLECTION]:
        return None
    
    comments = [
        c for c in store[COMMENTS_COLLECTION].values()
        if c.get("ticket_id") == ticket_id
    ]
    comments.sort(key=lambda c: c.get("created_at", datetime.min))
    
    return {"items": comments}


def create_ticket_comment(store: dict[str, Any], ticket_id: str, data: CommentCreate) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    comment = {
        "id": comment_id,
        "ticket_id": ticket_id,
        "content": data.content,
        "author_name": data.author_name,
        "is_internal": data.is_internal,
        "created_at": now,
    }
    store[COMMENTS_COLLECTION][comment_id] = comment
    
    # Set first_response_at if this is the first non-internal comment
    if not data.is_internal and ticket.get("first_response_at") is None:
        ticket["first_response_at"] = now
        ticket["updated_at"] = now
    
    return comment


# Agent Functions
def create_agent(store: dict[str, Any], data: AgentCreate) -> Union[dict, str]:
    # Check email uniqueness
    for agent in store[AGENTS_COLLECTION].values():
        if agent.get("email") == data.email:
            return "Email already exists"
    
    agent_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    agent = {
        "id": agent_id,
        "name": data.name,
        "email": data.email,
        "tier": data.tier,
        "team": data.team,
        "max_tickets": data.max_tickets,
        "skills": data.skills or [],
        "is_available": True,
        "created_at": now,
        "updated_at": now,
    }
    store[AGENTS_COLLECTION][agent_id] = agent
    return _enrich_agent(store, agent)


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if agent:
        return _enrich_agent(store, agent)
    return None


def list_agents(
    store: dict[str, Any],
    search: Optional[str] = None,
    tier: Optional[str] = None,
    team: Optional[str] = None,
    is_available: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[AGENTS_COLLECTION].values())
    
    # Search in name and email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Filter by tier
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    # Filter by team
    if team:
        items = [i for i in items if i.get("team") == team]
    
    # Filter by availability
    if is_available is not None:
        items = [i for i in items if i.get("is_available") == is_available]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich agents
    enriched = [_enrich_agent(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    return _enrich_agent(store, agent)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store[AGENTS_COLLECTION]:
        return False
    
    # Unassign agent from all tickets
    for ticket in store[TICKETS_COLLECTION].values():
        if ticket.get("assigned_agent_id") == agent_id:
            ticket["assigned_agent_id"] = None
            ticket["updated_at"] = datetime.utcnow()
    
    del store[AGENTS_COLLECTION][agent_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tickets = list(store[TICKETS_COLLECTION].values())
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Total open tickets
    open_tickets = [t for t in tickets if t.get("status") in OPEN_STATUSES]
    total_open = len(open_tickets)
    
    # Tickets by status
    tickets_by_status: dict[str, int] = {}
    for ticket in tickets:
        status = ticket.get("status", "unknown")
        tickets_by_status[status] = tickets_by_status.get(status, 0) + 1
    
    # Tickets by priority
    tickets_by_priority: dict[str, int] = {}
    for ticket in tickets:
        priority = ticket.get("priority", "unknown")
        tickets_by_priority[priority] = tickets_by_priority.get(priority, 0) + 1
    
    # SLA at risk (resolution deadline within 2 hours)
    sla_threshold = now + timedelta(hours=2)
    sla_at_risk = 0
    for ticket in open_tickets:
        sla_resolution = ticket.get("sla_resolution_at")
        if sla_resolution and sla_resolution < sla_threshold:
            sla_at_risk += 1
    
    # Average response time
    response_times = []
    for ticket in tickets:
        created = ticket.get("created_at")
        first_response = ticket.get("first_response_at")
        if created and first_response:
            delta = (first_response - created).total_seconds() / 3600
            response_times.append(delta)
    avg_response = sum(response_times) / len(response_times) if response_times else None
    
    # Average resolution time
    resolution_times = []
    for ticket in tickets:
        created = ticket.get("created_at")
        resolved = ticket.get("resolved_at")
        if created and resolved:
            delta = (resolved - created).total_seconds() / 3600
            resolution_times.append(delta)
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else None
    
    # Tickets resolved today
    resolved_today = 0
    for ticket in tickets:
        resolved = ticket.get("resolved_at")
        if resolved and resolved >= today_start:
            resolved_today += 1
    
    # Tickets created today
    created_today = 0
    for ticket in tickets:
        created = ticket.get("created_at")
        if created and created >= today_start:
            created_today += 1
    
    return {
        "total_open_tickets": total_open,
        "tickets_by_status": tickets_by_status,
        "tickets_by_priority": tickets_by_priority,
        "sla_at_risk_count": sla_at_risk,
        "avg_response_time_hours": round(avg_response, 2) if avg_response is not None else None,
        "avg_resolution_time_hours": round(avg_resolution, 2) if avg_resolution is not None else None,
        "tickets_resolved_today": resolved_today,
        "tickets_created_today": created_today,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[AGENTS_COLLECTION]:
        return  # Already seeded
    
    # Create agents
    agents_data = [
        AgentCreate(name="Alice Johnson", email="alice.johnson@support.com", tier="l1", team="general_support", max_tickets=15, skills=["customer_service", "basic_troubleshooting"]),
        AgentCreate(name="Bob Smith", email="bob.smith@support.com", tier="l2", team="technical", max_tickets=10, skills=["networking", "database", "linux"]),
        AgentCreate(name="Carol Williams", email="carol.williams@support.com", tier="l1", team="billing", max_tickets=12, skills=["invoicing", "payments", "refunds"]),
        AgentCreate(name="David Brown", email="david.brown@support.com", tier="l3", team="security", max_tickets=8, skills=["penetration_testing", "compliance", "incident_response"]),
        AgentCreate(name="Eva Martinez", email="eva.martinez@support.com", tier="l2", team="data_ops", max_tickets=10, skills=["sql", "data_migration", "reporting"]),
    ]
    
    created_agents = []
    for agent_data in agents_data:
        result = create_agent(store, agent_data)
        if isinstance(result, dict):
            created_agents.append(result)
    
    # Create tickets
    tickets_data = [
        TicketCreate(
            subject="Cannot login to dashboard",
            description="I am getting an error message when trying to login. The page shows 'Invalid credentials' even though I am sure my password is correct.",
            customer_name="John Doe",
            customer_email="john.doe@example.com",
            customer_phone="+1-555-123-4567",
            channel="web_portal",
            category="access_security",
            priority="p2",
        ),
        TicketCreate(
            subject="Billing discrepancy on last invoice",
            description="My invoice shows charges for services I did not use. Please review invoice #INV-2024-001234.",
            customer_name="Jane Smith",
            customer_email="jane.smith@example.com",
            channel="email",
            category="account_billing",
            priority="p3",
        ),
        TicketCreate(
            subject="API returning 500 errors",
            description="Our integration with your API is failing. We are getting HTTP 500 errors on the /api/v1/orders endpoint since this morning.",
            customer_name="Tech Corp",
            customer_email="support@techcorp.com",
            customer_phone="+1-555-987-6543",
            channel="api",
            category="technical_issues",
            priority="p1",
        ),
        TicketCreate(
            subject="Request for bulk export feature",
            description="We need the ability to export all our data in CSV format. Currently, we can only export 1000 records at a time.",
            customer_name="Data Analytics Inc",
            customer_email="features@dataanalytics.com",
            channel="email",
            category="feature_requests",
            priority="p4",
        ),
        TicketCreate(
            subject="System outage affecting all users",
            description="Complete service outage. No users in our organization can access the platform. This is critical!",
            customer_name="Enterprise Solutions",
            customer_email="critical@enterprise.com",
            customer_phone="+1-555-111-2222",
            channel="phone",
            category="outage_incident",
            priority="p1",
        ),
    ]
    
    created_tickets = []
    for ticket_data in tickets_data:
        ticket = create_ticket(store, ticket_data)
        created_tickets.append(ticket)
    
    # Assign some tickets
    if len(created_tickets) > 0 and len(created_agents) > 0:
        assign_ticket(store, created_tickets[0]["id"], created_agents[0]["id"])
    
    if len(created_tickets) > 2 and len(created_agents) > 1:
        assign_ticket(store, created_tickets[2]["id"], created_agents[1]["id"])
    
    # Add some comments
    if created_tickets:
        create_ticket_comment(
            store,
            created_tickets[0]["id"],
            CommentCreate(
                content="Thank you for contacting us. I am looking into this issue now.",
                author_name="Alice Johnson",
                is_internal=False,
            )
        )
        create_ticket_comment(
            store,
            created_tickets[0]["id"],
            CommentCreate(
                content="Internal note: Customer account shows failed login attempts. May need password reset.",
                author_name="Alice Johnson",
                is_internal=True,
            )
        )
    
    if len(created_tickets) > 2:
        create_ticket_comment(
            store,
            created_tickets[2]["id"],
            CommentCreate(
                content="We have identified the issue. Our backend team is deploying a fix now.",
                author_name="Bob Smith",
                is_internal=False,
            )
        )