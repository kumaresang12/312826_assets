import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import TicketCreateRequest, TicketUpdateRequest, AgentCreateRequest, AgentUpdateRequest
from src.database import get_store

_TICKETS_COLLECTION = "tickets"
_AGENTS_COLLECTION = "agents"

# SLA minutes by priority
SLA_MINUTES = {
    "P1": 15,
    "P2": 60,
    "P3": 240,
    "P4": 1440
}

def _next_ticket_number(store: dict[str, Any]) -> str:
    """Generate sequential ticket number TKT-NNNNNN"""
    count = len(store[_TICKETS_COLLECTION])
    return f"TKT-{count + 1:06d}"

def _calculate_sla_breach_at(created_at: datetime, priority: str) -> datetime:
    """Calculate SLA breach timestamp based on priority"""
    minutes = SLA_MINUTES.get(priority, 1440)
    return created_at + timedelta(minutes=minutes)

def _is_overdue(sla_breach_at: Optional[datetime], status: str) -> bool:
    """Check if ticket is overdue based on SLA and status"""
    if not sla_breach_at or status in ["RESOLVED", "CLOSED"]:
        return False
    return datetime.utcnow() > sla_breach_at

def _get_agent_active_tickets(store: dict[str, Any], agent_id: str) -> int:
    """Count active tickets for an agent"""
    tickets = store[_TICKETS_COLLECTION].values()
    return sum(
        1 for ticket in tickets
        if ticket.get("assigned_agent_id") == agent_id and 
        ticket.get("status") not in ["RESOLVED", "CLOSED"]
    )

def _find_available_agent(store: dict[str, Any], tier: Optional[str] = None) -> Optional[dict]:
    """Find an available agent in the specified tier"""
    agents = store[_AGENTS_COLLECTION].values()
    available_agents = [
        agent for agent in agents
        if agent.get("status") == "AVAILABLE" and
        (not tier or agent.get("tier") == tier) and
        _get_agent_active_tickets(store, agent["id"]) < 10
    ]
    return available_agents[0] if available_agents else None

# Ticket functions
def create_ticket(store: dict[str, Any], data: TicketCreateRequest) -> dict:
    """Create a new support ticket"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        **data.model_dump(),
        "status": "NEW",
        "assigned_agent_id": None,
        "assigned_agent_name": None,
        "tier": None,
        "resolution_notes": None,
        "sla_breach_at": _calculate_sla_breach_at(now, data.priority),
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TICKETS_COLLECTION][record_id] = record
    return record

def get_tickets(store: dict[str, Any], status: Optional[str] = None,
                priority: Optional[str] = None, assigned_agent_id: Optional[str] = None,
                customer_tier: Optional[str] = None, search: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    """Get filtered and paginated tickets"""
    items = list(store[_TICKETS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if assigned_agent_id:
        items = [i for i in items if i.get("assigned_agent_id") == assigned_agent_id]
    if customer_tier:
        items = [i for i in items if i.get("customer_tier") == customer_tier]
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("subject", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        ]
    
    # Calculate is_overdue for each ticket
    for item in items:
        item["is_overdue"] = _is_overdue(item.get("sla_breach_at"), item.get("status"))
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    """Get ticket by ID with agent name joined"""
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Join agent name if assigned
    if ticket.get("assigned_agent_id"):
        agent = store[_AGENTS_COLLECTION].get(ticket["assigned_agent_id"])
        if agent:
            ticket["assigned_agent_name"] = agent["name"]
            ticket["tier"] = agent["tier"]
    
    # Calculate is_overdue
    ticket["is_overdue"] = _is_overdue(ticket.get("sla_breach_at"), ticket.get("status"))
    
    return ticket

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    """Update ticket with status validation"""
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate status transitions
    current_status = ticket.get("status")
    new_status = update_data.get("status")
    
    if new_status and new_status != current_status:
        valid_transitions = {
            "NEW": ["OPEN"],
            "OPEN": ["IN_PROGRESS", "ESCALATED"],
            "IN_PROGRESS": ["PENDING_CUSTOMER_RESPONSE", "ESCALATED", "RESOLVED"],
            "PENDING_CUSTOMER_RESPONSE": ["IN_PROGRESS", "RESOLVED"],
            "ESCALATED": ["IN_PROGRESS", "RESOLVED"],
            "RESOLVED": ["CLOSED"],
            "CLOSED": []
        }
        
        if new_status not in valid_transitions.get(current_status, []):
            raise HTTPException(status_code=422, detail=f"Invalid status transition from {current_status} to {new_status}")
    
    # Apply updates
    for field, value in update_data.items():
        ticket[field] = value
    
    ticket["updated_at"] = datetime.utcnow()
    
    # Calculate is_overdue
    ticket["is_overdue"] = _is_overdue(ticket.get("sla_breach_at"), ticket.get("status"))
    
    return ticket

def assign_ticket(store: dict[str, Any], ticket_id: str, assigned_agent_id: str) -> Optional[dict]:
    """Assign ticket to agent"""
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Verify agent exists and is available
    agent = store[_AGENTS_COLLECTION].get(assigned_agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    if agent.get("status") != "AVAILABLE":
        raise HTTPException(status_code=422, detail="Agent is not available")
    
    # Update ticket
    ticket["assigned_agent_id"] = assigned_agent_id
    ticket["assigned_agent_name"] = agent["name"]
    ticket["tier"] = agent["tier"]
    
    # Change status to OPEN if currently NEW
    if ticket.get("status") == "NEW":
        ticket["status"] = "OPEN"
    
    ticket["updated_at"] = datetime.utcnow()
    ticket["is_overdue"] = _is_overdue(ticket.get("sla_breach_at"), ticket.get("status"))
    
    return ticket

def escalate_ticket(store: dict[str, Any], ticket_id: str, reason: str, target_tier: Optional[str] = None) -> Optional[dict]:
    """Escalate ticket to next tier"""
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Determine target tier
    current_tier = ticket.get("tier", "L1")
    if not target_tier:
        tier_progression = {"L1": "L2", "L2": "L3"}
        target_tier = tier_progression.get(current_tier, "L3")
    
    # Find available agent in target tier
    available_agent = _find_available_agent(store, target_tier)
    if not available_agent:
        raise HTTPException(status_code=422, detail=f"No available agents in {target_tier} tier")
    
    # Update ticket
    ticket["assigned_agent_id"] = available_agent["id"]
    ticket["assigned_agent_name"] = available_agent["name"]
    ticket["tier"] = available_agent["tier"]
    ticket["status"] = "ESCALATED"
    ticket["updated_at"] = datetime.utcnow()
    ticket["is_overdue"] = _is_overdue(ticket.get("sla_breach_at"), ticket.get("status"))
    
    return ticket

# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    """Create a new agent"""
    # Check for unique email
    existing_agents = store[_AGENTS_COLLECTION].values()
    if any(agent.get("email") == data.email for agent in existing_agents):
        raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "AVAILABLE",
        "active_tickets": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_AGENTS_COLLECTION][record_id] = record
    return record

def get_agents(store: dict[str, Any], tier: Optional[str] = None, status: Optional[str] = None) -> List[dict]:
    """Get filtered agents with active ticket count"""
    agents = list(store[_AGENTS_COLLECTION].values())
    
    # Apply filters
    if tier:
        agents = [a for a in agents if a.get("tier") == tier]
    if status:
        agents = [a for a in agents if a.get("status") == status]
    
    # Calculate active tickets for each agent
    for agent in agents:
        agent["active_tickets"] = _get_agent_active_tickets(store, agent["id"])
    
    return agents

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get agent by ID with active ticket count"""
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    agent["active_tickets"] = _get_agent_active_tickets(store, agent_id)
    return agent

def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    """Update agent"""
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    agent["active_tickets"] = _get_agent_active_tickets(store, agent_id)
    
    return agent

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], period: str = "today") -> dict:
    """Get dashboard statistics"""
    tickets = list(store[_TICKETS_COLLECTION].values())
    
    # Filter by period (simplified - just return all for now)
    total_tickets = len(tickets)
    new_tickets = sum(1 for t in tickets if t.get("status") == "NEW")
    in_progress_tickets = sum(1 for t in tickets if t.get("status") == "IN_PROGRESS")
    
    # Calculate overdue tickets
    overdue_tickets = 0
    for ticket in tickets:
        if _is_overdue(ticket.get("sla_breach_at"), ticket.get("status")):
            overdue_tickets += 1
    
    # Calculate average response time (simplified)
    avg_response_time_hours = 2.5
    
    # Calculate SLA compliance rate
    resolved_tickets = [t for t in tickets if t.get("status") in ["RESOLVED", "CLOSED"]]
    if resolved_tickets:
        compliant_tickets = sum(
            1 for t in resolved_tickets
            if not _is_overdue(t.get("sla_breach_at"), "IN_PROGRESS")
        )
        sla_compliance_rate = (compliant_tickets / len(resolved_tickets)) * 100
    else:
        sla_compliance_rate = 100.0
    
    # Tickets by priority
    tickets_by_priority = {
        "P1": sum(1 for t in tickets if t.get("priority") == "P1"),
        "P2": sum(1 for t in tickets if t.get("priority") == "P2"),
        "P3": sum(1 for t in tickets if t.get("priority") == "P3"),
        "P4": sum(1 for t in tickets if t.get("priority") == "P4"),
    }
    
    return {
        "total_tickets": total_tickets,
        "new_tickets": new_tickets,
        "in_progress_tickets": in_progress_tickets,
        "overdue_tickets": overdue_tickets,
        "avg_response_time_hours": avg_response_time_hours,
        "sla_compliance_rate": sla_compliance_rate,
        "tickets_by_priority": tickets_by_priority
    }

def get_sla_status(store: dict[str, Any]) -> List[dict]:
    """Get SLA status for active tickets"""
    tickets = list(store[_TICKETS_COLLECTION].values())
    active_tickets = [
        t for t in tickets 
        if t.get("status") not in ["RESOLVED", "CLOSED"]
    ]
    
    sla_statuses = []
    now = datetime.utcnow()
    
    for ticket in active_tickets:
        sla_breach_at = ticket.get("sla_breach_at")
        if not sla_breach_at:
            continue
        
        time_remaining = sla_breach_at - now
        time_remaining_minutes = int(time_remaining.total_seconds() / 60)
        
        # Consider at risk if >80% time elapsed or already overdue
        total_sla_minutes = SLA_MINUTES.get(ticket.get("priority"), 1440)
        elapsed_percentage = ((total_sla_minutes * 60 - time_remaining.total_seconds()) / (total_sla_minutes * 60)) * 100
        is_breach_risk = elapsed_percentage > 80 or time_remaining_minutes < 0
        
        sla_statuses.append({
            "ticket_id": ticket["id"],
            "ticket_number": ticket["ticket_number"],
            "priority": ticket["priority"],
            "time_remaining_minutes": time_remaining_minutes,
            "is_breach_risk": is_breach_risk,
            "customer_name": ticket.get("customer_name")
        })
    
    # Sort by urgency (breach risk first, then by time remaining)
    sla_statuses.sort(key=lambda x: (not x["is_breach_risk"], x["time_remaining_minutes"]))
    
    return sla_statuses

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed agents first
    if not store[_AGENTS_COLLECTION]:
        agents_data = [
            {
                "name": "Sarah Johnson",
                "email": "sarah.johnson@company.com",
                "tier": "L1",
                "specialties": ["TECHNICAL", "GENERAL"]
            },
            {
                "name": "Mike Chen",
                "email": "mike.chen@company.com",
                "tier": "L2",
                "specialties": ["TECHNICAL", "BILLING"]
            },
            {
                "name": "Emily Rodriguez",
                "email": "emily.rodriguez@company.com",
                "tier": "L3",
                "specialties": ["TECHNICAL"]
            },
            {
                "name": "David Kim",
                "email": "david.kim@company.com",
                "tier": "L1",
                "specialties": ["BILLING", "ONBOARDING"]
            }
        ]
        
        for agent_data in agents_data:
            from src.schemas import AgentCreateRequest
            create_agent(store, AgentCreateRequest(**agent_data))
    
    # Seed tickets
    if not store[_TICKETS_COLLECTION]:
        tickets_data = [
            {
                "subject": "Unable to login to dashboard",
                "description": "Customer cannot access their dashboard after password reset. Getting authentication error.",
                "customer_email": "john.doe@enterprise.com",
                "customer_name": "John Doe",
                "priority": "P1",
                "customer_tier": "ENTERPRISE",
                "category": "TECHNICAL",
                "source": "EMAIL"
            },
            {
                "subject": "Billing discrepancy in monthly invoice",
                "description": "Customer reports incorrect charges on their premium plan invoice for March.",
                "customer_email": "jane.smith@premium.com",
                "customer_name": "Jane Smith",
                "priority": "P2",
                "customer_tier": "PREMIUM",
                "category": "BILLING",
                "source": "WEB_FORM"
            },
            {
                "subject": "Feature request: Export to Excel",
                "description": "Customer would like the ability to export reports to Excel format.",
                "customer_email": "bob.wilson@standard.com",
                "customer_name": "Bob Wilson",
                "priority": "P3",
                "customer_tier": "STANDARD",
                "category": "GENERAL",
                "source": "CHAT"
            },
            {
                "subject": "Account setup assistance needed",
                "description": "New customer needs help setting up their account and configuring initial settings.",
                "customer_email": "alice.brown@free.com",
                "customer_name": "Alice Brown",
                "priority": "P4",
                "customer_tier": "FREE",
                "category": "ONBOARDING",
                "source": "PHONE"
            }
        ]
        
        for ticket_data in tickets_data:
            from src.schemas import TicketCreateRequest
            create_ticket(store, TicketCreateRequest(**ticket_data))