import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from src.schemas import TicketCreateRequest, TicketUpdateRequest, CommentCreateRequest, EscalationRequest, TeamCreateRequest, TeamUpdateRequest
from src.database import get_store

_TICKETS_COLLECTION = "tickets"
_COMMENTS_COLLECTION = "comments"
_TEAMS_COLLECTION = "teams"

def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store[_TICKETS_COLLECTION])
    return f"TKT-{count + 1:04d}"

def _calculate_priority(impact: str, urgency: str) -> str:
    """Calculate priority based on impact and urgency matrix"""
    if urgency == "critical":
        if impact in ["revenue", "organization"]:
            return "critical"
        else:
            return "high"
    elif urgency == "high":
        if impact == "revenue":
            return "critical"
        elif impact == "organization":
            return "high"
        else:
            return "medium"
    elif urgency == "medium":
        if impact in ["revenue", "organization"]:
            return "high"
        elif impact == "department":
            return "medium"
        else:
            return "low"
    else:  # urgency == "low"
        if impact == "revenue":
            return "medium"
        else:
            return "low"

def _calculate_sla_due(priority: str, created_at: datetime) -> datetime:
    """Calculate SLA due date based on priority"""
    if priority == "critical":
        return created_at + timedelta(minutes=30)
    elif priority == "high":
        return created_at + timedelta(hours=2)
    elif priority == "medium":
        return created_at + timedelta(hours=4)
    else:  # low
        return created_at + timedelta(hours=24)

def _detect_category(title: str, description: str) -> str:
    """Auto-detect category based on keywords"""
    text = (title + " " + description).lower()
    
    # Technical keywords
    if any(word in text for word in ["login", "password", "access", "error", "bug", "system", "server", "api"]):
        return "technical"
    
    # Billing keywords
    if any(word in text for word in ["invoice", "billing", "payment", "charge", "refund", "subscription"]):
        return "billing"
    
    # Account keywords  
    if any(word in text for word in ["user", "profile", "permissions", "account", "settings"]):
        return "account"
    
    return "other"

def _find_team_for_assignment(store: dict[str, Any], category: str, priority: str) -> Optional[str]:
    """Find appropriate team based on category and priority"""
    teams = list(store[_TEAMS_COLLECTION].values())
    
    # Filter by category
    matching_teams = [t for t in teams if t["category"] == category]
    if not matching_teams:
        # Fallback to general teams
        matching_teams = [t for t in teams if t["category"] == "general"]
    
    if not matching_teams:
        return None
    
    # For critical tickets, prefer higher escalation levels
    if priority == "critical":
        high_level_teams = [t for t in matching_teams if t.get("escalation_level", 1) >= 2]
        if high_level_teams:
            matching_teams = high_level_teams
    
    # Find team with lowest workload
    best_team = min(matching_teams, key=lambda t: t.get("current_workload", 0))
    return best_team["id"]

def _compute_team_workload(store: dict[str, Any], team_id: str) -> int:
    """Compute current workload for a team"""
    tickets = list(store[_TICKETS_COLLECTION].values())
    return len([t for t in tickets if t.get("assigned_team_id") == team_id and t["status"] not in ["resolved", "closed"]])

def _get_team_name(store: dict[str, Any], team_id: str) -> Optional[str]:
    """Get team name by ID"""
    team = store[_TEAMS_COLLECTION].get(team_id)
    return team["name"] if team else None

# Ticket functions
def create_ticket(store: dict[str, Any], data: TicketCreateRequest) -> dict:
    ticket_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-detect category if not provided
    category = data.category or _detect_category(data.title, data.description)
    
    # Calculate priority from impact and urgency
    priority = _calculate_priority(data.impact, data.urgency)
    
    # Calculate SLA due date
    sla_due_at = _calculate_sla_due(priority, now)
    
    # Find appropriate team
    assigned_team_id = _find_team_for_assignment(store, category, priority)
    
    ticket = {
        "id": ticket_id,
        "ticket_number": _next_ticket_number(store),
        "requester_email": data.requester_email,
        "requester_phone": data.requester_phone,
        "title": data.title,
        "description": data.description,
        "status": "submitted",
        "impact": data.impact,
        "urgency": data.urgency,
        "priority": priority,
        "category": category,
        "subcategory": data.subcategory,
        "system_affected": data.system_affected,
        "error_codes": data.error_codes,
        "account_number": data.account_number,
        "department": data.department,
        "assigned_team_id": assigned_team_id,
        "assigned_team_name": _get_team_name(store, assigned_team_id) if assigned_team_id else None,
        "assigned_agent": None,
        "sla_due_at": sla_due_at,
        "resolution": None,
        "internal_notes": None,
        "comments": [],
        "created_at": now,
        "updated_at": now
    }
    
    store[_TICKETS_COLLECTION][ticket_id] = ticket
    
    # Update team workload
    if assigned_team_id and assigned_team_id in store[_TEAMS_COLLECTION]:
        store[_TEAMS_COLLECTION][assigned_team_id]["current_workload"] = _compute_team_workload(store, assigned_team_id)
    
    return ticket

def get_tickets(store: dict[str, Any], status: str = None, category: str = None, 
                priority: str = None, assigned_team: str = None, search: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    tickets = list(store[_TICKETS_COLLECTION].values())
    
    # Apply filters
    if status:
        tickets = [t for t in tickets if t.get("status") == status]
    if category:
        tickets = [t for t in tickets if t.get("category") == category]
    if priority:
        tickets = [t for t in tickets if t.get("priority") == priority]
    if assigned_team:
        tickets = [t for t in tickets if t.get("assigned_team_id") == assigned_team]
    if search:
        search_lower = search.lower()
        tickets = [t for t in tickets if 
                  search_lower in t.get("title", "").lower() or 
                  search_lower in t.get("description", "").lower()]
    
    # Sort by created_at descending
    tickets.sort(key=lambda t: t.get("created_at", datetime.min), reverse=True)
    
    # Enhance with team names and comments
    for ticket in tickets:
        if ticket.get("assigned_team_id"):
            ticket["assigned_team_name"] = _get_team_name(store, ticket["assigned_team_id"])
        
        # Add comments
        ticket_comments = [c for c in store[_COMMENTS_COLLECTION].values() if c.get("ticket_id") == ticket["id"]]
        ticket_comments.sort(key=lambda c: c.get("created_at", datetime.min))
        ticket["comments"] = ticket_comments
    
    # Paginate
    total = len(tickets)
    start = (page - 1) * page_size
    paginated = tickets[start:start + page_size]
    
    return {
        "tickets": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Enhance with team name and comments
    if ticket.get("assigned_team_id"):
        ticket["assigned_team_name"] = _get_team_name(store, ticket["assigned_team_id"])
    
    ticket_comments = [c for c in store[_COMMENTS_COLLECTION].values() if c.get("ticket_id") == ticket_id]
    ticket_comments.sort(key=lambda c: c.get("created_at", datetime.min))
    ticket["comments"] = ticket_comments
    
    return ticket

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    old_team_id = ticket.get("assigned_team_id")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "assigned_team_id" and value:
            # Verify team exists
            if value not in store[_TEAMS_COLLECTION]:
                continue  # Skip invalid team assignment
        ticket[field] = value
    
    ticket["updated_at"] = datetime.utcnow()
    
    # Recalculate SLA if priority changed
    if "priority" in update_data:
        ticket["sla_due_at"] = _calculate_sla_due(ticket["priority"], ticket["created_at"])
    
    # Update team name if team changed
    if ticket.get("assigned_team_id"):
        ticket["assigned_team_name"] = _get_team_name(store, ticket["assigned_team_id"])
    
    # Update workload for old and new teams
    if old_team_id and old_team_id in store[_TEAMS_COLLECTION]:
        store[_TEAMS_COLLECTION][old_team_id]["current_workload"] = _compute_team_workload(store, old_team_id)
    
    new_team_id = ticket.get("assigned_team_id")
    if new_team_id and new_team_id in store[_TEAMS_COLLECTION]:
        store[_TEAMS_COLLECTION][new_team_id]["current_workload"] = _compute_team_workload(store, new_team_id)
    
    return ticket

def add_ticket_comment(store: dict[str, Any], ticket_id: str, data: CommentCreateRequest) -> Optional[dict]:
    if ticket_id not in store[_TICKETS_COLLECTION]:
        return None
    
    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    comment = {
        "id": comment_id,
        "ticket_id": ticket_id,
        "content": data.content,
        "author_type": data.author_type,
        "author_name": data.author_name,
        "is_internal": data.is_internal,
        "created_at": now
    }
    
    store[_COMMENTS_COLLECTION][comment_id] = comment
    
    # Update ticket timestamp
    store[_TICKETS_COLLECTION][ticket_id]["updated_at"] = now
    
    return comment

def escalate_ticket(store: dict[str, Any], ticket_id: str, data: EscalationRequest) -> Optional[dict]:
    ticket = store[_TICKETS_COLLECTION].get(ticket_id)
    if not ticket:
        return None
    
    # Find escalation target team
    current_level = 1
    if ticket.get("assigned_team_id"):
        current_team = store[_TEAMS_COLLECTION].get(ticket["assigned_team_id"])
        if current_team:
            current_level = current_team.get("escalation_level", 1)
    
    target_level = data.target_level or min(current_level + 1, 3)
    
    # Find team at target escalation level
    teams = list(store[_TEAMS_COLLECTION].values())
    escalation_teams = [t for t in teams if t.get("escalation_level") == target_level]
    
    if escalation_teams:
        # Assign to team with lowest workload at target level
        target_team = min(escalation_teams, key=lambda t: t.get("current_workload", 0))
        old_team_id = ticket.get("assigned_team_id")
        
        ticket["assigned_team_id"] = target_team["id"]
        ticket["assigned_team_name"] = target_team["name"]
        ticket["priority"] = "high" if target_level > 1 else ticket["priority"]
        
        # Update internal notes
        escalation_note = f"Escalated to Level {target_level}. Reason: {data.reason}. Notes: {data.handoff_notes}"
        current_notes = ticket.get("internal_notes", "")
        ticket["internal_notes"] = f"{current_notes}\n{escalation_note}" if current_notes else escalation_note
        
        ticket["updated_at"] = datetime.utcnow()
        
        # Update team workloads
        if old_team_id and old_team_id in store[_TEAMS_COLLECTION]:
            store[_TEAMS_COLLECTION][old_team_id]["current_workload"] = _compute_team_workload(store, old_team_id)
        store[_TEAMS_COLLECTION][target_team["id"]]["current_workload"] = _compute_team_workload(store, target_team["id"])
    
    return ticket

# Team functions
def create_team(store: dict[str, Any], data: TeamCreateRequest) -> dict:
    # Check for duplicate name
    existing_teams = list(store[_TEAMS_COLLECTION].values())
    if any(t["name"].lower() == data.name.lower() for t in existing_teams):
        raise ValueError("Team name already exists")
    
    team_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    team = {
        "id": team_id,
        "name": data.name,
        "category": data.category,
        "capacity": data.capacity,
        "current_workload": 0,
        "coverage_hours": data.coverage_hours or "business_hours",
        "escalation_level": data.escalation_level,
        "created_at": now,
        "updated_at": now
    }
    
    store[_TEAMS_COLLECTION][team_id] = team
    return team

def get_teams(store: dict[str, Any]) -> List[dict]:
    teams = list(store[_TEAMS_COLLECTION].values())
    
    # Update current workloads
    for team in teams:
        team["current_workload"] = _compute_team_workload(store, team["id"])
    
    return teams

def get_team(store: dict[str, Any], team_id: str) -> Optional[dict]:
    team = store[_TEAMS_COLLECTION].get(team_id)
    if not team:
        return None
    
    # Update current workload
    team["current_workload"] = _compute_team_workload(store, team_id)
    return team

def update_team(store: dict[str, Any], team_id: str, data: TeamUpdateRequest) -> Optional[dict]:
    team = store[_TEAMS_COLLECTION].get(team_id)
    if not team:
        return None
    
    # Check for duplicate name if updating name
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        existing_teams = list(store[_TEAMS_COLLECTION].values())
        if any(t["name"].lower() == update_data["name"].lower() and t["id"] != team_id for t in existing_teams):
            raise ValueError("Team name already exists")
    
    # Update fields
    for field, value in update_data.items():
        team[field] = value
    
    team["updated_at"] = datetime.utcnow()
    team["current_workload"] = _compute_team_workload(store, team_id)
    
    return team

def delete_team(store: dict[str, Any], team_id: str) -> bool:
    if team_id not in store[_TEAMS_COLLECTION]:
        return False
    
    # Find or create general support team for reassignment
    teams = list(store[_TEAMS_COLLECTION].values())
    general_team = next((t for t in teams if t["category"] == "general" and t["id"] != team_id), None)
    
    if not general_team:
        # Create a default general team
        general_team = create_team(store, TeamCreateRequest(
            name="General Support",
            category="general", 
            capacity=10,
            escalation_level=1
        ))
    
    # Reassign all tickets to general team
    tickets = list(store[_TICKETS_COLLECTION].values())
    for ticket in tickets:
        if ticket.get("assigned_team_id") == team_id:
            ticket["assigned_team_id"] = general_team["id"]
            ticket["assigned_team_name"] = general_team["name"]
            ticket["updated_at"] = datetime.utcnow()
    
    # Delete the team
    del store[_TEAMS_COLLECTION][team_id]
    
    # Update workloads
    general_team["current_workload"] = _compute_team_workload(store, general_team["id"])
    
    return True

# Analytics functions
def get_analytics_metrics(store: dict[str, Any], start_date: Optional[date] = None, 
                         end_date: Optional[date] = None, team_id: Optional[str] = None) -> dict:
    tickets = list(store[_TICKETS_COLLECTION].values())
    
    # Filter by date range
    if start_date:
        tickets = [t for t in tickets if t["created_at"].date() >= start_date]
    if end_date:
        tickets = [t for t in tickets if t["created_at"].date() <= end_date]
    
    # Filter by team
    if team_id:
        tickets = [t for t in tickets if t.get("assigned_team_id") == team_id]
    
    total_tickets = len(tickets)
    if total_tickets == 0:
        return {
            "sla_compliance": 0.0,
            "avg_resolution_time": 0.0,
            "ticket_volume": 0,
            "first_contact_resolution": 0.0,
            "csat_score": 4.2,
            "escalation_rate": 0.0,
            "category_breakdown": {},
            "team_performance": []
        }
    
    # SLA compliance
    sla_compliant = 0
    total_resolved = 0
    resolution_times = []
    
    for ticket in tickets:
        if ticket["status"] in ["resolved", "closed"]:
            total_resolved += 1
            resolution_time = (ticket["updated_at"] - ticket["created_at"]).total_seconds() / 3600  # hours
            resolution_times.append(resolution_time)
            
            # Check SLA compliance
            if ticket.get("sla_due_at") and ticket["updated_at"] <= ticket["sla_due_at"]:
                sla_compliant += 1
    
    sla_compliance = (sla_compliant / total_resolved) if total_resolved > 0 else 0.0
    avg_resolution_time = sum(resolution_times) / len(resolution_times) if resolution_times else 0.0
    
    # First contact resolution (simulate based on comments)
    fcr_tickets = 0
    for ticket in tickets:
        if ticket["status"] in ["resolved", "closed"]:
            comments = [c for c in store[_COMMENTS_COLLECTION].values() if c["ticket_id"] == ticket["id"]]
            agent_comments = [c for c in comments if c["author_type"] == "agent"]
            if len(agent_comments) <= 1:  # Resolved with minimal back-and-forth
                fcr_tickets += 1
    
    fcr_rate = (fcr_tickets / total_resolved) if total_resolved > 0 else 0.0
    
    # Category breakdown
    category_breakdown = {}
    for ticket in tickets:
        category = ticket.get("category", "other")
        category_breakdown[category] = category_breakdown.get(category, 0) + 1
    
    # Escalation rate (simulate)
    escalated_tickets = len([t for t in tickets if "escalated" in t.get("internal_notes", "").lower()])
    escalation_rate = (escalated_tickets / total_tickets) if total_tickets > 0 else 0.0
    
    # Team performance
    team_performance = []
    teams = store[_TEAMS_COLLECTION]
    for team_id, team in teams.items():
        team_tickets = [t for t in tickets if t.get("assigned_team_id") == team_id]
        if team_tickets:
            team_resolved = [t for t in team_tickets if t["status"] in ["resolved", "closed"]]
            team_resolution_times = []
            for t in team_resolved:
                resolution_time = (t["updated_at"] - t["created_at"]).total_seconds() / 3600
                team_resolution_times.append(resolution_time)
            
            avg_resolution = sum(team_resolution_times) / len(team_resolution_times) if team_resolution_times else 0.0
            
            team_performance.append({
                "team_name": team["name"],
                "tickets_handled": len(team_tickets),
                "avg_resolution": round(avg_resolution, 2)
            })
    
    return {
        "sla_compliance": round(sla_compliance, 3),
        "avg_resolution_time": round(avg_resolution_time, 2),
        "ticket_volume": total_tickets,
        "first_contact_resolution": round(fcr_rate, 3),
        "csat_score": 4.2,  # Simulated
        "escalation_rate": round(escalation_rate, 3),
        "category_breakdown": category_breakdown,
        "team_performance": team_performance
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_TEAMS_COLLECTION]:
        return  # Already seeded
    
    # Create teams first
    teams_data = [
        {
            "name": "Technical Support L1",
            "category": "technical",
            "capacity": 15,
            "coverage_hours": "24x7",
            "escalation_level": 1
        },
        {
            "name": "Technical Support L2", 
            "category": "technical",
            "capacity": 8,
            "coverage_hours": "business_hours",
            "escalation_level": 2
        },
        {
            "name": "Billing Support",
            "category": "billing", 
            "capacity": 10,
            "coverage_hours": "business_hours",
            "escalation_level": 1
        },
        {
            "name": "Account Management",
            "category": "account",
            "capacity": 5,
            "coverage_hours": "business_hours", 
            "escalation_level": 2
        },
        {
            "name": "General Support",
            "category": "general",
            "capacity": 12,
            "coverage_hours": "24x7",
            "escalation_level": 1
        }
    ]
    
    created_teams = []
    for team_data in teams_data:
        team = create_team(store, TeamCreateRequest(**team_data))
        created_teams.append(team)
    
    # Create sample tickets
    sample_tickets = [
        {
            "requester_email": "john.doe@company.com",
            "requester_phone": "+1-555-0123",
            "title": "Unable to login to dashboard",
            "description": "I'm getting a 'Invalid credentials' error when trying to log into the customer dashboard. I've tried resetting my password but the issue persists.",
            "impact": "single_user",
            "urgency": "high",
            "category": "technical",
            "system_affected": "Customer Dashboard"
        },
        {
            "requester_email": "sarah.smith@enterprise.com", 
            "requester_phone": "+1-555-0456",
            "title": "Billing discrepancy on invoice #INV-2024-001",
            "description": "Our latest invoice shows charges for services we cancelled last month. The amount appears to be $500 more than expected based on our current subscription.",
            "impact": "department",
            "urgency": "medium",
            "category": "billing",
            "account_number": "ACC-789123"
        },
        {
            "requester_email": "mike.wilson@startup.io",
            "requester_phone": "+1-555-0789",
            "title": "API returning 500 errors for payment processing",
            "description": "Our production payment API started returning HTTP 500 errors approximately 2 hours ago. This is affecting all customer transactions and causing significant revenue loss.",
            "impact": "revenue",
            "urgency": "critical", 
            "category": "technical",
            "system_affected": "Payment API",
            "error_codes": "HTTP 500, API_ERROR_001"
        },
        {
            "requester_email": "lisa.brown@corp.com",
            "requester_phone": "+1-555-0321", 
            "title": "Need to update user permissions for new team member",
            "description": "We hired a new team member and need to set up their account with appropriate access permissions for our departmental resources.",
            "impact": "single_user",
            "urgency": "low",
            "category": "account",
            "department": "Marketing"
        }
    ]
    
    for ticket_data in sample_tickets:
        create_ticket(store, TicketCreateRequest(**ticket_data))
    
    # Add some comments to tickets
    tickets = list(store[_TICKETS_COLLECTION].values())
    if tickets:
        # Add comment to first ticket
        add_ticket_comment(store, tickets[0]["id"], CommentCreateRequest(
            content="I've checked our authentication service and can see failed login attempts from your IP. Let me reset your session and generate a new temporary password.",
            author_type="agent",
            author_name="Tech Support Agent"
        ))
        
        # Add customer response
        add_ticket_comment(store, tickets[0]["id"], CommentCreateRequest(
            content="Thank you for the quick response! The temporary password worked and I was able to log in successfully.",
            author_type="customer",
            author_name="John Doe"
        ))