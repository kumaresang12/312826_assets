"""Core business logic for Migration Tracker API."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    TeamMemberCreate,
    TeamMemberUpdate,
    MigrationTaskCreate,
    MigrationTaskUpdate,
)
from src.database import get_store

_COMPONENTS = "components"
_TEAM_MEMBERS = "team_members"
_MIGRATION_TASKS = "migration_tasks"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    # Validate assigned_to_id if provided
    if data.assigned_to_id:
        if data.assigned_to_id not in store[_TEAM_MEMBERS]:
            return {"error": "Assigned team member not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record

    # Add assigned_to_name
    assigned_to_name = None
    if data.assigned_to_id and data.assigned_to_id in store[_TEAM_MEMBERS]:
        assigned_to_name = store[_TEAM_MEMBERS][data.assigned_to_id]["name"]
    record["assigned_to_name"] = assigned_to_name

    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a single component by ID."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None

    # Resolve assigned_to_name
    assigned_to_name = None
    if record.get("assigned_to_id") and record["assigned_to_id"] in store[_TEAM_MEMBERS]:
        assigned_to_name = store[_TEAM_MEMBERS][record["assigned_to_id"]]["name"]

    return {**record, "assigned_to_name": assigned_to_name}


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    component_type: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    sort_by: str = "wave",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]

    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    # Filter by assigned_to_id
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Add assigned_to_name to each item
    enriched = []
    for item in paginated:
        assigned_to_name = None
        if item.get("assigned_to_id") and item["assigned_to_id"] in store[_TEAM_MEMBERS]:
            assigned_to_name = store[_TEAM_MEMBERS][item["assigned_to_id"]]["name"]
        enriched.append({**item, "assigned_to_name": assigned_to_name})

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(
    store: dict[str, Any], component_id: str, data: ComponentUpdate
) -> Optional[dict]:
    """Update a component."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate assigned_to_id if being changed
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "Assigned team member not found"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    # Resolve assigned_to_name
    assigned_to_name = None
    if record.get("assigned_to_id") and record["assigned_to_id"] in store[_TEAM_MEMBERS]:
        assigned_to_name = store[_TEAM_MEMBERS][record["assigned_to_id"]]["name"]

    return {**record, "assigned_to_name": assigned_to_name}


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade delete associated migration tasks."""
    if component_id not in store[_COMPONENTS]:
        return False

    # Cascade delete migration tasks
    tasks_to_delete = [
        task_id
        for task_id, task in store[_MIGRATION_TASKS].items()
        if task.get("component_id") == component_id
    ]
    for task_id in tasks_to_delete:
        del store[_MIGRATION_TASKS][task_id]

    del store[_COMPONENTS][component_id]
    return True


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    # Check email uniqueness
    for member in store[_TEAM_MEMBERS].values():
        if member.get("email") == data.email:
            return {"error": "Email already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record

    # Add assigned_components_count
    assigned_count = sum(
        1 for c in store[_COMPONENTS].values() if c.get("assigned_to_id") == record_id
    )
    return {**record, "assigned_components_count": assigned_count}


def get_team_member(store: dict[str, Any], team_member_id: str) -> Optional[dict]:
    """Get a single team member by ID."""
    record = store[_TEAM_MEMBERS].get(team_member_id)
    if not record:
        return None

    # Compute assigned_components_count
    assigned_count = sum(
        1
        for c in store[_COMPONENTS].values()
        if c.get("assigned_to_id") == team_member_id
    )
    return {**record, "assigned_components_count": assigned_count}


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List team members with filtering, sorting, and pagination."""
    items = list(store[_TEAM_MEMBERS].values())

    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Add assigned_components_count to each item
    enriched = []
    for item in paginated:
        assigned_count = sum(
            1
            for c in store[_COMPONENTS].values()
            if c.get("assigned_to_id") == item["id"]
        )
        enriched.append({**item, "assigned_components_count": assigned_count})

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(
    store: dict[str, Any], team_member_id: str, data: TeamMemberUpdate
) -> Optional[dict]:
    """Update a team member."""
    record = store[_TEAM_MEMBERS].get(team_member_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check email uniqueness if being changed
    if "email" in update_data:
        for member_id, member in store[_TEAM_MEMBERS].items():
            if member_id != team_member_id and member.get("email") == update_data["email"]:
                return {"error": "Email already exists"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    # Compute assigned_components_count
    assigned_count = sum(
        1
        for c in store[_COMPONENTS].values()
        if c.get("assigned_to_id") == team_member_id
    )
    return {**record, "assigned_components_count": assigned_count}


def delete_team_member(store: dict[str, Any], team_member_id: str) -> bool:
    """Delete a team member and set references to NULL."""
    if team_member_id not in store[_TEAM_MEMBERS]:
        return False

    # Set assigned_to_id to NULL on related components
    for component in store[_COMPONENTS].values():
        if component.get("assigned_to_id") == team_member_id:
            component["assigned_to_id"] = None
            component["updated_at"] = datetime.utcnow()

    # Set assignee_id to NULL on related migration tasks
    for task in store[_MIGRATION_TASKS].values():
        if task.get("assignee_id") == team_member_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()

    del store[_TEAM_MEMBERS][team_member_id]
    return True


# Migration Task Functions
def _next_task_number(store: dict[str, Any]) -> str:
    """Generate the next sequential task number."""
    count = len(store[_MIGRATION_TASKS])
    return f"TASK-{count + 1:03d}"


def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    """Create a new migration task."""
    # Validate component_id
    if data.component_id not in store[_COMPONENTS]:
        return {"error": "Component not found"}

    # Validate assignee_id if provided
    if data.assignee_id and data.assignee_id not in store[_TEAM_MEMBERS]:
        return {"error": "Assignee not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)

    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record

    # Resolve component_name and assignee_name
    component_name = store[_COMPONENTS][data.component_id]["name"]
    assignee_name = None
    if data.assignee_id and data.assignee_id in store[_TEAM_MEMBERS]:
        assignee_name = store[_TEAM_MEMBERS][data.assignee_id]["name"]

    # Compute is_overdue
    is_overdue = False
    if record.get("due_date") and record["status"] != "completed":
        if isinstance(record["due_date"], date):
            is_overdue = record["due_date"] < date.today()

    return {
        **record,
        "component_name": component_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue,
    }


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single migration task by ID."""
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None

    # Resolve component_name
    component_name = ""
    if record.get("component_id") and record["component_id"] in store[_COMPONENTS]:
        component_name = store[_COMPONENTS][record["component_id"]]["name"]

    # Resolve assignee_name
    assignee_name = None
    if record.get("assignee_id") and record["assignee_id"] in store[_TEAM_MEMBERS]:
        assignee_name = store[_TEAM_MEMBERS][record["assignee_id"]]["name"]

    # Compute is_overdue
    is_overdue = False
    if record.get("due_date") and record["status"] != "completed":
        due = record["due_date"]
        if isinstance(due, date):
            is_overdue = due < date.today()

    return {
        **record,
        "component_name": component_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue,
    }


def get_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    component_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List migration tasks with filtering, sorting, and pagination."""
    items = list(store[_MIGRATION_TASKS].values())

    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "due_date":
                return date.max if not reverse else date.min
            return "" if isinstance(val, str) else 0
        return val

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Enrich with component_name, assignee_name, is_overdue
    enriched = []
    today = date.today()
    for item in paginated:
        component_name = ""
        if item.get("component_id") and item["component_id"] in store[_COMPONENTS]:
            component_name = store[_COMPONENTS][item["component_id"]]["name"]

        assignee_name = None
        if item.get("assignee_id") and item["assignee_id"] in store[_TEAM_MEMBERS]:
            assignee_name = store[_TEAM_MEMBERS][item["assignee_id"]]["name"]

        is_overdue = False
        if item.get("due_date") and item["status"] != "completed":
            due = item["due_date"]
            if isinstance(due, date):
                is_overdue = due < today

        enriched.append({
            **item,
            "component_name": component_name,
            "assignee_name": assignee_name,
            "is_overdue": is_overdue,
        })

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_task(
    store: dict[str, Any], task_id: str, data: MigrationTaskUpdate
) -> Optional[dict]:
    """Update a migration task."""
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate component_id if being changed
    if "component_id" in update_data:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return {"error": "Component not found"}

    # Validate assignee_id if being changed
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "Assignee not found"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    # Resolve component_name
    component_name = ""
    if record.get("component_id") and record["component_id"] in store[_COMPONENTS]:
        component_name = store[_COMPONENTS][record["component_id"]]["name"]

    # Resolve assignee_name
    assignee_name = None
    if record.get("assignee_id") and record["assignee_id"] in store[_TEAM_MEMBERS]:
        assignee_name = store[_TEAM_MEMBERS][record["assignee_id"]]["name"]

    # Compute is_overdue
    is_overdue = False
    if record.get("due_date") and record["status"] != "completed":
        due = record["due_date"]
        if isinstance(due, date):
            is_overdue = due < date.today()

    return {
        **record,
        "component_name": component_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue,
    }


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a migration task."""
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary statistics."""
    components = list(store[_COMPONENTS].values())
    tasks = list(store[_MIGRATION_TASKS].values())
    team_members = list(store[_TEAM_MEMBERS].values())

    total_components = len(components)

    # Components by status
    components_by_status = {
        "not_started": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "blocked": 0,
    }
    for comp in components:
        status = comp.get("status")
        if status in components_by_status:
            components_by_status[status] += 1

    # Components by wave
    components_by_wave = {
        "wave_0": 0,
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0,
        "wave_4": 0,
        "wave_5": 0,
    }
    for comp in components:
        wave = comp.get("wave")
        if wave is not None and 0 <= wave <= 5:
            components_by_wave[f"wave_{wave}"] += 1

    # Completion percentage
    completed_count = components_by_status["completed"]
    completion_percentage = (
        round((completed_count / total_components) * 100, 2)
        if total_components > 0
        else 0.0
    )

    # Tasks stats
    total_tasks = len(tasks)
    tasks_by_status = {
        "pending": 0,
        "in_progress": 0,
        "review": 0,
        "completed": 0,
        "blocked": 0,
    }
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1

    # Overdue tasks
    today = date.today()
    overdue_tasks_count = sum(
        1
        for task in tasks
        if task.get("due_date")
        and isinstance(task["due_date"], date)
        and task["due_date"] < today
        and task.get("status") != "completed"
    )

    # Team members stats
    active_members = [m for m in team_members if m.get("is_active", True)]
    team_members_count = len(active_members)

    # Average proficiency score
    if active_members:
        total_score = sum(m.get("proficiency_score", 0) for m in active_members)
        average_proficiency_score = round(total_score / len(active_members), 2)
    else:
        average_proficiency_score = 0.0

    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_wave": components_by_wave,
        "completion_percentage": completion_percentage,
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "overdue_tasks_count": overdue_tasks_count,
        "team_members_count": team_members_count,
        "average_proficiency_score": average_proficiency_score,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    # Only seed if empty
    if store[_TEAM_MEMBERS]:
        return

    # Create team members
    member1 = create_team_member(
        store,
        TeamMemberCreate(
            name="Sarah Chen",
            email="sarah.chen@company.com",
            role="lead",
            proficiency_score=9.5,
            training_hours_completed=120,
            is_active=True,
        ),
    )

    member2 = create_team_member(
        store,
        TeamMemberCreate(
            name="Marcus Johnson",
            email="marcus.johnson@company.com",
            role="senior_developer",
            proficiency_score=8.0,
            training_hours_completed=80,
            is_active=True,
        ),
    )

    member3 = create_team_member(
        store,
        TeamMemberCreate(
            name="Emily Rodriguez",
            email="emily.rodriguez@company.com",
            role="mid_developer",
            proficiency_score=6.5,
            training_hours_completed=40,
            is_active=True,
        ),
    )

    member4 = create_team_member(
        store,
        TeamMemberCreate(
            name="David Kim",
            email="david.kim@company.com",
            role="qa_engineer",
            proficiency_score=7.0,
            training_hours_completed=60,
            is_active=True,
        ),
    )

    # Create components
    comp1 = create_component(
        store,
        ComponentCreate(
            name="Button",
            description="Primary button component used across the application",
            component_type="leaf",
            wave=1,
            status="completed",
            priority=5,
            angular_path="src/app/shared/button",
            react_path="src/components/Button",
            estimated_hours=8.0,
            actual_hours=6.5,
            assigned_to_id=member2["id"],
            notes="Migrated with full test coverage",
        ),
    )

    comp2 = create_component(
        store,
        ComponentCreate(
            name="DatePicker",
            description="Date selection component with calendar popup",
            component_type="leaf",
            wave=1,
            status="in_progress",
            priority=4,
            angular_path="src/app/shared/date-picker",
            react_path="src/components/DatePicker",
            estimated_hours=16.0,
            actual_hours=8.0,
            assigned_to_id=member3["id"],
            notes="Currently working on accessibility features",
        ),
    )

    comp3 = create_component(
        store,
        ComponentCreate(
            name="UserDashboard",
            description="Main user dashboard container component",
            component_type="container",
            wave=3,
            status="not_started",
            priority=3,
            angular_path="src/app/features/dashboard",
            estimated_hours=40.0,
            assigned_to_id=member1["id"],
        ),
    )

    comp4 = create_component(
        store,
        ComponentCreate(
            name="FormatDate",
            description="Utility function for date formatting",
            component_type="utility",
            wave=0,
            status="completed",
            priority=5,
            angular_path="src/app/utils/format-date",
            react_path="src/utils/formatDate",
            estimated_hours=4.0,
            actual_hours=3.0,
        ),
    )

    comp5 = create_component(
        store,
        ComponentCreate(
            name="NavigationHeader",
            description="Main navigation header with menu",
            component_type="feature",
            wave=2,
            status="testing",
            priority=4,
            angular_path="src/app/layout/nav-header",
            react_path="src/components/NavigationHeader",
            estimated_hours=24.0,
            actual_hours=20.0,
            assigned_to_id=member2["id"],
            notes="In QA testing phase",
        ),
    )

    # Create migration tasks
    create_migration_task(
        store,
        MigrationTaskCreate(
            title="Set up React project structure",
            description="Initialize React project with TypeScript and configure build tools",
            component_id=comp1["id"],
            assignee_id=member1["id"],
            status="completed",
            priority="high",
            due_date=date.today() - timedelta(days=30),
            estimated_hours=8.0,
            actual_hours=6.0,
        ),
    )

    create_migration_task(
        store,
        MigrationTaskCreate(
            title="Migrate DatePicker core functionality",
            description="Convert Angular DatePicker to React with hooks",
            component_id=comp2["id"],
            assignee_id=member3["id"],
            status="in_progress",
            priority="high",
            due_date=date.today() + timedelta(days=7),
            estimated_hours=12.0,
            actual_hours=4.0,
        ),
    )

    create_migration_task(
        store,
        MigrationTaskCreate(
            title="Add accessibility features to DatePicker",
            description="Implement ARIA labels and keyboard navigation",
            component_id=comp2["id"],
            assignee_id=member3["id"],
            status="pending",
            priority="medium",
            due_date=date.today() + timedelta(days=14),
            estimated_hours=6.0,
        ),
    )

    create_migration_task(
        store,
        MigrationTaskCreate(
            title="Write unit tests for NavigationHeader",
            description="Create comprehensive test suite for navigation component",
            component_id=comp5["id"],
            assignee_id=member4["id"],
            status="review",
            priority="medium",
            due_date=date.today() + timedelta(days=3),
            estimated_hours=8.0,
            actual_hours=7.0,
        ),
    )

    create_migration_task(
        store,
        MigrationTaskCreate(
            title="Plan UserDashboard migration strategy",
            description="Document migration approach and identify dependencies",
            component_id=comp3["id"],
            assignee_id=member1["id"],
            status="pending",
            priority="low",
            due_date=date.today() + timedelta(days=21),
            estimated_hours=4.0,
        ),
    )