import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    AgentCreateRequest, AgentUpdateRequest,
    CategoryCreateRequest, CategoryUpdateRequest,
    UserUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest,
    MessageCreateRequest,
    FavoriteCreateRequest,
    WorklistItemCreateRequest, WorklistItemUpdateRequest,
)

# Current user ID (mocked for MVP)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _get_current_user_id() -> str:
    return CURRENT_USER_ID


# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> Optional[dict]:
    # Verify category exists
    if data.category_id not in store["categories"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    user = store["users"].get(user_id, {})
    category = store["categories"].get(data.category_id, {})
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "short_description": data.short_description,
        "category_id": data.category_id,
        "category_name": category.get("name"),
        "icon_url": data.icon_url,
        "status": "pending",
        "is_featured": False,
        "rating": 0.0,
        "usage_count": 0,
        "creator_id": user_id,
        "creator_name": user.get("name"),
        "capabilities": data.capabilities or [],
        "tags": data.tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def get_agents(
    store: dict[str, Any],
    search: str = None,
    category_id: str = None,
    is_featured: bool = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["agents"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Category filter
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    # Featured filter
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Enrich with category names
    for item in items:
        category = store["categories"].get(item.get("category_id"), {})
        item["category_name"] = category.get("name")
        user = store["users"].get(item.get("creator_id"), {})
        item["creator_name"] = user.get("name")
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if agent:
        category = store["categories"].get(agent.get("category_id"), {})
        agent["category_name"] = category.get("name")
        user = store["users"].get(agent.get("creator_id"), {})
        agent["creator_name"] = user.get("name")
    return agent


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "category_id" and value:
            if value not in store["categories"]:
                continue
            record[field] = value
            category = store["categories"].get(value, {})
            record["category_name"] = category.get("name")
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    
    # Remove from favorites
    to_remove = [fid for fid, fav in store["favorites"].items() if fav.get("agent_id") == agent_id]
    for fid in to_remove:
        del store["favorites"][fid]
    
    del store["agents"][agent_id]
    return True


# Category functions
def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "agent_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["categories"][record_id] = record
    return record


def get_categories(store: dict[str, Any]) -> dict:
    items = []
    for cat in store["categories"].values():
        agent_count = sum(1 for a in store["agents"].values() if a.get("category_id") == cat["id"])
        cat_copy = {**cat, "agent_count": agent_count}
        items.append(cat_copy)
    return {"items": items}


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store["categories"].get(category_id)
    if category:
        agent_count = sum(1 for a in store["agents"].values() if a.get("category_id") == category_id)
        return {**category, "agent_count": agent_count}
    return None


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    record = store["categories"].get(category_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    agent_count = sum(1 for a in store["agents"].values() if a.get("category_id") == category_id)
    return {**record, "agent_count": agent_count}


def delete_category(store: dict[str, Any], category_id: str):
    if category_id not in store["categories"]:
        return False
    
    # Check if category has agents
    has_agents = any(a.get("category_id") == category_id for a in store["agents"].values())
    if has_agents:
        return "has_agents"
    
    del store["categories"][category_id]
    return True


# User functions
def get_current_user(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    return store["users"].get(user_id, {})


def update_current_user(store: dict[str, Any], data: UserUpdateRequest) -> dict:
    user_id = _get_current_user_id()
    user = store["users"].get(user_id)
    if user:
        for field, value in data.model_dump(exclude_unset=True).items():
            user[field] = value
        user["updated_at"] = datetime.utcnow()
    return user


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "owner_id": user_id,
        "chat_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_projects(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [p for p in store["projects"].values() if p.get("owner_id") == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Compute chat counts
    for item in items:
        chat_count = sum(1 for c in store["chats"].values() if c.get("project_id") == item["id"])
        item["chat_count"] = chat_count
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        chat_count = sum(1 for c in store["chats"].values() if c.get("project_id") == project_id)
        return {**project, "chat_count": chat_count}
    return None


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    chat_count = sum(1 for c in store["chats"].values() if c.get("project_id") == project_id)
    return {**record, "chat_count": chat_count}


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Delete associated chats and their messages
    chat_ids = [c["id"] for c in store["chats"].values() if c.get("project_id") == project_id]
    for chat_id in chat_ids:
        msg_ids = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
        for msg_id in msg_ids:
            del store["messages"][msg_id]
        del store["chats"][chat_id]
    
    del store["projects"][project_id]
    return True


# Chat functions
def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> Optional[dict]:
    # Verify project exists if provided
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    
    # Auto-generate title from initial message if not provided
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    if not title:
        title = "New Chat"
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id, {})
        project_name = project.get("name")
    
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "project_name": project_name,
        "user_id": user_id,
        "is_archived": False,
        "last_message_at": None,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Handle initial message
    if data.initial_message:
        msg_request = MessageCreateRequest(content=data.initial_message)
        send_message(store, record_id, msg_request)
        record = store["chats"][record_id]
        record["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == record_id)
    
    return record


def get_chats(
    store: dict[str, Any],
    project_id: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items = [i for i in items if i.get("is_archived") == is_archived]
    
    # Compute message counts and project names
    for item in items:
        message_count = sum(1 for m in store["messages"].values() if m.get("chat_id") == item["id"])
        item["message_count"] = message_count
        if item.get("project_id"):
            project = store["projects"].get(item["project_id"], {})
            item["project_name"] = project.get("name")
    
    items.sort(key=lambda i: i.get("updated_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if chat:
        message_count = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
        chat["message_count"] = message_count
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"], {})
            chat["project_name"] = project.get("name")
    return chat


def archive_chat(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()
    
    message_count = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
    chat["message_count"] = message_count
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete associated messages
    msg_ids = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in msg_ids:
        del store["messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


# Message functions
def send_message(store: dict[str, Any], chat_id: str, data: MessageCreateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_message
    
    # Create AI response
    ai_msg_id = str(uuid.uuid4())
    ai_response = {
        "id": ai_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message: '{data.content[:50]}...'. How can I assist you further?",
        "created_at": datetime.utcnow(),
    }
    store["messages"][ai_msg_id] = ai_response
    
    # Update chat
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    
    return ai_response


# Favorite functions
def list_favorites(
    store: dict[str, Any],
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    # Enrich with agent details
    for item in items:
        agent = store["agents"].get(item.get("agent_id"))
        if agent:
            category = store["categories"].get(agent.get("category_id"), {})
            agent["category_name"] = category.get("name")
            user = store["users"].get(agent.get("creator_id"), {})
            agent["creator_name"] = user.get("name")
            item["agent"] = agent
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest):
    user_id = _get_current_user_id()
    
    # Check if agent exists
    if data.agent_id not in store["agents"]:
        return "agent_not_found"
    
    # Check if already favorited
    for fav in store["favorites"].values():
        if fav.get("user_id") == user_id and fav.get("agent_id") == data.agent_id:
            return "already_favorited"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    agent = store["agents"].get(data.agent_id)
    category = store["categories"].get(agent.get("category_id"), {})
    agent["category_name"] = category.get("name")
    user = store["users"].get(agent.get("creator_id"), {})
    agent["creator_name"] = user.get("name")
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "agent_id": data.agent_id,
        "agent": agent,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], agent_id: str) -> bool:
    user_id = _get_current_user_id()
    
    for fav_id, fav in list(store["favorites"].items()):
        if fav.get("user_id") == user_id and fav.get("agent_id") == agent_id:
            del store["favorites"][fav_id]
            return True
    return False


# Notification functions
def list_notifications(
    store: dict[str, Any],
    is_read: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() 
                       if n.get("user_id") == user_id and not n.get("is_read"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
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


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    count = 0
    
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    
    return {"updated_count": count}


# Connector functions
def list_connectors(store: dict[str, Any], connector_type: str = None) -> dict:
    items = list(store["connectors"].values())
    
    if connector_type:
        items = [i for i in items if i.get("type") == connector_type]
    
    return {"items": items}


def get_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    return store["connectors"].get(connector_id)


# Worklist functions
def create_worklist_item(store: dict[str, Any], data: WorklistItemCreateRequest) -> Optional[dict]:
    # Verify project exists if provided
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id, {})
        project_name = project.get("name")
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "status": data.status or "pending",
        "priority": data.priority or "medium",
        "due_date": data.due_date,
        "project_id": data.project_id,
        "project_name": project_name,
        "assigned_to_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][record_id] = record
    return record


def get_worklist_items(
    store: dict[str, Any],
    status: str = None,
    priority: str = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [w for w in store["worklist_items"].values() if w.get("assigned_to_id") == user_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Enrich with project names
    for item in items:
        if item.get("project_id"):
            project = store["projects"].get(item["project_id"], {})
            item["project_name"] = project.get("name")
    
    # Sort with None handling
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return (1, "")  # Push None values to end
        return (0, val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if item and item.get("project_id"):
        project = store["projects"].get(item["project_id"], {})
        item["project_name"] = project.get("name")
    return item


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "project_id":
            if value and value not in store["projects"]:
                continue
            record[field] = value
            if value:
                project = store["projects"].get(value, {})
                record["project_name"] = project.get("name")
            else:
                record["project_name"] = None
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    
    # Count projects
    total_projects = sum(1 for p in store["projects"].values() if p.get("owner_id") == user_id)
    
    # Count chats
    user_chats = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    total_chats = len(user_chats)
    
    # Count distinct agents used (from favorites for now)
    user_favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    total_agents_used = len(set(f.get("agent_id") for f in user_favorites))
    
    # Count pending worklist items
    pending_worklist_items = sum(
        1 for w in store["worklist_items"].values()
        if w.get("assigned_to_id") == user_id and w.get("status") == "pending"
    )
    
    # Get recent chats (top 5)
    sorted_chats = sorted(user_chats, key=lambda c: c.get("updated_at") or "", reverse=True)[:5]
    for chat in sorted_chats:
        chat["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat["id"])
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"], {})
            chat["project_name"] = project.get("name")
    
    # Get favorite agents (top 5)
    sorted_favorites = sorted(user_favorites, key=lambda f: f.get("created_at") or "", reverse=True)[:5]
    favorite_agents = []
    for fav in sorted_favorites:
        agent = store["agents"].get(fav.get("agent_id"))
        if agent:
            category = store["categories"].get(agent.get("category_id"), {})
            agent["category_name"] = category.get("name")
            user = store["users"].get(agent.get("creator_id"), {})
            agent["creator_name"] = user.get("name")
            favorite_agents.append(agent)
    
    return {
        "total_projects": total_projects,
        "total_chats": total_chats,
        "total_agents_used": total_agents_used,
        "pending_worklist_items": pending_worklist_items,
        "recent_chats": sorted_chats,
        "favorite_agents": favorite_agents,
    }


# File upload functions
async def upload_file(store: dict[str, Any], file, chat_id: str = None) -> dict:
    user_id = _get_current_user_id()
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    content = await file.read()
    file_size = len(content)
    
    record = {
        "id": record_id,
        "filename": file.filename,
        "file_size": file_size,
        "mime_type": file.content_type or "application/octet-stream",
        "url": f"/files/{record_id}/{file.filename}",
        "chat_id": chat_id,
        "user_id": user_id,
        "created_at": now,
    }
    store["file_uploads"][record_id] = record
    return record


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store.get("users"):
        return  # Already seeded
    
    now = datetime.utcnow()
    user_id = CURRENT_USER_ID
    
    # Create default user
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "title": "AI Developer",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create categories
    cat1_id = str(uuid.uuid4())
    cat2_id = str(uuid.uuid4())
    cat3_id = str(uuid.uuid4())
    cat4_id = str(uuid.uuid4())
    
    categories = [
        {"id": cat1_id, "name": "Productivity", "description": "Agents that help improve productivity", "icon": "productivity"},
        {"id": cat2_id, "name": "Data Analysis", "description": "Agents for data processing and analysis", "icon": "analytics"},
        {"id": cat3_id, "name": "Creative", "description": "Agents for creative tasks like writing and design", "icon": "palette"},
        {"id": cat4_id, "name": "Customer Service", "description": "Agents for customer support automation", "icon": "support"},
    ]
    
    for cat in categories:
        store["categories"][cat["id"]] = {
            **cat,
            "agent_count": 0,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create agents
    agents_data = [
        {
            "name": "TaskMaster Pro",
            "description": "An intelligent task management agent that helps organize, prioritize, and track your daily tasks and projects.",
            "short_description": "Smart task management and organization",
            "category_id": cat1_id,
            "status": "active",
            "is_featured": True,
            "rating": 4.8,
            "usage_count": 15420,
            "capabilities": ["task_creation", "scheduling", "reminders", "priority_sorting"],
            "tags": ["productivity", "tasks", "organization"],
        },
        {
            "name": "DataInsight Analyzer",
            "description": "Advanced data analysis agent capable of processing large datasets, generating insights, and creating visualizations.",
            "short_description": "Powerful data analysis and visualization",
            "category_id": cat2_id,
            "status": "active",
            "is_featured": True,
            "rating": 4.6,
            "usage_count": 8932,
            "capabilities": ["data_processing", "visualization", "trend_analysis", "reporting"],
            "tags": ["data", "analytics", "insights"],
        },
        {
            "name": "ContentCraft Writer",
            "description": "Creative writing assistant that helps generate blog posts, articles, marketing copy, and social media content.",
            "short_description": "AI-powered content creation",
            "category_id": cat3_id,
            "status": "active",
            "is_featured": False,
            "rating": 4.5,
            "usage_count": 12100,
            "capabilities": ["blog_writing", "copywriting", "social_media", "editing"],
            "tags": ["writing", "content", "marketing"],
        },
        {
            "name": "SupportBot Elite",
            "description": "Customer service automation agent that handles inquiries, resolves issues, and escalates complex cases.",
            "short_description": "Automated customer support solution",
            "category_id": cat4_id,
            "status": "active",
            "is_featured": True,
            "rating": 4.7,
            "usage_count": 25600,
            "capabilities": ["ticket_handling", "faq_responses", "escalation", "sentiment_analysis"],
            "tags": ["support", "customer_service", "automation"],
        },
        {
            "name": "CodeReview Assistant",
            "description": "Development assistant that reviews code, suggests improvements, and helps maintain code quality standards.",
            "short_description": "Automated code review and suggestions",
            "category_id": cat1_id,
            "status": "pending",
            "is_featured": False,
            "rating": 0,
            "usage_count": 0,
            "capabilities": ["code_review", "suggestions", "best_practices", "security_checks"],
            "tags": ["development", "code", "review"],
        },
    ]
    
    for agent_data in agents_data:
        agent_id = str(uuid.uuid4())
        category = store["categories"].get(agent_data["category_id"], {})
        store["agents"][agent_id] = {
            "id": agent_id,
            **agent_data,
            "icon_url": None,
            "category_name": category.get("name"),
            "creator_id": user_id,
            "creator_name": store["users"][user_id]["name"],
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    
    projects = [
        {"id": project1_id, "name": "Marketing Campaign Q4", "description": "Planning and execution of Q4 marketing initiatives"},
        {"id": project2_id, "name": "Product Launch Beta", "description": "Beta testing phase for new product features"},
    ]
    
    for proj in projects:
        store["projects"][proj["id"]] = {
            **proj,
            "owner_id": user_id,
            "chat_count": 0,
            "created_at": now - timedelta(days=14),
            "updated_at": now,
        }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    chats = [
        {"id": chat1_id, "title": "Campaign Strategy Discussion", "project_id": project1_id},
        {"id": chat2_id, "title": "Feature Testing Notes", "project_id": project2_id},
    ]
    
    for chat in chats:
        project = store["projects"].get(chat.get("project_id"), {})
        store["chats"][chat["id"]] = {
            **chat,
            "project_name": project.get("name"),
            "user_id": user_id,
            "is_archived": False,
            "last_message_at": now - timedelta(hours=2),
            "message_count": 0,
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(hours=2),
        }
    
    # Create messages
    messages = [
        {"chat_id": chat1_id, "role": "user", "content": "What are the key focus areas for our Q4 campaign?"},
        {"chat_id": chat1_id, "role": "assistant", "content": "Based on your previous campaigns, I recommend focusing on: 1) Holiday promotions, 2) Year-end deals, 3) Customer retention initiatives."},
        {"chat_id": chat2_id, "role": "user", "content": "Can you summarize the feedback from beta testers?"},
        {"chat_id": chat2_id, "role": "assistant", "content": "The beta testers have provided positive feedback overall, with suggestions for UI improvements and additional features."},
    ]
    
    for msg in messages:
        msg_id = str(uuid.uuid4())
        store["messages"][msg_id] = {
            "id": msg_id,
            **msg,
            "created_at": now - timedelta(hours=3),
        }
    
    # Update message counts
    for chat_id in [chat1_id, chat2_id]:
        count = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
        store["chats"][chat_id]["message_count"] = count
    
    # Create favorites
    agent_ids = list(store["agents"].keys())[:2]
    for agent_id in agent_ids:
        fav_id = str(uuid.uuid4())
        agent = store["agents"].get(agent_id)
        store["favorites"][fav_id] = {
            "id": fav_id,
            "user_id": user_id,
            "agent_id": agent_id,
            "agent": agent,
            "created_at": now - timedelta(days=5),
        }
    
    # Create notifications
    notifications = [
        {"title": "New Agent Available", "message": "Check out the new DataInsight Analyzer agent!", "type": "info", "is_read": False},
        {"title": "Project Update", "message": "Your Marketing Campaign Q4 project has new activity.", "type": "success", "is_read": False},
        {"title": "Task Due Soon", "message": "You have a task due tomorrow: Review campaign metrics", "type": "warning", "is_read": True},
    ]
    
    for notif in notifications:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": user_id,
            **notif,
            "link": None,
            "created_at": now - timedelta(hours=12),
        }
    
    # Create connectors
    connectors = [
        {
            "name": "Google Drive",
            "description": "Connect to Google Drive for file storage and retrieval",
            "type": "file_storage",
            "is_available": True,
            "configuration_schema": {"client_id": "string", "client_secret": "string"},
        },
        {
            "name": "PostgreSQL",
            "description": "Connect to PostgreSQL databases for data queries",
            "type": "database",
            "is_available": True,
            "configuration_schema": {"host": "string", "port": "integer", "database": "string"},
        },
        {
            "name": "Salesforce API",
            "description": "Integrate with Salesforce CRM",
            "type": "api",
            "is_available": True,
            "configuration_schema": {"api_key": "string", "instance_url": "string"},
        },
        {
            "name": "AWS S3",
            "description": "Connect to AWS S3 buckets for data storage",
            "type": "data_source",
            "is_available": False,
            "configuration_schema": {"access_key": "string", "secret_key": "string", "bucket": "string"},
        },
    ]
    
    for conn in connectors:
        conn_id = str(uuid.uuid4())
        store["connectors"][conn_id] = {
            "id": conn_id,
            **conn,
            "icon_url": None,
            "created_at": now,
        }
    
    # Create worklist items
    worklist_items = [
        {
            "title": "Review campaign metrics",
            "description": "Analyze Q3 campaign performance data",
            "status": "pending",
            "priority": "high",
            "due_date": (date.today() + timedelta(days=1)),
            "project_id": project1_id,
        },
        {
            "title": "Prepare beta launch checklist",
            "description": "Create comprehensive checklist for beta release",
            "status": "in_progress",
            "priority": "medium",
            "due_date": (date.today() + timedelta(days=3)),
            "project_id": project2_id,
        },
        {
            "title": "Update documentation",
            "description": "Update API documentation with new endpoints",
            "status": "pending",
            "priority": "low",
            "due_date": (date.today() + timedelta(days=7)),
            "project_id": None,
        },
        {
            "title": "Team sync meeting",
            "description": "Weekly sync with development team",
            "status": "completed",
            "priority": "medium",
            "due_date": (date.today() - timedelta(days=1)),
            "project_id": None,
        },
    ]
    
    for item in worklist_items:
        item_id = str(uuid.uuid4())
        project_name = None
        if item.get("project_id"):
            project = store["projects"].get(item["project_id"], {})
            project_name = project.get("name")
        store["worklist_items"][item_id] = {
            "id": item_id,
            **item,
            "project_name": project_name,
            "assigned_to_id": user_id,
            "created_at": now - timedelta(days=3),
            "updated_at": now,
        }