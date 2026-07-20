import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List, Dict
from src.schemas import (
    CreateTicketRequest, UpdateTicketRequest, CreateAgentRequest, UpdateAgentRequest
)
from src.database import get_store

_TICKETS_COLLECTION = "tickets"
_AGENTS_COLLECTION = "agents"
_STATUS_TRANSITIONS_COLLECTION = "status_transitions"

# SLA definitions in minutes
SLA_TIMES = {
    "premium": {"response": 60, "resolution": 240},
    "professional": {"response": 240, "resolution": 1440},
    "standard": {"response": 1440, "resolution": 4320},
    "community": {"response": 10080, "resolution": 10080}  # Best effort
}

def _next_ticket_number(store: dict[str, Any]) -> str:
    """Generate next sequential ticket number."""
    count = len(store[_TICKETS_COLLECTION])
    return f"TKT-{count + 1:03d}"

def _calculate_sla_times(tier: str, created_at: datetime) -> tuple[datetime, datetime]:
    """Calculate SLA response and resolution due times."""
    sla = SLA_TIMES.get(tier, SLA_TIMES["standard"])
    response_due = created_at + timedelta(minutes=sla["response"])
    resolution_due = created_at + timedelta(minutes=sla["resolution"])
    return response_due, resolution_due

def _get_agent_name(store: dict[str, Any], agent_id: str) -> Optional[str]:
    """Get agent name by ID."""
    if not agent_id:
        return None
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    return agent["name"] if agent else None

def _calculate_ticket_metrics(ticket: dict, now: datetime = None) -> dict:
    """Calculate computed fields for ticket."""
    if now is None:
        now = datetime.utcnow()
    
    created_at = ticket["created_at"]
    sla_resolution_due = ticket["sla_resolution_due"]
    
    # Calculate age in hours
    age_delta = now - created_at
    age_hours = int(age_delta.total_seconds() / 3600)
    
    # Check if overdue
    is_overdue = now > sla_resolution_due
    sla_breach_at = sla_resolution_due if is_overdue else None
    
    return {
        "age_hours": age_hours,
        "is_overdue": is_overdue,
        "sla_breach_at": sla_breach_at
    }

def _calculate_agent_metrics(store: dict[str, Any], agent: dict) -> dict:
    """Calculate computed fields for agent."""
    agent_id = agent["id"]
    
    # Count current tickets assigned to this agent
    current_count = 0
    for ticket in store[_TICKETS_COLLECTION].values():
        if (ticket.get("assigned_to") == agent_id and 
            ticket.get("status") in ["assigned", "in_progress"]):
            current_count += 1
    
    # Calculate workload percentage
    max_tickets = agent["max_concurrent_tickets"]
    workload_percentage = (current_count / max_tickets) * 100 if max_tickets > 0 else 0
    
    return {
        "current_ticket_count": current_count,
        "workload_percentage": round(workload_percentage, 2)
    }

def _validate_status_transition(from_status: str, to_status: str) -> bool:
    """Validate if status transition is allowed."""
    valid_transitions = {
        "new": ["assigned", "closed"],
        "assigned": ["in_progress", "resolved", "closed"],
        "in_progress": ["resolved", "closed", "assigned"],
        "resolved": ["closed", "reopened"],
        "closed": ["reopened"],
        "reopened": ["assigned", "in_progress"]
    }
    return to_status in valid_transitions.get(from_status, [])

def _create_status_transition(store: dict[str, Any], ticket_id: str, from_status: str, to_status: str, notes: Optional[str] = None):
    """Create a status transition record."""
    transition = {
        "id": str(uuid.uuid4()),
        "ticket_id": ticket_id,
        "from_status": from_status,
        "to_status": to_status,
        "changed_by": None,  # Could be enhanced to track who made the change
        "notes": notes,
        "created_at": datetime.utcnow()
    }
    store[_STATUS_TRANSITIONS_COLLECTION][transition["id"]] = transition

# Ticket CRUD operations
def create_ticket(store: dict[str, Any], data: CreateTicketRequest) -> dict:
    """Create a new support ticket."""
    now = datetime.utcnow()
    ticket_id = str(uuid.uuid4())
    ticket_number = _next_ticket_number(store)
    
    # Calculate SLA times
    response_due, resolution_due = _calculate_sla_times(data.support_tier, now)
    
    ticket = {
        "id": ticket_id,
        "ticket_number": ticket_number,
        "status": "new",
        "assigned_to": None,
        "sla_response_due": response_due,
        "sla_resolution_due": resolution_due,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
        **data.model_dump()
    }
    
    # Add computed metrics
    metrics = _calculate_ticket_metrics(ticket, now)
    ticket.update(metrics)
    
    store[_TICKETS_COLLECTION][ticket_id] = ticket
    return ticket

def get_tickets(store: dict[str, Any], status: str = None, priority: str = None, 
               category: str = None, segment: str = None, tier: str = None,
               assigned_to: str = None, search: str = None, sort_by: str = "created_at",
               order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    """Get tickets with filtering, sorting, and pagination."""
    items = list(store[_TICKETS_COLLECTION].values())
    now = datetime.utcnow()
    
    # Add computed fields and agent names
    for item in items:
        metrics = _calculate_ticket_metrics(item, now)
        item.update(metrics)
        item["assigned_agent_name"] = _get_agent_name(store, item.get("assigned_to"))
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if category:
        items = [i for i in items if i.get("category") == category]
    if segment:
        items = [i for i in items if i.get("customer_segment") == segment]
    if tier:
        items = [i for i in items if i.get("support_tier") == tier]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "sla_breach_at":
        # Handle None values in sla_breach_at
        items.sort(key=lambda i: i.get(sort_by) or datetime.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    """Get a single ticket by ID."""
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Add computed fields
    metrics = _calculate_ticket_metrics(ticket)
    ticket.update(metrics)
    ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
    
    return ticket

def update_ticket(store: dict[str, Any], ticket_id: str, data: UpdateTicketRequest) -> Optional[dict]:
    """Update ticket fields."""
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Validate assigned_to exists if provided
    if data.assigned_to is not None:
        if data.assigned_to and not store[_AGENTS_COLLECTION].get(data.assigned_to):
            return None  # Agent not found
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        ticket[field] = value
    
    ticket["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    metrics = _calculate_ticket_metrics(ticket)
    ticket.update(metrics)
    ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
    
    return ticket

def update_ticket_status(store: dict[str, Any], ticket_id: str, status: str, 
                        resolution_notes: Optional[str] = None) -> Optional[dict]:
    """Update ticket status with validation."""
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    old_status = ticket["status"]
    
    # Validate status transition
    if not _validate_status_transition(old_status, status):
        return None
    
    # Create status transition record
    _create_status_transition(store, ticket_id, old_status, status, resolution_notes)
    
    # Update ticket
    ticket["status"] = status
    if resolution_notes:
        ticket["resolution_notes"] = resolution_notes
    ticket["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    metrics = _calculate_ticket_metrics(ticket)
    ticket.update(metrics)
    ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
    
    return ticket

# Agent CRUD operations
def create_agent(store: dict[str, Any], data: CreateAgentRequest) -> dict:
    """Create a new support agent."""
    # Check email uniqueness
    for agent in store[_AGENTS_COLLECTION].values():
        if agent["email"] == data.email:
            raise ValueError("Email already exists")
    
    now = datetime.utcnow()
    agent_id = str(uuid.uuid4())
    
    agent = {
        "id": agent_id,
        "created_at": now,
        "updated_at": now,
        **data.model_dump()
    }
    
    # Add computed metrics
    metrics = _calculate_agent_metrics(store, agent)
    agent.update(metrics)
    
    store[_AGENTS_COLLECTION][agent_id] = agent
    return agent

def get_agents(store: dict[str, Any], team: str = None, status: str = None, 
               page: int = 1, page_size: int = 50) -> dict:
    """Get agents with filtering and pagination."""
    items = list(store[_AGENTS_COLLECTION].values())
    
    # Add computed metrics
    for item in items:
        metrics = _calculate_agent_metrics(store, item)
        item.update(metrics)
    
    # Apply filters
    if team:
        items = [i for i in items if i.get("team") == team]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get a single agent by ID."""
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    # Add computed metrics
    metrics = _calculate_agent_metrics(store, agent)
    agent.update(metrics)
    
    return agent

def update_agent(store: dict[str, Any], agent_id: str, data: UpdateAgentRequest) -> Optional[dict]:
    """Update agent fields."""
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    # Check email uniqueness if email is being changed
    if data.email and data.email != agent["email"]:
        for other_agent in store[_AGENTS_COLLECTION].values():
            if other_agent["id"] != agent_id and other_agent["email"] == data.email:
                raise ValueError("Email already exists")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    
    # Add computed metrics
    metrics = _calculate_agent_metrics(store, agent)
    agent.update(metrics)
    
    return agent

def get_agent_workload(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get detailed workload statistics for an agent."""
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    # Count tickets by status
    tickets_by_status = {
        "new": 0,
        "assigned": 0,
        "in_progress": 0,
        "resolved": 0
    }
    
    assigned_tickets = []
    for ticket in store[_TICKETS_COLLECTION].values():
        if ticket.get("assigned_to") == agent_id:
            status = ticket.get("status", "")
            if status in tickets_by_status:
                tickets_by_status[status] += 1
            if status in ["assigned", "in_progress"]:
                assigned_tickets.append(ticket)
    
    current_tickets = len(assigned_tickets)
    max_tickets = agent["max_concurrent_tickets"]
    workload_percentage = (current_tickets / max_tickets) * 100 if max_tickets > 0 else 0
    
    # Calculate average resolution time (simplified)
    avg_resolution_time_hours = None
    resolved_tickets = [t for t in store[_TICKETS_COLLECTION].values() 
                       if t.get("assigned_to") == agent_id and t.get("status") == "resolved"]
    
    if resolved_tickets:
        total_hours = 0
        for ticket in resolved_tickets:
            created = ticket["created_at"]
            updated = ticket["updated_at"]
            hours = (updated - created).total_seconds() / 3600
            total_hours += hours
        avg_resolution_time_hours = round(total_hours / len(resolved_tickets), 2)
    
    return {
        "agent_id": agent_id,
        "current_tickets": current_tickets,
        "max_tickets": max_tickets,
        "workload_percentage": round(workload_percentage, 2),
        "tickets_by_status": tickets_by_status,
        "avg_resolution_time_hours": avg_resolution_time_hours
    }

def get_queues(store: dict[str, Any]) -> dict:
    """Get ticket queues with counts."""
    tickets = list(store[_TICKETS_COLLECTION].values())
    now = datetime.utcnow()
    
    queues = []
    
    # Queue by customer segment
    segments = ["enterprise", "mid_market", "smb", "startup", "partner", "trial"]
    for segment in segments:
        segment_tickets = [t for t in tickets if t.get("customer_segment") == segment and t.get("status") != "closed"]
        overdue_count = sum(1 for t in segment_tickets if now > t.get("sla_resolution_due", now))
        
        queues.append({
            "name": segment.title().replace("_", " "),
            "type": "segment",
            "count": len(segment_tickets),
            "overdue_count": overdue_count,
            "avg_wait_time_minutes": 30  # Simplified calculation
        })
    
    # Queue by support tier
    tiers = ["premium", "professional", "standard", "community"]
    for tier in tiers:
        tier_tickets = [t for t in tickets if t.get("support_tier") == tier and t.get("status") != "closed"]
        overdue_count = sum(1 for t in tier_tickets if now > t.get("sla_resolution_due", now))
        
        queues.append({
            "name": tier.title(),
            "type": "tier",
            "count": len(tier_tickets),
            "overdue_count": overdue_count,
            "avg_wait_time_minutes": 45  # Simplified calculation
        })
    
    # Queue by category
    categories = ["technical", "billing", "account_mgmt", "feature_request", "product_question", "integration", "security", "other"]
    for category in categories:
        cat_tickets = [t for t in tickets if t.get("category") == category and t.get("status") != "closed"]
        overdue_count = sum(1 for t in cat_tickets if now > t.get("sla_resolution_due", now))
        
        queues.append({
            "name": category.replace("_", " ").title(),
            "type": "category",
            "count": len(cat_tickets),
            "overdue_count": overdue_count,
            "avg_wait_time_minutes": 25  # Simplified calculation
        })
    
    return {"queues": queues}

def get_sla_metrics(store: dict[str, Any], period: str = "day", tier: str = None) -> dict:
    """Get SLA compliance metrics."""
    tickets = list(store[_TICKETS_COLLECTION].values())
    now = datetime.utcnow()
    
    # Filter by period (simplified - using all tickets for now)
    if period == "day":
        cutoff = now - timedelta(days=1)
    elif period == "week":
        cutoff = now - timedelta(weeks=1)
    else:  # month
        cutoff = now - timedelta(days=30)
    
    period_tickets = [t for t in tickets if t.get("created_at", now) >= cutoff]
    
    if tier:
        period_tickets = [t for t in period_tickets if t.get("support_tier") == tier]
    
    # Calculate metrics
    total_tickets = len(period_tickets)
    breach_count = 0
    total_response_time = 0
    total_resolution_time = 0
    
    for ticket in period_tickets:
        # Check SLA breach
        if now > ticket.get("sla_resolution_due", now):
            breach_count += 1
        
        # Calculate response/resolution times (simplified)
        created = ticket.get("created_at", now)
        updated = ticket.get("updated_at", created)
        
        response_time = (updated - created).total_seconds() / 60  # minutes
        resolution_time = (updated - created).total_seconds() / 3600  # hours
        
        total_response_time += response_time
        total_resolution_time += resolution_time
    
    sla_met_percentage = ((total_tickets - breach_count) / total_tickets * 100) if total_tickets > 0 else 100
    avg_response_time = int(total_response_time / total_tickets) if total_tickets > 0 else 0
    avg_resolution_time = round(total_resolution_time / total_tickets, 2) if total_tickets > 0 else 0
    
    # Metrics by tier
    metrics_by_tier = {}
    for tier_name in ["premium", "professional", "standard", "community"]:
        tier_tickets = [t for t in period_tickets if t.get("support_tier") == tier_name]
        tier_count = len(tier_tickets)
        tier_breaches = sum(1 for t in tier_tickets if now > t.get("sla_resolution_due", now))
        
        tier_sla_met = ((tier_count - tier_breaches) / tier_count * 100) if tier_count > 0 else 100
        
        metrics_by_tier[tier_name] = {
            "ticket_count": tier_count,
            "sla_met_percentage": round(tier_sla_met, 2),
            "avg_response_time_minutes": avg_response_time,
            "avg_resolution_time_hours": avg_resolution_time,
            "breach_count": tier_breaches
        }
    
    return {
        "period": period,
        "total_tickets": total_tickets,
        "sla_met_percentage": round(sla_met_percentage, 2),
        "avg_response_time_minutes": avg_response_time,
        "avg_resolution_time_hours": avg_resolution_time,
        "breach_count": breach_count,
        "metrics_by_tier": metrics_by_tier
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed agents first
    if not store[_AGENTS_COLLECTION]:
        agents_data = [
            {
                "name": "Sarah Chen",
                "email": "sarah.chen@company.com",
                "team": "Technical Support",
                "status": "active",
                "specialties": ["technical", "integration"],
                "max_concurrent_tickets": 8
            },
            {
                "name": "Marcus Rodriguez",
                "email": "marcus.rodriguez@company.com", 
                "team": "Billing Support",
                "status": "active",
                "specialties": ["billing", "account_mgmt"],
                "max_concurrent_tickets": 12
            },
            {
                "name": "Emily Watson",
                "email": "emily.watson@company.com",
                "team": "Technical Support", 
                "status": "on_call",
                "specialties": ["security", "technical"],
                "max_concurrent_tickets": 6
            },
            {
                "name": "David Kim",
                "email": "david.kim@company.com",
                "team": "Customer Success",
                "status": "active", 
                "specialties": ["feature_request", "product_question"],
                "max_concurrent_tickets": 10
            }
        ]
        
        for agent_data in agents_data:
            from src.schemas import CreateAgentRequest
            create_agent(store, CreateAgentRequest(**agent_data))
    
    # Seed tickets
    if not store[_TICKETS_COLLECTION]:
        # Get first agent for assignment
        agents = list(store[_AGENTS_COLLECTION].values())
        first_agent_id = agents[0]["id"] if agents else None
        
        tickets_data = [
            {
                "account_id": "ACC-12345", 
                "customer_segment": "enterprise",
                "support_tier": "premium",
                "category": "technical",
                "subcategory": "API Integration",
                "priority": "high_p2",
                "title": "API authentication failing after recent update",
                "description": "Our application started receiving 401 errors when authenticating with your API after the recent platform update. This is affecting our production environment and blocking customer transactions. We need urgent assistance to resolve this authentication issue.",
                "contact_name": "John Smith",
                "contact_email": "john.smith@enterprise.com",
                "contact_phone": "+1-555-0123",
                "preferred_contact_method": "email"
            },
            {
                "account_id": "ACC-67890",
                "customer_segment": "mid_market", 
                "support_tier": "professional",
                "category": "billing",
                "priority": "medium_p3",
                "title": "Invoice discrepancy for monthly subscription",
                "description": "We noticed our latest monthly invoice includes charges that don't match our agreed pricing plan. The invoice shows additional usage fees that we believe are incorrect based on our contract terms. Can someone review our billing and provide clarification?",
                "contact_name": "Lisa Johnson",
                "contact_email": "lisa.johnson@midmarket.com",
                "preferred_contact_method": "phone"
            },
            {
                "account_id": "ACC-11111",
                "customer_segment": "startup",
                "support_tier": "standard", 
                "category": "feature_request",
                "priority": "low_p4",
                "title": "Request for webhook retry mechanism",
                "description": "We would like to request a feature that automatically retries failed webhook deliveries. Currently, if our endpoint is temporarily unavailable, we miss important notifications. Having an automatic retry mechanism with exponential backoff would greatly improve reliability for our integration.",
                "contact_name": "Alex Thompson",
                "contact_email": "alex@startup.io",
                "preferred_contact_method": "portal"
            },
            {
                "account_id": "ACC-22222",
                "customer_segment": "enterprise",
                "support_tier": "premium",
                "category": "security",
                "priority": "critical_p1", 
                "title": "Suspicious activity detected on account",
                "description": "We have detected unusual API usage patterns on our account that may indicate unauthorized access. There have been API calls from IP addresses outside our known ranges, and some data exports we did not initiate. Please investigate this immediately and secure our account.",
                "contact_name": "Robert Wilson", 
                "contact_email": "security@enterprise2.com",
                "contact_phone": "+1-555-0456",
                "preferred_contact_method": "phone"
            },
            {
                "account_id": "ACC-33333",
                "customer_segment": "smb",
                "support_tier": "standard",
                "category": "product_question",
                "priority": "medium_p3",
                "title": "How to configure advanced filtering options",
                "description": "We are trying to implement advanced filtering in our dashboard but are having trouble understanding how to configure the filter parameters correctly. The documentation shows basic examples, but we need help with more complex nested filters and date range combinations.",
                "contact_name": "Maria Garcia",
                "contact_email": "maria@smallbiz.com", 
                "preferred_contact_method": "email"
            }
        ]
        
        for i, ticket_data in enumerate(tickets_data):
            from src.schemas import CreateTicketRequest
            ticket = create_ticket(store, CreateTicketRequest(**ticket_data))
            
            # Assign some tickets to agents
            if i < 3 and first_agent_id:
                ticket["assigned_to"] = first_agent_id
                ticket["status"] = "assigned" if i == 0 else "in_progress"
                ticket["updated_at"] = datetime.utcnow()