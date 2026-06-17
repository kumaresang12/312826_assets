import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import ApplicationCreate, ApplicationUpdate, TaskCreate, TaskUpdate

APPLICATIONS_COLLECTION = "applications"
TASKS_COLLECTION = "tasks"

WAVE_LABELS = {
    "WAVE_0": "Wave 0 - Foundation",
    "WAVE_1": "Wave 1 - Quick Wins",
    "WAVE_2A": "Wave 2A - Core Applications",
    "WAVE_2B": "Wave 2B - Complex Applications",
    "WAVE_3": "Wave 3 - Final Migration",
}


def _check_unique_application_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if application name is unique (case-insensitive)."""
    name_lower = name.lower()
    for app_id, app in store[APPLICATIONS_COLLECTION].items():
        if app_id != exclude_id and app.get("name", "").lower() == name_lower:
            return False
    return True


def _get_task_counts(store: dict[str, Any], application_id: str) -> tuple[int, int]:
    """Get task_count and completed_task_count for an application."""
    task_count = 0
    completed_count = 0
    for task in store[TASKS_COLLECTION].values():
        if task.get("application_id") == application_id:
            task_count += 1
            if task.get("status") == "completed":
                completed_count += 1
    return task_count, completed_count


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    """Add computed fields to application."""
    task_count, completed_task_count = _get_task_counts(store, app["id"])
    return {
        **app,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


def _is_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < date.today()


def _get_application_name(store: dict[str, Any], application_id: str) -> Optional[str]:
    """Get application name by ID."""
    app = store[APPLICATIONS_COLLECTION].get(application_id)
    return app.get("name") if app else None


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to task."""
    return {
        **task,
        "application_name": _get_application_name(store, task.get("application_id", "")),
        "is_overdue": _is_overdue(task),
    }


# Application CRUD Operations
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    """Create a new application."""
    if not _check_unique_application_name(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get a single application by ID."""
    app = store[APPLICATIONS_COLLECTION].get(application_id)
    if app is None:
        return None
    return _enrich_application(store, app)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List applications with filtering, sorting, and pagination."""
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Search filter (name or description)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Wave filter
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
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
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_application(store, app) for app in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_application(
    store: dict[str, Any],
    application_id: str,
    data: ApplicationUpdate
) -> Union[Optional[dict], str]:
    """Update an application."""
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name if name is being changed
    if "name" in update_data and update_data["name"] != record.get("name"):
        if not _check_unique_application_name(store, update_data["name"], application_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    """Delete an application and cascade delete its tasks."""
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("application_id") == application_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[APPLICATIONS_COLLECTION][application_id]
    return True


# Task CRUD Operations
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    """Create a new task."""
    # Validate application exists
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single task by ID."""
    task = store[TASKS_COLLECTION].get(task_id)
    if task is None:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee: Optional[str] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List tasks with filtering, sorting, and pagination."""
    items = list(store[TASKS_COLLECTION].values())
    
    # Search filter (title)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Application filter
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Assignee filter
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["due_date", "created_at", "updated_at"]:
                return datetime.max if not reverse else datetime.min
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_task(store, task) for task in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(
    store: dict[str, Any],
    task_id: str,
    data: TaskUpdate
) -> Union[Optional[dict], str]:
    """Update a task."""
    record = store[TASKS_COLLECTION].get(task_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new application_id if being changed
    if "application_id" in update_data:
        if update_data["application_id"] not in store[APPLICATIONS_COLLECTION]:
            return "app_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Dashboard Operations
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary statistics."""
    applications = list(store[APPLICATIONS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    
    total_applications = len(applications)
    completed_applications = sum(1 for a in applications if a.get("status") == "completed")
    in_progress_applications = sum(1 for a in applications if a.get("status") == "in_progress")
    blocked_applications = sum(1 for a in applications if a.get("status") == "blocked")
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    overdue_tasks = sum(1 for t in tasks if _is_overdue(t))
    
    overall_progress = 0.0
    if total_applications > 0:
        overall_progress = round((completed_applications / total_applications) * 100, 2)
    
    return {
        "total_applications": total_applications,
        "completed_applications": completed_applications,
        "in_progress_applications": in_progress_applications,
        "blocked_applications": blocked_applications,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "overall_progress_percentage": overall_progress,
    }


def get_wave_progress(store: dict[str, Any]) -> list[dict]:
    """Get progress statistics by wave."""
    applications = list(store[APPLICATIONS_COLLECTION].values())
    
    waves = ["WAVE_0", "WAVE_1", "WAVE_2A", "WAVE_2B", "WAVE_3"]
    result = []
    
    for wave in waves:
        wave_apps = [a for a in applications if a.get("wave") == wave]
        total = len(wave_apps)
        completed = sum(1 for a in wave_apps if a.get("status") == "completed")
        progress = round((completed / total) * 100, 2) if total > 0 else 0.0
        
        result.append({
            "wave": wave,
            "wave_label": WAVE_LABELS.get(wave, wave),
            "total_applications": total,
            "completed_applications": completed,
            "progress_percentage": progress,
        })
    
    return result


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[APPLICATIONS_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application with authentication and dashboard",
        wave="WAVE_1",
        status="in_progress",
        source_environment="On-premise VMware vSphere cluster",
        target_aws_services="EC2, RDS PostgreSQL, ElastiCache, S3, CloudFront",
        target_completion_date=today + timedelta(days=30),
        owner="John Smith",
        estimated_downtime_hours=4.0,
        notes="Critical application - requires weekend migration window"
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        name="Payment Processing Service",
        description="Core payment gateway integration handling credit card and ACH transactions",
        wave="WAVE_2A",
        status="not_started",
        source_environment="Physical servers in data center",
        target_aws_services="ECS Fargate, Aurora MySQL, Secrets Manager, KMS",
        target_completion_date=today + timedelta(days=60),
        owner="Sarah Johnson",
        estimated_downtime_hours=2.0,
        notes="PCI compliance required - need security review before migration"
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        name="Inventory Management System",
        description="Warehouse inventory tracking and order fulfillment system",
        wave="WAVE_2B",
        status="not_started",
        source_environment="Legacy Windows Server 2012",
        target_aws_services="EC2, RDS SQL Server, S3, Lambda",
        target_completion_date=today + timedelta(days=75),
        owner="Mike Chen",
        estimated_downtime_hours=8.0,
        notes="Requires database schema updates during migration"
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        name="HR Portal",
        description="Internal HR management system for employee records and payroll",
        wave="WAVE_3",
        status="not_started",
        source_environment="Azure VM",
        target_aws_services="EKS, Aurora PostgreSQL, Cognito",
        target_completion_date=today + timedelta(days=90),
        owner="Lisa Brown",
        estimated_downtime_hours=3.0,
        notes="Cross-cloud migration from Azure"
    )
    app4 = create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        name="Logging Infrastructure",
        description="Centralized logging and monitoring stack",
        wave="WAVE_0",
        status="completed",
        source_environment="Docker Swarm cluster",
        target_aws_services="CloudWatch, OpenSearch, Kinesis Firehose",
        target_completion_date=today - timedelta(days=7),
        owner="David Lee",
        estimated_downtime_hours=1.0,
        notes="Foundation service - completed ahead of schedule"
    )
    app5 = create_application(store, app5_data)
    
    # Create sample tasks
    if app1:
        task1_data = TaskCreate(
            title="Set up VPC and networking",
            description="Create VPC with public/private subnets, NAT gateway, and security groups",
            application_id=app1["id"],
            status="completed",
            priority="high",
            assignee="John Smith",
            due_date=today - timedelta(days=5),
            estimated_hours=8.0,
            actual_hours=6.5
        )
        create_task(store, task1_data)
        
        task2_data = TaskCreate(
            title="Migrate database to RDS",
            description="Set up RDS PostgreSQL instance and migrate data using DMS",
            application_id=app1["id"],
            status="in_progress",
            priority="critical",
            assignee="Sarah Johnson",
            due_date=today + timedelta(days=7),
            estimated_hours=16.0,
            actual_hours=4.0
        )
        create_task(store, task2_data)
        
        task3_data = TaskCreate(
            title="Configure CloudFront distribution",
            description="Set up CloudFront for static asset delivery with S3 origin",
            application_id=app1["id"],
            status="pending",
            priority="medium",
            assignee="Mike Chen",
            due_date=today + timedelta(days=14),
            estimated_hours=4.0
        )
        create_task(store, task3_data)
    
    if app2:
        task4_data = TaskCreate(
            title="Security compliance review",
            description="Complete PCI-DSS compliance checklist and security assessment",
            application_id=app2["id"],
            status="pending",
            priority="critical",
            assignee="Lisa Brown",
            due_date=today + timedelta(days=21),
            estimated_hours=24.0
        )
        create_task(store, task4_data)
        
        task5_data = TaskCreate(
            title="Set up Aurora MySQL cluster",
            description="Create Aurora cluster with read replicas and failover configuration",
            application_id=app2["id"],
            status="pending",
            priority="high",
            assignee="David Lee",
            due_date=today + timedelta(days=28),
            estimated_hours=12.0
        )
        create_task(store, task5_data)
    
    if app3:
        task6_data = TaskCreate(
            title="Database schema analysis",
            description="Analyze current SQL Server schema and plan migration strategy",
            application_id=app3["id"],
            status="blocked",
            priority="high",
            assignee="John Smith",
            due_date=today - timedelta(days=2),
            estimated_hours=8.0
        )
        create_task(store, task6_data)
    
    if app5:
        task7_data = TaskCreate(
            title="Configure OpenSearch dashboards",
            description="Set up Kibana dashboards for log visualization",
            application_id=app5["id"],
            status="completed",
            priority="medium",
            assignee="Mike Chen",
            due_date=today - timedelta(days=10),
            estimated_hours=6.0,
            actual_hours=5.5
        )
        create_task(store, task7_data)