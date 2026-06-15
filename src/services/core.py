import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    TaskCreateRequest,
    TaskUpdateRequest,
    TeamMemberCreateRequest,
    TeamMemberUpdateRequest,
    BulkStatusUpdateRequest,
)
from src.database import get_store

_TASKS = "tasks"
_AUDIT_LOGS = "audit_logs"
_TEAM_MEMBERS = "team_members"


# Helper Functions
def _now() -> datetime:
    return datetime.utcnow()


def _create_audit_entry(
    store: dict[str, Any],
    task_id: str,
    action: str,
    changed_by: str,
    field_name: Optional[str] = None,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        "action": action,
        "field_name": field_name,
        "old_value": old_value,
        "new_value": new_value,
        "changed_by": changed_by,
        "changed_at": now,
    }
    store[_AUDIT_LOGS][record_id] = record
    return record


def _get_team_member_response(store: dict[str, Any], member_id: Optional[str]) -> Optional[dict]:
    if not member_id:
        return None
    member = store[_TEAM_MEMBERS].get(member_id)
    return member if member else None


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = task.copy()
    enriched["assignee"] = _get_team_member_response(store, task.get("assignee_id"))
    enriched["creator"] = _get_team_member_response(store, task.get("created_by"))
    return enriched


# Team Member Operations
def create_team_member(store: dict[str, Any], data: TeamMemberCreateRequest) -> dict:
    # Check email uniqueness
    for member in store[_TEAM_MEMBERS].values():
        if member.get("email", "").lower() == data.email.lower():
            return {"error": True, "detail": "Email already exists", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "avatar_url": data.avatar_url,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store[_TEAM_MEMBERS].get(member_id)


def list_team_members(
    store: dict[str, Any],
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store[_TEAM_MEMBERS].values())
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdateRequest) -> Optional[dict]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        new_email = update_data["email"]
        for mid, member in store[_TEAM_MEMBERS].items():
            if mid != member_id and member.get("email", "").lower() == new_email.lower():
                return {"error": True, "detail": "Email already exists", "status_code": 422}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = _now()
    
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return False
    # Soft delete - set is_active to false
    record["is_active"] = False
    record["updated_at"] = _now()
    return True


# Task Operations
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    # Validate created_by exists
    creator = store[_TEAM_MEMBERS].get(data.created_by)
    if not creator:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Creator not found")
    
    # Validate assignee_id if provided
    if data.assignee_id:
        assignee = store[_TEAM_MEMBERS].get(data.assignee_id)
        if not assignee:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Assignee not found")
        if not assignee.get("is_active"):
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Assignee is inactive")
    
    record_id = str(uuid.uuid4())
    now = _now()
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "status": data.status,
        "priority": data.priority,
        "assignee_id": data.assignee_id,
        "created_by": data.created_by,
        "created_at": now,
        "updated_at": now,
        "status_updated_at": now if data.status else None,
        "assigned_at": now if data.assignee_id else None,
        "completed_at": now if data.status == "DONE" else None,
    }
    store[_TASKS][record_id] = record
    
    # Create audit entry for task creation
    _create_audit_entry(
        store,
        task_id=record_id,
        action="CREATED",
        changed_by=data.created_by,
    )
    
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def list_tasks(
    store: dict[str, Any],
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    created_by: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Filter by created_by
    if created_by:
        items = [i for i in items if i.get("created_by") == created_by]
    
    # Search in title and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Sort
    priority_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    status_order = {"TO_DO": 0, "IN_PROGRESS": 1, "DONE": 2}
    
    def sort_key(item):
        if sort_by == "priority":
            return priority_order.get(item.get("priority"), 999)
        elif sort_by == "status":
            return status_order.get(item.get("status"), 999)
        elif sort_by == "title":
            return item.get("title", "") or ""
        else:
            return item.get(sort_by) or datetime.min
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with assignee and creator
    enriched = [_enrich_task(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = _now()
    changed_by = task.get("created_by")
    
    # Handle assignee_id validation and unassignment
    if "assignee_id" in update_data:
        new_assignee_id = update_data["assignee_id"]
        old_assignee_id = task.get("assignee_id")
        
        if new_assignee_id is not None:
            assignee = store[_TEAM_MEMBERS].get(new_assignee_id)
            if not assignee:
                return {"error": True, "detail": "Assignee not found", "status_code": 404}
            if not assignee.get("is_active"):
                return {"error": True, "detail": "Assignee is inactive", "status_code": 422}
        
        if new_assignee_id != old_assignee_id:
            if old_assignee_id and not new_assignee_id:
                _create_audit_entry(
                    store,
                    task_id=task_id,
                    action="UNASSIGNED",
                    changed_by=changed_by,
                    field_name="assignee_id",
                    old_value=old_assignee_id,
                    new_value=None,
                )
                task["assigned_at"] = None
            elif new_assignee_id:
                _create_audit_entry(
                    store,
                    task_id=task_id,
                    action="ASSIGNED",
                    changed_by=changed_by,
                    field_name="assignee_id",
                    old_value=old_assignee_id,
                    new_value=new_assignee_id,
                )
                if not old_assignee_id:
                    task["assigned_at"] = now
    
    # Handle status change
    if "status" in update_data:
        new_status = update_data["status"]
        old_status = task.get("status")
        
        if new_status != old_status:
            _create_audit_entry(
                store,
                task_id=task_id,
                action="STATUS_CHANGED",
                changed_by=changed_by,
                field_name="status",
                old_value=old_status,
                new_value=new_status,
            )
            task["status_updated_at"] = now
            
            if new_status == "DONE":
                task["completed_at"] = now
            elif old_status == "DONE":
                task["completed_at"] = None
    
    # Log other field changes
    for field, value in update_data.items():
        if field not in ["status", "assignee_id"]:
            old_value = task.get(field)
            if old_value != value:
                _create_audit_entry(
                    store,
                    task_id=task_id,
                    action="UPDATED",
                    changed_by=changed_by,
                    field_name=field,
                    old_value=str(old_value) if old_value is not None else None,
                    new_value=str(value) if value is not None else None,
                )
    
    # Apply updates
    for field, value in update_data.items():
        task[field] = value
    task["updated_at"] = now
    
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    
    # Delete associated audit logs
    logs_to_delete = [
        log_id for log_id, log in store[_AUDIT_LOGS].items()
        if log.get("task_id") == task_id
    ]
    for log_id in logs_to_delete:
        del store[_AUDIT_LOGS][log_id]
    
    del store[_TASKS][task_id]
    return True


def bulk_update_task_status(store: dict[str, Any], data: BulkStatusUpdateRequest) -> dict:
    updated_count = 0
    failures = []
    
    for task_id in data.task_ids:
        task = store[_TASKS].get(task_id)
        if not task:
            failures.append({"task_id": task_id, "reason": "Task not found"})
            continue
        
        old_status = task.get("status")
        new_status = data.status
        now = _now()
        changed_by = task.get("created_by")
        
        if old_status != new_status:
            _create_audit_entry(
                store,
                task_id=task_id,
                action="STATUS_CHANGED",
                changed_by=changed_by,
                field_name="status",
                old_value=old_status,
                new_value=new_status,
            )
            task["status"] = new_status
            task["status_updated_at"] = now
            task["updated_at"] = now
            
            if new_status == "DONE":
                task["completed_at"] = now
            elif old_status == "DONE":
                task["completed_at"] = None
        
        updated_count += 1
    
    return {
        "updated_count": updated_count,
        "failed_count": len(failures),
        "failures": failures,
    }


def get_task_audit_log(
    store: dict[str, Any],
    task_id: str,
    page: int = 1,
    page_size: int = 50,
) -> Optional[dict]:
    # Check if task exists
    if task_id not in store[_TASKS]:
        return None
    
    items = [
        log for log in store[_AUDIT_LOGS].values()
        if log.get("task_id") == task_id
    ]
    
    # Sort by changed_at DESC
    items.sort(key=lambda i: i.get("changed_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Dashboard Operations
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[_TASKS].values())
    audit_logs = list(store[_AUDIT_LOGS].values())
    
    total_tasks = len(tasks)
    
    # Tasks by status
    tasks_by_status = {"TO_DO": 0, "IN_PROGRESS": 0, "DONE": 0}
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    # Tasks by priority
    tasks_by_priority = {"HIGH": 0, "MEDIUM": 0, "LOW": 0}
    for task in tasks:
        priority = task.get("priority")
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
    
    # Unassigned tasks
    unassigned_tasks = sum(1 for task in tasks if task.get("assignee_id") is None)
    
    # Tasks completed today
    today = date.today()
    tasks_completed_today = sum(
        1 for task in tasks
        if task.get("completed_at") and task["completed_at"].date() == today
    )
    
    # Tasks created today
    tasks_created_today = sum(
        1 for task in tasks
        if task.get("created_at") and task["created_at"].date() == today
    )
    
    # Recent activity (10 most recent audit entries)
    audit_logs.sort(key=lambda i: i.get("changed_at") or datetime.min, reverse=True)
    recent_activity = audit_logs[:10]
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "unassigned_tasks": unassigned_tasks,
        "tasks_completed_today": tasks_completed_today,
        "tasks_created_today": tasks_created_today,
        "recent_activity": recent_activity,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_TEAM_MEMBERS]:
        return  # Already seeded
    
    # Create team members
    alice = create_team_member(store, TeamMemberCreateRequest(
        name="Alice Johnson",
        email="alice.johnson@company.com",
        avatar_url="https://example.com/avatars/alice.png",
        is_active=True,
    ))
    
    bob = create_team_member(store, TeamMemberCreateRequest(
        name="Bob Smith",
        email="bob.smith@company.com",
        avatar_url="https://example.com/avatars/bob.png",
        is_active=True,
    ))
    
    carol = create_team_member(store, TeamMemberCreateRequest(
        name="Carol Williams",
        email="carol.williams@company.com",
        avatar_url="https://example.com/avatars/carol.png",
        is_active=True,
    ))
    
    david = create_team_member(store, TeamMemberCreateRequest(
        name="David Brown",
        email="david.brown@company.com",
        avatar_url=None,
        is_active=False,
    ))
    
    # Create tasks
    create_task(store, TaskCreateRequest(
        title="Implement user authentication",
        description="Add JWT-based authentication to the API endpoints. Include login, logout, and token refresh functionality.",
        status="IN_PROGRESS",
        priority="HIGH",
        assignee_id=alice["id"],
        created_by=bob["id"],
    ))
    
    create_task(store, TaskCreateRequest(
        title="Design database schema",
        description="Create the initial database schema for the task management system including tables for users, tasks, and audit logs.",
        status="DONE",
        priority="HIGH",
        assignee_id=bob["id"],
        created_by=alice["id"],
    ))
    
    create_task(store, TaskCreateRequest(
        title="Write API documentation",
        description="Document all API endpoints using OpenAPI specification. Include request/response examples.",
        status="TO_DO",
        priority="MEDIUM",
        assignee_id=carol["id"],
        created_by=alice["id"],
    ))
    
    create_task(store, TaskCreateRequest(
        title="Set up CI/CD pipeline",
        description="Configure GitHub Actions for automated testing and deployment to staging environment.",
        status="TO_DO",
        priority="MEDIUM",
        assignee_id=None,
        created_by=bob["id"],
    ))
    
    create_task(store, TaskCreateRequest(
        title="Performance optimization",
        description="Analyze and optimize slow database queries. Add caching where appropriate.",
        status="TO_DO",
        priority="LOW",
        assignee_id=alice["id"],
        created_by=carol["id"],
    ))