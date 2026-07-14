import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.database import get_store
from src.schemas import (
    CreateTicketRequest, UpdateTicketRequest,
    CreateCustomerRequest, UpdateCustomerRequest, 
    CreateAgentRequest, UpdateAgentRequest
)

TICKETS_COLLECTION = "tickets"
CUSTOMERS_COLLECTION = "customers"
AGENTS_COLLECTION = "agents"

def _next_ticket_number(store: dict[str, Any]) -> str:
    """Generate next ticket number in format TKT-YYYY-XXXXXX"""
    count = len(store[TICKETS_COLLECTION])
    year = datetime.utcnow().year
    return f"TKT-{year}-{count + 1:06d}"

def _calculate_priority(severity: str, impact: str, account_tier: str) -> str:
    """Calculate priority from severity, impact, and account tier"""
    # Base priority matrix
    priority_matrix = {
        ('critical', 'critical'): 'P1',
        ('critical', 'high'): 'P1', 
        ('critical', 'medium'): 'P1',
        ('critical', 'low'): 'P2',
        ('high', 'critical'): 'P1',
        ('high', 'high'): 'P2',
        ('high', 'medium'): 'P2',
        ('high', 'low'): 'P3',
        ('medium', 'critical'): 'P1',
        ('medium', 'high'): 'P2',
        ('medium', 'medium'): 'P3',
        ('medium', 'low'): 'P3',
        ('low', 'critical'): 'P2',
        ('low', 'high'): 'P3',
        ('low', 'medium'): 'P3',
        ('low', 'low'): 'P4'
    }
    
    base_priority = priority_matrix.get((severity, impact), 'P4')
    
    # Tier boost for platinum/gold
    if account_tier in ['platinum', 'gold']:
        if base_priority == 'P2':
            return 'P1'
        elif base_priority == 'P3':
            return 'P2' 
        elif base_priority == 'P4':
            return 'P3'
    
    return base_priority

def _calculate_sla_breach_at(priority: str, account_tier: str, created_at: datetime) -> datetime:
    """Calculate SLA breach timestamp based on priority and tier"""
    sla_hours = {
        'P1': {'platinum': 1, 'gold': 2, 'silver': 4, 'bronze': 4},
        'P2': {'platinum': 4, 'gold': 8, 'silver': 12, 'bronze': 24},
        'P3': {'platinum': 24, 'gold': 48, 'silver': 72, 'bronze': 120},
        'P4': {'platinum': 120, 'gold': 120, 'silver': 120, 'bronze': 120}
    }
    
    hours = sla_hours[priority][account_tier]
    return created_at + timedelta(hours=hours)

def _calculate_sla_status(sla_breach_at: Optional[datetime]) -> str:
    """Calculate current SLA status"""
    if not sla_breach_at:
        return 'on_track'
    
    now = datetime.utcnow()
    if now > sla_breach_at:
        return 'breached'
    elif (sla_breach_at - now).total_seconds() < 4 * 3600:  # less than 4 hours
        return 'at_risk'
    else:
        return 'on_track'

def _enrich_ticket(store: dict[str, Any], ticket: dict) -> dict:
    """Add computed fields and related entity data to ticket"""
    # Get customer info
    customer = store[CUSTOMERS_COLLECTION].get(ticket['customer_id'])
    ticket['customer_name'] = customer['name'] if customer else 'Unknown'
    ticket['customer_tier'] = customer['account_tier'] if customer else 'bronze'
    
    # Get agent info
    if ticket.get('assigned_to'):
        agent = store[AGENTS_COLLECTION].get(ticket['assigned_to'])
        ticket['assigned_agent_name'] = agent['name'] if agent else 'Unknown'
    else:
        ticket['assigned_agent_name'] = None
    
    # Calculate SLA status
    ticket['sla_status'] = _calculate_sla_status(ticket.get('sla_breach_at'))
    
    return ticket

def _enrich_customer(store: dict[str, Any], customer: dict) -> dict:
    """Add computed fields to customer"""
    customer_id = customer['id']
    tickets = [t for t in store[TICKETS_COLLECTION].values() if t['customer_id'] == customer_id]
    
    customer['total_tickets'] = len(tickets)
    customer['open_tickets'] = len([t for t in tickets if t['status'] != 'closed'])
    
    return customer

def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    """Add computed fields to agent"""
    agent_id = agent['id']
    tickets = [t for t in store[TICKETS_COLLECTION].values() if t.get('assigned_to') == agent_id]
    
    agent['active_tickets'] = len([t for t in tickets if t['status'] in ['assigned', 'in_progress']])
    agent['total_resolved'] = len([t for t in tickets if t['status'] in ['resolved', 'closed']])
    
    # Calculate average resolution time (simplified)
    resolved_tickets = [t for t in tickets if t['status'] in ['resolved', 'closed']]
    if resolved_tickets:
        total_hours = sum([24 for _ in resolved_tickets])  # Simplified: assume 24h avg
        agent['avg_resolution_time'] = total_hours / len(resolved_tickets)
    else:
        agent['avg_resolution_time'] = None
    
    return agent

# Ticket functions
def create_ticket(store: dict[str, Any], data: CreateTicketRequest) -> dict:
    # Validate customer exists
    customer = store[CUSTOMERS_COLLECTION].get(data.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate priority and SLA
    priority = _calculate_priority(data.severity, data.impact, customer['account_tier'])
    sla_breach_at = _calculate_sla_breach_at(priority, customer['account_tier'], now)
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "customer_id": data.customer_id,
        "title": data.title,
        "description": data.description,
        "status": "new",
        "priority": priority,
        "severity": data.severity,
        "impact": data.impact,
        "channel": data.channel,
        "assigned_to": None,
        "resolution": None,
        "sla_breach_at": sla_breach_at,
        "attachments": data.attachments,
        "created_at": now,
        "updated_at": now,
    }
    
    store[TICKETS_COLLECTION][record_id] = record
    return _enrich_ticket(store, record.copy())

def get_tickets(store: dict[str, Any], search: str = None, status: str = None,
                priority: str = None, account_tier: str = None, assigned_to: str = None,
                sort_by: str = "created_at", order: str = "desc", 
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TICKETS_COLLECTION].values())
    
    # Enrich all tickets with customer/agent data
    items = [_enrich_ticket(store, item.copy()) for item in items]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get('title', '').lower() or 
                search_lower in i.get('description', '').lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get('status') == status]
    if priority:
        items = [i for i in items if i.get('priority') == priority]
    if account_tier:
        items = [i for i in items if i.get('customer_tier') == account_tier]
    if assigned_to:
        items = [i for i in items if i.get('assigned_to') == assigned_to]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "tickets": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    return _enrich_ticket(store, ticket.copy())

def update_ticket(store: dict[str, Any], ticket_id: str, data: UpdateTicketRequest) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Apply updates
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            ticket[field] = value
    
    ticket["updated_at"] = datetime.utcnow()
    
    return _enrich_ticket(store, ticket.copy())

def assign_ticket(store: dict[str, Any], ticket_id: str, assigned_to: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Validate agent exists and is active
    agent = store[AGENTS_COLLECTION].get(assigned_to)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get('status') != 'active':
        raise HTTPException(status_code=422, detail="Agent is not active")
    
    # Update ticket
    ticket['assigned_to'] = assigned_to
    if ticket['status'] == 'new':
        ticket['status'] = 'assigned'
    ticket['updated_at'] = datetime.utcnow()
    
    return _enrich_ticket(store, ticket.copy())

# Customer functions
def create_customer(store: dict[str, Any], data: CreateCustomerRequest) -> dict:
    # Check email uniqueness
    for customer in store[CUSTOMERS_COLLECTION].values():
        if customer['email'] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "company": data.company,
        "account_tier": data.account_tier,
        "created_at": now,
        "updated_at": now,
    }
    
    store[CUSTOMERS_COLLECTION][record_id] = record
    return _enrich_customer(store, record.copy())

def get_customers(store: dict[str, Any], search: str = None, account_tier: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS_COLLECTION].values())
    
    # Enrich with computed fields
    items = [_enrich_customer(store, item.copy()) for item in items]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get('name', '').lower() or 
                search_lower in i.get('email', '').lower() or
                search_lower in i.get('company', '').lower()]
    
    # Filters
    if account_tier:
        items = [i for i in items if i.get('account_tier') == account_tier]
    
    # Sort by name
    items.sort(key=lambda i: i.get('name', ''))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    return _enrich_customer(store, customer.copy())

def update_customer(store: dict[str, Any], customer_id: str, data: UpdateCustomerRequest) -> Optional[dict]:
    customer = store[CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    
    # Check email uniqueness if being updated
    if data.email:
        for cust_id, cust in store[CUSTOMERS_COLLECTION].items():
            if cust_id != customer_id and cust['email'] == data.email:
                raise HTTPException(status_code=400, detail="Email already exists")
    
    # Apply updates
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            customer[field] = value
    
    customer["updated_at"] = datetime.utcnow()
    
    return _enrich_customer(store, customer.copy())

# Agent functions
def create_agent(store: dict[str, Any], data: CreateAgentRequest) -> dict:
    # Check email uniqueness
    for agent in store[AGENTS_COLLECTION].values():
        if agent['email'] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "status": "active",
        "skills": data.skills,
        "created_at": now,
        "updated_at": now,
    }
    
    store[AGENTS_COLLECTION][record_id] = record
    return _enrich_agent(store, record.copy())

def get_agents(store: dict[str, Any], search: str = None, status: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AGENTS_COLLECTION].values())
    
    # Enrich with computed fields
    items = [_enrich_agent(store, item.copy()) for item in items]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get('name', '').lower() or 
                search_lower in i.get('email', '').lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get('status') == status]
    
    # Sort by name
    items.sort(key=lambda i: i.get('name', ''))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "agents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    return _enrich_agent(store, agent.copy())

def update_agent(store: dict[str, Any], agent_id: str, data: UpdateAgentRequest) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    # Check email uniqueness if being updated
    if data.email:
        for ag_id, ag in store[AGENTS_COLLECTION].items():
            if ag_id != agent_id and ag['email'] == data.email:
                raise HTTPException(status_code=400, detail="Email already exists")
    
    # Apply updates
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    
    return _enrich_agent(store, agent.copy())

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers
    if not store[CUSTOMERS_COLLECTION]:
        customers = [
            {"name": "Alice Johnson", "email": "alice@techcorp.com", "phone": "+1-555-0101", 
             "company": "TechCorp Inc", "account_tier": "platinum"},
            {"name": "Bob Smith", "email": "bob@startupco.com", "phone": "+1-555-0102", 
             "company": "StartupCo", "account_tier": "gold"},
            {"name": "Carol Davis", "email": "carol@smallbiz.com", "phone": "+1-555-0103", 
             "company": "SmallBiz LLC", "account_tier": "silver"},
            {"name": "David Wilson", "email": "david@freelance.com", "phone": "+1-555-0104", 
             "company": "Freelance Corp", "account_tier": "bronze"},
        ]
        
        for cust_data in customers:
            from src.schemas import CreateCustomerRequest
            customer_req = CreateCustomerRequest(**cust_data)
            create_customer(store, customer_req)
    
    # Seed agents
    if not store[AGENTS_COLLECTION]:
        agents = [
            {"name": "John Agent", "email": "john@support.com", "role": "agent", 
             "skills": ["technical", "billing"]},
            {"name": "Sarah Senior", "email": "sarah@support.com", "role": "senior_agent", 
             "skills": ["escalation", "technical", "customer_success"]},
            {"name": "Mike Manager", "email": "mike@support.com", "role": "manager", 
             "skills": ["leadership", "escalation"]},
        ]
        
        for agent_data in agents:
            from src.schemas import CreateAgentRequest
            agent_req = CreateAgentRequest(**agent_data)
            create_agent(store, agent_req)
    
    # Seed tickets
    if not store[TICKETS_COLLECTION]:
        customer_ids = list(store[CUSTOMERS_COLLECTION].keys())
        if customer_ids:
            tickets = [
                {"customer_id": customer_ids[0], "title": "Login Issues", 
                 "description": "Cannot access dashboard after password reset", 
                 "severity": "high", "impact": "medium", "channel": "email"},
                {"customer_id": customer_ids[1], "title": "Billing Question", 
                 "description": "Unclear charges on monthly invoice", 
                 "severity": "low", "impact": "low", "channel": "web"},
                {"customer_id": customer_ids[2], "title": "System Outage", 
                 "description": "Service completely down for our region", 
                 "severity": "critical", "impact": "critical", "channel": "phone"},
                {"customer_id": customer_ids[3], "title": "Feature Request", 
                 "description": "Need API integration with our CRM", 
                 "severity": "low", "impact": "medium", "channel": "chat"},
            ]
            
            for ticket_data in tickets:
                from src.schemas import CreateTicketRequest
                ticket_req = CreateTicketRequest(**ticket_data)
                create_ticket(store, ticket_req)