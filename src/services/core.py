import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    TicketRequest, TicketUpdateRequest,
    AgentRequest, AgentUpdateRequest,
    KnowledgeArticleRequest, KnowledgeArticleUpdateRequest
)
from src.database import get_store

# Collection keys
TICKETS_COLLECTION = "tickets"
AGENTS_COLLECTION = "agents"
KNOWLEDGE_ARTICLES_COLLECTION = "knowledge_articles"

# SLA configuration (in minutes)
SLA_CONFIG = {
    ("P1", "Technical"): 15,
    ("P1", "Billing"): 30,
    ("P1", "Account"): 30,
    ("P2", "Technical"): 60,
    ("P2", "Billing"): 120,
    ("P2", "Account"): 120,
    ("P3", "Technical"): 240,
    ("P3", "Billing"): 480,
    ("P3", "Account"): 480,
    ("P4", "Technical"): 480,
    ("P4", "Billing"): 960,
    ("P4", "Account"): 960,
}

def _next_ticket_number(store: dict[str, Any]) -> str:
    """Generate next ticket number in format TKT-XXXXXX"""
    count = len(store[TICKETS_COLLECTION])
    return f"TKT-{count + 1:06d}"

def _calculate_sla_deadline(priority: str, category: str, created_at: datetime) -> datetime:
    """Calculate SLA deadline based on priority and category"""
    minutes = SLA_CONFIG.get((priority, category), 480)  # Default 8 hours
    return created_at + timedelta(minutes=minutes)

def _get_agent_name(store: dict[str, Any], agent_id: Optional[str]) -> Optional[str]:
    """Get agent name by ID"""
    if not agent_id:
        return None
    agent = store[AGENTS_COLLECTION].get(agent_id)
    return agent.get("name") if agent else None

def _count_active_tickets(store: dict[str, Any], agent_id: str) -> int:
    """Count active tickets assigned to agent"""
    return sum(
        1 for ticket in store[TICKETS_COLLECTION].values()
        if ticket.get("assigned_to") == agent_id and 
        ticket.get("status") not in ["RESOLVED", "CLOSED"]
    )

def _is_overdue(sla_deadline: Optional[datetime]) -> bool:
    """Check if ticket is overdue"""
    if not sla_deadline:
        return False
    return datetime.utcnow() > sla_deadline

# Ticket functions
def create_ticket(store: dict[str, Any], data: TicketRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    ticket_number = _next_ticket_number(store)
    sla_deadline = _calculate_sla_deadline(data.priority, data.category, now)
    
    record = {
        "id": record_id,
        "ticket_number": ticket_number,
        **data.model_dump(),
        "status": "CREATED",
        "resolution": None,
        "assigned_to": None,
        "sla_deadline": sla_deadline,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["assigned_agent_name"] = None
    record["is_overdue"] = _is_overdue(sla_deadline)
    
    store[TICKETS_COLLECTION][record_id] = record
    return record

def get_tickets(store: dict[str, Any], category: str = None, status: str = None,
                priority: str = None, assigned_to: str = None, search: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TICKETS_COLLECTION].values())
    
    # Add computed fields to all items
    for item in items:
        item["assigned_agent_name"] = _get_agent_name(store, item.get("assigned_to"))
        item["is_overdue"] = _is_overdue(item.get("sla_deadline"))
    
    # Apply filters
    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("title", "")).lower() or
               search_lower in str(i.get("description", "")).lower()
        ]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "tickets": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if ticket:
        # Add computed fields
        ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
        ticket["is_overdue"] = _is_overdue(ticket.get("sla_deadline"))
    return ticket

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        ticket[field] = value
    
    ticket["updated_at"] = datetime.utcnow()
    
    # Recalculate SLA if priority or category changed
    if "priority" in update_data or "category" in update_data:
        ticket["sla_deadline"] = _calculate_sla_deadline(
            ticket["priority"], ticket["category"], ticket["created_at"]
        )
    
    # Add computed fields
    ticket["assigned_agent_name"] = _get_agent_name(store, ticket.get("assigned_to"))
    ticket["is_overdue"] = _is_overdue(ticket.get("sla_deadline"))
    
    return ticket

def delete_ticket(store: dict[str, Any], ticket_id: str) -> bool:
    if ticket_id not in store[TICKETS_COLLECTION]:
        return False
    del store[TICKETS_COLLECTION][ticket_id]
    return True

def assign_ticket(store: dict[str, Any], ticket_id: str, agent_id: str) -> Optional[dict]:
    ticket = store[TICKETS_COLLECTION].get(ticket_id)
    agent = store[AGENTS_COLLECTION].get(agent_id)
    
    if not ticket or not agent:
        return None
    
    ticket["assigned_to"] = agent_id
    ticket["status"] = "ASSIGNED"
    ticket["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    ticket["assigned_agent_name"] = agent.get("name")
    ticket["is_overdue"] = _is_overdue(ticket.get("sla_deadline"))
    
    return ticket

# Agent functions
def create_agent(store: dict[str, Any], data: AgentRequest) -> dict:
    # Check for duplicate email
    for agent in store[AGENTS_COLLECTION].values():
        if agent.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "AVAILABLE",
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed field
    record["active_tickets"] = 0
    
    store[AGENTS_COLLECTION][record_id] = record
    return record

def get_agents(store: dict[str, Any], status: str = None, category: str = None,
               tier: int = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AGENTS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item["active_tickets"] = _count_active_tickets(store, item["id"])
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if category:
        items = [i for i in items if i.get("category") == category]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "agents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if agent:
        # Add computed field
        agent["active_tickets"] = _count_active_tickets(store, agent_id)
    return agent

def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    agent = store[AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    # Update fields (email is immutable)
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        del update_data["email"]  # Email is immutable
    
    for field, value in update_data.items():
        agent[field] = value
    
    agent["updated_at"] = datetime.utcnow()
    
    # Add computed field
    agent["active_tickets"] = _count_active_tickets(store, agent_id)
    
    return agent

def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store[AGENTS_COLLECTION]:
        return False
    
    # Reassign active tickets to available agents in same category
    agent = store[AGENTS_COLLECTION][agent_id]
    active_tickets = [
        ticket for ticket in store[TICKETS_COLLECTION].values()
        if ticket.get("assigned_to") == agent_id and
        ticket.get("status") not in ["RESOLVED", "CLOSED"]
    ]
    
    if active_tickets:
        # Find available agents in same category
        available_agents = [
            a for a in store[AGENTS_COLLECTION].values()
            if a.get("category") == agent.get("category") and
            a.get("status") == "AVAILABLE" and
            a["id"] != agent_id
        ]
        
        # Reassign tickets to available agents (round-robin style)
        for i, ticket in enumerate(active_tickets):
            if available_agents:
                new_agent = available_agents[i % len(available_agents)]
                ticket["assigned_to"] = new_agent["id"]
                ticket["updated_at"] = datetime.utcnow()
            else:
                # No available agents, unassign ticket
                ticket["assigned_to"] = None
                ticket["status"] = "SUBMITTED"
                ticket["updated_at"] = datetime.utcnow()
    
    del store[AGENTS_COLLECTION][agent_id]
    return True

# Knowledge article functions
def create_knowledge_article(store: dict[str, Any], data: KnowledgeArticleRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "view_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[KNOWLEDGE_ARTICLES_COLLECTION][record_id] = record
    return record

def get_knowledge_articles(store: dict[str, Any], search: str = None, category: str = None,
                          status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[KNOWLEDGE_ARTICLES_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in str(i.get("title", "")).lower() or
               search_lower in str(i.get("content", "")).lower()
        ]
    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "articles": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_knowledge_article(store: dict[str, Any], article_id: str) -> Optional[dict]:
    article = store[KNOWLEDGE_ARTICLES_COLLECTION].get(article_id)
    if article and article.get("status") == "PUBLISHED":
        # Increment view count
        article["view_count"] = article.get("view_count", 0) + 1
    return article

def update_knowledge_article(store: dict[str, Any], article_id: str, data: KnowledgeArticleUpdateRequest) -> Optional[dict]:
    article = store[KNOWLEDGE_ARTICLES_COLLECTION].get(article_id)
    if not article:
        return None
    
    # Check if status is changing from DRAFT to PUBLISHED
    update_data = data.model_dump(exclude_unset=True)
    old_status = article.get("status")
    new_status = update_data.get("status")
    
    # Update fields
    for field, value in update_data.items():
        article[field] = value
    
    article["updated_at"] = datetime.utcnow()
    
    # Reset view count when status changes from DRAFT to PUBLISHED
    if old_status == "DRAFT" and new_status == "PUBLISHED":
        article["view_count"] = 0
    
    return article

def delete_knowledge_article(store: dict[str, Any], article_id: str) -> bool:
    if article_id not in store[KNOWLEDGE_ARTICLES_COLLECTION]:
        return False
    del store[KNOWLEDGE_ARTICLES_COLLECTION][article_id]
    return True

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tickets = list(store[TICKETS_COLLECTION].values())
    agents = list(store[AGENTS_COLLECTION].values())
    
    total_tickets = len(tickets)
    open_tickets = sum(
        1 for ticket in tickets 
        if ticket.get("status") not in ["RESOLVED", "CLOSED"]
    )
    
    # Calculate overdue tickets
    overdue_tickets = sum(
        1 for ticket in tickets
        if _is_overdue(ticket.get("sla_deadline"))
    )
    
    # Calculate average resolution time (for resolved/closed tickets)
    resolved_tickets = [
        t for t in tickets 
        if t.get("status") in ["RESOLVED", "CLOSED"] and t.get("created_at") and t.get("updated_at")
    ]
    
    if resolved_tickets:
        total_hours = sum(
            (t["updated_at"] - t["created_at"]).total_seconds() / 3600
            for t in resolved_tickets
        )
        avg_resolution_time_hours = total_hours / len(resolved_tickets)
    else:
        avg_resolution_time_hours = 0.0
    
    # Calculate SLA compliance rate
    sla_compliance_rate = 1.0 - (overdue_tickets / total_tickets if total_tickets > 0 else 0.0)
    
    # Tickets by category
    tickets_by_category = {
        "Technical": sum(1 for t in tickets if t.get("category") == "Technical"),
        "Billing": sum(1 for t in tickets if t.get("category") == "Billing"),
        "Account": sum(1 for t in tickets if t.get("category") == "Account"),
    }
    
    # Tickets by status
    tickets_by_status = {}
    for ticket in tickets:
        status = ticket.get("status", "CREATED")
        tickets_by_status[status] = tickets_by_status.get(status, 0) + 1
    
    # Agent utilization (percentage of agents with active tickets)
    active_agents = sum(
        1 for agent in agents
        if _count_active_tickets(store, agent["id"]) > 0
    )
    agent_utilization = active_agents / len(agents) if agents else 0.0
    
    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "overdue_tickets": overdue_tickets,
        "avg_resolution_time_hours": round(avg_resolution_time_hours, 2),
        "sla_compliance_rate": round(sla_compliance_rate, 2),
        "tickets_by_category": tickets_by_category,
        "tickets_by_status": tickets_by_status,
        "agent_utilization": round(agent_utilization, 2)
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed agents first (tickets reference agents)
    if not store[AGENTS_COLLECTION]:
        agents_data = [
            {
                "name": "Sarah Connor",
                "email": "sarah.connor@company.com",
                "category": "Technical",
                "tier": 2
            },
            {
                "name": "John Smith", 
                "email": "john.smith@company.com",
                "category": "Billing",
                "tier": 1
            },
            {
                "name": "Alice Johnson",
                "email": "alice.johnson@company.com", 
                "category": "Account",
                "tier": 3
            },
            {
                "name": "Bob Wilson",
                "email": "bob.wilson@company.com",
                "category": "Technical", 
                "tier": 1
            }
        ]
        
        for agent_data in agents_data:
            from src.schemas import AgentRequest
            create_agent(store, AgentRequest(**agent_data))
    
    # Seed tickets
    if not store[TICKETS_COLLECTION]:
        # Get first agent ID for assignment
        agent_ids = list(store[AGENTS_COLLECTION].keys())
        
        tickets_data = [
            {
                "title": "Login system not working",
                "description": "Users are unable to log into the customer portal. Error message appears after entering credentials.",
                "category": "Technical",
                "priority": "P1",
                "customer_name": "Michael Brown",
                "customer_email": "michael.brown@customer.com"
            },
            {
                "title": "Billing discrepancy on invoice", 
                "description": "Customer is disputing charges on their monthly invoice. Need to review billing history.",
                "category": "Billing",
                "priority": "P2", 
                "customer_name": "Emma Davis",
                "customer_email": "emma.davis@customer.com"
            },
            {
                "title": "Account password reset request",
                "description": "Customer needs help resetting their account password. Security questions have been verified.",
                "category": "Account",
                "priority": "P3",
                "customer_name": "David Wilson",
                "customer_email": "david.wilson@customer.com"
            },
            {
                "title": "API integration issues",
                "description": "Third-party integration is failing with 500 errors. Need technical investigation.",
                "category": "Technical", 
                "priority": "P2",
                "customer_name": "Lisa Anderson",
                "customer_email": "lisa.anderson@customer.com"
            }
        ]
        
        for i, ticket_data in enumerate(tickets_data):
            from src.schemas import TicketRequest
            ticket = create_ticket(store, TicketRequest(**ticket_data))
            
            # Assign first two tickets to agents
            if i < 2 and agent_ids:
                assign_ticket(store, ticket["id"], agent_ids[i % len(agent_ids)])
    
    # Seed knowledge articles
    if not store[KNOWLEDGE_ARTICLES_COLLECTION]:
        articles_data = [
            {
                "title": "How to Reset Your Password",
                "content": "To reset your password: 1. Go to the login page 2. Click 'Forgot Password' 3. Enter your email 4. Check your email for reset link 5. Follow the instructions in the email",
                "category": "Account",
                "tags": ["password", "reset", "login"],
                "status": "PUBLISHED"
            },
            {
                "title": "Understanding Your Monthly Bill",
                "content": "Your monthly bill includes: base service charges, usage fees, taxes, and any applicable discounts. For detailed breakdown, log into your account portal.",
                "category": "Billing", 
                "tags": ["billing", "charges", "invoice"],
                "status": "PUBLISHED"
            },
            {
                "title": "API Rate Limiting Guidelines",
                "content": "Our API enforces rate limits to ensure service stability. Current limits: 1000 requests per hour for standard accounts, 5000 for premium accounts.",
                "category": "Technical",
                "tags": ["api", "rate-limiting", "technical"],
                "status": "PUBLISHED"
            },
            {
                "title": "Troubleshooting Connection Issues",
                "content": "Common steps to resolve connection problems: 1. Check internet connectivity 2. Verify firewall settings 3. Clear browser cache 4. Try different browser 5. Contact support if issues persist",
                "category": "Technical",
                "tags": ["troubleshooting", "connection", "network"],
                "status": "DRAFT"
            }
        ]
        
        for article_data in articles_data:
            from src.schemas import KnowledgeArticleRequest
            create_knowledge_article(store, KnowledgeArticleRequest(**article_data))