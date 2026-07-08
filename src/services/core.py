import uuid
from datetime import datetime
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ProjectCreate,
    ChatCreate,
    ChatUpdate,
    FavoriteCreate,
)


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Task functions
def get_worklist_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    status: Optional[str] = None,
    project_id: Optional[str] = None,
    client_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        task
        for task in store["tasks"].values()
        if task.get("assigned_user_id") == user_id
    ]

    # Enrich with project and client names
    for item in items:
        project = store["projects"].get(item.get("project_id"))
        client = store["clients"].get(item.get("client_id"))
        item["project_name"] = project.get("name") if project else None
        item["client_name"] = client.get("name") if client else None

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
        ]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Project filter
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Client filter
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    # Enrich with project and client names
    project = store["projects"].get(task.get("project_id"))
    client = store["clients"].get(task.get("client_id"))
    task["project_name"] = project.get("name") if project else None
    task["client_name"] = client.get("name") if client else None

    return task


# Project functions
def get_projects(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    # Enrich with client names
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("name") if client else None

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    # Enrich with client name
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else None

    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }

    # Enrich with client name
    client = store["clients"].get(data.client_id)
    record["client_name"] = client.get("name") if client else None

    store["projects"][record_id] = record
    return record


# Chat functions
def get_chats(
    store: dict[str, Any],
    user_id: str,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [
        chat
        for chat in store["chats"].values()
        if chat.get("created_by_id") == user_id
        and chat.get("is_archived", False) == is_archived
    ]

    # Sort by last_activity_at desc
    items.sort(key=lambda i: i.get("last_activity_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if chat:
        # Update last_activity_at on access
        chat["last_activity_at"] = datetime.utcnow()
    return chat


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "is_archived": False,
        "created_by_id": user_id,
        "created_at": now,
        "last_activity_at": now,
    }
    store["chats"][record_id] = record
    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["last_activity_at"] = datetime.utcnow()

    return chat


def archive_chat(
    store: dict[str, Any], chat_id: str, is_archived: bool
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    chat["is_archived"] = is_archived
    chat["last_activity_at"] = datetime.utcnow()

    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    return True


# Client functions
def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Sort by name
    items.sort(key=lambda i: i.get("name", "").lower())

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    # Get user's tasks
    tasks = [
        task
        for task in store["tasks"].values()
        if task.get("assigned_user_id") == user_id
    ]

    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    in_progress_tasks = sum(1 for t in tasks if t.get("status") == "in_progress")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    blocked_tasks = sum(1 for t in tasks if t.get("status") == "blocked")

    # Get projects
    projects = list(store["projects"].values())
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")

    # Get recent activities
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    recent_activity = activities[:10]

    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "in_progress_tasks": in_progress_tasks,
        "completed_tasks": completed_tasks,
        "blocked_tasks": blocked_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "recent_activity": recent_activity,
    }


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Category filter
    if category:
        items = [i for i in items if i.get("category") == category]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Favorite functions
def validate_entity_exists(
    store: dict[str, Any], entity_type: str, entity_id: str
) -> bool:
    if entity_type == "project":
        return entity_id in store["projects"]
    elif entity_type == "chat":
        return entity_id in store["chats"]
    elif entity_type == "marketplace_item":
        return entity_id in store["marketplace_items"]
    return False


def check_duplicate_favorite(
    store: dict[str, Any], user_id: str, entity_type: str, entity_id: str
) -> bool:
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("entity_type") == entity_type
            and fav.get("entity_id") == entity_id
        ):
            return True
    return False


def get_entity_name(store: dict[str, Any], entity_type: str, entity_id: str) -> Optional[str]:
    if entity_type == "project":
        entity = store["projects"].get(entity_id)
        return entity.get("name") if entity else None
    elif entity_type == "chat":
        entity = store["chats"].get(entity_id)
        return entity.get("title") if entity else None
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
        return entity.get("name") if entity else None
    return None


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    entity_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        fav for fav in store["favorites"].values() if fav.get("user_id") == user_id
    ]

    # Enrich with entity names
    for item in items:
        item["entity_name"] = get_entity_name(
            store, item.get("entity_type"), item.get("entity_id")
        )

    # Entity type filter
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    entity_name = get_entity_name(store, data.entity_type, data.entity_id)

    record = {
        "id": record_id,
        "user_id": user_id,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create users
    user1_id = "11111111-1111-1111-1111-111111111111"
    user2_id = "22222222-2222-2222-2222-222222222222"

    store["users"][user1_id] = {
        "id": user1_id,
        "full_name": "Sarah Johnson",
        "role": "Senior Consultant",
        "email": "sarah.johnson@accenture.com",
        "profile_image": "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah",
        "created_at": now,
        "updated_at": now,
    }

    store["users"][user2_id] = {
        "id": user2_id,
        "full_name": "Michael Chen",
        "role": "Manager",
        "email": "michael.chen@accenture.com",
        "profile_image": "https://api.dicebear.com/7.x/avataaars/svg?seed=Michael",
        "created_at": now,
        "updated_at": now,
    }

    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Global Financial Services Inc.",
        "description": "Leading financial services company specializing in investment banking",
        "created_at": now,
        "updated_at": now,
    }

    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechCorp Industries",
        "description": "Technology manufacturing and innovation company",
        "created_at": now,
        "updated_at": now,
    }

    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Healthcare Solutions Group",
        "description": "Healthcare technology and consulting firm",
        "created_at": now,
        "updated_at": now,
    }

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "AI-Powered Risk Assessment Platform",
        "description": "Developing an AI-driven risk assessment system for financial portfolios",
        "client_id": client1_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }

    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation of legacy systems",
        "client_id": client2_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }

    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Patient Data Analytics",
        "description": "Building predictive analytics platform for patient outcomes",
        "client_id": client3_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }

    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Supply Chain Optimization",
        "description": "AI-driven supply chain optimization project",
        "client_id": client2_id,
        "status": "on_hold",
        "created_at": now,
        "updated_at": now,
    }

    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())

    store["tasks"][task1_id] = {
        "id": task1_id,
        "title": "Complete risk model documentation",
        "description": "Document the risk assessment model architecture and algorithms",
        "status": "in_progress",
        "assigned_user_id": user1_id,
        "project_id": project1_id,
        "client_id": client1_id,
        "step_name": "Documentation",
        "created_at": now,
        "updated_at": now,
    }

    store["tasks"][task2_id] = {
        "id": task2_id,
        "title": "Review API specifications",
        "description": "Review and approve the API design specifications",
        "status": "pending",
        "assigned_user_id": user1_id,
        "project_id": project2_id,
        "client_id": client2_id,
        "step_name": "Review",
        "created_at": now,
        "updated_at": now,
    }

    store["tasks"][task3_id] = {
        "id": task3_id,
        "title": "Data pipeline validation",
        "description": "Validate the patient data pipeline for accuracy",
        "status": "pending",
        "assigned_user_id": user1_id,
        "project_id": project3_id,
        "client_id": client3_id,
        "step_name": "Validation",
        "created_at": now,
        "updated_at": now,
    }

    store["tasks"][task4_id] = {
        "id": task4_id,
        "title": "Stakeholder presentation preparation",
        "description": "Prepare presentation for quarterly stakeholder review",
        "status": "completed",
        "assigned_user_id": user1_id,
        "project_id": project1_id,
        "client_id": client1_id,
        "step_name": "Presentation",
        "created_at": now,
        "updated_at": now,
    }

    store["tasks"][task5_id] = {
        "id": task5_id,
        "title": "Security audit coordination",
        "description": "Coordinate with security team for platform audit",
        "status": "blocked",
        "assigned_user_id": user1_id,
        "project_id": project2_id,
        "client_id": client2_id,
        "step_name": "Security Review",
        "created_at": now,
        "updated_at": now,
    }

    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    chat3_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Risk Model Architecture Discussion",
        "is_archived": False,
        "created_by_id": user1_id,
        "created_at": now,
        "last_activity_at": now,
    }

    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "API Design Review",
        "is_archived": False,
        "created_by_id": user1_id,
        "created_at": now,
        "last_activity_at": now,
    }

    store["chats"][chat3_id] = {
        "id": chat3_id,
        "title": "Legacy System Migration Planning",
        "is_archived": True,
        "created_by_id": user1_id,
        "created_at": now,
        "last_activity_at": now,
    }

    # Create marketplace items
    item1_id = str(uuid.uuid4())
    item2_id = str(uuid.uuid4())
    item3_id = str(uuid.uuid4())
    item4_id = str(uuid.uuid4())

    store["marketplace_items"][item1_id] = {
        "id": item1_id,
        "name": "Financial Risk AI Starter",
        "category": "ai_starter",
        "description": "Pre-built AI models for financial risk assessment with customizable parameters",
        "icon_url": "https://api.dicebear.com/7.x/identicon/svg?seed=finance",
        "is_featured": True,
        "created_at": now,
        "updated_at": now,
    }

    store["marketplace_items"][item2_id] = {
        "id": item2_id,
        "name": "Project Management Template",
        "category": "template",
        "description": "Comprehensive project management template with AI-powered insights",
        "icon_url": "https://api.dicebear.com/7.x/identicon/svg?seed=project",
        "is_featured": True,
        "created_at": now,
        "updated_at": now,
    }

    store["marketplace_items"][item3_id] = {
        "id": item3_id,
        "name": "Data Quality Analyzer",
        "category": "tool",
        "description": "Automated data quality analysis and reporting tool",
        "icon_url": "https://api.dicebear.com/7.x/identicon/svg?seed=data",
        "is_featured": False,
        "created_at": now,
        "updated_at": now,
    }

    store["marketplace_items"][item4_id] = {
        "id": item4_id,
        "name": "Cloud Migration Accelerator",
        "category": "accelerator",
        "description": "End-to-end cloud migration accelerator with automated assessments",
        "icon_url": "https://api.dicebear.com/7.x/identicon/svg?seed=cloud",
        "is_featured": True,
        "created_at": now,
        "updated_at": now,
    }

    # Create sample favorites
    fav1_id = str(uuid.uuid4())
    fav2_id = str(uuid.uuid4())

    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user1_id,
        "entity_type": "project",
        "entity_id": project1_id,
        "created_at": now,
    }

    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": user1_id,
        "entity_type": "marketplace_item",
        "entity_id": item1_id,
        "created_at": now,
    }

    # Create sample activities
    activity1_id = str(uuid.uuid4())
    activity2_id = str(uuid.uuid4())
    activity3_id = str(uuid.uuid4())

    store["activities"][activity1_id] = {
        "id": activity1_id,
        "type": "task_created",
        "description": "New task 'Complete risk model documentation' was created",
        "timestamp": now,
    }

    store["activities"][activity2_id] = {
        "id": activity2_id,
        "type": "task_completed",
        "description": "Task 'Stakeholder presentation preparation' was completed",
        "timestamp": now,
    }

    store["activities"][activity3_id] = {
        "id": activity3_id,
        "type": "project_created",
        "description": "Project 'AI-Powered Risk Assessment Platform' was created",
        "timestamp": now,
    }