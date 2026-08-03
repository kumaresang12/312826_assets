import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    RiskCreate, RiskUpdate
)
from src.database import get_store

MODULES_COLLECTION = "modules"
TEAM_MEMBERS_COLLECTION = "team_members"
RISKS_COLLECTION = "risks"


# Helper Functions
def _get_team_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    if not member_id:
        return None
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    return member["name"] if member else None


def _count_assigned_modules(store: dict[str, Any], member_id: str) -> int:
    count = 0
    for module in store[MODULES_COLLECTION].values():
        if module.get("assigned_member_id") == member_id:
            count += 1
    return count


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for member_id, member in store[TEAM_MEMBERS_COLLECTION].items():
        if member.get("email", "").lower() == email_lower:
            if exclude_id and member_id == exclude_id:
                continue
            return True
    return False


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    if data.assigned_member_id:
        if data.assigned_member_id not in store[TEAM_MEMBERS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Team member not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record_data = data.model_dump()
    
    # Auto-set progress to 100 if status is completed
    if record_data.get("status") == "completed":
        record_data["progress_percent"] = 100
    
    record = {
        "id": record_id,
        **record_data,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES_COLLECTION][record_id] = record
    
    result = dict(record)
    result["assigned_member_name"] = _get_team_member_name(store, record.get("assigned_member_id"))
    return result


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    result = dict(record)
    result["assigned_member_name"] = _get_team_member_name(store, record.get("assigned_member_id"))
    return result


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    risk_level: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MODULES_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by risk level
    if risk_level:
        items = [i for i in items if i.get("risk_level") == risk_level]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add assigned member name
    result_items = []
    for item in paginated:
        result = dict(item)
        result["assigned_member_name"] = _get_team_member_name(store, item.get("assigned_member_id"))
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assigned_member_id if being changed
    if "assigned_member_id" in update_data and update_data["assigned_member_id"]:
        if update_data["assigned_member_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Team member not found")
    
    # Auto-set progress to 100 if status changed to completed
    if update_data.get("status") == "completed":
        update_data["progress_percent"] = 100
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["assigned_member_name"] = _get_team_member_name(store, record.get("assigned_member_id"))
    return result


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[MODULES_COLLECTION]:
        return False
    del store[MODULES_COLLECTION][module_id]
    return True


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    if _email_exists(store, data.email):
        raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record_data = data.model_dump()
    record_data["email"] = record_data["email"].lower()
    
    record = {
        "id": record_id,
        **record_data,
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["assigned_modules_count"] = 0
    return result


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    result = dict(record)
    result["assigned_modules_count"] = _count_assigned_modules(store, member_id)
    return result


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    availability: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by availability
    if availability:
        items = [i for i in items if i.get("availability") == availability]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add assigned modules count
    result_items = []
    for item in paginated:
        result = dict(item)
        result["assigned_modules_count"] = _count_assigned_modules(store, item["id"])
        result_items.append(result)
    
    return {
        "items": result_items,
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
    
    # Validate email uniqueness if being changed
    if "email" in update_data:
        if _email_exists(store, update_data["email"], exclude_id=member_id):
            return {"error": "email_exists"}
        update_data["email"] = update_data["email"].lower()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["assigned_modules_count"] = _count_assigned_modules(store, member_id)
    return result


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set NULL on modules with this member
    for module in store[MODULES_COLLECTION].values():
        if module.get("assigned_member_id") == member_id:
            module["assigned_member_id"] = None
            module["updated_at"] = datetime.utcnow()
    
    # Set NULL on risks with this owner
    for risk in store[RISKS_COLLECTION].values():
        if risk.get("owner_id") == member_id:
            risk["owner_id"] = None
            risk["updated_at"] = datetime.utcnow()
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Risk Functions
def create_risk(store: dict[str, Any], data: RiskCreate) -> dict:
    if data.owner_id:
        if data.owner_id not in store[TEAM_MEMBERS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Team member not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record_data = data.model_dump()
    
    record = {
        "id": record_id,
        **record_data,
        "created_at": now,
        "updated_at": now,
    }
    store[RISKS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["risk_score"] = record["probability"] * record["impact"]
    result["owner_name"] = _get_team_member_name(store, record.get("owner_id"))
    return result


def get_risk(store: dict[str, Any], risk_id: str) -> Optional[dict]:
    record = store[RISKS_COLLECTION].get(risk_id)
    if not record:
        return None
    result = dict(record)
    result["risk_score"] = record["probability"] * record["impact"]
    result["owner_name"] = _get_team_member_name(store, record.get("owner_id"))
    return result


def get_risks(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[RISKS_COLLECTION].values())
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(i):
        if sort_by == "risk_score":
            return i.get("probability", 1) * i.get("impact", 1)
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    result_items = []
    for item in paginated:
        result = dict(item)
        result["risk_score"] = item["probability"] * item["impact"]
        result["owner_name"] = _get_team_member_name(store, item.get("owner_id"))
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_risk(store: dict[str, Any], risk_id: str, data: RiskUpdate) -> Optional[dict]:
    record = store[RISKS_COLLECTION].get(risk_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate owner_id if being changed
    if "owner_id" in update_data and update_data["owner_id"]:
        if update_data["owner_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Team member not found")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["risk_score"] = record["probability"] * record["impact"]
    result["owner_name"] = _get_team_member_name(store, record.get("owner_id"))
    return result


def delete_risk(store: dict[str, Any], risk_id: str) -> bool:
    if risk_id not in store[RISKS_COLLECTION]:
        return False
    del store[RISKS_COLLECTION][risk_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store[MODULES_COLLECTION].values())
    team_members = list(store[TEAM_MEMBERS_COLLECTION].values())
    risks = list(store[RISKS_COLLECTION].values())
    
    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    modules_blocked = sum(1 for m in modules if m.get("status") == "blocked")
    
    # Calculate overall progress
    if total_modules > 0:
        total_progress = sum(m.get("progress_percent", 0) for m in modules)
        overall_progress_percent = total_progress // total_modules
    else:
        overall_progress_percent = 0
    
    total_team_members = len(team_members)
    available_members = sum(1 for t in team_members if t.get("availability") == "available")
    training_completed_count = sum(1 for t in team_members if t.get("training_completed", False))
    
    # Active risks are those not resolved or accepted
    active_risks = sum(1 for r in risks if r.get("status") in ("identified", "mitigating"))
    critical_risks = sum(1 for r in risks if r.get("severity") == "critical" and r.get("status") in ("identified", "mitigating"))
    
    # Count modules by phase
    modules_by_phase = {
        "phase_1": sum(1 for m in modules if m.get("phase") == "phase_1"),
        "phase_2": sum(1 for m in modules if m.get("phase") == "phase_2"),
        "phase_3": sum(1 for m in modules if m.get("phase") == "phase_3"),
        "phase_4": sum(1 for m in modules if m.get("phase") == "phase_4"),
    }
    
    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "modules_blocked": modules_blocked,
        "overall_progress_percent": overall_progress_percent,
        "total_team_members": total_team_members,
        "available_members": available_members,
        "training_completed_count": training_completed_count,
        "active_risks": active_risks,
        "critical_risks": critical_risks,
        "modules_by_phase": modules_by_phase
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[TEAM_MEMBERS_COLLECTION]:
        return  # Already seeded
    
    # Create team members
    member1_data = TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@example.com",
        role="tech_lead",
        availability="available",
        skills="React, TypeScript, Angular, Node.js",
        react_proficiency="expert",
        training_completed=True
    )
    member1 = create_team_member(store, member1_data)
    
    member2_data = TeamMemberCreate(
        name="Michael Rodriguez",
        email="michael.rodriguez@example.com",
        role="senior_engineer",
        availability="available",
        skills="Angular, React, Redux, Testing",
        react_proficiency="advanced",
        training_completed=True
    )
    member2 = create_team_member(store, member2_data)
    
    member3_data = TeamMemberCreate(
        name="Emily Johnson",
        email="emily.johnson@example.com",
        role="engineer",
        availability="partially_available",
        skills="JavaScript, CSS, Angular",
        react_proficiency="intermediate",
        training_completed=False
    )
    member3 = create_team_member(store, member3_data)
    
    member4_data = TeamMemberCreate(
        name="David Kim",
        email="david.kim@example.com",
        role="contractor",
        availability="available",
        skills="React, GraphQL, AWS",
        react_proficiency="expert",
        training_completed=True
    )
    member4 = create_team_member(store, member4_data)
    
    member5_data = TeamMemberCreate(
        name="Lisa Thompson",
        email="lisa.thompson@example.com",
        role="architect",
        availability="partially_available",
        skills="System Design, React, Angular, Microservices",
        react_proficiency="expert",
        training_completed=True
    )
    member5 = create_team_member(store, member5_data)
    
    # Create modules
    today = date.today()
    
    module1_data = ModuleCreate(
        name="User Authentication Module",
        description="Login, logout, password reset, and session management",
        phase="phase_1",
        status="completed",
        risk_level="high",
        progress_percent=100,
        target_date=today - timedelta(days=14),
        assigned_member_id=member1["id"],
        notes="Core authentication migrated successfully"
    )
    create_module(store, module1_data)
    
    module2_data = ModuleCreate(
        name="Dashboard Components",
        description="Main dashboard with charts and widgets",
        phase="phase_2",
        status="in_progress",
        risk_level="medium",
        progress_percent=65,
        target_date=today + timedelta(days=21),
        assigned_member_id=member2["id"],
        notes="Charts library migration in progress"
    )
    create_module(store, module2_data)
    
    module3_data = ModuleCreate(
        name="User Profile Management",
        description="User profile view and edit functionality",
        phase="phase_2",
        status="in_progress",
        risk_level="low",
        progress_percent=40,
        target_date=today + timedelta(days=30),
        assigned_member_id=member3["id"],
        notes="Form validation components being migrated"
    )
    create_module(store, module3_data)
    
    module4_data = ModuleCreate(
        name="Reporting Module",
        description="Complex reporting with PDF export",
        phase="phase_3",
        status="not_started",
        risk_level="high",
        progress_percent=0,
        target_date=today + timedelta(days=60),
        assigned_member_id=member4["id"],
        notes="Requires third-party library evaluation"
    )
    create_module(store, module4_data)
    
    module5_data = ModuleCreate(
        name="Settings and Configuration",
        description="Application settings and user preferences",
        phase="phase_4",
        status="blocked",
        risk_level="medium",
        progress_percent=15,
        target_date=today + timedelta(days=90),
        assigned_member_id=member5["id"],
        notes="Blocked by API dependency"
    )
    create_module(store, module5_data)
    
    # Create risks
    risk1_data = RiskCreate(
        title="Third-party Library Incompatibility",
        description="Angular-specific libraries may not have React equivalents",
        severity="high",
        status="mitigating",
        probability=4,
        impact=4,
        mitigation_strategy="Identify all Angular-specific libraries and research React alternatives",
        owner_id=member5["id"]
    )
    create_risk(store, risk1_data)
    
    risk2_data = RiskCreate(
        title="Team Skill Gap",
        description="Some team members lack React experience",
        severity="medium",
        status="mitigating",
        probability=3,
        impact=3,
        mitigation_strategy="Conduct React training sessions and pair programming",
        owner_id=member1["id"]
    )
    create_risk(store, risk2_data)
    
    risk3_data = RiskCreate(
        title="Timeline Pressure",
        description="Aggressive deadline may impact code quality",
        severity="medium",
        status="identified",
        probability=3,
        impact=4,
        mitigation_strategy="Prioritize critical modules and consider phased rollout",
        owner_id=member1["id"]
    )
    create_risk(store, risk3_data)
    
    risk4_data = RiskCreate(
        title="API Compatibility Issues",
        description="Backend API changes needed for React state management",
        severity="critical",
        status="identified",
        probability=4,
        impact=5,
        mitigation_strategy="Coordinate with backend team for API updates",
        owner_id=member5["id"]
    )
    create_risk(store, risk4_data)
    
    risk5_data = RiskCreate(
        title="Testing Coverage Regression",
        description="Angular tests need to be rewritten for React",
        severity="low",
        status="accepted",
        probability=2,
        impact=3,
        mitigation_strategy="Maintain parallel test suites during transition",
        owner_id=member2["id"]
    )
    create_risk(store, risk5_data)