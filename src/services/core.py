import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    TicketCreateRequest, TicketUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    TeamCreateRequest, TeamUpdateRequest
)
from src.database import get_store

_TICKETS_COLLECTION = "tickets"
_AGENTS_COLLECTION = "agents"
_TEAMS_COLLECTION = "teams"
_CATEGORIES_COLLECTION = "categories"

# Ticket functions
def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store[_TICKETS_COLLECTION])
    return f"TKT-{count + 1:03d}"

def _calculate_priority(category: str, impact: int, urgency: Optional[str]) -> int:
    """Auto-assign priority based on business rules"""
    if impact > 50 or urgency == "critical" or category == "security":
        return 1
    elif impact > 10 or urgency == "high":
        return 2
    elif urgency == "medium":
        return 3
    elif urgency == "low":
        return 4
    else:
        return 5

def _calculate_sla_deadline(created_at: datetime, priority: int) -> datetime:
    """Calculate SLA deadline based on priority"""
    sla_hours = {1: 2, 2: 8, 3: 24, 4: 72, 5: 720}
    return created_at + timedelta(hours=sla_hours.get(priority, 720))

def _get_agent_workload(store: dict[str, Any], agent_id: str) -> int:
    """Count tickets assigned to agent with status in (assigned, in_progress)"""
    count = 0
    for ticket in store[_TICKETS_COLLECTION].values():
        if (ticket.get("assigned_agent_id") == agent_id and 
            ticket.get("status") in ["assigned", "in_progress"]):
            count += 1
    return count

def _get_agent_capacity(level: str) -> int:
    """Get agent capacity based on level"""
    capacities = {"junior": 5, "mid": 8, "senior": 10, "expert": 12}
    return capacities.get(level, 5)

def _auto_assign_ticket(store: dict[str, Any], ticket: dict) -> Optional[str]:
    """Auto-assign ticket to best available agent"""
    category = ticket.get("primary_category")
    if not category:
        return None
    
    best_agent = None
    best_score = -1
    
    for agent in store[_AGENTS_COLLECTION].values():
        if agent.get("status") != "available":
            continue
            
        workload = _get_agent_workload(store, agent["id"])
        capacity = _get_agent_capacity(agent.get("level", "junior"))
        
        if workload >= capacity:
            continue
            
        skills = agent.get("skills", {})
        skill_level = skills.get(category, 0)
        
        if skill_level < 3:
            continue
            
        # Score based on skill level (higher better) and workload (lower better)
        score = skill_level * 10 - workload
        
        if score > best_score:
            best_score = score
            best_agent = agent
    
    return best_agent["id"] if best_agent else None

def create_ticket(store: dict[str, Any], data: TicketCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    priority = _calculate_priority(data.primary_category, data.impact, data.urgency)
    ticket_number = _next_ticket_number(store)
    sla_deadline = _calculate_sla_deadline(now, priority)
    
    record = {
        "id": record_id,
        "ticket_number": ticket_number,
        **data.model_dump(),
        "status": "open",
        "priority": priority,
        "assigned_agent_id": None,
        "assigned_agent_name": None,
        "resolution_notes": None,
        "sla_deadline": sla_deadline,
        "created_at": now,
        "updated_at": now,
    }
    
    # Try auto-assignment
    auto_agent_id = _auto_assign_ticket(store, record)
    if auto_agent_id:
        record["assigned_agent_id"] = auto_agent_id
        record["status"] = "assigned"
        
        # Get agent name
        agent = store[_AGENTS_COLLECTION].get(auto_agent_id)
        if agent:
            record["assigned_agent_name"] = agent["name"]
    
    store[_TICKETS_COLLECTION][record_id] = record
    return record

def get_tickets(store: dict[str, Any], status: Optional[str] = None,
                priority: Optional[int] = None, category: Optional[str] = None,
                assigned_agent_id: Optional[str] = None, search: Optional[str] = None,
                page: int = 1, page_size: int = 25) -> dict:
    items = list(store[_TICKETS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority is not None:
        items = [i for i in items if i.get("priority") == priority]
    if category:
        items = [i for i in items if i.get("primary_category") == category]
    if assigned_agent_id:
        items = [i for i in items if i.get("assigned_agent_id") == assigned_agent_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Enhance with agent names
    for item in items:
        agent_id = item.get("assigned_agent_id")
        if agent_id and agent_id in store[_AGENTS_COLLECTION]:
            item["assigned_agent_name"] = store[_AGENTS_COLLECTION][agent_id]["name"]
        else:
            item["assigned_agent_name"] = None
    
    # Sort by priority desc, then created_at desc
    items.sort(key=lambda i: (-i.get("priority", 0), i.get("created_at", datetime.min)), reverse=True)
    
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
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Enhance with agent name
    agent_id = ticket.get("assigned_agent_id")
    if agent_id and agent_id in store[_AGENTS_COLLECTION]:
        ticket = ticket.copy()
        ticket["assigned_agent_name"] = store[_AGENTS_COLLECTION][agent_id]["name"]
    
    return ticket

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    record = store[_TICKETS_COLLECTION].get(ticket_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle assigned_agent_id validation
    if "assigned_agent_id" in update_data:
        agent_id = update_data["assigned_agent_id"]
        if agent_id and agent_id not in store[_AGENTS_COLLECTION]:
            return None  # Will trigger 404 in route handler
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate SLA deadline if priority changed
    if "priority" in update_data:
        record["sla_deadline"] = _calculate_sla_deadline(record["created_at"], record["priority"])
    
    # Update agent name if assigned_agent_id changed
    agent_id = record.get("assigned_agent_id")
    if agent_id and agent_id in store[_AGENTS_COLLECTION]:
        record["assigned_agent_name"] = store[_AGENTS_COLLECTION][agent_id]["name"]
    else:
        record["assigned_agent_name"] = None
    
    return record

def assign_ticket(store: dict[str, Any], ticket_id: str, agent_id: str) -> Optional[dict]:
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None  # Will trigger 404 in route handler
    
    ticket["assigned_agent_id"] = agent_id
    ticket["assigned_agent_name"] = agent["name"]
    if ticket["status"] == "open":
        ticket["status"] = "assigned"
    ticket["updated_at"] = datetime.utcnow()
    
    return ticket

# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    # Validate team exists
    if data.team_id not in store[_TEAMS_COLLECTION]:
        return None  # Will trigger 404 in route handler
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate skills if provided
    skills = data.skills or {}
    for skill, rating in skills.items():
        if not (1 <= rating <= 5):
            skills[skill] = max(1, min(5, rating))
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "current_workload": 0,
        "skills": skills,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add team name
    team = store[_TEAMS_COLLECTION].get(data.team_id)
    if team:
        record["team_name"] = team["name"]
    
    store[_AGENTS_COLLECTION][record_id] = record
    return record

def get_agents(store: dict[str, Any], status: Optional[str] = None,
               team_id: Optional[str] = None, skill: Optional[str] = None,
               page: int = 1, page_size: int = 25) -> dict:
    items = list(store[_AGENTS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if team_id:
        items = [i for i in items if i.get("team_id") == team_id]
    if skill:
        items = [i for i in items if skill in i.get("skills", {})]
    
    # Enhance with current workload and team name
    for item in items:
        item["current_workload"] = _get_agent_workload(store, item["id"])
        team = store[_TEAMS_COLLECTION].get(item.get("team_id"))
        item["team_name"] = team["name"] if team else ""
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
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
    agent = store[_AGENTS_COLLECTION].get(agent_id)
    if not agent:
        return None
    
    # Enhance with workload and team name
    agent = agent.copy()
    agent["current_workload"] = _get_agent_workload(store, agent_id)
    team = store[_TEAMS_COLLECTION].get(agent.get("team_id"))
    agent["team_name"] = team["name"] if team else ""
    
    return agent

def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store[_AGENTS_COLLECTION].get(agent_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate team_id if provided
    if "team_id" in update_data:
        team_id = update_data["team_id"]
        if team_id not in store[_TEAMS_COLLECTION]:
            return None  # Will trigger 404 in route handler
    
    # Validate skills if provided
    if "skills" in update_data:
        skills = update_data["skills"] or {}
        for skill, rating in skills.items():
            if not (1 <= rating <= 5):
                skills[skill] = max(1, min(5, rating))
        update_data["skills"] = skills
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update current workload and team name
    record["current_workload"] = _get_agent_workload(store, agent_id)
    team = store[_TEAMS_COLLECTION].get(record.get("team_id"))
    record["team_name"] = team["name"] if team else ""
    
    return record

# Team functions
def create_team(store: dict[str, Any], data: TeamCreateRequest) -> dict:
    # Check for unique name
    for existing_team in store[_TEAMS_COLLECTION].values():
        if existing_team["name"].lower() == data.name.lower():
            return None  # Will trigger 422 in route handler
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "agent_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAMS_COLLECTION][record_id] = record
    return record

def get_teams(store: dict[str, Any]) -> list[dict]:
    teams = list(store[_TEAMS_COLLECTION].values())
    
    # Calculate agent count for each team
    for team in teams:
        count = sum(1 for agent in store[_AGENTS_COLLECTION].values() 
                   if agent.get("team_id") == team["id"])
        team["agent_count"] = count
    
    # Sort by name
    teams.sort(key=lambda t: t.get("name", ""))
    
    return teams

def get_team(store: dict[str, Any], team_id: str) -> Optional[dict]:
    team = store[_TEAMS_COLLECTION].get(team_id)
    if not team:
        return None
    
    # Enhance with agent count
    team = team.copy()
    count = sum(1 for agent in store[_AGENTS_COLLECTION].values() 
               if agent.get("team_id") == team_id)
    team["agent_count"] = count
    
    return team

def update_team(store: dict[str, Any], team_id: str, data: TeamUpdateRequest) -> Optional[dict]:
    record = store[_TEAMS_COLLECTION].get(team_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if name is being changed
    if "name" in update_data:
        new_name = update_data["name"]
        for existing_id, existing_team in store[_TEAMS_COLLECTION].items():
            if (existing_id != team_id and 
                existing_team["name"].lower() == new_name.lower()):
                return None  # Will trigger 422 in route handler
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update agent count
    count = sum(1 for agent in store[_AGENTS_COLLECTION].values() 
               if agent.get("team_id") == team_id)
    record["agent_count"] = count
    
    return record

# Category functions
def get_categories(store: dict[str, Any]) -> list[dict]:
    return list(store[_CATEGORIES_COLLECTION].values())

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed categories
    if not store[_CATEGORIES_COLLECTION]:
        categories = [
            {
                "id": str(uuid.uuid4()),
                "name": "Hardware",
                "description": "Physical equipment issues including computers, monitors, and peripherals",
                "subcategories": ["Desktop Issues", "Laptop Problems", "Monitor Issues", "Keyboard/Mouse", "Printer Hardware"]
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Software",
                "description": "Application and system software related issues",
                "subcategories": ["Application Crashes", "Installation Issues", "License Problems", "Updates/Patches", "Configuration"]
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Network",
                "description": "Connectivity and network infrastructure problems",
                "subcategories": ["Internet Connectivity", "VPN Issues", "WiFi Problems", "File Sharing", "Network Drives"]
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Email & Collaboration",
                "description": "Email, messaging, and collaboration platform issues",
                "subcategories": ["Email Delivery", "Calendar Issues", "Teams/Slack", "Video Conferencing", "File Sync"]
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Security",
                "description": "Security-related incidents and access issues",
                "subcategories": ["Malware/Virus", "Phishing Attempts", "Security Alerts", "Suspicious Activity", "Data Breach"]
            }
        ]
        
        for category in categories:
            store[_CATEGORIES_COLLECTION][category["id"]] = category
    
    # Seed teams
    if not store[_TEAMS_COLLECTION]:
        team1_id = str(uuid.uuid4())
        team2_id = str(uuid.uuid4())
        team3_id = str(uuid.uuid4())
        
        teams = [
            {
                "id": team1_id,
                "name": "Desktop Support",
                "description": "Front-line support for hardware and basic software issues",
                "agent_count": 0,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": team2_id,
                "name": "Network Infrastructure", 
                "description": "Network connectivity and infrastructure support",
                "agent_count": 0,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": team3_id,
                "name": "Security Response",
                "description": "Information security and incident response team",
                "agent_count": 0,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
        ]
        
        for team in teams:
            store[_TEAMS_COLLECTION][team["id"]] = team
    
    # Seed agents
    if not store[_AGENTS_COLLECTION]:
        team_ids = list(store[_TEAMS_COLLECTION].keys())
        
        agents = [
            {
                "name": "Sarah Johnson",
                "email": "sarah.johnson@company.com",
                "team_id": team_ids[0],
                "level": "senior",
                "skills": {"hardware": 5, "software": 4, "printing": 5, "mobile": 3}
            },
            {
                "name": "Mike Chen", 
                "email": "mike.chen@company.com",
                "team_id": team_ids[1],
                "level": "expert",
                "skills": {"network": 5, "security": 4, "hardware": 3, "database": 4}
            },
            {
                "name": "Emily Rodriguez",
                "email": "emily.rodriguez@company.com", 
                "team_id": team_ids[0],
                "level": "mid",
                "skills": {"software": 4, "email_collaboration": 5, "mobile": 4, "printing": 3}
            },
            {
                "name": "David Kim",
                "email": "david.kim@company.com",
                "team_id": team_ids[2], 
                "level": "expert",
                "skills": {"security": 5, "network": 4, "database": 5, "software": 4}
            },
            {
                "name": "Lisa Thompson",
                "email": "lisa.thompson@company.com",
                "team_id": team_ids[0],
                "level": "junior", 
                "skills": {"hardware": 3, "software": 3, "email_collaboration": 4, "printing": 4}
            }
        ]
        
        for agent_data in agents:
            agent_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            agent = {
                "id": agent_id,
                **agent_data,
                "status": "available",
                "current_workload": 0,
                "created_at": now,
                "updated_at": now
            }
            
            # Add team name
            team = store[_TEAMS_COLLECTION].get(agent_data["team_id"])
            if team:
                agent["team_name"] = team["name"]
            
            store[_AGENTS_COLLECTION][agent_id] = agent
    
    # Seed tickets
    if not store[_TICKETS_COLLECTION]:
        agent_ids = list(store[_AGENTS_COLLECTION].keys())
        
        tickets_data = [
            {
                "requester_name": "John Smith",
                "requester_email": "john.smith@company.com",
                "requester_phone": "+1-555-0123",
                "department": "Marketing",
                "title": "Computer won't start after power outage",
                "description": "My desktop computer will not turn on after yesterday's power outage. I've tried pressing the power button multiple times but there's no response. The power LED on the monitor is working, so I know there's electricity to my desk.",
                "primary_category": "hardware",
                "secondary_category": "Desktop Issues",
                "affected_system": "Marketing Workstation #47",
                "impact": 25,
                "urgency": "high",
                "business_impact": "Cannot access marketing campaigns or create presentations for today's client meeting",
                "attempted_solutions": "Tried unplugging and plugging back in, checked power strip",
                "preferred_contact": "phone",
                "location": "Building A, Floor 3, Desk 47"
            },
            {
                "requester_name": "Maria Garcia", 
                "requester_email": "maria.garcia@company.com",
                "requester_phone": "+1-555-0156",
                "department": "Finance",
                "title": "Cannot access shared network drive",
                "description": "I'm unable to connect to our shared finance drive (\\\\fileserver\\finance) since this morning. Getting an error message that says 'Network path not found'. Other team members are experiencing the same issue.",
                "primary_category": "network", 
                "secondary_category": "Network Drives",
                "affected_system": "Finance Shared Drive",
                "impact": 45,
                "urgency": "critical",
                "business_impact": "Cannot access critical financial reports needed for month-end closing",
                "attempted_solutions": "Restarted computer, checked network connection, tried different paths",
                "preferred_contact": "email",
                "location": "Building B, Floor 2"
            },
            {
                "requester_name": "Robert Davis",
                "requester_email": "robert.davis@company.com", 
                "requester_phone": "+1-555-0189",
                "department": "HR",
                "title": "Suspicious email received",
                "description": "I received an email claiming to be from IT asking me to verify my password by clicking a link. The email looks suspicious and I didn't click anything, but wanted to report it as it might be a phishing attempt.",
                "primary_category": "security",
                "secondary_category": "Phishing Attempts", 
                "affected_system": "Email System",
                "impact": 15,
                "urgency": "medium",
                "business_impact": "Potential security risk if other employees fall for similar attempts",
                "attempted_solutions": "Marked as spam, did not click any links",
                "preferred_contact": "email",
                "location": "Building A, Floor 1"
            },
            {
                "requester_name": "Jennifer Wilson",
                "requester_email": "jennifer.wilson@company.com",
                "requester_phone": "+1-555-0167", 
                "department": "Sales",
                "title": "Outlook keeps crashing when opening attachments",
                "description": "Microsoft Outlook crashes every time I try to open email attachments, especially PDF files. This started happening after the recent Windows updates were installed. I can receive and send emails fine, but cannot access any attachments.",
                "primary_category": "software",
                "secondary_category": "Application Crashes",
                "affected_system": "Microsoft Outlook 2021",
                "impact": 20,
                "urgency": "medium", 
                "business_impact": "Cannot review client contracts and proposals sent via email",
                "attempted_solutions": "Restarted Outlook, tried saving attachments first then opening",
                "preferred_contact": "phone",
                "location": "Building A, Floor 4"
            }
        ]
        
        for i, ticket_data in enumerate(tickets_data):
            from src.schemas import TicketCreateRequest
            ticket_request = TicketCreateRequest(**ticket_data)
            ticket = create_ticket(store, ticket_request)
            
            # Assign some tickets to agents for testing
            if i < 2 and agent_ids:
                ticket["assigned_agent_id"] = agent_ids[i]
                ticket["status"] = "in_progress" if i == 0 else "assigned"
                agent = store[_AGENTS_COLLECTION].get(agent_ids[i])
                if agent:
                    ticket["assigned_agent_name"] = agent["name"]