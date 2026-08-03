import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    MilestoneCreate, MilestoneUpdate,
    TeamMemberCreate, TeamMemberUpdate
)
from src.database import get_store

PHASES_COLLECTION = "phases"
MILESTONES_COLLECTION = "milestones"
TEAM_MEMBERS_COLLECTION = "team_members"


# Phase Functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> dict:
    if data.end_date < data.start_date:
        return {"error": "end_date must be >= start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PHASES_COLLECTION][record_id] = record
    return record


def get_phases(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc"
) -> list[dict]:
    items = list(store[PHASES_COLLECTION].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    return items


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    return store[PHASES_COLLECTION].get(phase_id)


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    record = store[PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_start = update_data.get("start_date", record.get("start_date"))
    new_end = update_data.get("end_date", record.get("end_date"))
    
    if new_end < new_start:
        return {"error": "end_date must be >= start_date"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_phase(store: dict[str, Any], phase_id: str) -> bool:
    if phase_id not in store[PHASES_COLLECTION]:
        return False
    
    del store[PHASES_COLLECTION][phase_id]
    
    milestones_to_delete = [
        mid for mid, m in store[MILESTONES_COLLECTION].items()
        if m.get("phase_id") == phase_id
    ]
    for mid in milestones_to_delete:
        del store[MILESTONES_COLLECTION][mid]
    
    return True


# Milestone Functions
def _enrich_milestone(store: dict[str, Any], milestone: dict) -> dict:
    phase = store[PHASES_COLLECTION].get(milestone.get("phase_id"))
    phase_name = phase.get("name") if phase else "Unknown"
    
    assignee_id = milestone.get("assignee_id")
    assignee_name = None
    if assignee_id:
        assignee = store[TEAM_MEMBERS_COLLECTION].get(assignee_id)
        assignee_name = assignee.get("name") if assignee else None
    
    due_date = milestone.get("due_date")
    status = milestone.get("status")
    today = date.today()
    
    is_overdue = False
    if due_date and status != "completed":
        if isinstance(due_date, date):
            is_overdue = due_date < today
    
    return {
        **milestone,
        "phase_name": phase_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue,
    }


def create_milestone(store: dict[str, Any], data: MilestoneCreate) -> dict:
    if data.phase_id not in store[PHASES_COLLECTION]:
        return {"error": "Phase not found"}
    
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
        return {"error": "Team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[MILESTONES_COLLECTION][record_id] = record
    return _enrich_milestone(store, record)


def get_milestones(
    store: dict[str, Any],
    phase_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MILESTONES_COLLECTION].values())
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"at_risk": 0, "in_progress": 1, "pending": 2, "completed": 3}
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 99)
        if sort_by == "status":
            return status_order.get(val, 99)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_milestone(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_milestone(store: dict[str, Any], milestone_id: str) -> Optional[dict]:
    milestone = store[MILESTONES_COLLECTION].get(milestone_id)
    if milestone is None:
        return None
    return _enrich_milestone(store, milestone)


def update_milestone(store: dict[str, Any], milestone_id: str, data: MilestoneUpdate) -> Optional[dict]:
    record = store[MILESTONES_COLLECTION].get(milestone_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "phase_id" in update_data and update_data["phase_id"] not in store[PHASES_COLLECTION]:
        return {"error": "Phase not found"}
    
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "Team member not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_milestone(store, record)


def delete_milestone(store: dict[str, Any], milestone_id: str) -> bool:
    if milestone_id not in store[MILESTONES_COLLECTION]:
        return False
    del store[MILESTONES_COLLECTION][milestone_id]
    return True


# TeamMember Functions
def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for member_id, member in store[TEAM_MEMBERS_COLLECTION].items():
        if member.get("email") == email and member_id != exclude_id:
            return True
    return False


def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    if _email_exists(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    return record


def get_team_members(
    store: dict[str, Any],
    role: Optional[str] = None,
    certification_status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if certification_status:
        items = [i for i in items if i.get("certification_status") == certification_status]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def get_team_member(store: dict[str, Any], team_member_id: str) -> Optional[dict]:
    return store[TEAM_MEMBERS_COLLECTION].get(team_member_id)


def update_team_member(store: dict[str, Any], team_member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(team_member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and _email_exists(store, update_data["email"], team_member_id):
        return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], team_member_id: str) -> bool:
    if team_member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    del store[TEAM_MEMBERS_COLLECTION][team_member_id]
    
    for milestone in store[MILESTONES_COLLECTION].values():
        if milestone.get("assignee_id") == team_member_id:
            milestone["assignee_id"] = None
            milestone["updated_at"] = datetime.utcnow()
    
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    phases = list(store[PHASES_COLLECTION].values())
    milestones = list(store[MILESTONES_COLLECTION].values())
    team_members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    total_phases = len(phases)
    phases_completed = sum(1 for p in phases if p.get("status") == "completed")
    phases_in_progress = sum(1 for p in phases if p.get("status") == "in_progress")
    
    total_milestones = len(milestones)
    milestones_completed = sum(1 for m in milestones if m.get("status") == "completed")
    milestones_at_risk = sum(1 for m in milestones if m.get("status") == "at_risk")
    
    today = date.today()
    milestones_overdue = 0
    for m in milestones:
        due_date = m.get("due_date")
        status = m.get("status")
        if due_date and status != "completed":
            if isinstance(due_date, date) and due_date < today:
                milestones_overdue += 1
    
    total_team_members = len(team_members)
    certified_members = sum(1 for t in team_members if t.get("certification_status") == "certified")
    
    total_budget = sum(p.get("budget", 0) for p in phases)
    
    overall_progress_percent = 0
    if total_budget > 0:
        weighted_sum = sum(
            p.get("progress_percent", 0) * p.get("budget", 0)
            for p in phases
        )
        overall_progress_percent = int(weighted_sum / total_budget)
    elif total_phases > 0:
        overall_progress_percent = int(
            sum(p.get("progress_percent", 0) for p in phases) / total_phases
        )
    
    return {
        "total_phases": total_phases,
        "phases_completed": phases_completed,
        "phases_in_progress": phases_in_progress,
        "total_milestones": total_milestones,
        "milestones_completed": milestones_completed,
        "milestones_at_risk": milestones_at_risk,
        "milestones_overdue": milestones_overdue,
        "total_team_members": total_team_members,
        "certified_members": certified_members,
        "total_budget": total_budget,
        "overall_progress_percent": overall_progress_percent,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PHASES_COLLECTION]:
        return
    
    today = date.today()
    
    # Create Team Members
    team_member_1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="tech_lead",
        certification_status="certified",
        skills="React, TypeScript, System Architecture"
    ))
    
    team_member_2 = create_team_member(store, TeamMemberCreate(
        name="Marcus Johnson",
        email="marcus.johnson@company.com",
        role="react_engineer",
        certification_status="certified",
        skills="React, Redux, GraphQL"
    ))
    
    team_member_3 = create_team_member(store, TeamMemberCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@company.com",
        role="angular_engineer",
        certification_status="in_progress",
        skills="Angular, RxJS, NgRx"
    ))
    
    team_member_4 = create_team_member(store, TeamMemberCreate(
        name="David Kim",
        email="david.kim@company.com",
        role="qa_engineer",
        certification_status="certified",
        skills="Selenium, Jest, Cypress"
    ))
    
    team_member_5 = create_team_member(store, TeamMemberCreate(
        name="Alex Thompson",
        email="alex.thompson@company.com",
        role="devops_engineer",
        certification_status="not_started",
        skills="Docker, Kubernetes, AWS"
    ))
    
    # Create Phases
    phase_1 = create_phase(store, PhaseCreate(
        name="Phase 1: Foundation Setup",
        description="Set up React infrastructure, tooling, and establish coding standards",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        budget=50000.00,
        status="completed",
        progress_percent=100
    ))
    
    phase_2 = create_phase(store, PhaseCreate(
        name="Phase 2: Core Components Migration",
        description="Migrate shared components, utilities, and core services to React",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        budget=120000.00,
        status="in_progress",
        progress_percent=45
    ))
    
    phase_3 = create_phase(store, PhaseCreate(
        name="Phase 3: Feature Modules Migration",
        description="Migrate feature-specific modules and their dependencies",
        start_date=today + timedelta(days=31),
        end_date=today + timedelta(days=90),
        budget=180000.00,
        status="not_started",
        progress_percent=0
    ))
    
    phase_4 = create_phase(store, PhaseCreate(
        name="Phase 4: Integration & Testing",
        description="Full integration testing and performance optimization",
        start_date=today + timedelta(days=91),
        end_date=today + timedelta(days=120),
        budget=80000.00,
        status="not_started",
        progress_percent=0
    ))
    
    # Create Milestones
    create_milestone(store, MilestoneCreate(
        title="React Project Scaffolding Complete",
        description="Initialize React project with TypeScript, ESLint, and Prettier configuration",
        phase_id=phase_1["id"],
        due_date=today - timedelta(days=50),
        priority="high",
        status="completed",
        assignee_id=team_member_1["id"],
        acceptance_criteria="- Vite/CRA setup\n- TypeScript configured\n- ESLint rules defined\n- CI/CD pipeline working"
    ))
    
    create_milestone(store, MilestoneCreate(
        title="Design System Migration",
        description="Migrate existing Angular design system components to React",
        phase_id=phase_2["id"],
        due_date=today + timedelta(days=7),
        priority="critical",
        status="in_progress",
        assignee_id=team_member_2["id"],
        acceptance_criteria="- All UI components migrated\n- Storybook documentation\n- Unit tests passing"
    ))
    
    create_milestone(store, MilestoneCreate(
        title="State Management Setup",
        description="Implement Redux/Zustand state management with proper typing",
        phase_id=phase_2["id"],
        due_date=today - timedelta(days=5),
        priority="high",
        status="at_risk",
        assignee_id=team_member_2["id"],
        acceptance_criteria="- Global state architecture defined\n- Authentication state migrated\n- User preferences state migrated"
    ))
    
    create_milestone(store, MilestoneCreate(
        title="API Service Layer Migration",
        description="Migrate HTTP services and interceptors to React Query/Axios",
        phase_id=phase_2["id"],
        due_date=today + timedelta(days=20),
        priority="medium",
        status="pending",
        assignee_id=team_member_3["id"],
        acceptance_criteria="- All API endpoints integrated\n- Error handling implemented\n- Caching strategy defined"
    ))
    
    create_milestone(store, MilestoneCreate(
        title="E2E Test Suite Ready",
        description="Complete end-to-end test coverage for migrated features",
        phase_id=phase_4["id"],
        due_date=today + timedelta(days=110),
        priority="high",
        status="pending",
        assignee_id=team_member_4["id"],
        acceptance_criteria="- 80% E2E coverage\n- All critical paths tested\n- Performance benchmarks met"
    ))