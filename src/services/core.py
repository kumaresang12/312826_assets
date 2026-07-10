import uuid
import hashlib
from datetime import datetime, timedelta
from typing import Any, Optional, Dict, List
from src.schemas import CreateTicketRequest, UpdateTicketRequest, CreateAgentRequest, UpdateAgentRequest, CreateCommentRequest
from src.database import get_store

# Collection keys
TICKETS_COLLECTION = "tickets"
AGENTS_COLLECTION = "agents"
COMMENTS_COLLECTION = "comments"
AUDIT_EVENTS_COLLECTION = "audit_events"

# SLA configurations (in hours)
SLA_CONFIG = {
    "P1": {"response": 0.5, "resolution": 4},  # 30min, 4hr
    "P2": {"response": 2, "resolution": 8},    # 2hr, 8hr
    "P3": {"response": 8, "resolution": 24},   # 8hr, 24hr
    "P4": {"response": 24, "resolution": 72}   # 24hr, 72hr
}

def _next_ticket_number(store: dict[str, Any]) -> str:
    """Generate next ticket number in TICK-NNNNNN format"""
    count = len(store[TICKETS_COLLECTION])
    return f"TICK-{count + 1:06d}"

def _calculate_priority(data: CreateTicketRequest) -> str:
    """Auto-calculate priority based on customer tier and keywords"""
    if data.priority:
        return data.priority
    
    content = f"{data.subject} {data.description}".lower()
    urgent_keywords = ["critical", "down", "urgent", "emergency", "broken", "failure"]
    important_keywords = ["important", "high", "issue", "problem", "error"]
    
    if data.customer_tier == "enterprise":
        if any(word in content for word in urgent_keywords):
            return "P1"
        elif any(word in content for word in important_keywords):
            return "P2"
        else:
            return "P3"
    elif data.customer_tier == "premium":
        if any(word in content for word in urgent_keywords):
            return "P2"
        elif any(word in content for word in important_keywords):
            return "P3"
        else:
            return "P4"
    else:  # basic or None
        if any(word in content for word in urgent_keywords):
            return "P3"
        else:
            return "P4"

def _calculate_sla_dates(priority: str, created_at: datetime) -> Dict[str, Optional[datetime]]:
    """Calculate SLA due dates based on priority and creation time"""
    config = SLA_CONFIG.get(priority, SLA_CONFIG["P4"])
    
    response_due = created_at + timedelta(hours=config["response"])
    resolution_due = created_at + timedelta(hours=config["resolution"])
    
    return {
        "response_due_at": response_due,
        "resolution_due_at": resolution_due
    }

def _calculate_sla_status(response_due: Optional[datetime], resolution_due: Optional[datetime]) -> str:
    """Calculate SLA status color based on due dates"""
    if not response_due and not resolution_due:
        return "GREEN"
    
    now = datetime.utcnow()
    next_due = min(filter(None, [response_due, resolution_due]))
    
    if now > next_due:
        return "BREACHED"
    
    time_remaining = (next_due - now).total_seconds() / 3600  # hours
    
    if time_remaining > 4:
        return "GREEN"
    elif time_remaining > 2:
        return "YELLOW"
    elif time_remaining > 1:
        return "ORANGE"
    else:
        return "RED"

def _get_time_remaining_minutes(response_due: Optional[datetime], resolution_due: Optional[datetime]) -> int:
    """Calculate minutes remaining until next SLA breach"""
    if not response_due and not resolution_due:
        return 0
    
    now = datetime.utcnow()
    next_due = min(filter(None, [response_due, resolution_due]))
    
    if now > next_due:
        return 0
    
    return int((next_due - now).total_seconds() / 60)

def _create_audit_event(store: dict[str, Any], ticket_id: str, event_type: str, actor: str, details: dict) -> dict:
    """Create an audit event with hash chain"""
    events = list(store[AUDIT_EVENTS_COLLECTION].values())
    ticket_events = [e for e in events if e["ticket_id"] == ticket_id]
    
    # Get last hash for this ticket
    last_hash = ""
    if ticket_events:
        last_event = max(ticket_events, key=lambda x: x["timestamp"])
        last_hash = last_event["hash"]
    
    event_id = str(uuid.uuid4())
    timestamp = datetime.utcnow()
    
    # Create hash
    hash_input = f"{last_hash}{event_id}{ticket_id}{event_type}{actor}{timestamp.isoformat()}"
    event_hash = hashlib.sha256(hash_input.encode()).hexdigest()
    
    event = {
        "id": event_id,
        "ticket_id": ticket_id,
        "event_type": event_type,
        "actor": actor,
        "details": details,
        "timestamp": timestamp,
        "hash": event_hash
    }
    
    store[AUDIT_EVENTS_COLLECTION][event_id] = event
    return event

def _get_agent_name(store: dict[str, Any], agent_id: Optional[str]) -> Optional[str]:
    """Get agent name by ID"""
    if not agent_id:
        return None
    agent = store[AGENTS_COLLECTION].get(agent_id)
    return agent["name"] if agent else None

def _calculate_agent_workload(store: dict[str, Any], agent_id: str) -> int:
    """Calculate current workload for an agent"""
    tickets = list(store[TICKETS_COLLECTION].values())
    return sum(1 for t in tickets if t.get("assigned_to") == agent_id and t.get("status") in ["open", "in_progress", "pending"])

# Ticket CRUD operations
def create_ticket(store: dict[str, Any], data: CreateTicketRequest) -> dict:
    """Create a new support ticket"""
    ticket_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    priority = _calculate_priority(data)
    sla_dates = _calculate_sla_dates(priority, now)
    
    ticket = {
        "id": ticket_id,
        "ticket_number": _next_ticket_number(store),
        "subject": data.subject,
        "description": data.description,
        "status": "open",
        "priority": priority,
        "channel": data.channel,
        "customer_email": data.customer_email,
        "customer_name": data.customer_name,
        "customer_tier": data.customer_tier,
        "assigned_to": None,
        "assigned_agent_name": None,
        "team": None,
        "tags": data.tags or [],
        "sla_status": _calculate_sla_status(sla_dates["response_due_at"], sla_dates["resolution_due_at"]),
        "response_due_at": sla_dates["response_due_at"],
        "resolution_due_at": sla_dates["resolution_due_at"],
        "created_at": now,
        "updated_at": now
    }
    
    store[TICKETS_COLLECTION][ticket_id] = ticket
    
    # Create audit event
    _create_audit_event(store, ticket_id, "created", "system", {
        "subject": data.subject,
        "priority": priority,
        "customer": data.customer_name
    })
    
    return ticket

def get_tickets(store: dict[str, Any], status: Optional[str] = None, priority: Optional[str] = None,
                assigned_to: Optional[str] = None, channel: Optional[str] = None, search: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated list of tickets"""
    tickets = list(store[TICKETS_COLLECTION].values())
    
    # Apply filters
    if status:
        tickets = [t for t in tickets if t.get("status") == status]
    if priority:
        tickets = [t for t in tickets if t.get("priority") == priority]
    if assigned_to:
        tickets = [t for t in tickets if t.get("assigned_to") == assigned_to]
    if channel:
        tickets = [t for t in tickets if t.get("channel") == channel]
    
    # Search in subject, description, and customer name
    if search:
        search_lower = search.lower()
        tickets = [t for t in tickets if 
                  search_lower in t.get("subject", "").lower() or
                  search_lower in t.get("description", "").lower() or
                  search_lower in t.get("customer_name", "").lower()]
    
    # Update SLA status and agent names for all tickets
    for ticket in tickets:
        ticket["sla_status"] = _calculate_sla_status(
            ticket.get("response_due_at"), 
            ticket.get("resolution_due_at")
        )
        ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
    
    # Sort by created_at desc
    tickets.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Pagination
    total = len(tickets)
    start = (page - 1) * page_size
    paginated = tickets[start:start + page_size]
    
    return {
        "tickets": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    """Get ticket by ID with comments and audit events"""
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Update computed fields
    ticket["sla_status"] = _calculate_sla_status(
        ticket.get("response_due_at"), 
        ticket.get("resolution_due_at")
    )
    ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
    
    # Get comments
    all_comments = list(store[COMMENTS_COLLECTION].values())
    comments = [c for c in all_comments if c["ticket_id"] == ticket_id]
    comments.sort(key=lambda x: x["created_at"])
    
    # Get audit events
    all_events = list(store[AUDIT_EVENTS_COLLECTION].values())
    audit_events = [e for e in all_events if e["ticket_id"] == ticket_id]
    audit_events.sort(key=lambda x: x["timestamp"])
    
    ticket["comments"] = comments
    ticket["audit_events"] = audit_events
    
    return ticket

def update_ticket(store: dict[str, Any], ticket_id: str, data: UpdateTicketRequest) -> Optional[dict]:
    """Update an existing ticket"""
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    old_values = ticket.copy()
    changes = {}
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ticket and ticket[field] != value:
            changes[field] = {"old": ticket[field], "new": value}
            ticket[field] = value
    
    if changes:
        ticket["updated_at"] = datetime.utcnow()
        
        # Recalculate SLA if priority changed
        if "priority" in changes:
            sla_dates = _calculate_sla_dates(ticket["priority"], ticket["created_at"])
            ticket["response_due_at"] = sla_dates["response_due_at"]
            ticket["resolution_due_at"] = sla_dates["resolution_due_at"]
        
        # Create audit events for each changed field
        for field, change in changes.items():
            event_type = "status_changed" if field == "status" else "priority_changed" if field == "priority" else "assigned" if field == "assigned_to" else "updated"
            _create_audit_event(store, ticket_id, event_type, "agent", {
                "field": field,
                "old_value": change["old"],
                "new_value": change["new"]
            })
    
    # Update computed fields
    ticket["sla_status"] = _calculate_sla_status(
        ticket.get("response_due_at"), 
        ticket.get("resolution_due_at")
    )
    ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
    
    return ticket

def assign_ticket(store: dict[str, Any], ticket_id: str, agent_id: str) -> Optional[dict]:
    """Assign ticket to an agent"""
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    if agent["status"] != "active":
        return None
    
    old_assigned = ticket.get("assigned_to")
    ticket["assigned_to"] = agent_id
    ticket["assigned_agent_name"] = agent["name"]
    ticket["team"] = agent["team"]
    ticket["updated_at"] = datetime.utcnow()
    
    if ticket["status"] == "open":
        ticket["status"] = "in_progress"
    
    # Create audit event
    _create_audit_event(store, ticket_id, "assigned", agent["name"], {
        "agent_id": agent_id,
        "agent_name": agent["name"],
        "old_assigned": old_assigned
    })
    
    # Update computed fields
    ticket["sla_status"] = _calculate_sla_status(
        ticket.get("response_due_at"), 
        ticket.get("resolution_due_at")
    )
    
    return ticket

def add_ticket_comment(store: dict[str, Any], ticket_id: str, data: CreateCommentRequest) -> Optional[dict]:
    """Add a comment to a ticket"""
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    comment = {
        "id": comment_id,
        "ticket_id": ticket_id,
        "author_name": data.author_name,
        "author_type": data.author_type,
        "content": data.content,
        "is_internal": data.is_internal,
        "created_at": now
    }
    
    store[COMMENTS_COLLECTION][comment_id] = comment
    
    # Create audit event
    _create_audit_event(store, ticket_id, "commented", data.author_name, {
        "author_type": data.author_type,
        "is_internal": data.is_internal,
        "content_length": len(data.content)
    })
    
    return comment

# Agent CRUD operations
def create_agent(store: dict[str, Any], data: CreateAgentRequest) -> dict:
    """Create a new agent"""
    agent_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    agent = {
        "id": agent_id,
        "name": data.name,
        "email": data.email,
        "status": "active",
        "team": data.team,
        "skills": data.skills,
        "capacity_score": data.capacity_score,
        "current_workload": 0,
        "timezone": data.timezone,
        "created_at": now,
        "updated_at": now
    }
    
    store[AGENTS_COLLECTION][agent_id] = agent
    return agent

def get_agents(store: dict[str, Any], status: Optional[str] = None, team: Optional[str] = None,
               skill: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated list of agents"""
    agents = list(store[AGENTS_COLLECTION].values())
    
    # Apply filters
    if status:
        agents = [a for a in agents if a.get("status") == status]
    if team:
        agents = [a for a in agents if a.get("team") == team]
    if skill:
        agents = [a for a in agents if skill in a.get("skills", [])]
    
    # Calculate current workload for each agent
    for agent in agents:
        agent["current_workload"] = _calculate_agent_workload(store, agent["id"])
    
    # Sort by name
    agents.sort(key=lambda x: x.get("name", ""))
    
    # Pagination
    total = len(agents)
    start = (page - 1) * page_size
    paginated = agents[start:start + page_size]
    
    return {
        "agents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get agent by ID"""
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    agent["current_workload"] = _calculate_agent_workload(store, agent_id)
    return agent

def update_agent(store: dict[str, Any], agent_id: str, data: UpdateAgentRequest) -> Optional[dict]:
    """Update an existing agent"""
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    agent["current_workload"] = _calculate_agent_workload(store, agent_id)
    
    return agent

# Dashboard and SLA functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics"""
    tickets = list(store[TICKETS_COLLECTION].values())
    agents = list(store[AGENTS_COLLECTION].values())
    
    total_tickets = len(tickets)
    open_tickets = sum(1 for t in tickets if t.get("status") in ["open", "in_progress", "pending"])
    
    # Calculate overdue tickets
    now = datetime.utcnow()
    overdue_tickets = 0
    for ticket in tickets:
        if ticket.get("status") not in ["resolved", "closed"]:
            response_due = ticket.get("response_due_at")
            resolution_due = ticket.get("resolution_due_at")
            if response_due and now > response_due:
                overdue_tickets += 1
            elif resolution_due and now > resolution_due:
                overdue_tickets += 1
    
    # Calculate average response time (mock calculation)
    avg_response_time = 2.5  # hours
    
    # Calculate SLA compliance
    resolved_tickets = [t for t in tickets if t.get("status") == "resolved"]
    sla_compliant = sum(1 for t in resolved_tickets 
                       if t.get("sla_status") not in ["BREACHED"])
    sla_compliance = (sla_compliant / len(resolved_tickets) * 100) if resolved_tickets else 100.0
    
    # Tickets by priority
    tickets_by_priority = {}
    for priority in ["P1", "P2", "P3", "P4"]:
        tickets_by_priority[priority] = sum(1 for t in tickets if t.get("priority") == priority)
    
    # Tickets by status
    tickets_by_status = {}
    for status in ["open", "in_progress", "pending", "resolved", "closed"]:
        tickets_by_status[status] = sum(1 for t in tickets if t.get("status") == status)
    
    # Agent performance (top 5)
    agent_performance = []
    for agent in agents[:5]:
        resolved_count = sum(1 for t in resolved_tickets if t.get("assigned_to") == agent["id"])
        agent_performance.append({
            "agent_name": agent["name"],
            "tickets_resolved": resolved_count,
            "avg_resolution_time": 4.2  # mock value
        })
    
    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "overdue_tickets": overdue_tickets,
        "avg_response_time": avg_response_time,
        "sla_compliance": sla_compliance,
        "tickets_by_priority": tickets_by_priority,
        "tickets_by_status": tickets_by_status,
        "agent_performance": agent_performance
    }

def get_sla_status(store: dict[str, Any]) -> List[dict]:
    """Get SLA status for all active tickets"""
    tickets = list(store[TICKETS_COLLECTION].values())
    active_tickets = [t for t in tickets if t.get("status") not in ["resolved", "closed"]]
    
    sla_statuses = []
    for ticket in active_tickets:
        sla_status = _calculate_sla_status(
            ticket.get("response_due_at"),
            ticket.get("resolution_due_at")
        )
        time_remaining = _get_time_remaining_minutes(
            ticket.get("response_due_at"),
            ticket.get("resolution_due_at")
        )
        
        sla_statuses.append({
            "ticket_id": ticket["id"],
            "ticket_number": ticket["ticket_number"],
            "priority": ticket["priority"],
            "status": ticket["status"],
            "response_due_at": ticket.get("response_due_at"),
            "resolution_due_at": ticket.get("resolution_due_at"),
            "sla_status": sla_status,
            "time_remaining": time_remaining
        })
    
    return sorted(sla_statuses, key=lambda x: x["time_remaining"])

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed agents first
    if not store[AGENTS_COLLECTION]:
        agents_data = [
            {
                "name": "Sarah Johnson",
                "email": "sarah.johnson@company.com",
                "team": "Level 1 Support",
                "skills": ["Technical Issues", "Account Management", "Billing"],
                "capacity_score": 85,
                "timezone": "America/New_York"
            },
            {
                "name": "Michael Chen",
                "email": "michael.chen@company.com",
                "team": "Level 2 Support",
                "skills": ["API Issues", "Integration", "Technical Issues"],
                "capacity_score": 90,
                "timezone": "America/Los_Angeles"
            },
            {
                "name": "Emma Rodriguez",
                "email": "emma.rodriguez@company.com",
                "team": "Level 1 Support",
                "skills": ["General Support", "Account Management"],
                "capacity_score": 80,
                "timezone": "America/Chicago"
            },
            {
                "name": "David Kim",
                "email": "david.kim@company.com",
                "team": "Level 3 Support",
                "skills": ["Infrastructure", "API Issues", "Technical Issues"],
                "capacity_score": 95,
                "timezone": "UTC"
            }
        ]
        
        for agent_data in agents_data:
            from src.schemas import CreateAgentRequest
            create_agent(store, CreateAgentRequest(**agent_data))
    
    # Seed tickets
    if not store[TICKETS_COLLECTION]:
        # Get first agent for assignments
        agents = list(store[AGENTS_COLLECTION].values())
        first_agent = agents[0] if agents else None
        
        tickets_data = [
            {
                "subject": "Cannot login to account",
                "description": "User reports being unable to login after password reset. Error message: 'Invalid credentials'",
                "channel": "email",
                "customer_email": "john.doe@customer.com",
                "customer_name": "John Doe",
                "customer_tier": "premium",
                "tags": ["login", "authentication"]
            },
            {
                "subject": "API integration failing",
                "description": "API calls returning 500 errors since yesterday. Affecting production environment.",
                "channel": "slack",
                "customer_email": "tech@bigcorp.com",
                "customer_name": "Big Corp Technical Team",
                "customer_tier": "enterprise",
                "priority": "P1",
                "tags": ["api", "integration", "critical"]
            },
            {
                "subject": "Billing question about invoice",
                "description": "Customer wants clarification on recent invoice charges for additional users.",
                "channel": "web",
                "customer_email": "billing@smallco.com",
                "customer_name": "Small Co Billing",
                "customer_tier": "basic",
                "tags": ["billing", "invoice"]
            },
            {
                "subject": "Feature request: Dark mode",
                "description": "Customer requesting dark mode theme for better user experience during night hours.",
                "channel": "email",
                "customer_email": "user@startup.com",
                "customer_name": "Startup User",
                "customer_tier": "premium",
                "tags": ["feature-request", "ui"]
            }
        ]
        
        created_tickets = []
        for ticket_data in tickets_data:
            from src.schemas import CreateTicketRequest
            ticket = create_ticket(store, CreateTicketRequest(**ticket_data))
            created_tickets.append(ticket)
        
        # Assign some tickets
        if first_agent and created_tickets:
            assign_ticket(store, created_tickets[0]["id"], first_agent["id"])
            
            # Add some comments
            from src.schemas import CreateCommentRequest
            add_ticket_comment(store, created_tickets[0]["id"], CreateCommentRequest(
                content="I've started investigating this login issue. Checking the authentication logs now.",
                author_name=first_agent["name"],
                author_type="agent"
            ))
            
            add_ticket_comment(store, created_tickets[1]["id"], CreateCommentRequest(
                content="We're experiencing the same issues on our end. This is affecting our production deployment.",
                author_name="Big Corp Technical Team",
                author_type="customer"
            ))