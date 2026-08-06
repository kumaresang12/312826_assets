import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    TicketCreateRequest, TicketUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    CustomerCreateRequest, CustomerUpdateRequest
)

# Collection names
TICKETS_COLLECTION = "tickets"
AGENTS_COLLECTION = "agents"
CUSTOMERS_COLLECTION = "customers"

def _next_ticket_number(store: dict[str, Any]) -> str:
    """Generate next ticket number in format SUP-YYYY-XXXXX"""
    year = datetime.utcnow().year
    count = len(store[TICKETS_COLLECTION])
    return f"SUP-{year}-{count + 1:05d}"

def _calculate_sla_due_at(priority: str, customer_tier: str, created_at: datetime) -> datetime:
    """Calculate SLA due date based on priority and customer tier"""
    # Base SLA hours by priority
    base_hours = {
        "p1": 4,    # 4 hours
        "p2": 24,   # 1 day  
        "p3": 72,   # 3 days
        "p4": 120   # 5 days
    }
    
    # Tier multipliers (higher tiers get faster response)
    tier_multipliers = {
        "enterprise": 0.25,  # 4x faster
        "premium": 0.5,      # 2x faster
        "standard": 1.0,     # normal
        "trial": 2.0         # 2x slower
    }
    
    hours = base_hours.get(priority, 72) * tier_multipliers.get(customer_tier, 1.0)
    return created_at + timedelta(hours=hours)

def _get_customer_info(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    """Get customer info by ID"""
    return store[CUSTOMERS_COLLECTION].get(customer_id)

def _get_agent_info(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get agent info by ID"""
    return store[AGENTS_COLLECTION].get(agent_id)

def _count_agent_tickets(store: dict[str, Any], agent_id: str) -> int:
    """Count current tickets assigned to agent"""
    count = 0
    for ticket in store[TICKETS_COLLECTION].values():
        if ticket.get("assigned_to") == agent_id and ticket.get("status") in ["open", "in_progress", "waiting"]:
            count += 1
    return count

def _count_customer_tickets(store: dict[str, Any], customer_id: str) -> tuple[int, int]:
    """Count total and open tickets for customer"""
    total = 0
    open_count = 0
    for ticket in store[TICKETS_COLLECTION].values():
        if ticket.get("customer_id") == customer_id:
            total += 1
            if ticket.get("status") in ["new", "open", "in_progress", "waiting"]:
                open_count += 1
    return total, open_count

def _is_sla_breached(sla_due_at: Optional[datetime]) -> bool:
    """Check if SLA is breached"""
    if not sla_due_at:
        return False
    return datetime.utcnow() > sla_due_at

def _enrich_ticket(store: dict[str, Any], ticket: dict) -> dict:
    """Add customer and agent names to ticket"""
    enriched = ticket.copy()
    
    # Add customer info
    customer = _get_customer_info(store, ticket["customer_id"])
    if customer:
        enriched["customer_name"] = customer["name"]
        enriched["customer_tier"] = customer["tier"]
    else:
        enriched["customer_name"] = "Unknown"
        enriched["customer_tier"] = "standard"
    
    # Add agent info
    if ticket.get("assigned_to"):
        agent = _get_agent_info(store, ticket["assigned_to"])
        enriched["assigned_agent_name"] = agent["name"] if agent else "Unknown"
    else:
        enriched["assigned_agent_name"] = None
    
    # Calculate SLA breach status
    enriched["sla_breached"] = _is_sla_breached(ticket.get("sla_due_at"))
    
    return enriched

# Ticket functions
def create_ticket(store: dict[str, Any], data: TicketCreateRequest) -> dict:
    # Validate customer exists
    customer = _get_customer_info(store, data.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate SLA due date
    sla_due_at = _calculate_sla_due_at(data.priority, customer["tier"], now)
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "status": "new",
        "assigned_to": None,
        "sla_due_at": sla_due_at,
        "resolution_category": None,
        "resolution_notes": None,
        "resolved_at": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TICKETS_COLLECTION][record_id] = record
    return _enrich_ticket(store, record)

def get_tickets(store: dict[str, Any], status: str = None, priority: str = None, 
                category: str = None, assigned_to: str = None, customer_tier: str = None,
                search: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TICKETS_COLLECTION].values())
    
    # Enrich all tickets
    items = [_enrich_ticket(store, item) for item in items]
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if category:
        items = [i for i in items if i.get("category") == category]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if customer_tier:
        items = [i for i in items if i.get("customer_tier") == customer_tier]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or
            search_lower in str(i.get("description", "")).lower() or
            search_lower in str(i.get("ticket_number", "")).lower() or
            search_lower in str(i.get("customer_name", "")).lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        # Custom priority sort (p1 > p2 > p3 > p4)
        priority_order = {"p1": 4, "p2": 3, "p3": 2, "p4": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "p4"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "tickets": paginated,
        "total": total
    }

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    return _enrich_ticket(store, ticket)

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assigned_to if provided
    if "assigned_to" in update_data and update_data["assigned_to"]:
        agent = _get_agent_info(store, update_data["assigned_to"])
        if not agent or agent["status"] != "active":
            raise HTTPException(status_code=404, detail="Agent not found or inactive")
    
    # Update fields
    for field, value in update_data.items():
        ticket[field] = value
    
    ticket["updated_at"] = datetime.utcnow()
    
    # Recalculate SLA if priority changed
    if "priority" in update_data:
        customer = _get_customer_info(store, ticket["customer_id"])
        if customer:
            ticket["sla_due_at"] = _calculate_sla_due_at(
                ticket["priority"], customer["tier"], ticket["created_at"]
            )
    
    return _enrich_ticket(store, ticket)

def assign_ticket(store: dict[str, Any], ticket_id: str, assigned_to: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Validate agent exists and is active
    agent = _get_agent_info(store, assigned_to)
    if not agent or agent["status"] != "active":
        raise HTTPException(status_code=404, detail="Agent not found or inactive")
    
    # Check agent capacity
    current_count = _count_agent_tickets(store, assigned_to)
    if current_count >= agent["max_concurrent_tickets"]:
        raise HTTPException(status_code=422, detail="Agent at capacity")
    
    ticket["assigned_to"] = assigned_to
    ticket["updated_at"] = datetime.utcnow()
    
    # Update status if currently new
    if ticket["status"] == "new":
        ticket["status"] = "open"
    
    return _enrich_ticket(store, ticket)

def resolve_ticket(store: dict[str, Any], ticket_id: str, resolution_category: str, resolution_notes: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    now = datetime.utcnow()
    ticket["status"] = "resolved"
    ticket["resolution_category"] = resolution_category
    ticket["resolution_notes"] = resolution_notes
    ticket["resolved_at"] = now
    ticket["updated_at"] = now
    
    return _enrich_ticket(store, ticket)

# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    # Check for duplicate email
    for agent in store[AGENTS_COLLECTION].values():
        if agent["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "status": "active",
        "last_active_at": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[AGENTS_COLLECTION][record_id] = record
    
    # Add current ticket count
    record["current_ticket_count"] = 0
    
    return record

def get_agents(store: dict[str, Any], status: str = None, skill: str = None,
               search: str = None, sort_by: str = "name", order: str = "asc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AGENTS_COLLECTION].values())
    
    # Add current ticket counts
    for item in items:
        item["current_ticket_count"] = _count_agent_tickets(store, item["id"])
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if skill:
        items = [i for i in items if skill in (i.get("skills") or [])]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "agents": paginated,
        "total": total
    }

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    agent = agent.copy()
    agent["current_ticket_count"] = _count_agent_tickets(store, agent_id)
    
    return agent

def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check if new max_concurrent_tickets is valid
    if "max_concurrent_tickets" in update_data:
        current_count = _count_agent_tickets(store, agent_id)
        if current_count > update_data["max_concurrent_tickets"]:
            raise HTTPException(status_code=422, detail="Current workload exceeds new limit")
    
    # Update fields
    for field, value in update_data.items():
        agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    agent["current_ticket_count"] = _count_agent_tickets(store, agent_id)
    
    return agent

def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return False
    
    # Set status to inactive instead of deleting
    agent["status"] = "inactive"
    agent["updated_at"] = datetime.utcnow()
    
    # Unassign all open tickets
    for ticket in store[TICKETS_COLLECTION].values():
        if ticket.get("assigned_to") == agent_id and ticket.get("status") in ["open", "in_progress", "waiting"]:
            ticket["assigned_to"] = None
            ticket["status"] = "new"
            ticket["updated_at"] = datetime.utcnow()
    
    return True

# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    # Check for duplicate email
    for customer in store[CUSTOMERS_COLLECTION].values():
        if customer["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "status": "active",
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CUSTOMERS_COLLECTION][record_id] = record
    
    # Add ticket counts
    record["total_tickets"] = 0
    record["open_tickets"] = 0
    
    return record

def get_customers(store: dict[str, Any], tier: str = None, status: str = None,
                  search: str = None, sort_by: str = "name", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS_COLLECTION].values())
    
    # Add ticket counts
    for item in items:
        total_tickets, open_tickets = _count_customer_tickets(store, item["id"])
        item["total_tickets"] = total_tickets
        item["open_tickets"] = open_tickets
    
    # Apply filters
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("company", "")).lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "customers": paginated,
        "total": total
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    
    customer = customer.copy()
    total_tickets, open_tickets = _count_customer_tickets(store, customer_id)
    customer["total_tickets"] = total_tickets
    customer["open_tickets"] = open_tickets
    
    return customer

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    customer = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Update fields
    for field, value in update_data.items():
        customer[field] = value
    
    customer["updated_at"] = datetime.utcnow()
    
    # Add ticket counts
    total_tickets, open_tickets = _count_customer_tickets(store, customer_id)
    customer["total_tickets"] = total_tickets
    customer["open_tickets"] = open_tickets
    
    return customer

# Analytics functions
def get_analytics_metrics(store: dict[str, Any], date_from: str = None, 
                         date_to: str = None, group_by: str = None) -> dict:
    tickets = list(store[TICKETS_COLLECTION].values())
    agents = list(store[AGENTS_COLLECTION].values())
    
    # Calculate summary metrics
    total_tickets = len(tickets)
    open_tickets = len([t for t in tickets if t.get("status") in ["new", "open", "in_progress", "waiting"]])
    resolved_tickets = len([t for t in tickets if t.get("status") == "resolved"])
    
    # Calculate average resolution time
    resolved_with_time = [t for t in tickets if t.get("resolved_at") and t.get("created_at")]
    if resolved_with_time:
        total_hours = 0
        for ticket in resolved_with_time:
            created = ticket["created_at"]
            resolved = ticket["resolved_at"]
            if isinstance(created, str):
                created = datetime.fromisoformat(created.replace('Z', '+00:00'))
            if isinstance(resolved, str):
                resolved = datetime.fromisoformat(resolved.replace('Z', '+00:00'))
            hours = (resolved - created).total_seconds() / 3600
            total_hours += hours
        avg_resolution_time = total_hours / len(resolved_with_time)
    else:
        avg_resolution_time = 0.0
    
    # Calculate SLA compliance
    sla_tickets = [t for t in tickets if t.get("sla_due_at")]
    sla_met = 0
    for ticket in sla_tickets:
        if ticket.get("status") == "resolved" and ticket.get("resolved_at"):
            resolved_at = ticket["resolved_at"]
            sla_due_at = ticket["sla_due_at"]
            if isinstance(resolved_at, str):
                resolved_at = datetime.fromisoformat(resolved_at.replace('Z', '+00:00'))
            if isinstance(sla_due_at, str):
                sla_due_at = datetime.fromisoformat(sla_due_at.replace('Z', '+00:00'))
            if resolved_at <= sla_due_at:
                sla_met += 1
    
    sla_compliance_rate = sla_met / len(sla_tickets) if sla_tickets else 1.0
    
    # SLA metrics by tier
    def calculate_tier_metrics(tier: str):
        tier_tickets = []
        for ticket in tickets:
            customer = _get_customer_info(store, ticket["customer_id"])
            if customer and customer.get("tier") == tier:
                tier_tickets.append(ticket)
        
        total = len(tier_tickets)
        met = 0
        breached = 0
        
        for ticket in tier_tickets:
            if ticket.get("sla_due_at"):
                if ticket.get("status") == "resolved" and ticket.get("resolved_at"):
                    resolved_at = ticket["resolved_at"]
                    sla_due_at = ticket["sla_due_at"]
                    if isinstance(resolved_at, str):
                        resolved_at = datetime.fromisoformat(resolved_at.replace('Z', '+00:00'))
                    if isinstance(sla_due_at, str):
                        sla_due_at = datetime.fromisoformat(sla_due_at.replace('Z', '+00:00'))
                    if resolved_at <= sla_due_at:
                        met += 1
                    else:
                        breached += 1
                elif datetime.utcnow() > ticket["sla_due_at"]:
                    breached += 1
        
        return {
            "total_tickets": total,
            "sla_met": met,
            "sla_breached": breached,
            "compliance_rate": met / total if total > 0 else 1.0
        }
    
    # Agent performance
    agent_performance = []
    for agent in agents:
        agent_tickets = [t for t in tickets if t.get("assigned_to") == agent["id"]]
        handled = len(agent_tickets)
        
        # Calculate average resolution time for this agent
        agent_resolved = [t for t in agent_tickets if t.get("resolved_at") and t.get("created_at")]
        if agent_resolved:
            total_hours = 0
            for ticket in agent_resolved:
                created = ticket["created_at"]
                resolved = ticket["resolved_at"]
                if isinstance(created, str):
                    created = datetime.fromisoformat(created.replace('Z', '+00:00'))
                if isinstance(resolved, str):
                    resolved = datetime.fromisoformat(resolved.replace('Z', '+00:00'))
                hours = (resolved - created).total_seconds() / 3600
                total_hours += hours
            avg_hours = total_hours / len(agent_resolved)
        else:
            avg_hours = 0.0
        
        # Calculate SLA compliance for this agent
        agent_sla_tickets = [t for t in agent_tickets if t.get("sla_due_at")]
        agent_sla_met = 0
        for ticket in agent_sla_tickets:
            if ticket.get("status") == "resolved" and ticket.get("resolved_at"):
                resolved_at = ticket["resolved_at"]
                sla_due_at = ticket["sla_due_at"]
                if isinstance(resolved_at, str):
                    resolved_at = datetime.fromisoformat(resolved_at.replace('Z', '+00:00'))
                if isinstance(sla_due_at, str):
                    sla_due_at = datetime.fromisoformat(sla_due_at.replace('Z', '+00:00'))
                if resolved_at <= sla_due_at:
                    agent_sla_met += 1
        
        agent_compliance = agent_sla_met / len(agent_sla_tickets) if agent_sla_tickets else 1.0
        
        agent_performance.append({
            "agent_id": agent["id"],
            "agent_name": agent["name"],
            "tickets_handled": handled,
            "avg_resolution_hours": avg_hours,
            "sla_compliance_rate": agent_compliance
        })
    
    # Ticket volumes by date (last 30 days)
    ticket_volumes = []
    now = datetime.utcnow()
    for i in range(30):
        date = now - timedelta(days=i)
        date_str = date.strftime("%Y-%m-%d")
        
        day_tickets = []
        for ticket in tickets:
            created_at = ticket["created_at"]
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
            if created_at.date() == date.date():
                day_tickets.append(ticket)
        
        day_resolved = []
        for ticket in tickets:
            if ticket.get("resolved_at"):
                resolved_at = ticket["resolved_at"]
                if isinstance(resolved_at, str):
                    resolved_at = datetime.fromisoformat(resolved_at.replace('Z', '+00:00'))
                if resolved_at.date() == date.date():
                    day_resolved.append(ticket)
        
        # Count by priority
        p1 = len([t for t in day_tickets if t.get("priority") == "p1"])
        p2 = len([t for t in day_tickets if t.get("priority") == "p2"])
        p3 = len([t for t in day_tickets if t.get("priority") == "p3"])
        p4 = len([t for t in day_tickets if t.get("priority") == "p4"])
        
        ticket_volumes.append({
            "date": date_str,
            "created": len(day_tickets),
            "resolved": len(day_resolved),
            "p1": p1,
            "p2": p2,
            "p3": p3,
            "p4": p4
        })
    
    return {
        "summary": {
            "total_tickets": total_tickets,
            "open_tickets": open_tickets,
            "resolved_tickets": resolved_tickets,
            "avg_resolution_time_hours": avg_resolution_time,
            "sla_compliance_rate": sla_compliance_rate
        },
        "sla_metrics": {
            "enterprise": calculate_tier_metrics("enterprise"),
            "premium": calculate_tier_metrics("premium"),
            "standard": calculate_tier_metrics("standard"),
            "trial": calculate_tier_metrics("trial")
        },
        "agent_performance": agent_performance,
        "ticket_volumes": sorted(ticket_volumes, key=lambda x: x["date"])
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Only seed if collections are empty
    if store[CUSTOMERS_COLLECTION] or store[AGENTS_COLLECTION] or store[TICKETS_COLLECTION]:
        return
    
    # Create sample customers
    customers_data = [
        {"name": "Acme Corporation", "email": "support@acme.com", "company": "Acme Corp", "tier": "enterprise", "phone": "+1-555-0101"},
        {"name": "TechStart Inc", "email": "help@techstart.io", "company": "TechStart", "tier": "premium", "phone": "+1-555-0102"},
        {"name": "Small Business LLC", "email": "contact@smallbiz.com", "company": "Small Business", "tier": "standard", "phone": "+1-555-0103"},
        {"name": "Startup Alpha", "email": "team@startupalpha.com", "company": "Startup Alpha", "tier": "trial", "phone": "+1-555-0104"},
        {"name": "Global Enterprises", "email": "support@global-ent.com", "company": "Global Enterprises", "tier": "enterprise", "phone": "+1-555-0105"}
    ]
    
    for customer_data in customers_data:
        from src.schemas import CustomerCreateRequest
        create_customer(store, CustomerCreateRequest(**customer_data))
    
    # Create sample agents
    agents_data = [
        {"name": "Sarah Johnson", "email": "sarah@company.com", "phone": "+1-555-0201", "skills": ["technical", "billing"], "max_concurrent_tickets": 15},
        {"name": "Mike Chen", "email": "mike@company.com", "phone": "+1-555-0202", "skills": ["technical", "escalation"], "max_concurrent_tickets": 12},
        {"name": "Emily Rodriguez", "email": "emily@company.com", "phone": "+1-555-0203", "skills": ["billing", "account"], "max_concurrent_tickets": 10},
        {"name": "David Kim", "email": "david@company.com", "phone": "+1-555-0204", "skills": ["technical"], "max_concurrent_tickets": 8}
    ]
    
    for agent_data in agents_data:
        from src.schemas import AgentCreateRequest
        create_agent(store, AgentCreateRequest(**agent_data))
    
    # Create sample tickets
    customer_ids = list(store[CUSTOMERS_COLLECTION].keys())
    agent_ids = list(store[AGENTS_COLLECTION].keys())
    
    tickets_data = [
        {
            "title": "Cannot access dashboard",
            "description": "User reports unable to log into the main dashboard. Getting 500 error.",
            "customer_id": customer_ids[0],
            "priority": "p2",
            "category": "Technical",
            "subcategory": "Login Issues",
            "channel": "email",
            "contact_email": "user@acme.com"
        },
        {
            "title": "Billing discrepancy", 
            "description": "Customer questions charges on latest invoice. Amount doesn't match expected.",
            "customer_id": customer_ids[1],
            "priority": "p3",
            "category": "Billing",
            "channel": "phone",
            "contact_phone": "+1-555-9999"
        },
        {
            "title": "Feature request - API limits",
            "description": "Customer requests increase in API rate limits for enterprise plan.",
            "customer_id": customer_ids[0],
            "priority": "p4", 
            "category": "Feature Request",
            "channel": "portal"
        },
        {
            "title": "Account locked",
            "description": "User account has been locked after multiple failed login attempts. Need unlock.",
            "customer_id": customer_ids[2],
            "priority": "p1",
            "category": "Account",
            "subcategory": "Access",
            "channel": "chat"
        },
        {
            "title": "Integration not working",
            "description": "Webhook integration stopped receiving events. No recent changes on our end.",
            "customer_id": customer_ids[3],
            "priority": "p2",
            "category": "Technical",
            "subcategory": "Integration",
            "channel": "api"
        }
    ]
    
    for i, ticket_data in enumerate(tickets_data):
        from src.schemas import TicketCreateRequest
        ticket = create_ticket(store, TicketCreateRequest(**ticket_data))
        
        # Assign some tickets to agents
        if i < 3:
            assign_ticket(store, ticket["id"], agent_ids[i % len(agent_ids)])
        
        # Resolve one ticket
        if i == 1:
            resolve_ticket(store, ticket["id"], "billing_adjustment", "Corrected billing error and issued credit")