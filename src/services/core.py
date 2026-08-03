import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    ProjectRequest, ProjectUpdate,
    TaskRequest, TaskUpdate,
    TeamMemberRequest, TeamMemberUpdate
)

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"
TEAM_MEMBERS_COLLECTION = "team_members"

def _compute_task_counts(store: dict[str, Any], project_id: str) -> tuple[int, int]:
    """Compute task_count and completed_tasks for a project."""
    tasks = [task for task in store[TASKS_COLLECTION].values() 
             if task.get("project_id") == project_id]
    total_tasks = len(tasks)
    completed_tasks = len([task for task in tasks if task.get("status") == "completed"])
    return total_tasks, completed_tasks

def _compute_member_task_counts(store: dict[str, Any], member_id: str) -> tuple[int, int]:
    """Compute assigned_tasks and completed_tasks for a team member."""
    tasks = [task for task in store[TASKS_COLLECTION].values() 
             if task.get("assignee_id") == member_id]
    assigned_tasks = len(tasks)
    completed_tasks = len([task for task in tasks if task.get("status") == "completed"])
    return assigned_tasks, completed_tasks

def _is_overdue(due_date_str: Optional[str], status: str) -> bool:
    """Check if a task is overdue."""
    if not due_date_str or status == "completed":
        return False
    try:
        due_date = datetime.strptime(due_date_str, "%Y-%m-%d").date()
        return due_date < date.today()
    except (ValueError, TypeError):
        return False

def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add project_name, assignee details, and is_overdue to task."""
    enriched = task.copy()
    
    # Add project name
    project = store[PROJECTS_COLLECTION].get(task.get("project_id"))
    enriched["project_name"] = project.get("name", "") if project else ""
    
    # Add assignee details
    assignee_id = task.get("assignee_id")
    if assignee_id:
        assignee = store[TEAM_MEMBERS_COLLECTION].get(assignee_id)
        if assignee:
            enriched["assignee_name"] = assignee.get("name")
            enriched["assignee_avatar"] = assignee.get("avatar_url")
        else:
            enriched["assignee_name"] = None
            enriched["assignee_avatar"] = None
    else:
        enriched["assignee_name"] = None
        enriched["assignee_avatar"] = None
    
    # Compute is_overdue
    enriched["is_overdue"] = _is_overdue(task.get("due_date"), task.get("status"))
    
    return enriched

# Project CRUD operations
def create_project(store: dict[str, Any], data: ProjectRequest) -> dict:
    # Check name uniqueness within active projects
    existing_active = [p for p in store[PROJECTS_COLLECTION].values() 
                       if p.get("name") == data.name and p.get("status") == "active"]
    if existing_active:
        raise HTTPException(status_code=422, detail="Project name must be unique within active projects")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "due_date": data.due_date.isoformat() if data.due_date else None,
        "task_count": 0,
        "completed_tasks": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return record

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    # Compute current task counts
    task_count, completed_tasks = _compute_task_counts(store, project_id)
    record = record.copy()
    record["task_count"] = task_count
    record["completed_tasks"] = completed_tasks
    return record

def get_projects(store: dict[str, Any], status: str = None, search: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or 
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Add computed task counts to each project
    enriched_items = []
    for item in items:
        enriched = item.copy()
        task_count, completed_tasks = _compute_task_counts(store, item["id"])
        enriched["task_count"] = task_count
        enriched["completed_tasks"] = completed_tasks
        enriched_items.append(enriched)
    
    # Sort by created_at desc
    enriched_items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_project(store: dict[str, Any], project_id: str, data: ProjectRequest) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    # Check name uniqueness within active projects (excluding current record)
    if data.name != record.get("name"):
        existing_active = [p for p in store[PROJECTS_COLLECTION].values() 
                          if p.get("name") == data.name and p.get("status") == "active" and p.get("id") != project_id]
        if existing_active:
            raise HTTPException(status_code=422, detail="Project name must be unique within active projects")
    
    # Update fields
    for field, value in data.model_dump().items():
        if field == "due_date":
            record[field] = value.isoformat() if value else None
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recompute task counts
    task_count, completed_tasks = _compute_task_counts(store, project_id)
    record["task_count"] = task_count
    record["completed_tasks"] = completed_tasks
    
    return record

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # CASCADE delete all associated tasks
    task_ids_to_delete = [task_id for task_id, task in store[TASKS_COLLECTION].items() 
                          if task.get("project_id") == project_id]
    for task_id in task_ids_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True

# Task CRUD operations
def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate project_id exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee_id exists if provided
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "due_date": data.due_date.isoformat() if data.due_date else None,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    
    return _enrich_task(store, record)

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    return _enrich_task(store, record)

def get_tasks(store: dict[str, Any], project_id: str = None, status: str = None,
              priority: str = None, assignee_id: str = None, search: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Project filter
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Assignee filter
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or 
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Enrich with related data
    enriched_items = [_enrich_task(store, item) for item in items]
    
    # Sort by created_at desc
    enriched_items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_task(store: dict[str, Any], task_id: str, data: TaskRequest) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # Validate project_id exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee_id exists if provided
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    # Update fields
    for field, value in data.model_dump().items():
        if field == "due_date":
            record[field] = value.isoformat() if value else None
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    
    del store[TASKS_COLLECTION][task_id]
    return True

# Team member CRUD operations
def create_team_member(store: dict[str, Any], data: TeamMemberRequest) -> dict:
    # Validate email uniqueness
    existing_emails = [member.get("email") for member in store[TEAM_MEMBERS_COLLECTION].values()]
    if data.email in existing_emails:
        raise HTTPException(status_code=422, detail="Email must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "assigned_tasks": 0,
        "completed_tasks": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    
    # Compute actual task counts
    assigned_tasks, completed_tasks = _compute_member_task_counts(store, record_id)
    record["assigned_tasks"] = assigned_tasks
    record["completed_tasks"] = completed_tasks
    
    return record

def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    # Compute current task counts
    assigned_tasks, completed_tasks = _compute_member_task_counts(store, member_id)
    record = record.copy()
    record["assigned_tasks"] = assigned_tasks
    record["completed_tasks"] = completed_tasks
    return record

def get_team_members(store: dict[str, Any], role: str = None, search: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Role filter
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or 
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Add computed task counts to each member
    enriched_items = []
    for item in items:
        enriched = item.copy()
        assigned_tasks, completed_tasks = _compute_member_task_counts(store, item["id"])
        enriched["assigned_tasks"] = assigned_tasks
        enriched["completed_tasks"] = completed_tasks
        enriched_items.append(enriched)
    
    # Sort by created_at desc
    enriched_items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberRequest) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    # Validate email uniqueness if changed
    if data.email != record.get("email"):
        existing_emails = [member.get("email") for mid, member in store[TEAM_MEMBERS_COLLECTION].items() 
                          if mid != member_id]
        if data.email in existing_emails:
            raise HTTPException(status_code=422, detail="Email must be unique")
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recompute task counts
    assigned_tasks, completed_tasks = _compute_member_task_counts(store, member_id)
    record["assigned_tasks"] = assigned_tasks
    record["completed_tasks"] = completed_tasks
    
    return record

def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set assignee_id=None on all assigned tasks
    for task in store[TASKS_COLLECTION].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed team members first (needed for task assignment)
    if not store[TEAM_MEMBERS_COLLECTION]:
        # Create team members
        alice_data = TeamMemberRequest(
            name="Alice Johnson",
            email="alice@example.com",
            role="manager",
            avatar_url="https://images.unsplash.com/photo-1494790108755-2616b612b1e3?w=150"
        )
        alice = create_team_member(store, alice_data)
        
        bob_data = TeamMemberRequest(
            name="Bob Smith",
            email="bob@example.com", 
            role="developer",
            avatar_url="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150"
        )
        bob = create_team_member(store, bob_data)
        
        carol_data = TeamMemberRequest(
            name="Carol Williams",
            email="carol@example.com",
            role="designer",
            avatar_url="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150"
        )
        carol = create_team_member(store, carol_data)
        
        david_data = TeamMemberRequest(
            name="David Brown",
            email="david@example.com",
            role="qa",
            avatar_url=None
        )
        david = create_team_member(store, david_data)
    else:
        # Get existing members for task assignment
        members = list(store[TEAM_MEMBERS_COLLECTION].values())
        alice = members[0] if len(members) > 0 else None
        bob = members[1] if len(members) > 1 else None
        carol = members[2] if len(members) > 2 else None
        david = members[3] if len(members) > 3 else None
    
    # Seed projects
    if not store[PROJECTS_COLLECTION]:
        mobile_data = ProjectRequest(
            name="Mobile App Redesign",
            description="Complete redesign of our mobile application with improved UX and performance",
            status="active",
            due_date=date.today() + timedelta(days=60)
        )
        mobile_project = create_project(store, mobile_data)
        
        website_data = ProjectRequest(
            name="Website Migration",
            description="Migrate company website to new hosting platform and update frameworks",
            status="active",
            due_date=date.today() + timedelta(days=45)
        )
        website_project = create_project(store, website_data)
        
        analytics_data = ProjectRequest(
            name="Analytics Dashboard",
            description="Build comprehensive analytics dashboard for business intelligence",
            status="completed",
            due_date=date.today() - timedelta(days=10)
        )
        analytics_project = create_project(store, analytics_data)
    else:
        # Get existing projects for task assignment
        projects = list(store[PROJECTS_COLLECTION].values())
        mobile_project = projects[0] if len(projects) > 0 else None
        website_project = projects[1] if len(projects) > 1 else None
        analytics_project = projects[2] if len(projects) > 2 else None
    
    # Seed tasks
    if not store[TASKS_COLLECTION] and mobile_project and bob:
        # Mobile app tasks
        ui_task_data = TaskRequest(
            title="Design new UI mockups",
            description="Create high-fidelity mockups for the mobile app redesign",
            project_id=mobile_project["id"],
            assignee_id=carol["id"] if carol else None,
            status="in_progress",
            priority="high",
            due_date=date.today() + timedelta(days=14)
        )
        create_task(store, ui_task_data)
        
        api_task_data = TaskRequest(
            title="Implement user authentication API",
            description="Build secure authentication endpoints with JWT token support",
            project_id=mobile_project["id"],
            assignee_id=bob["id"],
            status="todo",
            priority="urgent",
            due_date=date.today() + timedelta(days=21)
        )
        create_task(store, api_task_data)
        
        # Website tasks
        if website_project:
            migration_task_data = TaskRequest(
                title="Set up new hosting environment",
                description="Configure production and staging environments on new platform",
                project_id=website_project["id"],
                assignee_id=bob["id"],
                status="completed",
                priority="medium",
                due_date=date.today() + timedelta(days=7)
            )
            create_task(store, migration_task_data)
            
            testing_task_data = TaskRequest(
                title="Perform security testing",
                description="Comprehensive security audit of the migrated website",
                project_id=website_project["id"],
                assignee_id=david["id"] if david else None,
                status="blocked",
                priority="high",
                due_date=date.today() - timedelta(days=2)  # Overdue
            )
            create_task(store, testing_task_data)
        
        # Analytics tasks  
        if analytics_project:
            dashboard_task_data = TaskRequest(
                title="Build executive dashboard",
                description="Create executive-level dashboard with key business metrics",
                project_id=analytics_project["id"],
                assignee_id=alice["id"] if alice else None,
                status="completed",
                priority="medium",
                due_date=date.today() - timedelta(days=5)
            )
            create_task(store, dashboard_task_data)