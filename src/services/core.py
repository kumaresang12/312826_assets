import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    TicketRequest, TicketUpdateRequest,
    AgentRequest, AgentUpdateRequest,
    CustomerRequest, CustomerUpdateRequest
)
from src.database import get_store

_TICKET_COLLECTION = "tickets"
_AGENT_COLLECTION = "agents"
_CUSTOMER_COLLECTION = "customers"

# Ticket Functions
def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store[_TICKET_COLLECTION])
    return f"TK-{count + 1:06d}"

def _calculate_sla_due_at(priority: str, created_at: datetime) -> datetime:
    """Calculate SLA due time based on priority during business hours (Mon-Fri 8 AM - 6 PM)"""
    priority_hours = {
        "Critical": 1,
        "High": 4,
        "Medium": 8,
        "Low": 24
    }
    hours_to_add = priority_hours.get(priority, 24)
    
    # Simple calculation - add hours directly (business hours logic simplified)
    return created_at + timedelta(hours=hours_to_add)

def create_ticket(store: dict[str, Any], data: TicketRequest) -> dict:
    # Validate customer exists
    if data.customer_id not in store[_CUSTOMER_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "customer_id": data.customer_id,
        "agent_id": None,
        "status": "Created",
        "priority": data.priority,
        "category": data.category,
        "subject": data.subject,
        "description": data.description,
        "channel": data.channel,
        "resolution_notes": None,
        "internal_notes": None,
        "sla_due_at": _calculate_sla_due_at(data.priority, now),
        "sla_met": None,
        "csat_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TICKET_COLLECTION][record_id] = record
    return _enrich_ticket_response(store, record)

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    record = store[_TICKET_COLLECTION].get(ticket_id)
    if not record:
        return None
    return _enrich_ticket_response(store, record)

def get_tickets(store: dict[str, Any], search: str = None, status: str = None,
                priority: str = None, category: str = None, agent_id: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TICKET_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("subject", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if category:
        items = [i for i in items if i.get("category") == category]
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich responses
    enriched_tickets = [_enrich_ticket_response(store, ticket) for ticket in paginated]

    return {
        "tickets": enriched_tickets,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    record = store[_TICKET_COLLECTION].get(ticket_id)
    if not record:
        return None

    # Validate agent exists if provided
    if data.agent_id is not None:
        if data.agent_id and data.agent_id not in store[_AGENT_COLLECTION]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Agent not found")
        
        # Check agent capacity
        if data.agent_id:
            agent = store[_AGENT_COLLECTION][data.agent_id]
            active_count = _count_active_tickets_for_agent(store, data.agent_id)
            if active_count >= agent.get("max_concurrent_tickets", 8):
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Agent at maximum capacity")

    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    # Calculate SLA compliance if status changed to Resolved
    if data.status == "Resolved" and record.get("sla_due_at"):
        record["sla_met"] = datetime.utcnow() <= record["sla_due_at"]

    record["updated_at"] = datetime.utcnow()
    return _enrich_ticket_response(store, record)

def delete_ticket(store: dict[str, Any], ticket_id: str) -> bool:
    if ticket_id not in store[_TICKET_COLLECTION]:
        return False
    del store[_TICKET_COLLECTION][ticket_id]
    return True

def _enrich_ticket_response(store: dict[str, Any], ticket: dict) -> dict:
    """Add customer_name and agent_name to ticket response"""
    enriched = ticket.copy()
    
    # Add customer name
    customer = store[_CUSTOMER_COLLECTION].get(ticket["customer_id"])
    enriched["customer_name"] = customer["name"] if customer else "Unknown Customer"
    
    # Add agent name
    if ticket.get("agent_id"):
        agent = store[_AGENT_COLLECTION].get(ticket["agent_id"])
        enriched["agent_name"] = agent["name"] if agent else "Unknown Agent"
    else:
        enriched["agent_name"] = None
    
    return enriched

def _count_active_tickets_for_agent(store: dict[str, Any], agent_id: str) -> int:
    """Count tickets assigned to agent that are not resolved or closed"""
    active_statuses = {"Created", "Assigned", "In Progress", "Escalated", "On Hold"}
    return sum(1 for ticket in store[_TICKET_COLLECTION].values()
               if ticket.get("agent_id") == agent_id and ticket.get("status") in active_statuses)

# Agent Functions
def create_agent(store: dict[str, Any], data: AgentRequest) -> dict:
    # Check email uniqueness
    for agent in store[_AGENT_COLLECTION].values():
        if agent["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "status": data.status,
        "max_concurrent_tickets": data.max_concurrent_tickets or 8,
        "skills": data.skills or [],
        "created_at": now,
        "updated_at": now,
    }
    store[_AGENT_COLLECTION][record_id] = record
    return _enrich_agent_response(store, record)

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    record = store[_AGENT_COLLECTION].get(agent_id)
    if not record:
        return None
    return _enrich_agent_response(store, record)

def get_agents(store: dict[str, Any], search: str = None, status: str = None,
               skill_category: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_AGENT_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if skill_category:
        items = [i for i in items if skill_category in i.get("skills", [])]

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich responses
    enriched_agents = [_enrich_agent_response(store, agent) for agent in paginated]

    return {
        "agents": enriched_agents,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store[_AGENT_COLLECTION].get(agent_id)
    if not record:
        return None

    # Check email uniqueness if email is being updated
    if data.email and data.email != record["email"]:
        for other_agent in store[_AGENT_COLLECTION].values():
            if other_agent["id"] != agent_id and other_agent["email"] == data.email:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Email already exists")

    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_agent_response(store, record)

def _enrich_agent_response(store: dict[str, Any], agent: dict) -> dict:
    """Add computed fields to agent response"""
    enriched = agent.copy()
    
    # Calculate active tickets
    enriched["active_tickets"] = _count_active_tickets_for_agent(store, agent["id"])
    
    # Calculate average handle time (simplified - hours between assigned and resolved)
    resolved_tickets = [
        t for t in store[_TICKET_COLLECTION].values()
        if t.get("agent_id") == agent["id"] and t.get("status") == "Resolved"
    ]
    if resolved_tickets:
        total_hours = 0
        count = 0
        for ticket in resolved_tickets:
            if ticket.get("created_at") and ticket.get("updated_at"):
                hours = (ticket["updated_at"] - ticket["created_at"]).total_seconds() / 3600
                total_hours += hours
                count += 1
        enriched["avg_handle_time"] = total_hours / count if count > 0 else None
    else:
        enriched["avg_handle_time"] = None
    
    # Calculate average CSAT score
    csat_tickets = [
        t for t in store[_TICKET_COLLECTION].values()
        if t.get("agent_id") == agent["id"] and t.get("csat_score") is not None
    ]
    if csat_tickets:
        avg_csat = sum(t["csat_score"] for t in csat_tickets) / len(csat_tickets)
        enriched["csat_score"] = round(avg_csat, 2)
    else:
        enriched["csat_score"] = None
    
    return enriched

# Customer Functions
def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[_CUSTOMER_COLLECTION])
    return f"CUST-{count + 1:06d}"

def create_customer(store: dict[str, Any], data: CustomerRequest) -> dict:
    # Check email uniqueness
    for customer in store[_CUSTOMER_COLLECTION].values():
        if customer["email"] == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "company": data.company,
        "preferred_channel": data.preferred_channel,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMER_COLLECTION][record_id] = record
    return _enrich_customer_response(store, record)

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    record = store[_CUSTOMER_COLLECTION].get(customer_id)
    if not record:
        return None
    return _enrich_customer_response(store, record)

def get_customers(store: dict[str, Any], search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMER_COLLECTION].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("company", "")).lower()
        )]

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich responses
    enriched_customers = [_enrich_customer_response(store, customer) for customer in paginated]

    return {
        "customers": enriched_customers,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    record = store[_CUSTOMER_COLLECTION].get(customer_id)
    if not record:
        return None

    # Check email uniqueness if email is being updated
    if data.email and data.email != record["email"]:
        for other_customer in store[_CUSTOMER_COLLECTION].values():
            if other_customer["id"] != customer_id and other_customer["email"] == data.email:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Email already exists")

    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_customer_response(store, record)

def _enrich_customer_response(store: dict[str, Any], customer: dict) -> dict:
    """Add computed fields to customer response"""
    enriched = customer.copy()
    
    # Calculate total tickets
    customer_tickets = [
        t for t in store[_TICKET_COLLECTION].values()
        if t.get("customer_id") == customer["id"]
    ]
    enriched["total_tickets"] = len(customer_tickets)
    
    # Calculate average CSAT
    csat_tickets = [t for t in customer_tickets if t.get("csat_score") is not None]
    if csat_tickets:
        avg_csat = sum(t["csat_score"] for t in csat_tickets) / len(csat_tickets)
        enriched["avg_csat"] = round(avg_csat, 2)
    else:
        enriched["avg_csat"] = None
    
    return enriched

# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], period: str = None) -> dict:
    """Generate dashboard statistics"""
    tickets = list(store[_TICKET_COLLECTION].values())
    agents = list(store[_AGENT_COLLECTION].values())
    
    # Filter by period if specified
    if period:
        now = datetime.utcnow()
        if period == "today":
            start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
        elif period == "week":
            start_date = now - timedelta(days=7)
        elif period == "month":
            start_date = now - timedelta(days=30)
        else:
            start_date = None
        
        if start_date:
            tickets = [t for t in tickets if t["created_at"] >= start_date]
    
    total_tickets = len(tickets)
    open_tickets = len([t for t in tickets if t["status"] not in ["Resolved", "Closed"]])
    resolved_tickets = len([t for t in tickets if t["status"] == "Resolved"])
    
    # SLA compliance
    sla_tickets = [t for t in tickets if t.get("sla_met") is not None]
    if sla_tickets:
        sla_met_count = len([t for t in sla_tickets if t["sla_met"]])
        sla_compliance = (sla_met_count / len(sla_tickets)) * 100
    else:
        sla_compliance = 0.0
    
    # Average CSAT
    csat_tickets = [t for t in tickets if t.get("csat_score") is not None]
    avg_csat = None
    if csat_tickets:
        avg_csat = sum(t["csat_score"] for t in csat_tickets) / len(csat_tickets)
    
    # Average response time (simplified - hours from created to first update)
    response_times = []
    for ticket in tickets:
        if ticket["created_at"] != ticket["updated_at"]:
            hours = (ticket["updated_at"] - ticket["created_at"]).total_seconds() / 3600
            response_times.append(hours)
    avg_response_time = sum(response_times) / len(response_times) if response_times else None
    
    # Agent statistics
    agents_online = len([a for a in agents if a["status"] != "Offline"])
    agents_available = len([a for a in agents if a["status"] == "Available"])
    
    # Tickets by category
    tickets_by_category = {}
    categories = ["Technical Support", "Billing & Account Management", "General Inquiry", "Product Updates & Features"]
    for category in categories:
        tickets_by_category[category] = len([t for t in tickets if t["category"] == category])
    
    # Tickets by priority
    tickets_by_priority = {}
    priorities = ["Critical", "High", "Medium", "Low"]
    for priority in priorities:
        tickets_by_priority[priority] = len([t for t in tickets if t["priority"] == priority])
    
    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "resolved_tickets": resolved_tickets,
        "sla_compliance": round(sla_compliance, 2),
        "avg_csat": round(avg_csat, 2) if avg_csat else None,
        "avg_response_time": round(avg_response_time, 2) if avg_response_time else None,
        "agents_online": agents_online,
        "agents_available": agents_available,
        "tickets_by_category": tickets_by_category,
        "tickets_by_priority": tickets_by_priority
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers first
    if not store[_CUSTOMER_COLLECTION]:
        customers_data = [
            {
                "name": "Sarah Johnson",
                "email": "sarah.johnson@techcorp.com",
                "phone": "+1-555-0123",
                "company": "TechCorp Solutions",
                "preferred_channel": "Email"
            },
            {
                "name": "Michael Chen",
                "email": "m.chen@innovatetech.co",
                "phone": "+1-555-0124",
                "company": "InnovateTech Co",
                "preferred_channel": "Chat"
            },
            {
                "name": "Emily Rodriguez",
                "email": "emily.r@digitalflow.net",
                "phone": "+1-555-0125",
                "company": "DigitalFlow Networks",
                "preferred_channel": "Phone"
            },
            {
                "name": "David Park",
                "email": "dpark@cloudgen.io",
                "phone": None,
                "company": "CloudGen Systems",
                "preferred_channel": "WhatsApp"
            }
        ]
        
        for customer_data in customers_data:
            from src.schemas import CustomerRequest
            create_customer(store, CustomerRequest(**customer_data))
    
    # Seed agents
    if not store[_AGENT_COLLECTION]:
        agents_data = [
            {
                "name": "Alex Thompson",
                "email": "alex.thompson@techflow.com",
                "status": "Available",
                "max_concurrent_tickets": 10,
                "skills": ["Technical Support", "Product Updates & Features"]
            },
            {
                "name": "Maria Garcia",
                "email": "maria.garcia@techflow.com",
                "status": "Available",
                "max_concurrent_tickets": 8,
                "skills": ["Billing & Account Management", "General Inquiry"]
            },
            {
                "name": "James Wilson",
                "email": "james.wilson@techflow.com",
                "status": "Busy",
                "max_concurrent_tickets": 12,
                "skills": ["Technical Support", "Billing & Account Management", "General Inquiry"]
            },
            {
                "name": "Lisa Chang",
                "email": "lisa.chang@techflow.com",
                "status": "Break",
                "max_concurrent_tickets": 6,
                "skills": ["Product Updates & Features", "General Inquiry"]
            }
        ]
        
        for agent_data in agents_data:
            from src.schemas import AgentRequest
            create_agent(store, AgentRequest(**agent_data))
    
    # Seed tickets
    if not store[_TICKET_COLLECTION]:
        customer_ids = list(store[_CUSTOMER_COLLECTION].keys())
        agent_ids = list(store[_AGENT_COLLECTION].keys())
        
        tickets_data = [
            {
                "customer_id": customer_ids[0],
                "category": "Technical Support",
                "description": "Unable to access dashboard after latest update. Getting 500 error when trying to log in.",
                "priority": "High",
                "channel": "Email",
                "subject": "Dashboard Access Issue After Update"
            },
            {
                "customer_id": customer_ids[1],
                "category": "Billing & Account Management",
                "description": "Need to upgrade my plan to Pro tier. Current usage has exceeded Basic limits.",
                "priority": "Medium",
                "channel": "Chat",
                "subject": "Plan Upgrade Request"
            },
            {
                "customer_id": customer_ids[2],
                "category": "General Inquiry",
                "description": "Looking for information about data export capabilities and API rate limits.",
                "priority": "Low",
                "channel": "Phone",
                "subject": "Data Export and API Questions"
            },
            {
                "customer_id": customer_ids[3],
                "category": "Technical Support",
                "description": "Critical system outage affecting all users. Server appears to be down since 2 hours ago.",
                "priority": "Critical",
                "channel": "WhatsApp",
                "subject": "URGENT: Complete System Outage"
            },
            {
                "customer_id": customer_ids[0],
                "category": "Product Updates & Features",
                "description": "Request for new reporting feature that shows monthly usage analytics.",
                "priority": "Medium",
                "channel": "Email",
                "subject": "Feature Request: Monthly Analytics Report"
            }
        ]
        
        for i, ticket_data in enumerate(tickets_data):
            from src.schemas import TicketRequest
            ticket = create_ticket(store, TicketRequest(**ticket_data))
            
            # Assign some tickets to agents and update status
            if i < 3:  # Assign first 3 tickets
                from src.schemas import TicketUpdateRequest
                update_data = {
                    "agent_id": agent_ids[i % len(agent_ids)],
                    "status": "In Progress" if i < 2 else "Resolved"
                }
                if i == 2:  # Mark one as resolved with CSAT
                    update_data["csat_score"] = 4
                    update_data["resolution_notes"] = "Provided documentation links and answered all questions about API limits."
                
                update_ticket(store, ticket["id"], TicketUpdateRequest(**update_data))