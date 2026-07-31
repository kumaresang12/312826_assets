import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    DeploymentCreate, DeploymentUpdate
)
from src.database import get_store

MODULES_COLLECTION = "modules"
TEAM_MEMBERS_COLLECTION = "team_members"
DEPLOYMENTS_COLLECTION = "deployments"

# Project start date for week calculation
PROJECT_START_DATE = datetime(2024, 1, 1)
TOTAL_WEEKS = 36


def _get_current_week() -> int:
    """Calculate current week number from project start date."""
    now = datetime.utcnow()
    delta = now - PROJECT_START_DATE
    week = (delta.days // 7) + 1
    return min(max(week, 1), TOTAL_WEEKS)


def _next_deployment_number(store: dict[str, Any]) -> str:
    """Generate next deployment number as DEP-NNN."""
    count = len(store[DEPLOYMENTS_COLLECTION])
    return f"DEP-{count + 1:03d}"


def _get_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    """Get team member name by ID."""
    if not member_id:
        return None
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    return member["name"] if member else None


def _get_module_name(store: dict[str, Any], module_id: str) -> str:
    """Get module name by ID."""
    module = store[MODULES_COLLECTION].get(module_id)
    return module["name"] if module else "Unknown"


def _get_assigned_modules_count(store: dict[str, Any], member_id: str) -> int:
    """Count modules assigned to a team member."""
    count = 0
    for module in store[MODULES_COLLECTION].values():
        if module.get("assigned_member_id") == member_id:
            count += 1
    return count


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email already exists in team members."""
    for member_id, member in store[TEAM_MEMBERS_COLLECTION].items():
        if member["email"].lower() == email.lower():
            if exclude_id and member_id == exclude_id:
                continue
            return True
    return False


# Module CRUD
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    """Create a new module."""
    # Validate planned_end_week >= planned_start_week
    if data.planned_end_week < data.planned_start_week:
        return {"error": "validation_error", "message": "planned_end_week must be >= planned_start_week"}
    
    # Verify assigned member exists if provided
    if data.assigned_member_id:
        if data.assigned_member_id not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "member_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "phase": data.phase,
        "status": "not_started",
        "priority": data.priority,
        "planned_start_week": data.planned_start_week,
        "planned_end_week": data.planned_end_week,
        "actual_start_week": None,
        "actual_end_week": None,
        "progress_percent": 0,
        "assigned_member_id": data.assigned_member_id,
        "assigned_member_name": _get_member_name(store, data.assigned_member_id),
        "angular_components_count": data.angular_components_count,
        "react_components_migrated": 0,
        "test_coverage_percent": 0.0,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES_COLLECTION][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get module by ID with assigned member name."""
    record = store[MODULES_COLLECTION].get(module_id)
    if record:
        record["assigned_member_name"] = _get_member_name(store, record.get("assigned_member_id"))
    return record


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List modules with filtering, sorting, and pagination."""
    items = list(store[MODULES_COLLECTION].values())
    
    # Add assigned member name to each item
    for item in items:
        item["assigned_member_name"] = _get_member_name(store, item.get("assigned_member_id"))
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Sort
    sort_key_map = {
        "name": "name",
        "priority": "priority",
        "start_date": "planned_start_week",
        "progress_percent": "progress_percent",
    }
    sort_field = sort_key_map.get(sort_by, "priority")
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_field) or 0, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    """Update a module."""
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Get current values for validation
    planned_start = update_data.get("planned_start_week", record["planned_start_week"])
    planned_end = update_data.get("planned_end_week", record["planned_end_week"])
    actual_start = update_data.get("actual_start_week", record.get("actual_start_week"))
    actual_end = update_data.get("actual_end_week", record.get("actual_end_week"))
    angular_count = update_data.get("angular_components_count", record["angular_components_count"])
    react_migrated = update_data.get("react_components_migrated", record["react_components_migrated"])
    
    # Validate planned_end_week >= planned_start_week
    if planned_end < planned_start:
        return {"error": "validation_error", "message": "planned_end_week must be >= planned_start_week"}
    
    # Validate actual_end_week >= actual_start_week if both are set
    if actual_start is not None and actual_end is not None:
        if actual_end < actual_start:
            return {"error": "validation_error", "message": "actual_end_week must be >= actual_start_week"}
    
    # Validate react_components_migrated <= angular_components_count
    if react_migrated > angular_count:
        return {"error": "validation_error", "message": "react_components_migrated cannot exceed angular_components_count"}
    
    # Verify assigned member exists if changed
    if "assigned_member_id" in update_data and update_data["assigned_member_id"]:
        if update_data["assigned_member_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "member_not_found"}
    
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["assigned_member_name"] = _get_member_name(store, record.get("assigned_member_id"))
    
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade delete related deployments."""
    if module_id not in store[MODULES_COLLECTION]:
        return False
    
    # Cascade delete related deployments
    deployment_ids_to_delete = [
        d_id for d_id, d in store[DEPLOYMENTS_COLLECTION].items()
        if d.get("module_id") == module_id
    ]
    for d_id in deployment_ids_to_delete:
        del store[DEPLOYMENTS_COLLECTION][d_id]
    
    del store[MODULES_COLLECTION][module_id]
    return True


# TeamMember CRUD
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    # Validate email uniqueness
    if _email_exists(store, data.email):
        return {"error": "email_exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "fte_allocation": data.fte_allocation,
        "availability": "available",
        "react_proficiency": data.react_proficiency,
        "training_hours_completed": data.training_hours_completed,
        "assigned_modules_count": 0,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get team member by ID with assigned modules count."""
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if record:
        record["assigned_modules_count"] = _get_assigned_modules_count(store, member_id)
    return record


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    availability: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List team members with filtering, sorting, and pagination."""
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Compute assigned_modules_count for each member
    for item in items:
        item["assigned_modules_count"] = _get_assigned_modules_count(store, item["id"])
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by availability
    if availability:
        items = [i for i in items if i.get("availability") == availability]
    
    # Sort
    sort_key_map = {
        "name": "name",
        "role": "role",
        "fte_allocation": "fte_allocation",
    }
    sort_field = sort_key_map.get(sort_by, "name")
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email uniqueness if changed
    if "email" in update_data:
        if _email_exists(store, update_data["email"], exclude_id=member_id):
            return {"error": "email_exists"}
    
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["assigned_modules_count"] = _get_assigned_modules_count(store, member_id)
    
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member and unassign from related modules."""
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Soft unassign from related modules
    for module in store[MODULES_COLLECTION].values():
        if module.get("assigned_member_id") == member_id:
            module["assigned_member_id"] = None
            module["assigned_member_name"] = None
            module["updated_at"] = datetime.utcnow()
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Deployment CRUD
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    """Create a new deployment."""
    # Validate module exists
    if data.module_id not in store[MODULES_COLLECTION]:
        return {"error": "module_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    deployment_number = _next_deployment_number(store)
    
    record = {
        "id": record_id,
        "deployment_number": deployment_number,
        "module_id": data.module_id,
        "module_name": _get_module_name(store, data.module_id),
        "environment": data.environment,
        "status": "scheduled",
        "scheduled_at": data.scheduled_at,
        "started_at": None,
        "completed_at": None,
        "rollout_percentage": data.rollout_percentage,
        "release_notes": data.release_notes,
        "health_check_url": data.health_check_url,
        "lighthouse_score": None,
        "validation_passed": None,
        "rollback_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DEPLOYMENTS_COLLECTION][record_id] = record
    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    """Get deployment by ID with module name."""
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if record:
        record["module_name"] = _get_module_name(store, record["module_id"])
    return record


def get_deployments(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    status: Optional[str] = None,
    environment: Optional[str] = None,
    sort_by: str = "scheduled_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List deployments with filtering, sorting, and pagination."""
    items = list(store[DEPLOYMENTS_COLLECTION].values())
    
    # Add module name to each item
    for item in items:
        item["module_name"] = _get_module_name(store, item["module_id"])
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    # Sort
    sort_key_map = {
        "scheduled_at": "scheduled_at",
        "rollout_percentage": "rollout_percentage",
        "status": "status",
    }
    sort_field = sort_key_map.get(sort_by, "scheduled_at")
    reverse = order == "desc"
    
    def sort_key(i):
        val = i.get(sort_field)
        if val is None:
            return datetime.min if sort_field == "scheduled_at" else ""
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
    }


def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentUpdate) -> Optional[dict]:
    """Update a deployment."""
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    # Cannot update completed or rolled_back deployments
    if record["status"] in ["completed", "rolled_back"]:
        return {"error": "validation_error", "message": "Cannot update completed or rolled_back deployment"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ["id", "deployment_number", "module_id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["module_name"] = _get_module_name(store, record["module_id"])
    
    return record


def delete_deployment(store: dict[str, Any], deployment_id: str) -> Any:
    """Delete a deployment (only if scheduled)."""
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    # Only allow deletion if status is 'scheduled'
    if record["status"] != "scheduled":
        return {"error": "cannot_delete", "message": "Can only delete deployments with status 'scheduled'"}
    
    del store[DEPLOYMENTS_COLLECTION][deployment_id]
    return True


def rollback_deployment(store: dict[str, Any], deployment_id: str, reason: str) -> Any:
    """Trigger rollback for a deployment."""
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    # Only allow rollback for in_progress, validating, or completed
    if record["status"] not in ["in_progress", "validating", "completed"]:
        return {"error": "invalid_status", "message": "Rollback only allowed for in_progress, validating, or completed deployments"}
    
    now = datetime.utcnow()
    record["status"] = "rolled_back"
    record["rollback_reason"] = reason
    record["completed_at"] = now
    record["updated_at"] = now
    record["module_name"] = _get_module_name(store, record["module_id"])
    
    return record


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary statistics."""
    modules = list(store[MODULES_COLLECTION].values())
    team_members = list(store[TEAM_MEMBERS_COLLECTION].values())
    deployments = list(store[DEPLOYMENTS_COLLECTION].values())
    
    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    modules_not_started = sum(1 for m in modules if m.get("status") == "not_started")
    
    # Overall progress as average of progress_percent
    overall_progress = 0.0
    if total_modules > 0:
        overall_progress = sum(m.get("progress_percent", 0) for m in modules) / total_modules
    
    current_week = _get_current_week()
    team_members_count = len(team_members)
    total_training_hours = sum(tm.get("training_hours_completed", 0) for tm in team_members)
    
    # Deployments this week (scheduled_at within current week)
    now = datetime.utcnow()
    week_start = now - timedelta(days=now.weekday())
    week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
    week_end = week_start + timedelta(days=7)
    
    deployments_this_week = sum(
        1 for d in deployments
        if d.get("scheduled_at") and week_start <= d["scheduled_at"] < week_end
    )
    
    successful_deployments = sum(1 for d in deployments if d.get("status") == "completed")
    rolled_back_deployments = sum(1 for d in deployments if d.get("status") == "rolled_back")
    
    # Average test coverage
    average_test_coverage = 0.0
    if total_modules > 0:
        average_test_coverage = sum(m.get("test_coverage_percent", 0) for m in modules) / total_modules
    
    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "modules_not_started": modules_not_started,
        "overall_progress_percent": round(overall_progress, 2),
        "current_week": current_week,
        "total_weeks": TOTAL_WEEKS,
        "team_members_count": team_members_count,
        "total_training_hours_completed": total_training_hours,
        "deployments_this_week": deployments_this_week,
        "successful_deployments": successful_deployments,
        "rolled_back_deployments": rolled_back_deployments,
        "average_test_coverage": round(average_test_coverage, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[MODULES_COLLECTION]:
        return  # Already seeded
    
    # Create team members
    tm1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="tech_lead",
        fte_allocation=1.0,
        react_proficiency="expert",
        training_hours_completed=120,
        notes="Migration project lead"
    ))
    
    tm2 = create_team_member(store, TeamMemberCreate(
        name="Marcus Johnson",
        email="marcus.johnson@company.com",
        role="react_developer",
        fte_allocation=1.0,
        react_proficiency="advanced",
        training_hours_completed=80,
        notes="Senior React developer"
    ))
    
    tm3 = create_team_member(store, TeamMemberCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@company.com",
        role="angular_developer",
        fte_allocation=0.75,
        react_proficiency="intermediate",
        training_hours_completed=40,
        notes="Angular expert transitioning to React"
    ))
    
    tm4 = create_team_member(store, TeamMemberCreate(
        name="David Kim",
        email="david.kim@company.com",
        role="qa_engineer",
        fte_allocation=1.0,
        react_proficiency="beginner",
        training_hours_completed=20,
        notes="QA lead for migration testing"
    ))
    
    tm5 = create_team_member(store, TeamMemberCreate(
        name="Lisa Thompson",
        email="lisa.thompson@consultant.com",
        role="consultant",
        fte_allocation=0.5,
        react_proficiency="expert",
        training_hours_completed=0,
        notes="External React consultant"
    ))
    
    # Update availability for some members
    update_team_member(store, tm2["id"], TeamMemberUpdate(availability="fully_allocated"))
    update_team_member(store, tm3["id"], TeamMemberUpdate(availability="partially_allocated"))
    
    # Create modules
    m1 = create_module(store, ModuleCreate(
        name="Core Infrastructure Setup",
        description="Set up React project structure, build tooling, and CI/CD pipeline",
        phase="foundation",
        priority=1,
        planned_start_week=1,
        planned_end_week=4,
        assigned_member_id=tm1["id"],
        angular_components_count=0,
        notes="Critical foundation work"
    ))
    
    m2 = create_module(store, ModuleCreate(
        name="Authentication Module",
        description="Migrate login, registration, and OAuth flows to React",
        phase="pilot",
        priority=2,
        planned_start_week=5,
        planned_end_week=10,
        assigned_member_id=tm2["id"],
        angular_components_count=15,
        notes="High-visibility pilot module"
    ))
    
    m3 = create_module(store, ModuleCreate(
        name="Dashboard Components",
        description="Migrate main dashboard widgets and analytics displays",
        phase="core",
        priority=3,
        planned_start_week=8,
        planned_end_week=16,
        assigned_member_id=tm3["id"],
        angular_components_count=25,
        notes="Complex data visualizations"
    ))
    
    m4 = create_module(store, ModuleCreate(
        name="User Settings Panel",
        description="Migrate user preferences and account settings",
        phase="core",
        priority=4,
        planned_start_week=12,
        planned_end_week=18,
        assigned_member_id=tm2["id"],
        angular_components_count=12,
        notes="Includes form validations"
    ))
    
    m5 = create_module(store, ModuleCreate(
        name="Reports Module",
        description="Migrate reporting and export functionality",
        phase="complete",
        priority=5,
        planned_start_week=16,
        planned_end_week=24,
        angular_components_count=20,
        notes="PDF and Excel export features"
    ))
    
    # Update module statuses and progress
    update_module(store, m1["id"], ModuleUpdate(
        status="completed",
        progress_percent=100,
        actual_start_week=1,
        actual_end_week=3,
        react_components_migrated=0,
        test_coverage_percent=95.5
    ))
    
    update_module(store, m2["id"], ModuleUpdate(
        status="in_progress",
        progress_percent=65,
        actual_start_week=5,
        react_components_migrated=10,
        test_coverage_percent=72.0
    ))
    
    update_module(store, m3["id"], ModuleUpdate(
        status="in_progress",
        progress_percent=30,
        actual_start_week=8,
        react_components_migrated=8,
        test_coverage_percent=45.0
    ))
    
    # Create deployments
    now = datetime.utcnow()
    
    d1 = create_deployment(store, DeploymentCreate(
        module_id=m1["id"],
        environment="staging",
        scheduled_at=now - timedelta(days=21),
        rollout_percentage=100,
        release_notes="Initial infrastructure deployment to staging",
        health_check_url="https://staging.app.com/api/health"
    ))
    
    d2 = create_deployment(store, DeploymentCreate(
        module_id=m1["id"],
        environment="production",
        scheduled_at=now - timedelta(days=14),
        rollout_percentage=100,
        release_notes="Production deployment of core infrastructure",
        health_check_url="https://app.com/api/health"
    ))
    
    d3 = create_deployment(store, DeploymentCreate(
        module_id=m2["id"],
        environment="staging",
        scheduled_at=now - timedelta(days=7),
        rollout_percentage=25,
        release_notes="Auth module partial rollout to staging",
        health_check_url="https://staging.app.com/api/health"
    ))
    
    d4 = create_deployment(store, DeploymentCreate(
        module_id=m2["id"],
        environment="staging",
        scheduled_at=now + timedelta(days=3),
        rollout_percentage=50,
        release_notes="Auth module 50% rollout",
        health_check_url="https://staging.app.com/api/health"
    ))
    
    # Update deployment statuses
    update_deployment(store, d1["id"], DeploymentUpdate(
        status="completed",
        lighthouse_score=92,
        validation_passed=True
    ))
    store[DEPLOYMENTS_COLLECTION][d1["id"]]["started_at"] = now - timedelta(days=21)
    store[DEPLOYMENTS_COLLECTION][d1["id"]]["completed_at"] = now - timedelta(days=21)
    
    update_deployment(store, d2["id"], DeploymentUpdate(
        status="completed",
        lighthouse_score=88,
        validation_passed=True
    ))
    store[DEPLOYMENTS_COLLECTION][d2["id"]]["started_at"] = now - timedelta(days=14)
    store[DEPLOYMENTS_COLLECTION][d2["id"]]["completed_at"] = now - timedelta(days=14)
    
    update_deployment(store, d3["id"], DeploymentUpdate(
        status="validating",
        lighthouse_score=85
    ))
    store[DEPLOYMENTS_COLLECTION][d3["id"]]["started_at"] = now - timedelta(days=7)