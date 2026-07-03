import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    TaskCreate, TaskUpdate, TaskTransition,
    UserCreate, UserUpdate
)

# Status transition rules
STATUS_TRANSITIONS = {
    "created": ["backlog", "in_progress", "cancelled"],
    "backlog": ["in_progress", "cancelled"],
    "in_progress": ["in_review", "blocked", "completed", "cancelled"],
    "in_review": ["in_progress", "completed", "cancelled"],
    "blocked": ["in_progress", "cancelled"],
    "completed": ["archived"],
    "archived": [],
    "cancelled": [],
}

TERMINAL_STATUSES = ["completed", "archived", "cancelled"]


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store["tasks"])
    return f"TASK-{count + 1:03d}"


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> Optional[str]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    return user["full_name"] if user else None


def _compute_is_overdue(task: dict) -> bool:
    if task.get("status") in TERMINAL_STATUSES:
        return False
    deadline = task.get("deadline")
    if not deadline:
        return False
    if isinstance(deadline, str):
        deadline = datetime.fromisoformat(deadline.replace("Z", "+00:00"))
    return deadline < datetime.utcnow()


def _add_task_history(
    store: dict[str, Any],
    task_id: str,
    action: str,
    field_name: Optional[str] = None,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
    changed_by_id: Optional[str] = None,
    comment: Optional[str] = None
) -> dict:
    history_id = str(uuid.uuid4())
    now = datetime.utcnow()
    entry = {
        "id": history_id,
        "task_id": task_id,
        "action": action,
        "field_name": field_name,
        "old_value": old_value,
        "new_value": new_value,
        "changed_by_id": changed_by_id,
        "comment": comment,
        "created_at": now,
    }
    store["task_history"][history_id] = entry
    return entry


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    # Validate assignee exists if provided
    if data.assignee_id and data.assignee_id not in store["users"]:
        return {"error": "Assignee not found", "status_code": 404}
    
    # Validate tags
    if data.tags:
        for tag in data.tags:
            if not tag or len(tag) > 50:
                return {"error": "Invalid tag: must be non-empty and max 50 chars", "status_code": 400}
    
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    task = {
        "id": task_id,
        "task_number": task_number,
        "title": data.title,
        "description": data.description,
        "status": "created",
        "priority": data.priority,
        "assignee_id": data.assignee_id,
        "deadline": data.deadline,
        "tags": data.tags or [],
        "effort_hours": data.effort_hours,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task_id] = task
    
    # Log creation to history
    _add_task_history(store, task_id, "created")
    
    # Add computed fields for response
    task["assignee_name"] = _get_user_name(store, data.assignee_id)
    task["is_overdue"] = _compute_is_overdue(task)
    
    return task


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    # Add computed fields
    result = {**task}
    result["assignee_name"] = _get_user_name(store, task.get("assignee_id"))
    result["is_overdue"] = _compute_is_overdue(task)
    return result


def list_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    tag: Optional[str] = None,
    is_overdue: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["tasks"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Assignee filter
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Tag filter
    if tag:
        items = [i for i in items if tag in i.get("tags", [])]
    
    # Is overdue filter
    if is_overdue is not None:
        items = [i for i in items if _compute_is_overdue(i) == is_overdue]
    
    # Sort
    priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    reverse = (order == "desc")
    
    if sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields to each item
    result_items = []
    for task in paginated:
        item = {**task}
        item["assignee_name"] = _get_user_name(store, task.get("assignee_id"))
        item["is_overdue"] = _compute_is_overdue(task)
        result_items.append(item)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    # Validate assignee if being changed
    if data.assignee_id is not None and data.assignee_id and data.assignee_id not in store["users"]:
        return {"error": "Assignee not found", "status_code": 404}
    
    # Validate tags
    if data.tags is not None:
        for tag in data.tags:
            if not tag or len(tag) > 50:
                return {"error": "Invalid tag: must be non-empty and max 50 chars", "status_code": 400}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Don't allow updating title to empty or task_number
    if "title" in update_data and not update_data["title"]:
        return {"error": "Title cannot be empty", "status_code": 400}
    
    # Log changes to history
    for field, new_value in update_data.items():
        old_value = task.get(field)
        if old_value != new_value:
            _add_task_history(
                store, task_id, "updated",
                field_name=field,
                old_value=str(old_value) if old_value is not None else None,
                new_value=str(new_value) if new_value is not None else None
            )
            task[field] = new_value
    
    task["updated_at"] = datetime.utcnow()
    
    # Return with computed fields
    result = {**task}
    result["assignee_name"] = _get_user_name(store, task.get("assignee_id"))
    result["is_overdue"] = _compute_is_overdue(task)
    return result


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    
    # Delete associated history (cascade)
    history_to_delete = [
        hid for hid, h in store["task_history"].items()
        if h.get("task_id") == task_id
    ]
    for hid in history_to_delete:
        del store["task_history"][hid]
    
    del store["tasks"][task_id]
    return True


def transition_task_status(store: dict[str, Any], task_id: str, data: TaskTransition) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    current_status = task.get("status")
    new_status = data.new_status
    
    # Validate transition
    allowed_transitions = STATUS_TRANSITIONS.get(current_status, [])
    if new_status not in allowed_transitions:
        return {
            "error": f"Cannot transition from '{current_status}' to '{new_status}'",
            "status_code": 422
        }
    
    # Log status change
    _add_task_history(
        store, task_id, "status_changed",
        field_name="status",
        old_value=current_status,
        new_value=new_status,
        comment=data.comment
    )
    
    task["status"] = new_status
    task["updated_at"] = datetime.utcnow()
    
    # Return with computed fields
    result = {**task}
    result["assignee_name"] = _get_user_name(store, task.get("assignee_id"))
    result["is_overdue"] = _compute_is_overdue(task)
    return result


def get_task_history(
    store: dict[str, Any],
    task_id: str,
    page: int = 1,
    page_size: int = 20
) -> dict:
    # Get all history for this task
    items = [
        h for h in store["task_history"].values()
        if h.get("task_id") == task_id
    ]
    
    # Sort by created_at descending
    items.sort(key=lambda h: h.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add changed_by_name
    result_items = []
    for entry in paginated:
        item = {**entry}
        item["changed_by_name"] = _get_user_name(store, entry.get("changed_by_id"))
        result_items.append(item)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# User Functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store["users"].values():
        if user.get("email") == data.email:
            return {"error": "Email already exists", "status_code": 422}
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "full_name": data.full_name,
        "role": data.role,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user
    
    # Add task_count for response
    user["task_count"] = 0
    return user


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    # Compute task_count
    task_count = sum(
        1 for t in store["tasks"].values()
        if t.get("assignee_id") == user_id
    )
    
    result = {**user}
    result["task_count"] = task_count
    return result


def list_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    role: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["users"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("full_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Is active filter
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Role filter
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add task_count to each
    result_items = []
    for user in paginated:
        task_count = sum(
            1 for t in store["tasks"].values()
            if t.get("assignee_id") == user["id"]
        )
        item = {**user}
        item["task_count"] = task_count
        result_items.append(item)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    # Add task_count for response
    task_count = sum(
        1 for t in store["tasks"].values()
        if t.get("assignee_id") == user_id
    )
    result = {**user}
    result["task_count"] = task_count
    return result


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    
    # Set assignee_id to None on related tasks
    for task in store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
    
    # Set changed_by_id to None in history
    for history in store["task_history"].values():
        if history.get("changed_by_id") == user_id:
            history["changed_by_id"] = None
    
    del store["users"][user_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    users = list(store["users"].values())
    
    total_tasks = len(tasks)
    
    # Tasks by status
    tasks_by_status = {}
    for task in tasks:
        status = task.get("status", "created")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    # Tasks by priority
    tasks_by_priority = {}
    for task in tasks:
        priority = task.get("priority", "medium")
        tasks_by_priority[priority] = tasks_by_priority.get(priority, 0) + 1
    
    # Overdue tasks
    overdue_tasks = sum(1 for t in tasks if _compute_is_overdue(t))
    
    # Tasks due this week
    now = datetime.utcnow()
    week_end = now + timedelta(days=7)
    tasks_due_this_week = 0
    for task in tasks:
        deadline = task.get("deadline")
        if deadline:
            if isinstance(deadline, str):
                deadline = datetime.fromisoformat(deadline.replace("Z", "+00:00"))
            if now <= deadline <= week_end and task.get("status") not in TERMINAL_STATUSES:
                tasks_due_this_week += 1
    
    total_users = len(users)
    active_users = sum(1 for u in users if u.get("is_active", True))
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "overdue_tasks": overdue_tasks,
        "tasks_due_this_week": tasks_due_this_week,
        "total_users": total_users,
        "active_users": active_users
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    history_items = list(store["task_history"].values())
    
    # Sort by created_at descending
    history_items.sort(key=lambda h: h.get("created_at", ""), reverse=True)
    
    # Limit
    limited = history_items[:limit]
    
    # Format as activity items
    result_items = []
    for entry in limited:
        task_id = entry.get("task_id")
        task = store["tasks"].get(task_id)
        task_title = task.get("title") if task else None
        
        user_name = _get_user_name(store, entry.get("changed_by_id"))
        
        # Build description
        action = entry.get("action", "")
        if action == "created":
            description = f"Task created"
        elif action == "status_changed":
            old_val = entry.get("old_value", "")
            new_val = entry.get("new_value", "")
            description = f"Status changed from '{old_val}' to '{new_val}'"
        elif action == "updated":
            field = entry.get("field_name", "field")
            description = f"Updated {field}"
        elif action == "assigned":
            description = f"Task assigned"
        elif action == "deleted":
            description = f"Task deleted"
        else:
            description = action
        
        if task_title:
            description = f"{description} - {task_title}"
        
        result_items.append({
            "id": entry.get("id"),
            "action": action,
            "task_id": task_id,
            "task_title": task_title,
            "user_name": user_name,
            "description": description,
            "created_at": entry.get("created_at")
        })
    
    return {"items": result_items}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create users
    user1_data = UserCreate(
        email="john.smith@example.com",
        full_name="John Smith",
        role="admin",
        is_active=True
    )
    user1 = create_user(store, user1_data)
    
    user2_data = UserCreate(
        email="jane.doe@example.com",
        full_name="Jane Doe",
        role="manager",
        is_active=True
    )
    user2 = create_user(store, user2_data)
    
    user3_data = UserCreate(
        email="bob.wilson@example.com",
        full_name="Bob Wilson",
        role="member",
        is_active=True
    )
    user3 = create_user(store, user3_data)
    
    user4_data = UserCreate(
        email="alice.brown@example.com",
        full_name="Alice Brown",
        role="member",
        is_active=False
    )
    user4 = create_user(store, user4_data)
    
    # Create tasks
    now = datetime.utcnow()
    
    task1_data = TaskCreate(
        title="Implement user authentication",
        description="Add JWT-based authentication to the API endpoints",
        priority="high",
        assignee_id=user1["id"] if isinstance(user1, dict) and "id" in user1 else None,
        deadline=now + timedelta(days=7),
        tags=["backend", "security"],
        effort_hours=16.0
    )
    task1 = create_task(store, task1_data)
    
    task2_data = TaskCreate(
        title="Design dashboard UI",
        description="Create wireframes and mockups for the main dashboard",
        priority="medium",
        assignee_id=user2["id"] if isinstance(user2, dict) and "id" in user2 else None,
        deadline=now + timedelta(days=14),
        tags=["frontend", "design"],
        effort_hours=8.0
    )
    task2 = create_task(store, task2_data)
    
    task3_data = TaskCreate(
        title="Write API documentation",
        description="Document all API endpoints with examples and response schemas",
        priority="low",
        assignee_id=user3["id"] if isinstance(user3, dict) and "id" in user3 else None,
        deadline=now + timedelta(days=21),
        tags=["documentation"],
        effort_hours=4.0
    )
    task3 = create_task(store, task3_data)
    
    task4_data = TaskCreate(
        title="Fix critical bug in payment module",
        description="Users are experiencing timeouts during checkout",
        priority="critical",
        assignee_id=user1["id"] if isinstance(user1, dict) and "id" in user1 else None,
        deadline=now - timedelta(days=1),  # Overdue
        tags=["backend", "bug", "urgent"],
        effort_hours=6.0
    )
    task4 = create_task(store, task4_data)
    
    task5_data = TaskCreate(
        title="Set up CI/CD pipeline",
        description="Configure automated testing and deployment",
        priority="high",
        assignee_id=user2["id"] if isinstance(user2, dict) and "id" in user2 else None,
        deadline=now + timedelta(days=3),
        tags=["devops", "infrastructure"],
        effort_hours=12.0
    )
    task5 = create_task(store, task5_data)
    
    # Transition some tasks to different statuses
    if isinstance(task2, dict) and "id" in task2:
        transition_task_status(store, task2["id"], TaskTransition(new_status="backlog"))
        transition_task_status(store, task2["id"], TaskTransition(new_status="in_progress"))
    
    if isinstance(task4, dict) and "id" in task4:
        transition_task_status(store, task4["id"], TaskTransition(new_status="backlog"))
        transition_task_status(store, task4["id"], TaskTransition(
            new_status="in_progress",
            comment="Starting investigation"
        ))
        transition_task_status(store, task4["id"], TaskTransition(
            new_status="in_review",
            comment="Fix ready for code review"
        ))