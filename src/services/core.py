import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import TicketCreateRequest, TicketUpdateRequest, AgentCreateRequest, AgentUpdateRequest, CustomerCreateRequest, CustomerUpdateRequest
from src.database import get_store

_TICKETS = "tickets"
_AGENTS = "agents"
_CUSTOMERS = "customers"

def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store[_TICKETS])
    return f"TKT-{count + 1:06d}"

def _calculate_sla_dates(priority: str, customer_tier: str, created_at: datetime) -> tuple[datetime, datetime]:
    """Calculate SLA response and resolution due dates based on priority and customer tier."""
    # Response SLA times (in minutes)
    response_times = {
        ("P1", "enterprise"): 5,
        ("P1", "premium"): 15,
        ("P1", "basic"): 15,
        ("P2", "enterprise"): 15,
        ("P2", "premium"): 30,
        ("P2", "basic"): 60,
        ("P3", "enterprise"): 60,
        ("P3", "premium"): 120,
        ("P3", "basic"): 240,
        ("P4", "enterprise"): 120,
        ("P4", "premium"): 240,
        ("P4", "basic"): 240
    }
    
    # Resolution SLA times (in hours)
    resolution_times = {
        ("P1", "enterprise"): 2,
        ("P1", "premium"): 4,
        ("P1", "basic"): 4,
        ("P2", "enterprise"): 4,
        ("P2", "premium"): 8,
        ("P2", "basic"): 8,
        ("P3", "enterprise"): 12,
        ("P3", "premium"): 24,
        ("P3", "basic"): 24,
        ("P4", "enterprise"): 36,
        ("P4", "premium"): 72,
        ("P4", "basic"): 72
    }
    
    response_minutes = response_times.get((priority, customer_tier), 240)
    resolution_hours = resolution_times.get((priority, customer_tier), 72)
    
    response_due = created_at + timedelta(minutes=response_minutes)
    resolution_due = created_at + timedelta(hours=resolution_hours)
    
    return response_due, resolution_due

def _auto_assign_tier(category: str) -> str:
    """Auto-assign tier based on category complexity."""
    tier_mapping = {
        "service_interruption": "T3",
        "compliance_security": "T3", 
        "technical_issues": "T2",
        "feature_requests": "T2",
        "billing_payments": "T1",
        "account_management": "T1",
        "onboarding_training": "T1",
        "general_inquiry": "T1"
    }
    return tier_mapping.get(category, "T1")

def _is_sla_breached(ticket: dict) -> bool:
    """Check if ticket has breached SLA."""
    now = datetime.utcnow()
    if ticket.get("status") in ["resolved", "closed"]:
        return False
    
    response_due = ticket.get("sla_response_due")
    resolution_due = ticket.get("sla_resolution_due")
    
    if response_due and isinstance(response_due, datetime) and now > response_due:
        return True
    if resolution_due and isinstance(resolution_due, datetime) and now > resolution_due:
        return True
    
    return False

def _calculate_current_tickets(store: dict[str, Any], agent_id: str) -> int:
    """Count current active tickets for an agent."""
    active_statuses = ["open", "in_progress", "waiting_customer"]
    count = 0
    for ticket in store[_TICKETS].values():
        if ticket.get("assigned_to") == agent_id and ticket.get("status") in active_statuses:
            count += 1
    return count

def _calculate_total_tickets(store: dict[str, Any], customer_id: str) -> int:
    """Count total tickets for a customer."""
    count = 0
    for ticket in store[_TICKETS].values():
        if ticket.get("customer_id") == customer_id:
            count += 1
    return count

# Ticket functions
def create_ticket(store: dict[str, Any], data: TicketCreateRequest) -> dict:
    # Verify customer exists
    if data.customer_id not in store[_CUSTOMERS]:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    customer = store[_CUSTOMERS][data.customer_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-assign tier based on category
    tier = _auto_assign_tier(data.category)
    
    # Calculate SLA dates
    response_due, resolution_due = _calculate_sla_dates(data.priority, customer["tier"], now)
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "title": data.title,
        "description": data.description,
        "status": "open",
        "priority": data.priority,
        "category": data.category,
        "channel": data.channel,
        "customer_id": data.customer_id,
        "assigned_to": None,
        "tier": tier,
        "sla_response_due": response_due,
        "sla_resolution_due": resolution_due,
        "sla_breached": False,
        "resolution_notes": None,
        "internal_notes": None,
        "phone_number": data.phone_number,
        "email_address": data.email_address,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TICKETS][record_id] = record
    return record

def get_tickets(store: dict[str, Any], status: list[str] = None, priority: list[str] = None,
                category: list[str] = None, tier: list[str] = None, assigned_to: str = None,
                customer_id: str = None, sla_breached: bool = None, search: str = None,
                sort_by: str = "created_at", order: str = "desc", 
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TICKETS].values())
    
    # Update sla_breached status for all tickets
    for item in items:
        item["sla_breached"] = _is_sla_breached(item)
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") in status]
    if priority:
        items = [i for i in items if i.get("priority") in priority]
    if category:
        items = [i for i in items if i.get("category") in category]
    if tier:
        items = [i for i in items if i.get("tier") in tier]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    if sla_breached is not None:
        items = [i for i in items if i.get("sla_breached") == sla_breached]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or
            search_lower in str(i.get("description", "")).lower() or
            search_lower in str(i.get("ticket_number", "")).lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "sla_due_at":
        # Sort by earliest SLA date
        def sla_sort_key(item):
            response_due = item.get("sla_response_due")
            resolution_due = item.get("sla_resolution_due")
            if response_due and resolution_due:
                return min(response_due, resolution_due)
            return response_due or resolution_due or datetime.max
        items.sort(key=sla_sort_key, reverse=reverse)
    else:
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
    ticket = store[_TICKETS].get(ticket_id)
    if ticket:
        ticket["sla_breached"] = _is_sla_breached(ticket)
    return ticket

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    record = store[_TICKETS].get(ticket_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_priority = record.get("priority")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate SLA if priority changed
    if "priority" in update_data and update_data["priority"] != old_priority:
        customer = store[_CUSTOMERS].get(record["customer_id"])
        if customer:
            response_due, resolution_due = _calculate_sla_dates(
                record["priority"], customer["tier"], record["created_at"]
            )
            record["sla_response_due"] = response_due
            record["sla_resolution_due"] = resolution_due
    
    record["sla_breached"] = _is_sla_breached(record)
    return record

def assign_ticket(store: dict[str, Any], ticket_id: str, agent_id: str) -> Optional[dict]:
    # Verify ticket exists
    record = store[_TICKETS].get(ticket_id)
    if not record:
        return None
    
    # Verify agent exists and is available
    agent = store[_AGENTS].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    if not agent.get("is_available", False):
        raise HTTPException(status_code=422, detail="Agent is not available")
    
    # Check agent capacity
    current_tickets = _calculate_current_tickets(store, agent_id)
    if current_tickets >= agent.get("max_capacity", 10):
        raise HTTPException(status_code=422, detail="Agent is at capacity")
    
    # Update ticket assignment
    old_agent_id = record.get("assigned_to")
    record["assigned_to"] = agent_id
    record["updated_at"] = datetime.utcnow()
    
    # Update status to in_progress if currently open
    if record.get("status") == "open":
        record["status"] = "in_progress"
    
    # Update agent current_tickets count
    agent["current_tickets"] = _calculate_current_tickets(store, agent_id)
    
    # Update previous agent's count if there was one
    if old_agent_id and old_agent_id in store[_AGENTS]:
        old_agent = store[_AGENTS][old_agent_id]
        old_agent["current_tickets"] = _calculate_current_tickets(store, old_agent_id)
    
    record["sla_breached"] = _is_sla_breached(record)
    return record

def escalate_ticket(store: dict[str, Any], ticket_id: str, reason: str, target_tier: str = None) -> Optional[dict]:
    record = store[_TICKETS].get(ticket_id)
    if not record:
        return None
    
    current_tier = record.get("tier", "T1")
    
    # Determine target tier
    if target_tier:
        if target_tier <= current_tier:
            raise HTTPException(status_code=422, detail="Target tier must be higher than current tier")
        new_tier = target_tier
    else:
        # Auto-escalate to next tier
        tier_progression = {"T1": "T2", "T2": "T3", "T3": "T3"}
        new_tier = tier_progression.get(current_tier, "T3")
        if new_tier == current_tier:
            raise HTTPException(status_code=422, detail="Ticket is already at highest tier")
    
    # Update ticket
    record["tier"] = new_tier
    record["assigned_to"] = None  # Unassign for re-routing
    record["updated_at"] = datetime.utcnow()
    
    # Reset SLA clock for escalated tickets
    customer = store[_CUSTOMERS].get(record["customer_id"])
    if customer:
        response_due, resolution_due = _calculate_sla_dates(
            record["priority"], customer["tier"], datetime.utcnow()
        )
        record["sla_response_due"] = response_due
        record["sla_resolution_due"] = resolution_due
    
    # Add escalation note to internal notes
    escalation_note = f"Escalated to {new_tier}: {reason}"
    existing_notes = record.get("internal_notes", "")
    if existing_notes:
        record["internal_notes"] = f"{existing_notes}\n\n{escalation_note}"
    else:
        record["internal_notes"] = escalation_note
    
    record["sla_breached"] = _is_sla_breached(record)
    return record

# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "tier": data.tier,
        "team": data.team,
        "skills": data.skills,
        "max_capacity": data.max_capacity,
        "current_tickets": 0,
        "is_available": data.is_available,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_AGENTS][record_id] = record
    return record

def get_agents(store: dict[str, Any], tier: list[str] = None, team: str = None,
               available: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_AGENTS].values())
    
    # Update current_tickets for all agents
    for item in items:
        item["current_tickets"] = _calculate_current_tickets(store, item["id"])
    
    # Apply filters
    if tier:
        items = [i for i in items if i.get("tier") in tier]
    if team is not None:
        items = [i for i in items if i.get("team") == team]
    if available is not None:
        items = [i for i in items if i.get("is_available") == available]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "agents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store[_AGENTS].get(agent_id)
    if agent:
        agent["current_tickets"] = _calculate_current_tickets(store, agent_id)
    return agent

def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store[_AGENTS].get(agent_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["current_tickets"] = _calculate_current_tickets(store, agent_id)
    return record

# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    # Verify account manager exists if provided
    if data.account_manager_id and data.account_manager_id not in store[_AGENTS]:
        raise HTTPException(status_code=404, detail="Account manager not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "company": data.company,
        "tier": data.tier,
        "account_manager_id": data.account_manager_id,
        "total_tickets": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CUSTOMERS][record_id] = record
    return record

def get_customers(store: dict[str, Any], tier: list[str] = None, search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    # Update total_tickets for all customers
    for item in items:
        item["total_tickets"] = _calculate_total_tickets(store, item["id"])
    
    # Apply filters
    if tier:
        items = [i for i in items if i.get("tier") in tier]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("company", "")).lower()
        )]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if customer:
        customer["total_tickets"] = _calculate_total_tickets(store, customer_id)
    return customer

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify account manager exists if provided
    if "account_manager_id" in update_data and update_data["account_manager_id"]:
        if update_data["account_manager_id"] not in store[_AGENTS]:
            raise HTTPException(status_code=404, detail="Account manager not found")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["total_tickets"] = _calculate_total_tickets(store, customer_id)
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers first
    if not store[_CUSTOMERS]:
        customers_data = [
            {
                "name": "Sarah Chen",
                "email": "sarah.chen@techcorp.com",
                "phone": "+1-555-0101",
                "company": "TechCorp Solutions",
                "tier": "enterprise"
            },
            {
                "name": "Michael Rodriguez",
                "email": "m.rodriguez@startup.io",
                "phone": "+1-555-0102", 
                "company": "StartupIO",
                "tier": "premium"
            },
            {
                "name": "Jennifer Walsh",
                "email": "jennifer.walsh@gmail.com",
                "phone": "+1-555-0103",
                "company": None,
                "tier": "basic"
            },
            {
                "name": "David Kumar",
                "email": "d.kumar@megacorp.net",
                "phone": "+1-555-0104",
                "company": "MegaCorp Industries",
                "tier": "enterprise"
            }
        ]
        
        for customer_data in customers_data:
            from src.schemas import CustomerCreateRequest
            create_customer(store, CustomerCreateRequest(**customer_data))
    
    # Seed agents
    if not store[_AGENTS]:
        agents_data = [
            {
                "name": "Alex Thompson",
                "email": "alex.thompson@company.com",
                "tier": "T1",
                "team": "General Support",
                "skills": ["billing_payments", "account_management", "general_inquiry"],
                "max_capacity": 15,
                "is_available": True
            },
            {
                "name": "Maria Santos", 
                "email": "maria.santos@company.com",
                "tier": "T2",
                "team": "Technical Support",
                "skills": ["technical_issues", "service_interruption", "feature_requests"],
                "max_capacity": 12,
                "is_available": True
            },
            {
                "name": "Robert Kim",
                "email": "robert.kim@company.com", 
                "tier": "T3",
                "team": "Senior Support",
                "skills": ["compliance_security", "technical_issues", "service_interruption"],
                "max_capacity": 8,
                "is_available": True
            },
            {
                "name": "Lisa Anderson",
                "email": "lisa.anderson@company.com",
                "tier": "T1", 
                "team": "Onboarding",
                "skills": ["onboarding_training", "account_management", "general_inquiry"],
                "max_capacity": 20,
                "is_available": False
            }
        ]
        
        for agent_data in agents_data:
            from src.schemas import AgentCreateRequest
            create_agent(store, AgentCreateRequest(**agent_data))
    
    # Seed tickets
    if not store[_TICKETS]:
        # Get created customer and agent IDs
        customer_ids = list(store[_CUSTOMERS].keys())
        agent_ids = list(store[_AGENTS].keys())
        
        if customer_ids:
            tickets_data = [
                {
                    "title": "Unable to process payment for premium subscription",
                    "description": "Customer is experiencing issues with credit card processing when trying to upgrade to premium plan. Error message 'Payment declined' appears repeatedly.",
                    "customer_id": customer_ids[0],
                    "category": "billing_payments",
                    "priority": "P2",
                    "channel": "web_portal",
                    "email_address": "sarah.chen@techcorp.com"
                },
                {
                    "title": "Application crashes when uploading large files",
                    "description": "The application becomes unresponsive when uploading files larger than 50MB. This is affecting our daily workflow significantly.",
                    "customer_id": customer_ids[1],
                    "category": "technical_issues", 
                    "priority": "P1",
                    "channel": "email",
                    "email_address": "m.rodriguez@startup.io"
                },
                {
                    "title": "Request for SSO integration documentation",
                    "description": "Need technical documentation and setup guide for implementing single sign-on with our existing Active Directory system.",
                    "customer_id": customer_ids[0],
                    "category": "onboarding_training",
                    "priority": "P3",
                    "channel": "phone",
                    "phone_number": "+1-555-0101"
                },
                {
                    "title": "Service outage in EU region",
                    "description": "Complete service interruption affecting all users in European data centers since 2:30 AM UTC. Critical business impact.",
                    "customer_id": customer_ids[3],
                    "category": "service_interruption",
                    "priority": "P1", 
                    "channel": "phone",
                    "phone_number": "+1-555-0104"
                },
                {
                    "title": "Feature request: Dark mode for mobile app",
                    "description": "Would like to request implementation of dark mode theme for the mobile application to improve usability in low-light conditions.",
                    "customer_id": customer_ids[2],
                    "category": "feature_requests",
                    "priority": "P4",
                    "channel": "web_portal",
                    "email_address": "jennifer.walsh@gmail.com"
                }
            ]
            
            for ticket_data in tickets_data:
                from src.schemas import TicketCreateRequest
                ticket = create_ticket(store, TicketCreateRequest(**ticket_data))
                
                # Assign some tickets to agents for demonstration
                if len(agent_ids) > 0:
                    if ticket_data["priority"] == "P1":
                        # Assign high priority tickets
                        assign_ticket(store, ticket["id"], agent_ids[1])  # T2 agent
                    elif ticket_data["category"] == "billing_payments":
                        assign_ticket(store, ticket["id"], agent_ids[0])  # T1 agent