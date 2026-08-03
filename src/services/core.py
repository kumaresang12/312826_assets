import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    RiskCreate, RiskUpdate
)


# Module functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    # Check name uniqueness (case-insensitive)
    name_lower = data.name.lower()
    for module in store["modules"].values():
        if module["name"].lower() == name_lower:
            return None

    # Verify assigned member exists if provided
    if data.assigned_member_id:
        if data.assigned_member_id not in store["team_members"]:
            return {"error": "member_not_found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["modules"][record_id] = record
    return _enrich_module(store, record)


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    record = store["modules"].get(module_id)
    if not record:
        return None
    return _enrich_module(store, record)


def get_modules(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: int = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["modules"].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by phase
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with assigned member name
    enriched = [_enrich_module(store, m) for m in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    record = store["modules"].get(module_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check name uniqueness if name is being changed
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for mid, module in store["modules"].items():
            if mid != module_id and module["name"].lower() == name_lower:
                return {"error": "name_exists"}

    # Verify assigned member exists if provided
    if "assigned_member_id" in update_data and update_data["assigned_member_id"]:
        if update_data["assigned_member_id"] not in store["team_members"]:
            return {"error": "member_not_found"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    return _enrich_module(store, record)


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store["modules"]:
        return False

    del store["modules"][module_id]

    # Set module_id to None for associated risks
    for risk in store["risks"].values():
        if risk.get("module_id") == module_id:
            risk["module_id"] = None

    return True


def _enrich_module(store: dict[str, Any], module: dict) -> dict:
    enriched = dict(module)
    assigned_member_id = module.get("assigned_member_id")
    if assigned_member_id and assigned_member_id in store["team_members"]:
        enriched["assigned_member_name"] = store["team_members"][assigned_member_id]["name"]
    else:
        enriched["assigned_member_name"] = None
    return enriched


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    # Check email uniqueness (case-insensitive)
    email_lower = data.email.lower()
    for member in store["team_members"].values():
        if member["email"].lower() == email_lower:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store["team_members"].get(member_id)


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    skill_level: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["team_members"].values())

    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]

    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]

    # Filter by skill_level
    if skill_level:
        items = [i for i in items if i.get("skill_level") == skill_level]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check email uniqueness if email is being changed
    if "email" in update_data:
        email_lower = update_data["email"].lower()
        for mid, member in store["team_members"].items():
            if mid != member_id and member["email"].lower() == email_lower:
                return {"error": "email_exists"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store["team_members"]:
        return False

    del store["team_members"][member_id]

    # Set assigned_member_id to None for associated modules
    for module in store["modules"].values():
        if module.get("assigned_member_id") == member_id:
            module["assigned_member_id"] = None

    # Set owner_member_id to None for associated risks
    for risk in store["risks"].values():
        if risk.get("owner_member_id") == member_id:
            risk["owner_member_id"] = None

    return True


# Risk functions
def create_risk(store: dict[str, Any], data: RiskCreate) -> dict:
    # Verify module exists if provided
    if data.module_id:
        if data.module_id not in store["modules"]:
            return {"error": "module_not_found"}

    # Verify owner member exists if provided
    if data.owner_member_id:
        if data.owner_member_id not in store["team_members"]:
            return {"error": "member_not_found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["risks"][record_id] = record
    return _enrich_risk(store, record)


def get_risk(store: dict[str, Any], risk_id: str) -> Optional[dict]:
    record = store["risks"].get(risk_id)
    if not record:
        return None
    return _enrich_risk(store, record)


def get_risks(
    store: dict[str, Any],
    search: str = None,
    severity: str = None,
    status: str = None,
    module_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["risks"].values())

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or search_lower in str(i.get("description", "")).lower()]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with module name and owner name
    enriched = [_enrich_risk(store, r) for r in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_risk(store: dict[str, Any], risk_id: str, data: RiskUpdate) -> Optional[dict]:
    record = store["risks"].get(risk_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Verify module exists if provided
    if "module_id" in update_data and update_data["module_id"]:
        if update_data["module_id"] not in store["modules"]:
            return {"error": "module_not_found"}

    # Verify owner member exists if provided
    if "owner_member_id" in update_data and update_data["owner_member_id"]:
        if update_data["owner_member_id"] not in store["team_members"]:
            return {"error": "member_not_found"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    return _enrich_risk(store, record)


def delete_risk(store: dict[str, Any], risk_id: str) -> bool:
    if risk_id not in store["risks"]:
        return False
    del store["risks"][risk_id]
    return True


def _enrich_risk(store: dict[str, Any], risk: dict) -> dict:
    enriched = dict(risk)

    module_id = risk.get("module_id")
    if module_id and module_id in store["modules"]:
        enriched["module_name"] = store["modules"][module_id]["name"]
    else:
        enriched["module_name"] = None

    owner_member_id = risk.get("owner_member_id")
    if owner_member_id and owner_member_id in store["team_members"]:
        enriched["owner_name"] = store["team_members"][owner_member_id]["name"]
    else:
        enriched["owner_name"] = None

    return enriched


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store["modules"].values())
    team_members = list(store["team_members"].values())
    risks = list(store["risks"].values())

    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    modules_not_started = sum(1 for m in modules if m.get("status") == "not_started")

    # Overall progress percent (average of all modules)
    if total_modules > 0:
        overall_progress_percent = sum(m.get("progress_percent", 0) for m in modules) // total_modules
    else:
        overall_progress_percent = 0

    # Current phase (max phase where any module is in_progress or completed)
    active_phases = [m.get("phase", 0) for m in modules if m.get("status") in ["in_progress", "completed", "testing"]]
    current_phase = max(active_phases) if active_phases else 0

    total_team_members = len(team_members)
    team_trained_count = sum(1 for t in team_members if t.get("training_completed"))

    # Average test coverage
    if total_modules > 0:
        average_test_coverage = sum(m.get("test_coverage_percent", 0) for m in modules) // total_modules
    else:
        average_test_coverage = 0

    # Open risks (not resolved)
    open_risks_count = sum(1 for r in risks if r.get("status") != "resolved")

    # Critical risks (critical severity and not resolved)
    critical_risks_count = sum(1 for r in risks if r.get("severity") == "critical" and r.get("status") != "resolved")

    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "modules_not_started": modules_not_started,
        "overall_progress_percent": overall_progress_percent,
        "current_phase": current_phase,
        "total_team_members": total_team_members,
        "team_trained_count": team_trained_count,
        "average_test_coverage": average_test_coverage,
        "open_risks_count": open_risks_count,
        "critical_risks_count": critical_risks_count,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store["team_members"]:
        return  # Already seeded

    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="architect",
        skill_level="react_expert",
        allocation_percent=80,
        pair_programming_hours_week=8.0,
        training_completed=True,
        notes="Lead architect for migration project"
    ))

    member2 = create_team_member(store, TeamMemberCreate(
        name="James Wilson",
        email="james.wilson@company.com",
        role="senior_engineer",
        skill_level="react_proficient",
        allocation_percent=60,
        pair_programming_hours_week=6.0,
        training_completed=True,
        notes="Experienced with large-scale migrations"
    ))

    member3 = create_team_member(store, TeamMemberCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@company.com",
        role="mid_engineer",
        skill_level="learning_react",
        allocation_percent=40,
        pair_programming_hours_week=10.0,
        training_completed=False,
        notes="Currently in React training program"
    ))

    member4 = create_team_member(store, TeamMemberCreate(
        name="Michael Park",
        email="michael.park@company.com",
        role="qa_engineer",
        skill_level="react_proficient",
        allocation_percent=50,
        pair_programming_hours_week=4.0,
        training_completed=True,
        notes="Testing automation specialist"
    ))

    # Create modules
    module1 = create_module(store, ModuleCreate(
        name="Authentication Module",
        description="User authentication and authorization including OAuth2 integration",
        phase=1,
        status="completed",
        progress_percent=100,
        rollout_percent=100,
        target_start_week=1,
        target_end_week=4,
        assigned_member_id=member1["id"],
        test_coverage_percent=95,
        bundle_size_kb=45,
        lighthouse_score=92
    ))

    module2 = create_module(store, ModuleCreate(
        name="Dashboard Components",
        description="Main dashboard UI components including charts and data visualization",
        phase=2,
        status="in_progress",
        progress_percent=65,
        rollout_percent=30,
        target_start_week=5,
        target_end_week=12,
        assigned_member_id=member2["id"],
        test_coverage_percent=72,
        bundle_size_kb=120,
        lighthouse_score=85
    ))

    module3 = create_module(store, ModuleCreate(
        name="User Management",
        description="User profile, settings, and team management features",
        phase=2,
        status="testing",
        progress_percent=90,
        rollout_percent=0,
        target_start_week=8,
        target_end_week=14,
        assigned_member_id=member3["id"],
        test_coverage_percent=88,
        bundle_size_kb=85,
        lighthouse_score=None
    ))

    module4 = create_module(store, ModuleCreate(
        name="Reporting Engine",
        description="Analytics and reporting functionality with export capabilities",
        phase=3,
        status="not_started",
        progress_percent=0,
        rollout_percent=0,
        target_start_week=15,
        target_end_week=22,
        assigned_member_id=None,
        test_coverage_percent=0,
        bundle_size_kb=None,
        lighthouse_score=None
    ))

    module5 = create_module(store, ModuleCreate(
        name="Notification System",
        description="Real-time notifications and email integration",
        phase=3,
        status="not_started",
        progress_percent=0,
        rollout_percent=0,
        target_start_week=18,
        target_end_week=24,
        assigned_member_id=None,
        test_coverage_percent=0,
        bundle_size_kb=None,
        lighthouse_score=None
    ))

    # Create risks
    create_risk(store, RiskCreate(
        title="Third-party library compatibility",
        description="Several Angular-specific libraries need React alternatives that may not have feature parity",
        severity="high",
        status="mitigating",
        mitigation_plan="Evaluate and test alternative React libraries. Create custom wrappers where necessary.",
        module_id=module2["id"],
        owner_member_id=member1["id"]
    ))

    create_risk(store, RiskCreate(
        title="Team React knowledge gap",
        description="Some team members have limited React experience which may slow down development",
        severity="medium",
        status="mitigating",
        mitigation_plan="Implement pair programming sessions and conduct weekly React training workshops",
        module_id=None,
        owner_member_id=member2["id"]
    ))

    create_risk(store, RiskCreate(
        title="Performance regression in dashboard",
        description="Initial React dashboard renders slower than Angular version due to unoptimized re-renders",
        severity="high",
        status="identified",
        mitigation_plan="Profile components with React DevTools, implement memo and useMemo optimizations",
        module_id=module2["id"],
        owner_member_id=member2["id"]
    ))

    create_risk(store, RiskCreate(
        title="State management complexity",
        description="Complex state interactions between modules may cause inconsistencies during partial migration",
        severity="critical",
        status="mitigating",
        mitigation_plan="Implement shared state bridge between Angular and React using a facade pattern",
        module_id=None,
        owner_member_id=member1["id"]
    ))

    create_risk(store, RiskCreate(
        title="E2E test suite maintenance",
        description="Existing Cypress tests need significant updates to work with React components",
        severity="low",
        status="accepted",
        mitigation_plan="Update tests incrementally as each module is migrated",
        module_id=module3["id"],
        owner_member_id=member4["id"]
    ))