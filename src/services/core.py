import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ProjectCreate, ProjectUpdate,
    QualityCheckCreate, QualityCheckUpdate,
    SupportTicketCreate, SupportTicketUpdate
)
from src.database import get_store

PROJECTS_COLLECTION = "projects"
QUALITY_CHECKS_COLLECTION = "quality_checks"
SUPPORT_TICKETS_COLLECTION = "support_tickets"


# Project Number Generator
def _next_project_number(store: dict[str, Any]) -> str:
    count = len(store[PROJECTS_COLLECTION])
    return f"PRJ-{count + 1:03d}"


# Ticket Number Generator
def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store[SUPPORT_TICKETS_COLLECTION])
    return f"TKT-{count + 1:03d}"


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "project_number": _next_project_number(store),
        "name": data.name,
        "description": data.description,
        "source_language": data.source_language,
        "target_language": data.target_language,
        "repository_url": data.repository_url,
        "due_date": data.due_date,
        "assigned_to": data.assigned_to,
        "status": "planning",
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store[PROJECTS_COLLECTION].get(project_id)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: str(i.get("name", "")).lower(), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.min, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "project_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete quality checks
    checks_to_delete = [
        check_id for check_id, check in store[QUALITY_CHECKS_COLLECTION].items()
        if check.get("project_id") == project_id
    ]
    for check_id in checks_to_delete:
        del store[QUALITY_CHECKS_COLLECTION][check_id]
    
    # Cascade delete support tickets
    tickets_to_delete = [
        ticket_id for ticket_id, ticket in store[SUPPORT_TICKETS_COLLECTION].items()
        if ticket.get("project_id") == project_id
    ]
    for ticket_id in tickets_to_delete:
        del store[SUPPORT_TICKETS_COLLECTION][ticket_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Quality Check Functions
def create_quality_check(store: dict[str, Any], data: QualityCheckCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = store[PROJECTS_COLLECTION].get(data.project_id)
    project_name = project.get("name") if project else None
    
    record = {
        "id": record_id,
        "project_id": data.project_id,
        "project_name": project_name,
        "check_type": data.check_type,
        "title": data.title,
        "description": data.description,
        "result": "pending",
        "findings": data.findings,
        "score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[QUALITY_CHECKS_COLLECTION][record_id] = record
    return record


def get_quality_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    check = store[QUALITY_CHECKS_COLLECTION].get(check_id)
    if check:
        project = store[PROJECTS_COLLECTION].get(check.get("project_id"))
        check["project_name"] = project.get("name") if project else None
    return check


def get_quality_checks(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    check_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[QUALITY_CHECKS_COLLECTION].values())

    # Add project_name to each item
    for item in items:
        project = store[PROJECTS_COLLECTION].get(item.get("project_id"))
        item["project_name"] = project.get("name") if project else None

    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Filter by check_type
    if check_type:
        items = [i for i in items if i.get("check_type") == check_type]

    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]

    # Sort
    reverse = order == "desc"
    if sort_by == "check_type":
        items.sort(key=lambda i: i.get("check_type", ""), reverse=reverse)
    elif sort_by == "result":
        items.sort(key=lambda i: i.get("result", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_quality_check(store: dict[str, Any], check_id: str, data: QualityCheckUpdate) -> Optional[dict]:
    record = store[QUALITY_CHECKS_COLLECTION].get(check_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "project_id":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    project = store[PROJECTS_COLLECTION].get(record.get("project_id"))
    record["project_name"] = project.get("name") if project else None
    
    return record


def delete_quality_check(store: dict[str, Any], check_id: str) -> bool:
    if check_id not in store[QUALITY_CHECKS_COLLECTION]:
        return False
    del store[QUALITY_CHECKS_COLLECTION][check_id]
    return True


# Support Ticket Functions
def create_support_ticket(store: dict[str, Any], data: SupportTicketCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = store[PROJECTS_COLLECTION].get(data.project_id)
    project_name = project.get("name") if project else None
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        "project_id": data.project_id,
        "project_name": project_name,
        "title": data.title,
        "description": data.description,
        "priority": data.priority,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[SUPPORT_TICKETS_COLLECTION][record_id] = record
    return record


def get_support_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    ticket = store[SUPPORT_TICKETS_COLLECTION].get(ticket_id)
    if ticket:
        project = store[PROJECTS_COLLECTION].get(ticket.get("project_id"))
        ticket["project_name"] = project.get("name") if project else None
    return ticket


def get_support_tickets(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    search: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[SUPPORT_TICKETS_COLLECTION].values())

    # Add project_name to each item
    for item in items:
        project = store[PROJECTS_COLLECTION].get(item.get("project_id"))
        item["project_name"] = project.get("name") if project else None

    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by == "priority":
        priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "low"), 4), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_support_ticket(store: dict[str, Any], ticket_id: str, data: SupportTicketUpdate) -> Optional[dict]:
    record = store[SUPPORT_TICKETS_COLLECTION].get(ticket_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["ticket_number", "project_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    project = store[PROJECTS_COLLECTION].get(record.get("project_id"))
    record["project_name"] = project.get("name") if project else None
    
    return record


def delete_support_ticket(store: dict[str, Any], ticket_id: str) -> bool:
    if ticket_id not in store[SUPPORT_TICKETS_COLLECTION]:
        return False
    del store[SUPPORT_TICKETS_COLLECTION][ticket_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store[PROJECTS_COLLECTION].values())
    quality_checks = list(store[QUALITY_CHECKS_COLLECTION].values())
    support_tickets = list(store[SUPPORT_TICKETS_COLLECTION].values())

    total_projects = len(projects)
    projects_in_progress = sum(1 for p in projects if p.get("status") == "in_progress")
    projects_completed = sum(1 for p in projects if p.get("status") == "completed")

    total_quality_checks = len(quality_checks)
    checks_passed = sum(1 for c in quality_checks if c.get("result") == "passed")
    checks_failed = sum(1 for c in quality_checks if c.get("result") == "failed")

    open_tickets = sum(1 for t in support_tickets if t.get("status") == "open")
    critical_tickets = sum(1 for t in support_tickets if t.get("priority") == "critical")

    return {
        "total_projects": total_projects,
        "projects_in_progress": projects_in_progress,
        "projects_completed": projects_completed,
        "total_quality_checks": total_quality_checks,
        "checks_passed": checks_passed,
        "checks_failed": checks_failed,
        "open_tickets": open_tickets,
        "critical_tickets": critical_tickets,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[PROJECTS_COLLECTION]:
        return

    # Create sample projects
    project1 = create_project(store, ProjectCreate(
        name="E-commerce Platform Migration",
        description="Migrating the main e-commerce platform from Python Django to PHP Laravel",
        source_language="python",
        target_language="php",
        repository_url="https://github.com/company/ecommerce-migration",
        due_date=date.today() + timedelta(days=90),
        assigned_to="John Smith"
    ))
    
    project2 = create_project(store, ProjectCreate(
        name="Analytics Dashboard Conversion",
        description="Converting Python Flask analytics dashboard to PHP Symfony",
        source_language="python",
        target_language="php",
        repository_url="https://github.com/company/analytics-conversion",
        due_date=date.today() + timedelta(days=60),
        assigned_to="Jane Doe"
    ))
    
    project3 = create_project(store, ProjectCreate(
        name="API Gateway Translation",
        description="Translating Python FastAPI gateway service to PHP Slim Framework",
        source_language="python",
        target_language="php",
        repository_url="https://github.com/company/api-gateway-translation",
        due_date=date.today() + timedelta(days=45),
        assigned_to="Mike Johnson"
    ))

    # Update project statuses
    update_project(store, project1["id"], ProjectUpdate(status="in_progress", completion_percentage=35))
    update_project(store, project2["id"], ProjectUpdate(status="testing", completion_percentage=75))
    update_project(store, project3["id"], ProjectUpdate(status="planning", completion_percentage=10))

    # Create sample quality checks
    create_quality_check(store, QualityCheckCreate(
        project_id=project1["id"],
        check_type="code_review",
        title="Initial Code Review - User Module",
        description="Review translated user authentication module",
        findings="Minor naming convention issues found"
    ))
    
    qc2 = create_quality_check(store, QualityCheckCreate(
        project_id=project1["id"],
        check_type="unit_test",
        title="Unit Tests - Cart Module",
        description="Run unit tests on translated shopping cart module"
    ))
    update_quality_check(store, qc2["id"], QualityCheckUpdate(result="passed", score=92))
    
    qc3 = create_quality_check(store, QualityCheckCreate(
        project_id=project2["id"],
        check_type="security_scan",
        title="Security Scan - API Endpoints",
        description="OWASP security scan on all API endpoints",
        findings="2 medium vulnerabilities found in authentication flow"
    ))
    update_quality_check(store, qc3["id"], QualityCheckUpdate(result="failed", score=68))
    
    qc4 = create_quality_check(store, QualityCheckCreate(
        project_id=project2["id"],
        check_type="performance_test",
        title="Load Testing - Dashboard",
        description="Performance testing under 1000 concurrent users"
    ))
    update_quality_check(store, qc4["id"], QualityCheckUpdate(result="passed", score=85))

    # Create sample support tickets
    create_support_ticket(store, SupportTicketCreate(
        project_id=project1["id"],
        title="Type conversion error in payment module",
        description="Getting type mismatch errors when processing decimal values in PHP",
        priority="high",
        reported_by="Developer Team A"
    ))
    
    create_support_ticket(store, SupportTicketCreate(
        project_id=project1["id"],
        title="Session handling differs between frameworks",
        description="Need guidance on migrating Python session management to PHP",
        priority="medium",
        reported_by="Developer Team A"
    ))
    
    create_support_ticket(store, SupportTicketCreate(
        project_id=project2["id"],
        title="Critical: Data loss during migration",
        description="Some historical analytics data not transferring correctly",
        priority="critical",
        reported_by="QA Team"
    ))
    
    create_support_ticket(store, SupportTicketCreate(
        project_id=project3["id"],
        title="Documentation update needed",
        description="API documentation needs to reflect new PHP endpoints",
        priority="low",
        reported_by="Documentation Team"
    ))