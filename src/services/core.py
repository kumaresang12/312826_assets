import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    TicketCreateRequest, TicketUpdateRequest, EscalateTicketRequest,
    CustomerCreateRequest, CustomerUpdateRequest
)
from src.database import get_store

# SLA Configuration Matrix (in hours)
SLA_MATRIX = {
    "P1": {
        "Enterprise": {"response": 0.25, "resolution": 2},     # 15 min, 2 hours
        "Premium": {"response": 0.5, "resolution": 4},        # 30 min, 4 hours
        "Standard": {"response": 1, "resolution": 8},         # 1 hour, 8 hours
        "Basic": {"response": 2, "resolution": 24}            # 2 hours, 24 hours
    },
    "P2": {
        "Enterprise": {"response": 1, "resolution": 8},       # 1 hour, 8 hours
        "Premium": {"response": 2, "resolution": 12},         # 2 hours, 12 hours
        "Standard": {"response": 4, "resolution": 24},        # 4 hours, 24 hours
        "Basic": {"response": 8, "resolution": 48}            # 8 hours, 48 hours
    },
    "P3": {
        "Enterprise": {"response": 4, "resolution": 24},      # 4 hours, 24 hours
        "Premium": {"response": 8, "resolution": 48},         # 8 hours, 48 hours
        "Standard": {"response": 24, "resolution": 72},       # 24 hours, 72 hours
        "Basic": {"response": 48, "resolution": 168}          # 48 hours, 168 hours
    },
    "P4": {
        "Enterprise": {"response": 8, "resolution": 72},      # 8 hours, 72 hours
        "Premium": {"response": 24, "resolution": 168},       # 24 hours, 168 hours
        "Standard": {"response": 72, "resolution": 336},      # 72 hours, 336 hours
        "Basic": {"response": 168, "resolution": 720}         # 168 hours, 720 hours
    }
}

TEAM_ASSIGNMENTS = {
    "CORE": "PRODUCT_CORE",
    "APP": "PRODUCT_APP", 
    "INT": "INTEGRATION_SUPPORT",
    "INFRA": "INFRA_CRITICAL",
    "DATA": "DATA_ENGINEERING",
    "SEC": "SECURITY_CRITICAL"
}

def _next_ticket_number(store: dict[str, Any]) -> str:
    """Generate next sequential ticket number."""
    count = len(store["tickets"])
    return f"TKT-{count + 1:06d}"

def _compute_sla_times(created_at: datetime, priority: str, customer_tier: str) -> tuple[datetime, datetime]:
    """Compute SLA response and resolution due times."""
    sla = SLA_MATRIX[priority][customer_tier]
    response_due = created_at + timedelta(hours=sla["response"])
    resolution_due = created_at + timedelta(hours=sla["resolution"])
    return response_due, resolution_due

def _compute_sla_breaches(created_at: datetime, status: str, sla_response_due: datetime, sla_resolution_due: datetime) -> tuple[bool, bool]:
    """Compute SLA breach flags based on current time and ticket status."""
    now = datetime.utcnow()
    
    # Response breach: if still 'open' past response due time
    response_breached = status == "open" and now > sla_response_due
    
    # Resolution breach: if not resolved/closed past resolution due time
    resolution_breached = status not in ["resolved", "closed"] and now > sla_resolution_due
    
    return response_breached, resolution_breached

def _enrich_ticket_with_customer_data(store: dict[str, Any], ticket: dict) -> dict:
    """Add customer information to ticket response."""
    customer = store["customers"].get(ticket["customer_id"])
    if not customer:
        # Return ticket with minimal customer info if customer not found
        ticket_copy = ticket.copy()
        ticket_copy.update({
            "customer_name": "Unknown Customer",
            "customer_tier": "Basic",
            "sla_response_breached": False,
            "sla_resolution_breached": False
        })
        return ticket_copy
    
    # Compute SLA breaches
    response_breached, resolution_breached = _compute_sla_breaches(
        ticket["created_at"], ticket["status"], 
        ticket["sla_response_due"], ticket["sla_resolution_due"]
    )
    
    ticket_copy = ticket.copy()
    ticket_copy.update({
        "customer_name": customer["name"],
        "customer_tier": customer["tier"],
        "sla_response_breached": response_breached,
        "sla_resolution_breached": resolution_breached
    })
    return ticket_copy

def _update_customer_ticket_counts(store: dict[str, Any], customer_id: str):
    """Recalculate ticket counts for a customer."""
    if customer_id not in store["customers"]:
        return
    
    tickets = list(store["tickets"].values())
    customer_tickets = [t for t in tickets if t["customer_id"] == customer_id]
    
    total_tickets = len(customer_tickets)
    open_tickets = len([t for t in customer_tickets if t["status"] in ["open", "in_progress"]])
    
    store["customers"][customer_id]["total_tickets"] = total_tickets
    store["customers"][customer_id]["open_tickets"] = open_tickets
    store["customers"][customer_id]["updated_at"] = datetime.utcnow()

# Ticket CRUD Operations
def create_ticket(store: dict[str, Any], data: TicketCreateRequest) -> dict:
    # Validate customer exists
    customer = store["customers"].get(data.customer_id)
    if not customer:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Compute SLA times
    response_due, resolution_due = _compute_sla_times(now, data.priority, customer["tier"])
    
    # Auto-assign team based on product category
    assigned_team = TEAM_ASSIGNMENTS.get(data.product_category)
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "customer_id": data.customer_id,
        "issue_summary": data.issue_summary,
        "description": data.description,
        "status": "open",
        "priority": data.priority,
        "product_category": data.product_category,
        "assigned_team": assigned_team,
        "assigned_agent": None,
        "escalation_level": 1,
        "affected_users_count": data.affected_users_count,
        "revenue_impact_per_hour": data.revenue_impact_per_hour,
        "workaround_attempted": data.workaround_attempted,
        "environment": data.environment,
        "product_version": data.product_version,
        "sla_response_due": response_due,
        "sla_resolution_due": resolution_due,
        "resolution_notes": None,
        "internal_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tickets"][record_id] = record
    _update_customer_ticket_counts(store, data.customer_id)
    
    return _enrich_ticket_with_customer_data(store, record)

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    return _enrich_ticket_with_customer_data(store, ticket)

def get_tickets(store: dict[str, Any], status: str = None, priority: str = None,
                assigned_team: str = None, customer_tier: str = None, search: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    tickets = list(store["tickets"].values())
    
    # Apply filters
    if status:
        tickets = [t for t in tickets if t.get("status") == status]
    
    if priority:
        tickets = [t for t in tickets if t.get("priority") == priority]
    
    if assigned_team:
        tickets = [t for t in tickets if t.get("assigned_team") == assigned_team]
    
    if customer_tier:
        # Filter by customer tier - need to join with customers
        customer_ids = [cid for cid, customer in store["customers"].items() 
                       if customer.get("tier") == customer_tier]
        tickets = [t for t in tickets if t.get("customer_id") in customer_ids]
    
    if search:
        search_lower = search.lower()
        filtered_tickets = []
        for ticket in tickets:
            # Search in issue_summary, description, and ticket_number
            searchable_text = f"{ticket.get('issue_summary', '')} {ticket.get('description', '')} {ticket.get('ticket_number', '')}"
            if search_lower in searchable_text.lower():
                filtered_tickets.append(ticket)
        tickets = filtered_tickets
    
    # Sort by created_at desc
    tickets.sort(key=lambda t: t.get("created_at") or datetime.min, reverse=True)
    
    # Pagination
    total = len(tickets)
    start = (page - 1) * page_size
    paginated_tickets = tickets[start:start + page_size]
    
    # Enrich with customer data
    enriched_tickets = [_enrich_ticket_with_customer_data(store, t) for t in paginated_tickets]
    
    return {
        "tickets": enriched_tickets,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdateRequest) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    # Get customer for SLA recalculation if priority changes
    customer = store["customers"].get(ticket["customer_id"])
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Update fields
    for field, value in update_data.items():
        if field in ["status", "assigned_team", "assigned_agent", "priority", "resolution_notes", "internal_notes"]:
            ticket[field] = value
    
    # Recalculate SLA times if priority changed and customer exists
    if "priority" in update_data and customer:
        response_due, resolution_due = _compute_sla_times(
            ticket["created_at"], update_data["priority"], customer["tier"]
        )
        ticket["sla_response_due"] = response_due
        ticket["sla_resolution_due"] = resolution_due
    
    ticket["updated_at"] = datetime.utcnow()
    
    # Update customer ticket counts if status changed
    if "status" in update_data:
        _update_customer_ticket_counts(store, ticket["customer_id"])
    
    return _enrich_ticket_with_customer_data(store, ticket)

def escalate_ticket(store: dict[str, Any], ticket_id: str, data: EscalateTicketRequest) -> Optional[dict]:
    ticket = store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    # Increment escalation level (max 5)
    current_level = ticket.get("escalation_level", 1)
    new_level = min(current_level + 1, 5)
    ticket["escalation_level"] = new_level
    
    # Add escalation notes
    escalation_note = f"ESCALATED to Level {new_level} - Reason: {data.reason}"
    if data.notes:
        escalation_note += f" | Notes: {data.notes}"
    
    existing_notes = ticket.get("internal_notes") or ""
    if existing_notes:
        ticket["internal_notes"] = f"{existing_notes}\n\n{escalation_note}"
    else:
        ticket["internal_notes"] = escalation_note
    
    # Update assigned team based on escalation level
    escalation_teams = {
        2: "ESCALATION_L2",
        3: "ESCALATION_L3", 
        4: "MANAGEMENT",
        5: "EXECUTIVE"
    }
    if new_level in escalation_teams:
        ticket["assigned_team"] = escalation_teams[new_level]
    
    ticket["updated_at"] = datetime.utcnow()
    
    return _enrich_ticket_with_customer_data(store, ticket)

# Customer CRUD Operations
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    # Check email uniqueness
    existing_emails = [c["email"] for c in store["customers"].values()]
    if data.email in existing_emails:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "company": data.company,
        "department": data.department,
        "title": data.title,
        "tier": data.tier,
        "contract_type": data.contract_type,
        "industry": data.industry,
        "annual_revenue": data.annual_revenue,
        "health_score": data.health_score,
        "total_tickets": 0,
        "open_tickets": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store["customers"][record_id] = record
    return record

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store["customers"].get(customer_id)
    if not customer:
        return None
    
    # Recalculate ticket counts for current response
    _update_customer_ticket_counts(store, customer_id)
    return store["customers"][customer_id]

def get_customers(store: dict[str, Any], tier: str = None, search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    customers = list(store["customers"].values())
    
    # Apply filters
    if tier:
        customers = [c for c in customers if c.get("tier") == tier]
    
    if search:
        search_lower = search.lower()
        filtered_customers = []
        for customer in customers:
            searchable_text = f"{customer.get('name', '')} {customer.get('email', '')} {customer.get('company', '')}"
            if search_lower in searchable_text.lower():
                filtered_customers.append(customer)
        customers = filtered_customers
    
    # Sort by name ascending
    customers.sort(key=lambda c: c.get("name") or "")
    
    # Update ticket counts for all customers in the result
    for customer in customers:
        _update_customer_ticket_counts(store, customer["id"])
    
    # Pagination
    total = len(customers)
    start = (page - 1) * page_size
    paginated_customers = customers[start:start + page_size]
    
    return {
        "customers": paginated_customers,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    customer = store["customers"].get(customer_id)
    if not customer:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        existing_emails = [c["email"] for cid, c in store["customers"].items() if cid != customer_id]
        if update_data["email"] in existing_emails:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    for field, value in update_data.items():
        customer[field] = value
    
    customer["updated_at"] = datetime.utcnow()
    
    # Recalculate ticket counts
    _update_customer_ticket_counts(store, customer_id)
    
    return customer

# SLA Dashboard
def get_sla_dashboard(store: dict[str, Any], time_range: str = "today") -> dict:
    tickets = list(store["tickets"].values())
    now = datetime.utcnow()
    
    # Filter by time range
    if time_range == "today":
        start_time = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif time_range == "week":
        start_time = now - timedelta(days=7)
    elif time_range == "month":
        start_time = now - timedelta(days=30)
    else:
        start_time = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    filtered_tickets = [t for t in tickets if t["created_at"] >= start_time]
    
    # Basic counts
    total_tickets = len(filtered_tickets)
    open_tickets = len([t for t in filtered_tickets if t["status"] in ["open", "in_progress"]])
    
    # Calculate SLA metrics
    response_breached_count = 0
    resolution_breached_count = 0
    at_risk_count = 0
    response_times = []
    resolution_times = []
    
    for ticket in filtered_tickets:
        # Compute current breach status
        response_breached, resolution_breached = _compute_sla_breaches(
            ticket["created_at"], ticket["status"],
            ticket["sla_response_due"], ticket["sla_resolution_due"]
        )
        
        if response_breached:
            response_breached_count += 1
        if resolution_breached:
            resolution_breached_count += 1
        
        # At risk: within 30 minutes of SLA breach
        if ticket["status"] not in ["resolved", "closed"]:
            time_to_resolution_breach = (ticket["sla_resolution_due"] - now).total_seconds() / 60
            if 0 < time_to_resolution_breach <= 30:
                at_risk_count += 1
        
        # Response time calculation
        if ticket["status"] != "open":
            response_time_minutes = (ticket["updated_at"] - ticket["created_at"]).total_seconds() / 60
            response_times.append(response_time_minutes)
        
        # Resolution time calculation
        if ticket["status"] in ["resolved", "closed"]:
            resolution_time_hours = (ticket["updated_at"] - ticket["created_at"]).total_seconds() / 3600
            resolution_times.append(resolution_time_hours)
    
    # Calculate percentages and averages
    response_sla_met_pct = 100.0 if not filtered_tickets else ((len(filtered_tickets) - response_breached_count) / len(filtered_tickets)) * 100
    resolution_sla_met_pct = 100.0 if not filtered_tickets else ((len(filtered_tickets) - resolution_breached_count) / len(filtered_tickets)) * 100
    
    avg_response_time = sum(response_times) / len(response_times) if response_times else 0
    avg_resolution_time = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    # Priority distribution
    priority_dist = {"P1": 0, "P2": 0, "P3": 0, "P4": 0}
    for ticket in filtered_tickets:
        priority = ticket.get("priority", "P4")
        if priority in priority_dist:
            priority_dist[priority] += 1
    
    # Team workload
    team_workload = {}
    for ticket in filtered_tickets:
        if ticket["status"] in ["open", "in_progress"]:
            team = ticket.get("assigned_team", "Unassigned")
            if team not in team_workload:
                team_workload[team] = {"count": 0, "total_age_hours": 0}
            
            team_workload[team]["count"] += 1
            age_hours = (now - ticket["created_at"]).total_seconds() / 3600
            team_workload[team]["total_age_hours"] += age_hours
    
    team_workload_list = []
    for team, data in team_workload.items():
        avg_age = data["total_age_hours"] / data["count"] if data["count"] > 0 else 0
        team_workload_list.append({
            "team_name": team,
            "open_tickets": data["count"],
            "avg_age_hours": round(avg_age, 2)
        })
    
    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "at_risk_tickets": at_risk_count,
        "breached_tickets": response_breached_count + resolution_breached_count,
        "response_sla_met_percentage": round(response_sla_met_pct, 2),
        "resolution_sla_met_percentage": round(resolution_sla_met_pct, 2),
        "average_response_time_minutes": round(avg_response_time, 2),
        "average_resolution_time_hours": round(avg_resolution_time, 2),
        "priority_distribution": priority_dist,
        "team_workload": team_workload_list
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed customers first (tickets depend on customers)
    if not store["customers"]:
        customers_data = [
            {
                "name": "Alice Johnson",
                "email": "alice.johnson@acmecorp.com",
                "phone": "+1-555-0101",
                "company": "Acme Corporation",
                "department": "IT Operations",
                "title": "Senior Systems Administrator",
                "tier": "Enterprise",
                "contract_type": "Annual Premium Support",
                "industry": "Manufacturing",
                "annual_revenue": Decimal("50000000.00"),
                "health_score": 85
            },
            {
                "name": "Bob Smith",
                "email": "bob.smith@techstart.io",
                "phone": "+1-555-0102", 
                "company": "TechStart Inc",
                "department": "Engineering",
                "title": "DevOps Engineer",
                "tier": "Premium",
                "contract_type": "Monthly Business",
                "industry": "Technology",
                "annual_revenue": Decimal("5000000.00"),
                "health_score": 92
            },
            {
                "name": "Carol Davis",
                "email": "carol.davis@retailplus.com",
                "phone": "+1-555-0103",
                "company": "RetailPlus Solutions",
                "department": "Operations",
                "title": "Operations Manager", 
                "tier": "Standard",
                "contract_type": "Standard Support",
                "industry": "Retail",
                "annual_revenue": Decimal("10000000.00"),
                "health_score": 78
            },
            {
                "name": "David Wilson",
                "email": "david@smallbiz.net",
                "phone": "+1-555-0104",
                "company": "Small Business Solutions",
                "department": "Administration",
                "title": "Business Owner",
                "tier": "Basic",
                "contract_type": "Basic Plan",
                "industry": "Consulting",
                "annual_revenue": Decimal("500000.00"),
                "health_score": 65
            }
        ]
        
        customer_ids = []
        for customer_data in customers_data:
            from src.schemas import CustomerCreateRequest
            customer_req = CustomerCreateRequest(**customer_data)
            customer = create_customer(store, customer_req)
            customer_ids.append(customer["id"])
    else:
        # Get existing customer IDs for ticket creation
        customer_ids = list(store["customers"].keys())
    
    # Seed tickets
    if not store["tickets"] and customer_ids:
        tickets_data = [
            {
                "customer_id": customer_ids[0],  # Alice - Enterprise
                "issue_summary": "Critical production API outage affecting all users",
                "description": "Our main API endpoint is returning 500 errors for all requests. This started approximately 2 hours ago and is affecting all customer-facing services.",
                "priority": "P1",
                "product_category": "CORE",
                "affected_users_count": 50000,
                "revenue_impact_per_hour": Decimal("25000.00"),
                "environment": "production",
                "product_version": "v2.1.4"
            },
            {
                "customer_id": customer_ids[1],  # Bob - Premium  
                "issue_summary": "Database connection pool exhaustion in staging",
                "description": "Our staging environment is experiencing database connection issues. The application cannot acquire connections from the pool.",
                "priority": "P2",
                "product_category": "INFRA", 
                "affected_users_count": 25,
                "revenue_impact_per_hour": Decimal("500.00"),
                "environment": "staging",
                "product_version": "v2.1.3",
                "workaround_attempted": "Tried restarting the application server, no improvement"
            },
            {
                "customer_id": customer_ids[2],  # Carol - Standard
                "issue_summary": "Integration webhook not receiving events",
                "description": "The webhook endpoint for order events has not received any callbacks since yesterday. Orders are being processed but notifications are not sent.",
                "priority": "P3", 
                "product_category": "INT",
                "affected_users_count": 100,
                "environment": "production",
                "product_version": "v2.0.8"
            },
            {
                "customer_id": customer_ids[3],  # David - Basic
                "issue_summary": "Request for additional user accounts",
                "description": "We need to add 5 more user accounts to our current plan. Please provide information on pricing and setup process.",
                "priority": "P4",
                "product_category": "APP",
                "affected_users_count": 5
            },
            {
                "customer_id": customer_ids[0],  # Alice - Enterprise (second ticket)
                "issue_summary": "Security audit findings need resolution", 
                "description": "Our security team has identified several vulnerabilities in the application that need to be addressed before our next compliance review.",
                "priority": "P2",
                "product_category": "SEC",
                "environment": "production",
                "product_version": "v2.1.4"
            }
        ]
        
        for ticket_data in tickets_data:
            from src.schemas import TicketCreateRequest
            ticket_req = TicketCreateRequest(**ticket_data)
            create_ticket(store, ticket_req)