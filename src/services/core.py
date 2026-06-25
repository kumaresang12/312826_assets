"""Core business logic for Migration Tracker API."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ServiceCreate, ServiceUpdate,
    MigrationEventCreate, MigrationEventUpdate,
    TeamMemberCreate, TeamMemberUpdate,
)
from src.database import get_store

_SERVICES = "services"
_MIGRATION_EVENTS = "migration_events"
_TEAM_MEMBERS = "team_members"


# ==================== Service Functions ====================

def create_service(store: dict[str, Any], data: ServiceCreate) -> Optional[dict]:
    """Create new service with name uniqueness check."""
    # Check name uniqueness (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[_SERVICES].values():
        if existing.get("name", "").lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "traffic_percentage": 0,
        "parity_score": None,
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES][record_id] = record
    return record


def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    """Return service by ID."""
    return store[_SERVICES].get(service_id)


def get_services(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    complexity: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List services with filtering, sorting, and pagination."""
    items = list(store[_SERVICES].values())
    
    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[dict]:
    """Partial update of service. Name is immutable after creation."""
    record = store[_SERVICES].get(service_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Name is immutable after creation - ignore if provided
    if "name" in update_data:
        del update_data["name"]
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_service(store: dict[str, Any], service_id: str) -> bool:
    """Delete service and cascade delete associated migration events."""
    if service_id not in store[_SERVICES]:
        return False
    
    # Cascade delete migration events
    events_to_delete = [
        eid for eid, event in store[_MIGRATION_EVENTS].items()
        if event.get("service_id") == service_id
    ]
    for eid in events_to_delete:
        del store[_MIGRATION_EVENTS][eid]
    
    del store[_SERVICES][service_id]
    return True


# ==================== Migration Event Functions ====================

def create_migration_event(store: dict[str, Any], data: MigrationEventCreate) -> dict:
    """Create migration event."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    event_data = data.model_dump()
    if event_data.get("outcome") is None:
        event_data["outcome"] = "pending"
    
    record = {
        "id": record_id,
        **event_data,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_EVENTS][record_id] = record
    
    # Add service_name for response
    service = store[_SERVICES].get(data.service_id)
    record["service_name"] = service.get("name") if service else "Unknown"
    
    return record


def get_migration_event(store: dict[str, Any], event_id: str) -> Optional[dict]:
    """Return migration event by ID with service_name."""
    event = store[_MIGRATION_EVENTS].get(event_id)
    if event is None:
        return None
    
    # Add service_name
    result = dict(event)
    service = store[_SERVICES].get(event.get("service_id"))
    result["service_name"] = service.get("name") if service else "Unknown"
    return result


def get_migration_events(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    event_type: Optional[str] = None,
    sort_by: str = "event_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List migration events with filtering, sorting, and pagination."""
    items = list(store[_MIGRATION_EVENTS].values())
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by event_type
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by in ["event_date", "created_at"] else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Add service_name to each item
    enriched_items = []
    for item in items:
        enriched = dict(item)
        service = store[_SERVICES].get(item.get("service_id"))
        enriched["service_name"] = service.get("name") if service else "Unknown"
        enriched_items.append(enriched)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_event(store: dict[str, Any], event_id: str, data: MigrationEventUpdate) -> Optional[dict]:
    """Partial update of migration event. service_id is immutable."""
    record = store[_MIGRATION_EVENTS].get(event_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add service_name for response
    service = store[_SERVICES].get(record.get("service_id"))
    record["service_name"] = service.get("name") if service else "Unknown"
    
    return record


def delete_migration_event(store: dict[str, Any], event_id: str) -> bool:
    """Delete migration event."""
    if event_id not in store[_MIGRATION_EVENTS]:
        return False
    del store[_MIGRATION_EVENTS][event_id]
    return True


# ==================== Team Member Functions ====================

def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    """Create team member with email uniqueness check."""
    # Check email uniqueness (case-insensitive)
    email_lower = data.email.lower()
    for existing in store[_TEAM_MEMBERS].values():
        if existing.get("email", "").lower() == email_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    member_data = data.model_dump()
    if member_data.get("assigned_services") is None:
        member_data["assigned_services"] = []
    
    record = {
        "id": record_id,
        **member_data,
        "onboarding_status": "not_started",
        "satisfaction_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Return team member by ID."""
    return store[_TEAM_MEMBERS].get(member_id)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    onboarding_status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List team members with filtering, sorting, and pagination."""
    items = list(store[_TEAM_MEMBERS].values())
    
    # Search by name or email (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or
               search_lower in i.get("email", "").lower()
        ]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by onboarding_status
    if onboarding_status:
        items = [i for i in items if i.get("onboarding_status") == onboarding_status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[Any]:
    """Partial update of team member. Email must remain unique."""
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data:
        email_lower = update_data["email"].lower()
        for mid, existing in store[_TEAM_MEMBERS].items():
            if mid != member_id and existing.get("email", "").lower() == email_lower:
                return "email_exists"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete team member."""
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    del store[_TEAM_MEMBERS][member_id]
    return True


# ==================== Dashboard Functions ====================

def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary metrics."""
    services = list(store[_SERVICES].values())
    events = list(store[_MIGRATION_EVENTS].values())
    members = list(store[_TEAM_MEMBERS].values())
    
    # Service counts by status
    total_services = len(services)
    services_completed = sum(1 for s in services if s.get("status") == "completed")
    services_in_progress = sum(1 for s in services if s.get("status") == "in_progress")
    services_not_started = sum(1 for s in services if s.get("status") == "not_started")
    services_in_parallel_run = sum(1 for s in services if s.get("status") == "parallel_run")
    
    # Average parity score (excluding nulls)
    parity_scores = [s.get("parity_score") for s in services if s.get("parity_score") is not None]
    average_parity_score = sum(parity_scores) / len(parity_scores) if parity_scores else None
    
    # Average test coverage (excluding nulls)
    test_coverages = [s.get("test_coverage") for s in services if s.get("test_coverage") is not None]
    average_test_coverage = sum(test_coverages) / len(test_coverages) if test_coverages else None
    
    # Team member counts
    total_team_members = len(members)
    team_onboarded = sum(1 for m in members if m.get("onboarding_status") == "completed")
    
    # Recent events (last 30 days)
    now = datetime.utcnow()
    thirty_days_ago = now - timedelta(days=30)
    recent_events_count = sum(
        1 for e in events
        if e.get("event_date") and e["event_date"] >= thirty_days_ago
    )
    
    # Incidents this week
    seven_days_ago = now - timedelta(days=7)
    incidents_this_week = sum(
        1 for e in events
        if e.get("event_type") == "incident" and
           e.get("event_date") and e["event_date"] >= seven_days_ago
    )
    
    return {
        "total_services": total_services,
        "services_completed": services_completed,
        "services_in_progress": services_in_progress,
        "services_not_started": services_not_started,
        "services_in_parallel_run": services_in_parallel_run,
        "average_parity_score": round(average_parity_score, 2) if average_parity_score is not None else None,
        "average_test_coverage": round(average_test_coverage, 2) if average_test_coverage is not None else None,
        "total_team_members": total_team_members,
        "team_onboarded": team_onboarded,
        "recent_events_count": recent_events_count,
        "incidents_this_week": incidents_this_week,
    }


# ==================== Seed Data ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_SERVICES]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample services
    service1_id = str(uuid.uuid4())
    service1 = {
        "id": service1_id,
        "name": "User Authentication Service",
        "description": "Core authentication and authorization microservice handling OAuth2, JWT tokens, and session management",
        "wave": 1,
        "complexity": "high",
        "status": "completed",
        "estimated_loc": 15000,
        "java_repo_url": "https://github.com/company/java-auth-service",
        "python_repo_url": "https://github.com/company/python-auth-service",
        "owner_name": "Sarah Chen",
        "parity_score": 98.5,
        "test_coverage": 92.0,
        "traffic_percentage": 100,
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=5),
    }
    store[_SERVICES][service1_id] = service1
    
    service2_id = str(uuid.uuid4())
    service2 = {
        "id": service2_id,
        "name": "Payment Processing Service",
        "description": "Handles payment transactions, refunds, and integration with payment gateways",
        "wave": 2,
        "complexity": "high",
        "status": "parallel_run",
        "estimated_loc": 22000,
        "java_repo_url": "https://github.com/company/java-payment-service",
        "python_repo_url": "https://github.com/company/python-payment-service",
        "owner_name": "Marcus Johnson",
        "parity_score": 94.2,
        "test_coverage": 88.5,
        "traffic_percentage": 50,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=1),
    }
    store[_SERVICES][service2_id] = service2
    
    service3_id = str(uuid.uuid4())
    service3 = {
        "id": service3_id,
        "name": "Inventory Management Service",
        "description": "Real-time inventory tracking, stock alerts, and warehouse integration",
        "wave": 2,
        "complexity": "medium",
        "status": "in_progress",
        "estimated_loc": 12000,
        "java_repo_url": "https://github.com/company/java-inventory-service",
        "python_repo_url": "https://github.com/company/python-inventory-service",
        "owner_name": "Emily Rodriguez",
        "parity_score": 65.0,
        "test_coverage": 72.0,
        "traffic_percentage": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }
    store[_SERVICES][service3_id] = service3
    
    service4_id = str(uuid.uuid4())
    service4 = {
        "id": service4_id,
        "name": "Notification Service",
        "description": "Email, SMS, and push notification delivery service",
        "wave": 3,
        "complexity": "low",
        "status": "not_started",
        "estimated_loc": 5000,
        "java_repo_url": "https://github.com/company/java-notification-service",
        "python_repo_url": None,
        "owner_name": "David Kim",
        "parity_score": None,
        "test_coverage": None,
        "traffic_percentage": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store[_SERVICES][service4_id] = service4
    
    service5_id = str(uuid.uuid4())
    service5 = {
        "id": service5_id,
        "name": "Reporting Analytics Service",
        "description": "Business intelligence, report generation, and data analytics platform",
        "wave": 4,
        "complexity": "medium",
        "status": "not_started",
        "estimated_loc": 18000,
        "java_repo_url": "https://github.com/company/java-reporting-service",
        "python_repo_url": None,
        "owner_name": "Lisa Wang",
        "parity_score": None,
        "test_coverage": None,
        "traffic_percentage": 0,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    store[_SERVICES][service5_id] = service5
    
    # Create sample migration events
    event1_id = str(uuid.uuid4())
    event1 = {
        "id": event1_id,
        "service_id": service1_id,
        "event_type": "cutover",
        "event_date": now - timedelta(days=5),
        "title": "Full production cutover completed",
        "description": "Successfully migrated 100% of traffic to Python service with zero downtime",
        "outcome": "success",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_MIGRATION_EVENTS][event1_id] = event1
    
    event2_id = str(uuid.uuid4())
    event2 = {
        "id": event2_id,
        "service_id": service2_id,
        "event_type": "deployment",
        "event_date": now - timedelta(days=3),
        "title": "Parallel run deployment - 50% traffic",
        "description": "Increased traffic split to 50% for Python service, monitoring for parity issues",
        "outcome": "success",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    store[_MIGRATION_EVENTS][event2_id] = event2
    
    event3_id = str(uuid.uuid4())
    event3 = {
        "id": event3_id,
        "service_id": service2_id,
        "event_type": "incident",
        "event_date": now - timedelta(days=2),
        "title": "Response time degradation detected",
        "description": "P95 latency increased by 15% on Python service under high load. Investigating DB connection pooling.",
        "outcome": "pending",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    store[_MIGRATION_EVENTS][event3_id] = event3
    
    event4_id = str(uuid.uuid4())
    event4 = {
        "id": event4_id,
        "service_id": service3_id,
        "event_type": "checkpoint",
        "event_date": now - timedelta(days=7),
        "title": "API parity review milestone",
        "description": "Completed review of 65% of API endpoints. All critical paths validated.",
        "outcome": "success",
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    store[_MIGRATION_EVENTS][event4_id] = event4
    
    event5_id = str(uuid.uuid4())
    event5 = {
        "id": event5_id,
        "service_id": service1_id,
        "event_type": "checkpoint",
        "event_date": now - timedelta(days=30),
        "title": "Security audit passed",
        "description": "Python service passed all security compliance checks and penetration testing",
        "outcome": "success",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store[_MIGRATION_EVENTS][event5_id] = event5
    
    # Create sample team members
    member1_id = str(uuid.uuid4())
    member1 = {
        "id": member1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "role": "tech_lead",
        "onboarding_status": "completed",
        "python_experience_years": 8,
        "satisfaction_score": 9,
        "assigned_services": [service1_id, service2_id],
        "created_at": now - timedelta(days=180),
        "updated_at": now - timedelta(days=10),
    }
    store[_TEAM_MEMBERS][member1_id] = member1
    
    member2_id = str(uuid.uuid4())
    member2 = {
        "id": member2_id,
        "name": "Marcus Johnson",
        "email": "marcus.johnson@company.com",
        "role": "developer",
        "onboarding_status": "completed",
        "python_experience_years": 5,
        "satisfaction_score": 8,
        "assigned_services": [service2_id, service3_id],
        "created_at": now - timedelta(days=150),
        "updated_at": now - timedelta(days=5),
    }
    store[_TEAM_MEMBERS][member2_id] = member2
    
    member3_id = str(uuid.uuid4())
    member3 = {
        "id": member3_id,
        "name": "Emily Rodriguez",
        "email": "emily.rodriguez@company.com",
        "role": "developer",
        "onboarding_status": "in_progress",
        "python_experience_years": 2,
        "satisfaction_score": 7,
        "assigned_services": [service3_id],
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=3),
    }
    store[_TEAM_MEMBERS][member3_id] = member3
    
    member4_id = str(uuid.uuid4())
    member4 = {
        "id": member4_id,
        "name": "David Kim",
        "email": "david.kim@company.com",
        "role": "devops",
        "onboarding_status": "completed",
        "python_experience_years": 6,
        "satisfaction_score": 8,
        "assigned_services": [service1_id, service2_id, service4_id],
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=7),
    }
    store[_TEAM_MEMBERS][member4_id] = member4
    
    member5_id = str(uuid.uuid4())
    member5 = {
        "id": member5_id,
        "name": "Lisa Wang",
        "email": "lisa.wang@company.com",
        "role": "architect",
        "onboarding_status": "completed",
        "python_experience_years": 12,
        "satisfaction_score": 9,
        "assigned_services": [service5_id],
        "created_at": now - timedelta(days=200),
        "updated_at": now - timedelta(days=15),
    }
    store[_TEAM_MEMBERS][member5_id] = member5
    
    member6_id = str(uuid.uuid4())
    member6 = {
        "id": member6_id,
        "name": "James Wilson",
        "email": "james.wilson@company.com",
        "role": "qa",
        "onboarding_status": "not_started",
        "python_experience_years": 1,
        "satisfaction_score": None,
        "assigned_services": [],
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=14),
    }
    store[_TEAM_MEMBERS][member6_id] = member6