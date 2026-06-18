"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    ProjectCreate, ProjectUpdate,
    ModuleCreate, ModuleUpdate,
    QualityMetricCreate,
    TeamMemberCreate, TeamMemberUpdate,
)

PROJECTS_COLLECTION = "projects"
MODULES_COLLECTION = "modules"
QUALITY_METRICS_COLLECTION = "quality_metrics"
TEAM_MEMBERS_COLLECTION = "team_members"


def _compute_is_passing(metric_type: str, value: float) -> bool:
    """Compute if a quality metric is passing based on type and value."""
    thresholds = {
        "test_coverage": lambda v: v >= 85.0,
        "bundle_size": lambda v: v <= 450.0,
        "fcp_score": lambda v: v <= 1.5,
        "defect_count": lambda v: v == 0,
        "accessibility_score": lambda v: v >= 90.0,
    }
    return thresholds.get(metric_type, lambda v: True)(value)


def _get_module_count(store: dict[str, Any], project_id: str) -> int:
    """Count modules for a project."""
    return sum(1 for m in store[MODULES_COLLECTION].values() if m.get("project_id") == project_id)


def _get_assigned_modules_count(store: dict[str, Any], member_id: str) -> int:
    """Count modules assigned to a team member."""
    return sum(1 for m in store[MODULES_COLLECTION].values() if m.get("assigned_member_id") == member_id)


def _get_project_name(store: dict[str, Any], project_id: str) -> Optional[str]:
    """Get project name by ID."""
    project = store[PROJECTS_COLLECTION].get(project_id)
    return project.get("name") if project else None


def _get_module_name(store: dict[str, Any], module_id: str) -> Optional[str]:
    """Get module name by ID."""
    module = store[MODULES_COLLECTION].get(module_id)
    return module.get("name") if module else None


def _get_member_name(store: dict[str, Any], member_id: str) -> Optional[str]:
    """Get team member name by ID."""
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    return member.get("name") if member else None


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    """Create a new migration project."""
    if data.target_completion_date < data.start_date:
        return {"error": "target_completion_date must be >= start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "priority": data.priority,
        "status": "planning",
        "user_count": data.user_count,
        "complexity": data.complexity,
        "start_date": data.start_date,
        "target_completion_date": data.target_completion_date,
        "budget_inr": data.budget_inr,
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return {**record, "module_count": 0}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get a project by ID."""
    record = store[PROJECTS_COLLECTION].get(project_id)
    if record is None:
        return None
    return {**record, "module_count": _get_module_count(store, project_id)}


def get_projects(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority: str = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List projects with filtering, sorting, and pagination."""
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    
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
    
    # Add module_count
    result_items = [{**item, "module_count": _get_module_count(store, item["id"])} for item in paginated]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    """Update a project."""
    record = store[PROJECTS_COLLECTION].get(project_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if changed
    start = update_data.get("start_date", record.get("start_date"))
    target = update_data.get("target_completion_date", record.get("target_completion_date"))
    if target < start:
        return {"error": "target_completion_date must be >= start_date"}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return {**record, "module_count": _get_module_count(store, project_id)}


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and cascade delete modules and quality metrics."""
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Delete associated modules
    modules_to_delete = [m_id for m_id, m in store[MODULES_COLLECTION].items() if m.get("project_id") == project_id]
    for m_id in modules_to_delete:
        del store[MODULES_COLLECTION][m_id]
    
    # Delete associated quality metrics
    metrics_to_delete = [qm_id for qm_id, qm in store[QUALITY_METRICS_COLLECTION].items() if qm.get("project_id") == project_id]
    for qm_id in metrics_to_delete:
        del store[QUALITY_METRICS_COLLECTION][qm_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    """Create a new module."""
    # Verify project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        return {"error": "Project not found"}
    
    # Verify assigned member exists if provided
    if data.assigned_member_id and data.assigned_member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return {"error": "Team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "project_id": data.project_id,
        "name": data.name,
        "description": data.description,
        "complexity": data.complexity,
        "status": "not_started",
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "assigned_member_id": data.assigned_member_id,
        "angular_components_count": data.angular_components_count,
        "react_components_count": data.react_components_count,
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES_COLLECTION][record_id] = record
    
    return {
        **record,
        "project_name": _get_project_name(store, data.project_id),
        "assigned_member_name": _get_member_name(store, data.assigned_member_id) if data.assigned_member_id else None,
    }


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    record = store[MODULES_COLLECTION].get(module_id)
    if record is None:
        return None
    
    return {
        **record,
        "project_name": _get_project_name(store, record.get("project_id")),
        "assigned_member_name": _get_member_name(store, record.get("assigned_member_id")) if record.get("assigned_member_id") else None,
    }


def get_modules(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    status: str = None,
    complexity: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List modules with filtering, sorting, and pagination."""
    items = list(store[MODULES_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = order == "desc"
    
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
    
    # Add derived fields
    result_items = [{
        **item,
        "project_name": _get_project_name(store, item.get("project_id")),
        "assigned_member_name": _get_member_name(store, item.get("assigned_member_id")) if item.get("assigned_member_id") else None,
    } for item in paginated]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    """Update a module."""
    record = store[MODULES_COLLECTION].get(module_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify assigned member exists if changed
    if "assigned_member_id" in update_data:
        if update_data["assigned_member_id"] and update_data["assigned_member_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "Team member not found"}
    
    for field, value in update_data.items():
        if field not in ("id", "project_id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "project_name": _get_project_name(store, record.get("project_id")),
        "assigned_member_name": _get_member_name(store, record.get("assigned_member_id")) if record.get("assigned_member_id") else None,
    }


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and associated quality metrics."""
    if module_id not in store[MODULES_COLLECTION]:
        return False
    
    # Delete associated quality metrics
    metrics_to_delete = [qm_id for qm_id, qm in store[QUALITY_METRICS_COLLECTION].items() if qm.get("module_id") == module_id]
    for qm_id in metrics_to_delete:
        del store[QUALITY_METRICS_COLLECTION][qm_id]
    
    del store[MODULES_COLLECTION][module_id]
    return True


# Quality Metric Functions
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    """Create a quality metric."""
    # Verify project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        return {"error": "Project not found"}
    
    # Verify module exists if provided
    if data.module_id and data.module_id not in store[MODULES_COLLECTION]:
        return {"error": "Module not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    is_passing = _compute_is_passing(data.metric_type, data.value)
    
    record = {
        "id": record_id,
        "project_id": data.project_id,
        "module_id": data.module_id,
        "metric_type": data.metric_type,
        "value": data.value,
        "target_value": data.target_value,
        "notes": data.notes,
        "recorded_at": now,
        "created_at": now,
    }
    store[QUALITY_METRICS_COLLECTION][record_id] = record
    
    return {
        **record,
        "project_name": _get_project_name(store, data.project_id),
        "module_name": _get_module_name(store, data.module_id) if data.module_id else None,
        "is_passing": is_passing,
    }


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    """Get a quality metric by ID."""
    record = store[QUALITY_METRICS_COLLECTION].get(metric_id)
    if record is None:
        return None
    
    return {
        **record,
        "project_name": _get_project_name(store, record.get("project_id")),
        "module_name": _get_module_name(store, record.get("module_id")) if record.get("module_id") else None,
        "is_passing": _compute_is_passing(record.get("metric_type"), record.get("value")),
    }


def get_quality_metrics(
    store: dict[str, Any],
    project_id: str = None,
    module_id: str = None,
    metric_type: str = None,
    from_date: str = None,
    to_date: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List quality metrics with filtering, sorting, and pagination."""
    items = list(store[QUALITY_METRICS_COLLECTION].values())
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Filter by date range
    if from_date:
        from_dt = datetime.strptime(from_date, "%Y-%m-%d")
        items = [i for i in items if i.get("recorded_at") and i["recorded_at"] >= from_dt]
    
    if to_date:
        to_dt = datetime.strptime(to_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        items = [i for i in items if i.get("recorded_at") and i["recorded_at"] <= to_dt]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return datetime.min if sort_by == "recorded_at" else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add derived fields
    result_items = [{
        **item,
        "project_name": _get_project_name(store, item.get("project_id")),
        "module_name": _get_module_name(store, item.get("module_id")) if item.get("module_id") else None,
        "is_passing": _compute_is_passing(item.get("metric_type"), item.get("value")),
    } for item in paginated]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    """Delete a quality metric."""
    if metric_id not in store[QUALITY_METRICS_COLLECTION]:
        return False
    del store[QUALITY_METRICS_COLLECTION][metric_id]
    return True


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    # Check email uniqueness
    for member in store[TEAM_MEMBERS_COLLECTION].values():
        if member.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "allocation_percentage": data.allocation_percentage,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    
    return {**record, "assigned_modules_count": 0}


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a team member by ID."""
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if record is None:
        return None
    
    return {**record, "assigned_modules_count": _get_assigned_modules_count(store, member_id)}


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    is_active: bool = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List team members with filtering, sorting, and pagination."""
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or 
                 search_lower in str(i.get("email", "")).lower()]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort
    reverse = order == "desc"
    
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
    
    # Add assigned_modules_count
    result_items = [{**item, "assigned_modules_count": _get_assigned_modules_count(store, item["id"])} for item in paginated]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changed
    if "email" in update_data and update_data["email"] != record.get("email"):
        for member in store[TEAM_MEMBERS_COLLECTION].values():
            if member.get("email") == update_data["email"] and member.get("id") != member_id:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return {**record, "assigned_modules_count": _get_assigned_modules_count(store, member_id)}


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member and nullify assignments."""
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Nullify assigned_member_id on all modules
    for module in store[MODULES_COLLECTION].values():
        if module.get("assigned_member_id") == member_id:
            module["assigned_member_id"] = None
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    projects = list(store[PROJECTS_COLLECTION].values())
    modules = list(store[MODULES_COLLECTION].values())
    metrics = list(store[QUALITY_METRICS_COLLECTION].values())
    members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    total_projects = len(projects)
    projects_in_progress = sum(1 for p in projects if p.get("status") == "in_progress")
    projects_completed = sum(1 for p in projects if p.get("status") == "completed")
    
    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    
    # Calculate weighted average progress
    if total_projects > 0:
        total_progress = sum(p.get("progress_percentage", 0) for p in projects)
        overall_progress_percentage = total_progress // total_projects
    else:
        overall_progress_percentage = 0
    
    # Get latest test coverage metrics per project
    test_coverage_values = []
    for project in projects:
        project_metrics = [m for m in metrics if m.get("project_id") == project["id"] and m.get("metric_type") == "test_coverage"]
        if project_metrics:
            latest = max(project_metrics, key=lambda x: x.get("recorded_at", datetime.min))
            test_coverage_values.append(latest.get("value", 0))
    
    avg_test_coverage = sum(test_coverage_values) / len(test_coverage_values) if test_coverage_values else None
    
    # Get latest bundle size metrics per project
    bundle_size_values = []
    for project in projects:
        project_metrics = [m for m in metrics if m.get("project_id") == project["id"] and m.get("metric_type") == "bundle_size"]
        if project_metrics:
            latest = max(project_metrics, key=lambda x: x.get("recorded_at", datetime.min))
            bundle_size_values.append(latest.get("value", 0))
    
    avg_bundle_size_kb = sum(bundle_size_values) / len(bundle_size_values) if bundle_size_values else None
    
    # Total defects
    total_defects = sum(int(m.get("value", 0)) for m in metrics if m.get("metric_type") == "defect_count")
    
    # Active team members
    active_team_members = sum(1 for m in members if m.get("is_active", True))
    
    return {
        "total_projects": total_projects,
        "projects_in_progress": projects_in_progress,
        "projects_completed": projects_completed,
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "overall_progress_percentage": overall_progress_percentage,
        "avg_test_coverage": round(avg_test_coverage, 2) if avg_test_coverage is not None else None,
        "avg_bundle_size_kb": round(avg_bundle_size_kb, 2) if avg_bundle_size_kb is not None else None,
        "total_defects": total_defects,
        "active_team_members": active_team_members,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    from datetime import timedelta
    
    store = get_store()
    
    # Check if already seeded
    if store[PROJECTS_COLLECTION]:
        return
    
    today = date.today()
    
    # Create team members
    member1_data = TeamMemberCreate(
        name="Rajesh Kumar",
        email="rajesh.kumar@hdfc.com",
        role="architect",
        allocation_percentage=100,
    )
    member1 = create_team_member(store, member1_data)
    member1_id = member1["id"]
    
    member2_data = TeamMemberCreate(
        name="Priya Sharma",
        email="priya.sharma@hdfc.com",
        role="senior_developer",
        allocation_percentage=80,
    )
    member2 = create_team_member(store, member2_data)
    member2_id = member2["id"]
    
    member3_data = TeamMemberCreate(
        name="Amit Patel",
        email="amit.patel@hdfc.com",
        role="qa_engineer",
        allocation_percentage=60,
    )
    member3 = create_team_member(store, member3_data)
    member3_id = member3["id"]
    
    member4_data = TeamMemberCreate(
        name="Sneha Gupta",
        email="sneha.gupta@hdfc.com",
        role="devops_engineer",
        allocation_percentage=50,
    )
    create_team_member(store, member4_data)
    
    member5_data = TeamMemberCreate(
        name="Vikram Singh",
        email="vikram.singh@hdfc.com",
        role="engagement_manager",
        allocation_percentage=40,
    )
    create_team_member(store, member5_data)
    
    # Create projects
    project1_data = ProjectCreate(
        name="NetBanking Portal Migration",
        description="Migration of the main NetBanking portal from Angular to React",
        priority="P0",
        user_count=5000000,
        complexity="high",
        start_date=today - timedelta(days=30),
        target_completion_date=today + timedelta(days=180),
        budget_inr=15000000.00,
    )
    project1 = create_project(store, project1_data)
    project1_id = project1["id"]
    
    # Update project1 status
    update_project(store, project1_id, ProjectUpdate(status="in_progress", progress_percentage=35))
    
    project2_data = ProjectCreate(
        name="Mobile Banking App Migration",
        description="React Native migration for mobile banking application",
        priority="P0",
        user_count=8000000,
        complexity="high",
        start_date=today - timedelta(days=15),
        target_completion_date=today + timedelta(days=240),
        budget_inr=20000000.00,
    )
    project2 = create_project(store, project2_data)
    project2_id = project2["id"]
    update_project(store, project2_id, ProjectUpdate(status="in_progress", progress_percentage=15))
    
    project3_data = ProjectCreate(
        name="Investment Dashboard Migration",
        description="Migration of investment tracking dashboard",
        priority="P1",
        user_count=1000000,
        complexity="medium",
        start_date=today + timedelta(days=30),
        target_completion_date=today + timedelta(days=150),
        budget_inr=8000000.00,
    )
    project3 = create_project(store, project3_data)
    project3_id = project3["id"]
    
    project4_data = ProjectCreate(
        name="Credit Card Portal Migration",
        description="Migration of credit card management portal",
        priority="P1",
        user_count=3000000,
        complexity="medium",
        start_date=today - timedelta(days=60),
        target_completion_date=today + timedelta(days=60),
        budget_inr=10000000.00,
    )
    project4 = create_project(store, project4_data)
    project4_id = project4["id"]
    update_project(store, project4_id, ProjectUpdate(status="testing", progress_percentage=75))
    
    # Create modules for project1
    module1_data = ModuleCreate(
        project_id=project1_id,
        name="Authentication Module",
        description="User authentication and session management",
        complexity="high",
        estimated_hours=200,
        assigned_member_id=member1_id,
        angular_components_count=15,
        react_components_count=12,
    )
    module1 = create_module(store, module1_data)
    update_module(store, module1["id"], ModuleUpdate(status="in_progress", progress_percentage=60, actual_hours=120))
    
    module2_data = ModuleCreate(
        project_id=project1_id,
        name="Account Summary Module",
        description="Account balance and transaction history",
        complexity="medium",
        estimated_hours=150,
        assigned_member_id=member2_id,
        angular_components_count=10,
        react_components_count=8,
    )
    module2 = create_module(store, module2_data)
    update_module(store, module2["id"], ModuleUpdate(status="code_review", progress_percentage=80, actual_hours=130))
    
    module3_data = ModuleCreate(
        project_id=project1_id,
        name="Fund Transfer Module",
        description="NEFT, RTGS, and IMPS transfers",
        complexity="high",
        estimated_hours=250,
        assigned_member_id=member2_id,
        angular_components_count=20,
        react_components_count=5,
    )
    module3 = create_module(store, module3_data)
    update_module(store, module3["id"], ModuleUpdate(status="in_progress", progress_percentage=30, actual_hours=75))
    
    # Create modules for project2
    module4_data = ModuleCreate(
        project_id=project2_id,
        name="Biometric Authentication",
        description="Fingerprint and face recognition",
        complexity="high",
        estimated_hours=300,
        assigned_member_id=member1_id,
        angular_components_count=8,
        react_components_count=2,
    )
    module4 = create_module(store, module4_data)
    update_module(store, module4["id"], ModuleUpdate(status="in_progress", progress_percentage=20, actual_hours=60))
    
    module5_data = ModuleCreate(
        project_id=project2_id,
        name="Push Notifications",
        description="Transaction alerts and notifications",
        complexity="medium",
        estimated_hours=100,
        angular_components_count=5,
        react_components_count=0,
    )
    create_module(store, module5_data)
    
    # Create modules for project4
    module6_data = ModuleCreate(
        project_id=project4_id,
        name="Card Management",
        description="View and manage credit cards",
        complexity="medium",
        estimated_hours=120,
        assigned_member_id=member2_id,
        angular_components_count=12,
        react_components_count=12,
    )
    module6 = create_module(store, module6_data)
    update_module(store, module6["id"], ModuleUpdate(status="completed", progress_percentage=100, actual_hours=115))
    
    module7_data = ModuleCreate(
        project_id=project4_id,
        name="Statement Generation",
        description="Credit card statement view and download",
        complexity="low",
        estimated_hours=80,
        assigned_member_id=member3_id,
        angular_components_count=6,
        react_components_count=6,
    )
    module7 = create_module(store, module7_data)
    update_module(store, module7["id"], ModuleUpdate(status="testing", progress_percentage=90, actual_hours=75))
    
    # Create quality metrics
    metric1_data = QualityMetricCreate(
        project_id=project1_id,
        metric_type="test_coverage",
        value=78.5,
        target_value=85.0,
        notes="Unit tests for auth module",
    )
    create_quality_metric(store, metric1_data)
    
    metric2_data = QualityMetricCreate(
        project_id=project1_id,
        metric_type="bundle_size",
        value=420.0,
        target_value=450.0,
        notes="After tree shaking optimization",
    )
    create_quality_metric(store, metric2_data)
    
    metric3_data = QualityMetricCreate(
        project_id=project1_id,
        module_id=module1["id"],
        metric_type="fcp_score",
        value=1.2,
        target_value=1.5,
        notes="Lighthouse performance audit",
    )
    create_quality_metric(store, metric3_data)
    
    metric4_data = QualityMetricCreate(
        project_id=project4_id,
        metric_type="test_coverage",
        value=92.0,
        target_value=85.0,
        notes="Comprehensive test suite",
    )
    create_quality_metric(store, metric4_data)
    
    metric5_data = QualityMetricCreate(
        project_id=project4_id,
        metric_type="defect_count",
        value=3,
        target_value=0,
        notes="Minor UI bugs in testing",
    )
    create_quality_metric(store, metric5_data)
    
    metric6_data = QualityMetricCreate(
        project_id=project2_id,
        metric_type="accessibility_score",
        value=88.0,
        target_value=90.0,
        notes="WCAG 2.1 compliance check",
    )
    create_quality_metric(store, metric6_data)
    
    metric7_data = QualityMetricCreate(
        project_id=project1_id,
        metric_type="defect_count",
        value=5,
        target_value=0,
        notes="Defects found in integration testing",
    )
    create_quality_metric(store, metric7_data)