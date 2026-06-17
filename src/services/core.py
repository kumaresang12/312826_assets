"""Core business logic with in-memory storage."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from fastapi import UploadFile

from src.database import get_store
from src.schemas import (
    TaskStatusUpdateRequest,
    ClientCreateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    AgentCreateRequest,
    AgentUpdateRequest,
    AgentPreviewRequest,
    ChatCreateRequest,
    ChatUpdateRequest,
    MessageCreateRequest,
    FavoriteCreateRequest,
)

# Default user ID for demo purposes
DEFAULT_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


# ========== Task Functions ==========
def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: List[str] = None,
    status: List[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get paginated list of tasks with filtering."""
    items = list(store["tasks"].values())

    # Filter by assigned user
    items = [i for i in items if i.get("assigned_to") == DEFAULT_USER_ID]

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    # Filters
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if status:
        items = [i for i in items if i.get("status") in status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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
    """Get a single task by ID."""
    return store["tasks"].get(task_id)


def update_task_status(
    store: dict[str, Any], task_id: str, data: TaskStatusUpdateRequest
) -> Optional[dict]:
    """Update task status."""
    task = store["tasks"].get(task_id)
    if not task:
        return None

    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()

    if data.status == "Completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None

    return task


# ========== Client Functions ==========
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Get paginated list of clients."""
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    items.sort(key=lambda i: i.get("name", ""))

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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    """Get a single client by ID."""
    return store["clients"].get(client_id)


def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    """Create a new client."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


# ========== Project Functions ==========
def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: List[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get paginated list of projects."""
    items = list(store["projects"].values())

    # Enrich with client_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("name") if client else None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") in status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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
    """Get a single project by ID."""
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("name") if client else None
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    """Create a new project."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client.get("name") if client else None,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdateRequest
) -> Optional[dict]:
    """Update a project."""
    project = store["projects"].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()

    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else None

    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project (set status to Archived)."""
    project = store["projects"].get(project_id)
    if not project:
        return False
    project["status"] = "Archived"
    project["updated_at"] = datetime.utcnow()
    return True


# ========== Agent Functions ==========
def get_agents(
    store: dict[str, Any],
    search: str = None,
    category: List[str] = None,
    status: List[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    """Get paginated list of agents."""
    items = list(store["agents"].values())

    # Enrich with model_name, knowledge_files, connectors
    for item in items:
        model = store["models"].get(item.get("model_id"))
        item["model_name"] = model.get("name") if model else None
        item["knowledge_files"] = _get_agent_files(store, item["id"])
        item["connectors"] = _get_agent_connectors(store, item["id"])

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if category:
        items = [i for i in items if i.get("category") in category]
    if status:
        items = [i for i in items if i.get("status") in status]

    reverse = order == "desc"
    if sort_by == "rating":
        items.sort(key=lambda i: i.get("rating") or 0, reverse=reverse)
    elif sort_by == "usage_count":
        items.sort(key=lambda i: i.get("usage_count") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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


def _get_agent_files(store: dict[str, Any], agent_id: str) -> List[dict]:
    """Get files associated with an agent."""
    links = [
        link
        for link in store["agent_knowledge_files"].values()
        if link.get("agent_id") == agent_id
    ]
    files = []
    for link in links:
        f = store["files"].get(link.get("file_id"))
        if f:
            files.append({"id": f["id"], "filename": f["filename"]})
    return files


def _get_agent_connectors(store: dict[str, Any], agent_id: str) -> List[dict]:
    """Get connectors associated with an agent."""
    links = [
        link
        for link in store["agent_connectors"].values()
        if link.get("agent_id") == agent_id
    ]
    connectors = []
    for link in links:
        c = store["connectors"].get(link.get("connector_id"))
        if c:
            connectors.append({"id": c["id"], "name": c["name"]})
    return connectors


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get a single agent by ID."""
    agent = store["agents"].get(agent_id)
    if agent:
        model = store["models"].get(agent.get("model_id"))
        agent["model_name"] = model.get("name") if model else None
        agent["knowledge_files"] = _get_agent_files(store, agent_id)
        agent["connectors"] = _get_agent_connectors(store, agent_id)
    return agent


def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    """Create a new agent."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    knowledge_file_ids = data.knowledge_file_ids or []
    connector_ids = data.connector_ids or []

    agent_data = data.model_dump(exclude={"knowledge_file_ids", "connector_ids"})
    record = {
        "id": record_id,
        **agent_data,
        "status": "Draft",
        "temperature": data.temperature or 0.7,
        "max_tokens": data.max_tokens or 4096,
        "rating": None,
        "usage_count": 0,
        "created_by": DEFAULT_USER_ID,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record

    # Link knowledge files
    for file_id in knowledge_file_ids:
        if store["files"].get(file_id):
            link_id = str(uuid.uuid4())
            store["agent_knowledge_files"][link_id] = {
                "id": link_id,
                "agent_id": record_id,
                "file_id": file_id,
            }

    # Link connectors
    for connector_id in connector_ids:
        if store["connectors"].get(connector_id):
            link_id = str(uuid.uuid4())
            store["agent_connectors"][link_id] = {
                "id": link_id,
                "agent_id": record_id,
                "connector_id": connector_id,
            }

    model = store["models"].get(record.get("model_id"))
    record["model_name"] = model.get("name") if model else None
    record["knowledge_files"] = _get_agent_files(store, record_id)
    record["connectors"] = _get_agent_connectors(store, record_id)

    return record


def update_agent(
    store: dict[str, Any], agent_id: str, data: AgentUpdateRequest
) -> Optional[dict]:
    """Update an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None

    update_data = data.model_dump(exclude_unset=True)
    knowledge_file_ids = update_data.pop("knowledge_file_ids", None)
    connector_ids = update_data.pop("connector_ids", None)

    for field, value in update_data.items():
        agent[field] = value
    agent["updated_at"] = datetime.utcnow()

    # Update knowledge files if provided
    if knowledge_file_ids is not None:
        # Remove existing links
        to_remove = [
            k
            for k, v in store["agent_knowledge_files"].items()
            if v.get("agent_id") == agent_id
        ]
        for k in to_remove:
            del store["agent_knowledge_files"][k]
        # Add new links
        for file_id in knowledge_file_ids:
            if store["files"].get(file_id):
                link_id = str(uuid.uuid4())
                store["agent_knowledge_files"][link_id] = {
                    "id": link_id,
                    "agent_id": agent_id,
                    "file_id": file_id,
                }

    # Update connectors if provided
    if connector_ids is not None:
        to_remove = [
            k
            for k, v in store["agent_connectors"].items()
            if v.get("agent_id") == agent_id
        ]
        for k in to_remove:
            del store["agent_connectors"][k]
        for connector_id in connector_ids:
            if store["connectors"].get(connector_id):
                link_id = str(uuid.uuid4())
                store["agent_connectors"][link_id] = {
                    "id": link_id,
                    "agent_id": agent_id,
                    "connector_id": connector_id,
                }

    model = store["models"].get(agent.get("model_id"))
    agent["model_name"] = model.get("name") if model else None
    agent["knowledge_files"] = _get_agent_files(store, agent_id)
    agent["connectors"] = _get_agent_connectors(store, agent_id)

    return agent


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    """Delete an agent."""
    if agent_id not in store["agents"]:
        return False

    # Remove knowledge file links
    to_remove = [
        k
        for k, v in store["agent_knowledge_files"].items()
        if v.get("agent_id") == agent_id
    ]
    for k in to_remove:
        del store["agent_knowledge_files"][k]

    # Remove connector links
    to_remove = [
        k
        for k, v in store["agent_connectors"].items()
        if v.get("agent_id") == agent_id
    ]
    for k in to_remove:
        del store["agent_connectors"][k]

    del store["agents"][agent_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Publish an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None

    agent["status"] = "Published"
    agent["published_at"] = datetime.utcnow()
    agent["updated_at"] = datetime.utcnow()

    model = store["models"].get(agent.get("model_id"))
    agent["model_name"] = model.get("name") if model else None
    agent["knowledge_files"] = _get_agent_files(store, agent_id)
    agent["connectors"] = _get_agent_connectors(store, agent_id)

    return agent


def preview_agent(
    store: dict[str, Any], agent_id: str, data: AgentPreviewRequest
) -> dict:
    """Preview agent conversation."""
    agent = store["agents"].get(agent_id)
    instructions = agent.get("instructions", "") if agent else ""

    response_text = f"Based on my instructions: '{instructions[:100]}...', here's my response to '{data.message}': This is a simulated preview response demonstrating the agent's capabilities."

    return {"response": response_text, "tokens_used": len(response_text.split())}


# ========== Chat Functions ==========
def get_chats(
    store: dict[str, Any],
    project_id: str = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of chats."""
    items = list(store["chats"].values())

    # Filter by user
    items = [i for i in items if i.get("user_id") == DEFAULT_USER_ID]

    # Enrich with project_name
    for item in items:
        project = store["projects"].get(item.get("project_id"))
        item["project_name"] = project.get("name") if project else None

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if not archived:
        items = [i for i in items if not i.get("archived")]

    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)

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


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Get chat with messages."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    project = store["projects"].get(chat.get("project_id"))
    chat["project_name"] = project.get("name") if project else None

    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    chat["messages"] = messages

    return chat


def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    """Create a new chat."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    if not title:
        title = "New Chat"

    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "user_id": DEFAULT_USER_ID,
        "archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record

    # Create initial message if provided
    if data.initial_message:
        _create_message(store, record_id, data.initial_message, "user")

    project = store["projects"].get(record.get("project_id"))
    record["project_name"] = project.get("name") if project else None

    return record


def update_chat(
    store: dict[str, Any], chat_id: str, data: ChatUpdateRequest
) -> Optional[dict]:
    """Update a chat."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()

    project = store["projects"].get(chat.get("project_id"))
    chat["project_name"] = project.get("name") if project else None

    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    """Delete a chat and its messages."""
    if chat_id not in store["chats"]:
        return False

    # Delete messages
    to_remove = [k for k, v in store["messages"].items() if v.get("chat_id") == chat_id]
    for k in to_remove:
        del store["messages"][k]

    del store["chats"][chat_id]
    return True


def _create_message(
    store: dict[str, Any], chat_id: str, content: str, role: str
) -> dict:
    """Create a message."""
    message_id = str(uuid.uuid4())
    now = datetime.utcnow()
    message = {
        "id": message_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["messages"][message_id] = message

    # Update chat last_message_at
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = now
        chat["updated_at"] = now

    return message


def send_message(
    store: dict[str, Any], chat_id: str, data: MessageCreateRequest
) -> dict:
    """Send a message and generate AI response."""
    user_message = _create_message(store, chat_id, data.content, "user")

    # Generate AI response
    ai_response = f"Thank you for your message. I've processed your request: '{data.content[:50]}...' Here's my response based on the context."
    _create_message(store, chat_id, ai_response, "assistant")

    return user_message


# ========== Favorite Functions ==========
def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of favorites."""
    items = list(store["favorites"].values())

    # Filter by user
    items = [i for i in items if i.get("user_id") == DEFAULT_USER_ID]

    # Enrich with item_name
    collection_map = {"agent": "agents", "project": "projects", "chat": "chats"}
    for item in items:
        collection = collection_map.get(item.get("item_type"))
        if collection:
            entity = store[collection].get(item.get("item_id"))
            item["item_name"] = entity.get("name") if entity else entity.get("title") if entity else "Unknown"
        else:
            item["item_name"] = "Unknown"

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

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


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest) -> dict:
    """Add an item to favorites."""
    # Check for existing favorite
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == DEFAULT_USER_ID
            and fav.get("item_type") == data.item_type
            and fav.get("item_id") == data.item_id
        ):
            collection_map = {"agent": "agents", "project": "projects", "chat": "chats"}
            collection = collection_map.get(data.item_type)
            entity = store[collection].get(data.item_id) if collection else None
            fav["item_name"] = entity.get("name") if entity else entity.get("title") if entity else "Unknown"
            return fav

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    collection_map = {"agent": "agents", "project": "projects", "chat": "chats"}
    collection = collection_map.get(data.item_type)
    entity = store[collection].get(data.item_id) if collection else None
    item_name = entity.get("name") if entity else entity.get("title") if entity else "Unknown"

    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Remove an item from favorites."""
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ========== Notification Functions ==========
def get_notifications(
    store: dict[str, Any],
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of notifications."""
    items = list(store["notifications"].values())

    # Filter by user
    items = [i for i in items if i.get("user_id") == DEFAULT_USER_ID]

    if unread_only:
        items = [i for i in items if not i.get("read")]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    unread_count = sum(1 for i in items if not i.get("read"))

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
        "unread_count": unread_count,
    }


def mark_notification_read(
    store: dict[str, Any], notification_id: str
) -> Optional[dict]:
    """Mark a notification as read."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> int:
    """Mark all notifications as read."""
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == DEFAULT_USER_ID and not notification.get("read"):
            notification["read"] = True
            count += 1
    return count


# ========== Dashboard Functions ==========
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    tasks = list(store["tasks"].values())
    user_tasks = [t for t in tasks if t.get("assigned_to") == DEFAULT_USER_ID]
    pending_tasks = sum(1 for t in user_tasks if t.get("status") != "Completed")

    projects = list(store["projects"].values())
    active_projects = sum(1 for p in projects if p.get("status") == "Active")

    agents = list(store["agents"].values())
    published_agents = sum(1 for a in agents if a.get("status") == "Published")

    chats = list(store["chats"].values())
    user_chats = [c for c in chats if c.get("user_id") == DEFAULT_USER_ID]
    total_chats = len(user_chats)

    # Recent activity
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)

    recent_activity = []

    for task in user_tasks:
        if task.get("created_at") and task["created_at"] >= week_ago:
            recent_activity.append({
                "type": "task",
                "description": f"Task '{task.get('step_name')}' assigned",
                "timestamp": task["created_at"],
            })

    for project in projects:
        if project.get("created_at") and project["created_at"] >= week_ago:
            recent_activity.append({
                "type": "project",
                "description": f"Project '{project.get('name')}' created",
                "timestamp": project["created_at"],
            })

    for agent in agents:
        if agent.get("published_at") and agent["published_at"] >= week_ago:
            recent_activity.append({
                "type": "agent",
                "description": f"Agent '{agent.get('name')}' published",
                "timestamp": agent["published_at"],
            })

    for chat in user_chats:
        if chat.get("created_at") and chat["created_at"] >= week_ago:
            recent_activity.append({
                "type": "chat",
                "description": f"Chat '{chat.get('title')}' started",
                "timestamp": chat["created_at"],
            })

    recent_activity.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    recent_activity = recent_activity[:10]

    return {
        "pending_tasks": pending_tasks,
        "active_projects": active_projects,
        "published_agents": published_agents,
        "total_chats": total_chats,
        "recent_activity": recent_activity,
    }


# ========== Connector Functions ==========
def get_connectors(
    store: dict[str, Any],
    connector_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of connectors."""
    items = list(store["connectors"].values())

    if connector_type:
        items = [i for i in items if i.get("type") == connector_type]

    items.sort(key=lambda i: i.get("name", ""))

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


# ========== Model Functions ==========
def get_models(store: dict[str, Any]) -> dict:
    """Get list of AI models."""
    items = list(store["models"].values())
    items.sort(key=lambda i: i.get("name", ""))
    return {"items": items}


# ========== File Functions ==========
async def upload_file(
    store: dict[str, Any], file: UploadFile, purpose: str
) -> dict:
    """Upload a file."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    content = await file.read()
    size = len(content)

    record = {
        "id": record_id,
        "filename": file.filename,
        "size": size,
        "mime_type": file.content_type,
        "purpose": purpose,
        "storage_path": f"/uploads/{record_id}/{file.filename}",
        "url": f"/api/v1/files/{record_id}",
        "uploaded_by": DEFAULT_USER_ID,
        "created_at": now,
    }
    store["files"][record_id] = record
    return record


# ========== User Functions ==========
def get_user_profile(store: dict[str, Any]) -> dict:
    """Get current user profile."""
    user = store["users"].get(DEFAULT_USER_ID)
    if user:
        return user
    return {
        "id": DEFAULT_USER_ID,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Administrator",
        "avatar_url": None,
    }


# ========== Seed Data ==========
def seed_data() -> None:
    """Populate the store with sample data."""
    store = get_store()

    if store["users"]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create default user
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@example.com",
        "role": "Administrator",
        "avatar_url": None,
    }

    # Create AI models
    models_data = [
        {
            "name": "GPT-4 Turbo",
            "provider": "OpenAI",
            "description": "Most capable GPT-4 model with 128k context",
            "max_context_length": 128000,
            "supports_vision": True,
            "supports_function_calling": True,
        },
        {
            "name": "Claude 3 Opus",
            "provider": "Anthropic",
            "description": "Most powerful model for highly complex tasks",
            "max_context_length": 200000,
            "supports_vision": True,
            "supports_function_calling": True,
        },
        {
            "name": "Gemini Pro",
            "provider": "Google",
            "description": "Google's most capable AI model",
            "max_context_length": 32000,
            "supports_vision": True,
            "supports_function_calling": True,
        },
        {
            "name": "GPT-3.5 Turbo",
            "provider": "OpenAI",
            "description": "Fast and cost-effective model",
            "max_context_length": 16385,
            "supports_vision": False,
            "supports_function_calling": True,
        },
    ]

    model_ids = []
    for data in models_data:
        model_id = str(uuid.uuid4())
        model_ids.append(model_id)
        store["models"][model_id] = {
            "id": model_id,
            **data,
        }

    # Create connectors
    connectors_data = [
        {
            "name": "PostgreSQL",
            "type": "Database",
            "description": "Connect to PostgreSQL databases",
            "icon_url": "/icons/postgresql.svg",
        },
        {
            "name": "REST API",
            "type": "API",
            "description": "Connect to REST APIs with authentication",
            "icon_url": "/icons/api.svg",
        },
        {
            "name": "AWS S3",
            "type": "Cloud Storage",
            "description": "Access files from Amazon S3 buckets",
            "icon_url": "/icons/s3.svg",
        },
        {
            "name": "Google Drive",
            "type": "Cloud Storage",
            "description": "Connect to Google Drive for file access",
            "icon_url": "/icons/gdrive.svg",
        },
        {
            "name": "CSV/Excel",
            "type": "File",
            "description": "Import data from CSV and Excel files",
            "icon_url": "/icons/excel.svg",
        },
    ]

    connector_ids = []
    for data in connectors_data:
        connector_id = str(uuid.uuid4())
        connector_ids.append(connector_id)
        store["connectors"][connector_id] = {
            "id": connector_id,
            **data,
        }

    # Create clients
    clients_data = [
        {
            "name": "Acme Corporation",
            "industry": "Technology",
            "description": "Global technology solutions provider",
        },
        {
            "name": "Global Finance Inc",
            "industry": "Finance",
            "description": "Leading financial services company",
        },
        {
            "name": "Healthcare Plus",
            "industry": "Healthcare",
            "description": "Innovative healthcare solutions provider",
        },
        {
            "name": "RetailMax",
            "industry": "Retail",
            "description": "Multi-channel retail corporation",
        },
    ]

    client_ids = []
    for data in clients_data:
        client_id = str(uuid.uuid4())
        client_ids.append(client_id)
        store["clients"][client_id] = {
            "id": client_id,
            **data,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=30),
        }

    # Create projects
    projects_data = [
        {
            "name": "AI Integration Platform",
            "description": "Enterprise AI platform integration project",
            "client_id": client_ids[0],
            "status": "Active",
        },
        {
            "name": "Customer Analytics Dashboard",
            "description": "Real-time customer behavior analytics",
            "client_id": client_ids[1],
            "status": "Active",
        },
        {
            "name": "Patient Portal Upgrade",
            "description": "Healthcare patient portal modernization",
            "client_id": client_ids[2],
            "status": "Active",
        },
        {
            "name": "Inventory Optimization",
            "description": "ML-based inventory management system",
            "client_id": client_ids[3],
            "status": "On Hold",
        },
        {
            "name": "Legacy System Migration",
            "description": "Cloud migration for legacy systems",
            "client_id": client_ids[0],
            "status": "Completed",
        },
    ]

    project_ids = []
    for i, data in enumerate(projects_data):
        project_id = str(uuid.uuid4())
        project_ids.append(project_id)
        client = store["clients"].get(data["client_id"])
        store["projects"][project_id] = {
            "id": project_id,
            **data,
            "client_name": client.get("name") if client else None,
            "created_at": now - timedelta(days=20 - i * 3),
            "updated_at": now - timedelta(days=5 - i),
        }

    # Create tasks
    tasks_data = [
        {
            "client_id": client_ids[0],
            "project_id": project_ids[0],
            "step_name": "Requirements Review",
            "task_type": "Review",
            "status": "Mark as completed",
        },
        {
            "client_id": client_ids[0],
            "project_id": project_ids[0],
            "step_name": "Architecture Approval",
            "task_type": "Approve",
            "status": "Mark as completed",
        },
        {
            "client_id": client_ids[1],
            "project_id": project_ids[1],
            "step_name": "Data Schema Input",
            "task_type": "Input Required",
            "status": "Mark as completed",
        },
        {
            "client_id": client_ids[2],
            "project_id": project_ids[2],
            "step_name": "Security Review",
            "task_type": "Review",
            "status": "Completed",
        },
        {
            "client_id": client_ids[1],
            "project_id": project_ids[1],
            "step_name": "Dashboard Mockup Approval",
            "task_type": "Approve",
            "status": "Mark as completed",
        },
    ]

    for i, data in enumerate(tasks_data):
        task_id = str(uuid.uuid4())
        client = store["clients"].get(data["client_id"])
        project = store["projects"].get(data["project_id"])
        store["tasks"][task_id] = {
            "id": task_id,
            **data,
            "step_id": str(uuid.uuid4()),
            "client_name": client.get("name") if client else None,
            "project_name": project.get("name") if project else None,
            "assigned_to": DEFAULT_USER_ID,
            "assigned_at": now - timedelta(days=10 - i * 2),
            "completed_at": now - timedelta(days=1) if data["status"] == "Completed" else None,
            "created_at": now - timedelta(days=10 - i * 2),
            "updated_at": now - timedelta(days=1 if data["status"] == "Completed" else 10 - i * 2),
        }

    # Create agents
    agents_data = [
        {
            "name": "Data Analyst Pro",
            "description": "Advanced data analysis and visualization agent capable of processing complex datasets",
            "category": "Analysis",
            "status": "Published",
            "instructions": "You are an expert data analyst. Analyze data thoroughly and provide clear insights with visualizations when possible.",
            "model_id": model_ids[0],
            "temperature": 0.3,
            "max_tokens": 8192,
            "rating": 4.8,
            "usage_count": 1250,
        },
        {
            "name": "Research Assistant",
            "description": "Comprehensive research agent for gathering and synthesizing information",
            "category": "Research",
            "status": "Published",
            "instructions": "You are a thorough research assistant. Find accurate information and cite sources when possible.",
            "model_id": model_ids[1],
            "temperature": 0.5,
            "max_tokens": 16384,
            "rating": 4.6,
            "usage_count": 890,
        },
        {
            "name": "Workflow Automator",
            "description": "Intelligent automation agent for streamlining business processes",
            "category": "Automation",
            "status": "Published",
            "instructions": "You are a process automation expert. Help users automate repetitive tasks efficiently.",
            "model_id": model_ids[0],
            "temperature": 0.2,
            "max_tokens": 4096,
            "rating": 4.5,
            "usage_count": 567,
        },
        {
            "name": "Customer Support Bot",
            "description": "Friendly and helpful customer support agent",
            "category": "Communication",
            "status": "Draft",
            "instructions": "You are a helpful customer support agent. Be friendly, patient, and thorough in your responses.",
            "model_id": model_ids[3],
            "temperature": 0.7,
            "max_tokens": 2048,
            "rating": None,
            "usage_count": 0,
        },
        {
            "name": "Data Pipeline Manager",
            "description": "Agent for managing and monitoring data pipelines",
            "category": "Data Processing",
            "status": "Published",
            "instructions": "You are a data pipeline expert. Help users design, monitor, and troubleshoot data pipelines.",
            "model_id": model_ids[2],
            "temperature": 0.4,
            "max_tokens": 8192,
            "rating": 4.3,
            "usage_count": 342,
        },
    ]

    for i, data in enumerate(agents_data):
        agent_id = str(uuid.uuid4())
        model = store["models"].get(data["model_id"])
        published_at = now - timedelta(days=15 - i * 3) if data["status"] == "Published" else None
        store["agents"][agent_id] = {
            "id": agent_id,
            **data,
            "avatar_url": None,
            "model_name": model.get("name") if model else None,
            "knowledge_files": [],
            "connectors": [],
            "created_by": DEFAULT_USER_ID,
            "published_at": published_at,
            "created_at": now - timedelta(days=20 - i * 3),
            "updated_at": now - timedelta(days=5 - i),
        }

    # Create chats
    chats_data = [
        {
            "title": "Data Analysis Help",
            "project_id": project_ids[1],
            "archived": False,
        },
        {
            "title": "Research on AI Trends",
            "project_id": None,
            "archived": False,
        },
        {
            "title": "Automation Planning",
            "project_id": project_ids[0],
            "archived": False,
        },
        {
            "title": "Old Discussion",
            "project_id": project_ids[4],
            "archived": True,
        },
    ]

    chat_ids = []
    for i, data in enumerate(chats_data):
        chat_id = str(uuid.uuid4())
        chat_ids.append(chat_id)
        project = store["projects"].get(data["project_id"]) if data["project_id"] else None
        store["chats"][chat_id] = {
            "id": chat_id,
            **data,
            "user_id": DEFAULT_USER_ID,
            "project_name": project.get("name") if project else None,
            "last_message_at": now - timedelta(hours=i * 3),
            "created_at": now - timedelta(days=7 - i),
            "updated_at": now - timedelta(hours=i * 3),
        }

    # Create messages for chats
    messages_data = [
        {"chat_id": chat_ids[0], "role": "user", "content": "Can you help me analyze this sales data?"},
        {"chat_id": chat_ids[0], "role": "assistant", "content": "Of course! Please share the data and I'll help you identify trends and insights."},
        {"chat_id": chat_ids[1], "role": "user", "content": "What are the latest trends in AI?"},
        {"chat_id": chat_ids[1], "role": "assistant", "content": "The latest trends include multimodal AI models, smaller efficient models, and AI agents."},
        {"chat_id": chat_ids[2], "role": "user", "content": "How can I automate my weekly reports?"},
        {"chat_id": chat_ids[2], "role": "assistant", "content": "I can help you set up automated report generation using scheduled tasks."},
    ]

    for i, data in enumerate(messages_data):
        message_id = str(uuid.uuid4())
        store["messages"][message_id] = {
            "id": message_id,
            **data,
            "created_at": now - timedelta(hours=24 - i),
        }

    # Create notifications
    notifications_data = [
        {
            "type": "task_assigned",
            "title": "New Task Assigned",
            "message": "You have been assigned to review the Requirements Review task",
            "read": False,
            "link": "/tasks",
        },
        {
            "type": "agent_published",
            "title": "Agent Published",
            "message": "Your agent 'Data Analyst Pro' has been published to the marketplace",
            "read": True,
            "link": "/agents",
        },
        {
            "type": "project_update",
            "title": "Project Status Changed",
            "message": "Project 'Legacy System Migration' status changed to Completed",
            "read": False,
            "link": "/projects",
        },
        {
            "type": "system",
            "title": "Welcome to AI Marketplace",
            "message": "Get started by exploring agents or creating your own",
            "read": True,
            "link": "/dashboard",
        },
    ]

    for i, data in enumerate(notifications_data):
        notification_id = str(uuid.uuid4())
        store["notifications"][notification_id] = {
            "id": notification_id,
            **data,
            "user_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(hours=i * 6),
        }

    # Create files
    files_data = [
        {
            "filename": "product_data.csv",
            "size": 245760,
            "mime_type": "text/csv",
            "purpose": "knowledge",
        },
        {
            "filename": "company_policies.pdf",
            "size": 1048576,
            "mime_type": "application/pdf",
            "purpose": "knowledge",
        },
        {
            "filename": "logo.png",
            "size": 32768,
            "mime_type": "image/png",
            "purpose": "avatar",
        },
    ]

    file_ids = []
    for data in files_data:
        file_id = str(uuid.uuid4())
        file_ids.append(file_id)
        store["files"][file_id] = {
            "id": file_id,
            **data,
            "storage_path": f"/uploads/{file_id}/{data['filename']}",
            "url": f"/api/v1/files/{file_id}",
            "uploaded_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=10),
        }

    # Create favorites
    favorites_data = [
        {"item_type": "agent", "item_id": list(store["agents"].keys())[0]},
        {"item_type": "project", "item_id": project_ids[0]},
    ]

    for data in favorites_data:
        favorite_id = str(uuid.uuid4())
        collection_map = {"agent": "agents", "project": "projects", "chat": "chats"}
        collection = collection_map.get(data["item_type"])
        entity = store[collection].get(data["item_id"]) if collection else None
        item_name = entity.get("name") if entity else entity.get("title") if entity else "Unknown"
        store["favorites"][favorite_id] = {
            "id": favorite_id,
            **data,
            "user_id": DEFAULT_USER_ID,
            "item_name": item_name,
            "created_at": now - timedelta(days=5),
        }