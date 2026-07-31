import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    RouteCreate, RouteUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    IncidentCreate, IncidentUpdate
)
from src.database import get_store

ROUTES_COLLECTION = "routes"
TEAM_MEMBERS_COLLECTION = "team_members"
INCIDENTS_COLLECTION = "incidents"

TARGET_TRAINING_HOURS = 104.0


# Route Functions
def create_route(store: dict[str, Any], data: RouteCreate) -> dict:
    # Check for duplicate route_path
    for r in store[ROUTES_COLLECTION].values():
        if r["route_path"] == data.route_path:
            return {"error": "duplicate"}
    
    # Validate assigned_member_id if provided
    if data.assigned_member_id:
        if data.assigned_member_id not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "member_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "route_path": data.route_path,
        "route_name": data.route_name,
        "description": data.description,
        "wave": data.wave,
        "complexity": data.complexity,
        "status": "pending",
        "angular_components_count": data.angular_components_count,
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "assigned_member_id": data.assigned_member_id,
        "lighthouse_score": None,
        "test_coverage_percent": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[ROUTES_COLLECTION][record_id] = record
    return _enrich_route(store, record)


def get_route(store: dict[str, Any], route_id: str) -> Optional[dict]:
    record = store[ROUTES_COLLECTION].get(route_id)
    if record is None:
        return None
    return _enrich_route(store, record)


def get_routes(
    store: dict[str, Any],
    search: str = None,
    wave: str = None,
    status: str = None,
    complexity: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ROUTES_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("route_path", "").lower() or
                 search_lower in i.get("route_name", "").lower()]
    
    # Filters
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    if status:
        items = [i for i in items if i.get("status") == status]
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_route(store, r) for r in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_route(store: dict[str, Any], route_id: str, data: RouteUpdate) -> Optional[dict]:
    record = store[ROUTES_COLLECTION].get(route_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate route_path if being updated
    if "route_path" in update_data:
        for rid, r in store[ROUTES_COLLECTION].items():
            if rid != route_id and r["route_path"] == update_data["route_path"]:
                return {"error": "duplicate"}
    
    # Validate assigned_member_id if provided
    if "assigned_member_id" in update_data and update_data["assigned_member_id"]:
        if update_data["assigned_member_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "member_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_route(store, record)


def delete_route(store: dict[str, Any], route_id: str) -> bool:
    if route_id not in store[ROUTES_COLLECTION]:
        return False
    
    # Set related incidents' route_id to null
    for incident in store[INCIDENTS_COLLECTION].values():
        if incident.get("route_id") == route_id:
            incident["route_id"] = None
    
    del store[ROUTES_COLLECTION][route_id]
    return True


def get_route_stats(store: dict[str, Any]) -> dict:
    routes = list(store[ROUTES_COLLECTION].values())
    total = len(routes)
    
    by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "rolled_back": 0
    }
    by_wave = {
        "wave_0": 0,
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0
    }
    
    lighthouse_scores = []
    test_coverages = []
    
    for r in routes:
        status = r.get("status")
        if status in by_status:
            by_status[status] += 1
        
        wave = r.get("wave")
        if wave in by_wave:
            by_wave[wave] += 1
        
        if r.get("lighthouse_score") is not None:
            lighthouse_scores.append(r["lighthouse_score"])
        if r.get("test_coverage_percent") is not None:
            test_coverages.append(r["test_coverage_percent"])
    
    avg_lighthouse = sum(lighthouse_scores) / len(lighthouse_scores) if lighthouse_scores else None
    avg_coverage = sum(test_coverages) / len(test_coverages) if test_coverages else None
    
    return {
        "total_routes": total,
        "by_status": by_status,
        "by_wave": by_wave,
        "avg_lighthouse_score": round(avg_lighthouse, 2) if avg_lighthouse else None,
        "avg_test_coverage": round(avg_coverage, 2) if avg_coverage else None
    }


def _enrich_route(store: dict[str, Any], route: dict) -> dict:
    enriched = dict(route)
    assigned_member_id = route.get("assigned_member_id")
    if assigned_member_id:
        member = store[TEAM_MEMBERS_COLLECTION].get(assigned_member_id)
        enriched["assigned_member_name"] = member["name"] if member else None
    else:
        enriched["assigned_member_name"] = None
    return enriched


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    # Check for duplicate email
    for m in store[TEAM_MEMBERS_COLLECTION].values():
        if m["email"].lower() == data.email.lower():
            return {"error": "duplicate_email"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "proficiency_level": data.proficiency_level,
        "training_hours_completed": data.training_hours_completed,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    return _enrich_team_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if record is None:
        return None
    return _enrich_team_member(store, record)


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    proficiency_level: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    # Filters
    if role:
        items = [i for i in items if i.get("role") == role]
    if proficiency_level:
        items = [i for i in items if i.get("proficiency_level") == proficiency_level]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_team_member(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate email if being updated
    if "email" in update_data:
        for mid, m in store[TEAM_MEMBERS_COLLECTION].items():
            if mid != member_id and m["email"].lower() == update_data["email"].lower():
                return {"error": "duplicate_email"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set related routes' assigned_member_id to null
    for route in store[ROUTES_COLLECTION].values():
        if route.get("assigned_member_id") == member_id:
            route["assigned_member_id"] = None
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


def get_team_stats(store: dict[str, Any]) -> dict:
    members = list(store[TEAM_MEMBERS_COLLECTION].values())
    total = len(members)
    
    by_role = {
        "developer": 0,
        "qa": 0,
        "devops": 0,
        "consultant": 0
    }
    by_proficiency = {
        "beginner": 0,
        "intermediate": 0,
        "advanced": 0,
        "expert": 0
    }
    
    total_hours = 0
    members_at_target = 0
    
    for m in members:
        role = m.get("role")
        if role in by_role:
            by_role[role] += 1
        
        proficiency = m.get("proficiency_level")
        if proficiency in by_proficiency:
            by_proficiency[proficiency] += 1
        
        if proficiency in ["advanced", "expert"]:
            members_at_target += 1
        
        total_hours += m.get("training_hours_completed", 0)
    
    avg_hours = total_hours / total if total > 0 else 0
    
    return {
        "total_members": total,
        "by_role": by_role,
        "by_proficiency": by_proficiency,
        "avg_training_hours": round(avg_hours, 2),
        "target_training_hours": TARGET_TRAINING_HOURS,
        "members_at_target_proficiency": members_at_target
    }


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    enriched = dict(member)
    hours = member.get("training_hours_completed", 0)
    progress = min((hours / TARGET_TRAINING_HOURS) * 100, 100)
    enriched["training_progress_percent"] = round(progress, 2)
    
    # Count assigned routes
    assigned_count = sum(
        1 for r in store[ROUTES_COLLECTION].values()
        if r.get("assigned_member_id") == member["id"]
    )
    enriched["assigned_routes_count"] = assigned_count
    
    return enriched


# Incident Functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[INCIDENTS_COLLECTION])
    return f"INC-{count + 1:03d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    # Validate route_id if provided
    if data.route_id:
        if data.route_id not in store[ROUTES_COLLECTION]:
            return {"error": "route_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    incident_number = _next_incident_number(store)
    
    record = {
        "id": record_id,
        "incident_number": incident_number,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "route_id": data.route_id,
        "occurred_at": data.occurred_at,
        "resolved_at": None,
        "root_cause": data.root_cause,
        "resolution": data.resolution,
        "created_at": now,
        "updated_at": now,
    }
    store[INCIDENTS_COLLECTION][record_id] = record
    return _enrich_incident(store, record)


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if record is None:
        return None
    return _enrich_incident(store, record)


def get_incidents(
    store: dict[str, Any],
    search: str = None,
    severity: str = None,
    status: str = None,
    route_id: str = None,
    sort_by: str = "occurred_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("title", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    # Filters
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if route_id:
        items = [i for i in items if i.get("route_id") == route_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_incident(store, inc) for inc in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate route_id if being updated
    if "route_id" in update_data and update_data["route_id"]:
        if update_data["route_id"] not in store[ROUTES_COLLECTION]:
            return {"error": "route_not_found"}
    
    # Auto-set resolved_at when status changes to resolved or closed
    if "status" in update_data and update_data["status"] in ["resolved", "closed"]:
        if record.get("resolved_at") is None:
            update_data["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_incident(store, record)


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[INCIDENTS_COLLECTION]:
        return False
    del store[INCIDENTS_COLLECTION][incident_id]
    return True


def _enrich_incident(store: dict[str, Any], incident: dict) -> dict:
    enriched = dict(incident)
    route_id = incident.get("route_id")
    if route_id:
        route = store[ROUTES_COLLECTION].get(route_id)
        enriched["route_name"] = route["route_name"] if route else None
    else:
        enriched["route_name"] = None
    return enriched


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    routes = list(store[ROUTES_COLLECTION].values())
    members = list(store[TEAM_MEMBERS_COLLECTION].values())
    incidents = list(store[INCIDENTS_COLLECTION].values())
    
    total_routes = len(routes)
    routes_deployed = sum(1 for r in routes if r.get("status") == "deployed")
    routes_in_progress = sum(1 for r in routes if r.get("status") == "in_progress")
    
    migration_progress = (routes_deployed / total_routes * 100) if total_routes > 0 else 0
    
    # Determine current wave based on progress
    current_wave = "wave_0"
    if migration_progress >= 75:
        current_wave = "wave_3"
    elif migration_progress >= 50:
        current_wave = "wave_2"
    elif migration_progress >= 25:
        current_wave = "wave_1"
    
    total_members = len(members)
    advanced_expert = sum(1 for m in members if m.get("proficiency_level") in ["advanced", "expert"])
    team_proficiency = (advanced_expert / total_members * 100) if total_members > 0 else 0
    
    total_hours = sum(m.get("training_hours_completed", 0) for m in members)
    avg_training = total_hours / total_members if total_members > 0 else 0
    
    open_incidents = sum(1 for i in incidents if i.get("status") in ["open", "investigating"])
    p0_p1_incidents = sum(1 for i in incidents 
                         if i.get("severity") in ["p0", "p1"] and 
                         i.get("status") in ["open", "investigating"])
    
    lighthouse_scores = [r["lighthouse_score"] for r in routes if r.get("lighthouse_score") is not None]
    test_coverages = [r["test_coverage_percent"] for r in routes if r.get("test_coverage_percent") is not None]
    
    avg_lighthouse = sum(lighthouse_scores) / len(lighthouse_scores) if lighthouse_scores else None
    avg_coverage = sum(test_coverages) / len(test_coverages) if test_coverages else None
    
    return {
        "total_routes": total_routes,
        "routes_deployed": routes_deployed,
        "routes_in_progress": routes_in_progress,
        "migration_progress_percent": round(migration_progress, 2),
        "current_wave": current_wave,
        "total_team_members": total_members,
        "team_proficiency_percent": round(team_proficiency, 2),
        "avg_training_hours": round(avg_training, 2),
        "open_incidents": open_incidents,
        "p0_p1_incidents": p0_p1_incidents,
        "avg_lighthouse_score": round(avg_lighthouse, 2) if avg_lighthouse else None,
        "avg_test_coverage": round(avg_coverage, 2) if avg_coverage else None
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[TEAM_MEMBERS_COLLECTION]:
        return  # Already seeded
    
    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="developer",
        proficiency_level="advanced",
        training_hours_completed=85.5,
        notes="Lead React developer, migration champion"
    ))
    
    member2 = create_team_member(store, TeamMemberCreate(
        name="James Wilson",
        email="james.wilson@company.com",
        role="developer",
        proficiency_level="intermediate",
        training_hours_completed=52.0,
        notes="Focused on state management patterns"
    ))
    
    member3 = create_team_member(store, TeamMemberCreate(
        name="Maria Garcia",
        email="maria.garcia@company.com",
        role="qa",
        proficiency_level="beginner",
        training_hours_completed=20.0,
        notes="Learning React Testing Library"
    ))
    
    member4 = create_team_member(store, TeamMemberCreate(
        name="Alex Thompson",
        email="alex.thompson@company.com",
        role="devops",
        proficiency_level="intermediate",
        training_hours_completed=40.0,
        notes="Setting up CI/CD for React builds"
    ))
    
    member5 = create_team_member(store, TeamMemberCreate(
        name="Emily Davis",
        email="emily.davis@consultant.com",
        role="consultant",
        proficiency_level="expert",
        training_hours_completed=104.0,
        notes="External React migration specialist"
    ))
    
    # Create routes
    route1 = create_route(store, RouteCreate(
        route_path="/dashboard",
        route_name="Dashboard Page",
        description="Main application dashboard with KPIs and charts",
        wave="wave_0",
        complexity="high",
        angular_components_count=15,
        estimated_hours=80.0,
        assigned_member_id=member1["id"],
        notes="Core page, high priority"
    ))
    store[ROUTES_COLLECTION][route1["id"]]["status"] = "deployed"
    store[ROUTES_COLLECTION][route1["id"]]["actual_hours"] = 92.0
    store[ROUTES_COLLECTION][route1["id"]]["lighthouse_score"] = 94
    store[ROUTES_COLLECTION][route1["id"]]["test_coverage_percent"] = 87.5
    
    route2 = create_route(store, RouteCreate(
        route_path="/users",
        route_name="User Management",
        description="User list and CRUD operations",
        wave="wave_1",
        complexity="medium",
        angular_components_count=8,
        estimated_hours=40.0,
        assigned_member_id=member2["id"],
        notes="Reuse existing API patterns"
    ))
    store[ROUTES_COLLECTION][route2["id"]]["status"] = "testing"
    store[ROUTES_COLLECTION][route2["id"]]["actual_hours"] = 35.0
    store[ROUTES_COLLECTION][route2["id"]]["lighthouse_score"] = 88
    store[ROUTES_COLLECTION][route2["id"]]["test_coverage_percent"] = 72.0
    
    route3 = create_route(store, RouteCreate(
        route_path="/settings",
        route_name="Settings Page",
        description="Application settings and preferences",
        wave="wave_1",
        complexity="low",
        angular_components_count=5,
        estimated_hours=20.0,
        assigned_member_id=member1["id"],
        notes="Straightforward migration"
    ))
    store[ROUTES_COLLECTION][route3["id"]]["status"] = "deployed"
    store[ROUTES_COLLECTION][route3["id"]]["actual_hours"] = 18.0
    store[ROUTES_COLLECTION][route3["id"]]["lighthouse_score"] = 96
    store[ROUTES_COLLECTION][route3["id"]]["test_coverage_percent"] = 91.0
    
    route4 = create_route(store, RouteCreate(
        route_path="/reports",
        route_name="Reports Module",
        description="Complex reporting with charts and exports",
        wave="wave_2",
        complexity="high",
        angular_components_count=22,
        estimated_hours=120.0,
        assigned_member_id=member2["id"],
        notes="Heavy use of third-party charting libraries"
    ))
    store[ROUTES_COLLECTION][route4["id"]]["status"] = "in_progress"
    store[ROUTES_COLLECTION][route4["id"]]["actual_hours"] = 45.0
    
    route5 = create_route(store, RouteCreate(
        route_path="/notifications",
        route_name="Notifications Center",
        description="Real-time notifications and alerts",
        wave="wave_2",
        complexity="medium",
        angular_components_count=10,
        estimated_hours=60.0,
        notes="Requires WebSocket integration"
    ))
    
    # Create incidents
    now = datetime.utcnow()
    
    incident1 = create_incident(store, IncidentCreate(
        title="Dashboard chart rendering failure",
        description="Charts not loading after React migration deployment",
        severity="p1",
        route_id=route1["id"],
        occurred_at=now - timedelta(days=5),
        root_cause="Incompatible chart library version",
        resolution="Upgraded to chart.js v4 compatible with React 18"
    ))
    store[INCIDENTS_COLLECTION][incident1["id"]]["status"] = "resolved"
    store[INCIDENTS_COLLECTION][incident1["id"]]["resolved_at"] = now - timedelta(days=4)
    
    incident2 = create_incident(store, IncidentCreate(
        title="User table pagination broken",
        description="Pagination controls not updating table content",
        severity="p2",
        route_id=route2["id"],
        occurred_at=now - timedelta(days=2),
        root_cause="State not properly lifted to parent component"
    ))
    store[INCIDENTS_COLLECTION][incident2["id"]]["status"] = "investigating"
    
    incident3 = create_incident(store, IncidentCreate(
        title="Settings page CSS regression",
        description="Minor styling issues on mobile viewport",
        severity="p3",
        route_id=route3["id"],
        occurred_at=now - timedelta(days=1)
    ))
    store[INCIDENTS_COLLECTION][incident3["id"]]["status"] = "open"
    
    incident4 = create_incident(store, IncidentCreate(
        title="Memory leak in reports module",
        description="Browser memory usage increases over time when viewing reports",
        severity="p1",
        route_id=route4["id"],
        occurred_at=now - timedelta(hours=6),
        root_cause="useEffect cleanup not implemented for subscriptions"
    ))
    store[INCIDENTS_COLLECTION][incident4["id"]]["status"] = "investigating"