"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import UploadFile

from src.database import get_store
from src.schemas import (
    AgentCreateRequest, AgentUpdateRequest,
    CategoryCreateRequest, CategoryUpdateRequest,
    UserUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest, ChatMessageCreateRequest,
    FavoriteCreateRequest,
    WorklistItemCreateRequest, WorklistItemUpdateRequest,
)

# Collection keys
USERS = "users"
CATEGORIES = "categories"
AGENTS = "agents"
PROJECTS = "projects"
CHATS = "chats"
CHAT_MESSAGES = "chat_messages"
FAVORITES = "favorites"
NOTIFICATIONS = "notifications"
WORKLIST_ITEMS = "worklist_items"
CONNECTORS = "connectors"
FILE_UPLOADS = "file_uploads"
QUICK_ACTIONS = "quick_actions"
PROMOTIONAL_CARDS = "promotional_cards"
VALUE_PROPOSITIONS = "value_propositions"

# Default user ID for simulating authentication
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _now() -> datetime:
    return datetime.utcnow()


def _get_category_name(store: dict[str, Any], category_id: str) -> Optional[str]:
    category = store[CATEGORIES].get(category_id)
    return category["name"] if category else None


def _get_project_name(store: dict[str, Any], project_id: str) -> Optional[str]:
    project = store[PROJECTS].get(project_id)
    return project["name"] if project else None


def _get_agent_name(store: dict[str, Any], agent_id: str) -> Optional[str]:
    agent = store[AGENTS].get(agent_id)
    return agent["name"] if agent else None


def _count_agents_in_category(store: dict[str, Any], category_id: str) -> int:
    return sum(1 for a in store[AGENTS].values() if a.get("category_id") == category_id and a.get("status") == "active")


def _count_chats_in_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for c in store[CHATS].values() if c.get("project_id") == project_id)


def _is_agent_favorited(store: dict[str, Any], agent_id: str) -> bool:
    return any(f["agent_id"] == agent_id and f.get("user_id") == DEFAULT_USER_ID for f in store[FAVORITES].values())


def _get_pricing_type(price: float) -> str:
    if price == 0:
        return "free"
    elif price < 50:
        return "freemium"
    elif price < 500:
        return "paid"
    else:
        return "enterprise"


# ==================== AGENTS ====================

def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> Optional[dict]:
    if data.category_id not in store[CATEGORIES]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "category_id": data.category_id,
        "owner_id": DEFAULT_USER_ID,
        "price": data.price or 0,
        "rating": None,
        "capabilities": data.capabilities or [],
        "icon_url": data.icon_url,
        "status": "pending",
        "configuration_schema": data.configuration_schema,
        "created_at": now,
        "updated_at": now,
    }
    store[AGENTS][record_id] = record
    return _enrich_agent(store, record)


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    record = store[AGENTS].get(agent_id)
    if not record:
        return None
    return _enrich_agent(store, record)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store[AGENTS].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_agent(store, record)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store[AGENTS]:
        return False
    del store[AGENTS][agent_id]
    return True


def list_agents(store: dict[str, Any], search: str = None, category_id: str = None,
                status: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AGENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()]
    
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_agent(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    return {
        **agent,
        "category_name": _get_category_name(store, agent.get("category_id", "")),
        "owner_name": store[USERS].get(agent.get("owner_id", ""), {}).get("name"),
        "is_favorited": _is_agent_favorited(store, agent["id"]),
    }


# ==================== CATEGORIES ====================

def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES][record_id] = record
    return _enrich_category(store, record)


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    record = store[CATEGORIES].get(category_id)
    if not record:
        return None
    return _enrich_category(store, record)


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    record = store[CATEGORIES].get(category_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_category(store, record)


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[CATEGORIES]:
        return False
    del store[CATEGORIES][category_id]
    return True


def list_categories(store: dict[str, Any]) -> dict:
    items = list(store[CATEGORIES].values())
    enriched = [_enrich_category(store, i) for i in items]
    return {"items": enriched}


def _enrich_category(store: dict[str, Any], category: dict) -> dict:
    return {
        **category,
        "agent_count": _count_agents_in_category(store, category["id"]),
    }


# ==================== USERS ====================

def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    return store[USERS].get(DEFAULT_USER_ID)


def update_current_user(store: dict[str, Any], data: UserUpdateRequest) -> Optional[dict]:
    record = store[USERS].get(DEFAULT_USER_ID)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    return record


# ==================== PROJECTS ====================

def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "owner_id": DEFAULT_USER_ID,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[PROJECTS].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store[PROJECTS].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS]:
        return False
    del store[PROJECTS][project_id]
    return True


def list_projects(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [p for p in store[PROJECTS].values() if p.get("owner_id") == DEFAULT_USER_ID]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_project(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "chat_count": _count_chats_in_project(store, project["id"]),
    }


# ==================== CHATS ====================

def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    title = data.initial_message[:50] + "..." if len(data.initial_message) > 50 else data.initial_message
    
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "user_id": DEFAULT_USER_ID,
        "archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[CHATS][record_id] = record
    
    # Create initial message
    msg_id = str(uuid.uuid4())
    user_message = {
        "id": msg_id,
        "chat_id": record_id,
        "role": "user",
        "content": data.initial_message,
        "created_at": now,
    }
    store[CHAT_MESSAGES][msg_id] = user_message
    
    # Create assistant response
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": record_id,
        "role": "assistant",
        "content": f"Hello! I'm here to help you. You mentioned: \"{data.initial_message[:100]}{'...' if len(data.initial_message) > 100 else ''}\". How can I assist you further?",
        "created_at": now,
    }
    store[CHAT_MESSAGES][assistant_msg_id] = assistant_message
    
    return _enrich_chat(store, record)


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store[CHATS].get(chat_id)
    if not record:
        return None
    
    messages = [m for m in store[CHAT_MESSAGES].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    
    enriched = _enrich_chat(store, record)
    enriched["messages"] = messages
    return enriched


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store[CHATS]:
        return False
    del store[CHATS][chat_id]
    # Delete associated messages
    msg_ids = [m["id"] for m in store[CHAT_MESSAGES].values() if m.get("chat_id") == chat_id]
    for msg_id in msg_ids:
        del store[CHAT_MESSAGES][msg_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, archived: bool) -> Optional[dict]:
    record = store[CHATS].get(chat_id)
    if not record:
        return None
    record["archived"] = archived
    record["updated_at"] = _now()
    if archived:
        record["archived_at"] = _now()
    return _enrich_chat(store, record)


def list_chats(store: dict[str, Any], project_id: str = None, archived: bool = False,
               page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store[CHATS].values() if c.get("user_id") == DEFAULT_USER_ID and c.get("archived") == archived]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_chat(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreateRequest) -> Optional[dict]:
    chat = store[CHATS].get(chat_id)
    if not chat:
        return None
    
    now = _now()
    
    # Create user message
    msg_id = str(uuid.uuid4())
    user_message = {
        "id": msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "files": [],
        "created_at": now,
    }
    
    if data.file_ids:
        user_message["files"] = [store[FILE_UPLOADS].get(fid) for fid in data.file_ids if store[FILE_UPLOADS].get(fid)]
    
    store[CHAT_MESSAGES][msg_id] = user_message
    
    # Create assistant response
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I understand you're asking about: \"{data.content[:100]}{'...' if len(data.content) > 100 else ''}\". I'm processing your request and will provide a detailed response shortly.",
        "files": [],
        "created_at": now,
    }
    store[CHAT_MESSAGES][assistant_msg_id] = assistant_message
    
    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now
    
    return assistant_message


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    return {
        **chat,
        "project_name": _get_project_name(store, chat.get("project_id", "")) if chat.get("project_id") else None,
        "agent_name": _get_agent_name(store, chat.get("agent_id", "")) if chat.get("agent_id") else None,
    }


# ==================== FAVORITES ====================

def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest) -> Optional[dict]:
    agent = store[AGENTS].get(data.agent_id)
    if not agent:
        return None
    
    # Check if already favorited
    existing = next((f for f in store[FAVORITES].values() 
                    if f.get("agent_id") == data.agent_id and f.get("user_id") == DEFAULT_USER_ID), None)
    if existing:
        return _enrich_favorite(store, existing)
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "agent_id": data.agent_id,
        "created_at": now,
    }
    store[FAVORITES][record_id] = record
    return _enrich_favorite(store, record)


def remove_favorite(store: dict[str, Any], agent_id: str) -> bool:
    fav = next((f for f in store[FAVORITES].values() 
               if f.get("agent_id") == agent_id and f.get("user_id") == DEFAULT_USER_ID), None)
    if not fav:
        return False
    del store[FAVORITES][fav["id"]]
    return True


def list_favorites(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store[FAVORITES].values() if f.get("user_id") == DEFAULT_USER_ID]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_favorite(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _enrich_favorite(store: dict[str, Any], favorite: dict) -> dict:
    agent = store[AGENTS].get(favorite.get("agent_id", ""))
    return {
        **favorite,
        "agent": _enrich_agent(store, agent) if agent else None,
    }


# ==================== NOTIFICATIONS ====================

def list_notifications(store: dict[str, Any], unread_only: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store[NOTIFICATIONS].values() if n.get("user_id") == DEFAULT_USER_ID]
    
    if unread_only:
        items = [i for i in items if not i.get("read")]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    unread_count = sum(1 for n in store[NOTIFICATIONS].values() 
                      if n.get("user_id") == DEFAULT_USER_ID and not n.get("read"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        },
        "unread_count": unread_count
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store[NOTIFICATIONS].get(notification_id)
    if not record:
        return None
    record["read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for n in store[NOTIFICATIONS].values():
        if n.get("user_id") == DEFAULT_USER_ID and not n.get("read"):
            n["read"] = True
            count += 1
    return {"updated_count": count}


# ==================== DASHBOARD ====================

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    agents = list(store[AGENTS].values())
    projects = [p for p in store[PROJECTS].values() if p.get("owner_id") == DEFAULT_USER_ID]
    chats = [c for c in store[CHATS].values() if c.get("user_id") == DEFAULT_USER_ID]
    favorites = [f for f in store[FAVORITES].values() if f.get("user_id") == DEFAULT_USER_ID]
    
    recent_activity = []
    
    # Get recent chats
    recent_chats = sorted(chats, key=lambda c: c.get("created_at") or "", reverse=True)[:3]
    for chat in recent_chats:
        recent_activity.append({
            "id": chat["id"],
            "type": "chat_created",
            "description": f"Started chat: {chat['title']}",
            "timestamp": chat["created_at"]
        })
    
    # Get recent favorites
    recent_favs = sorted(favorites, key=lambda f: f.get("created_at") or "", reverse=True)[:2]
    for fav in recent_favs:
        agent = store[AGENTS].get(fav.get("agent_id", ""))
        if agent:
            recent_activity.append({
                "id": fav["id"],
                "type": "favorite_added",
                "description": f"Added {agent['name']} to favorites",
                "timestamp": fav["created_at"]
            })
    
    recent_activity.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    
    return {
        "total_agents": len([a for a in agents if a.get("status") == "active"]),
        "active_projects": len(projects),
        "total_chats": len(chats),
        "favorite_count": len(favorites),
        "recent_activity": recent_activity[:5]
    }


# ==================== WORKLIST ====================

def create_worklist_item(store: dict[str, Any], data: WorklistItemCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "user_id": DEFAULT_USER_ID,
        "project_id": data.project_id,
        "status": "pending",
        "priority": data.priority or "medium",
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store[WORKLIST_ITEMS][record_id] = record
    return _enrich_worklist_item(store, record)


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    record = store[WORKLIST_ITEMS].get(item_id)
    if not record:
        return None
    return _enrich_worklist_item(store, record)


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    record = store[WORKLIST_ITEMS].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_worklist_item(store, record)


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store[WORKLIST_ITEMS]:
        return False
    del store[WORKLIST_ITEMS][item_id]
    return True


def list_worklist_items(store: dict[str, Any], status: str = None, priority: str = None,
                        sort_by: str = "due_date", order: str = "asc",
                        page: int = 1, page_size: int = 20) -> dict:
    items = [w for w in store[WORKLIST_ITEMS].values() if w.get("user_id") == DEFAULT_USER_ID]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if not reverse else "~"
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_worklist_item(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _enrich_worklist_item(store: dict[str, Any], item: dict) -> dict:
    is_overdue = False
    if item.get("due_date") and item.get("status") != "completed":
        due = item["due_date"]
        if isinstance(due, date):
            is_overdue = due < date.today()
    
    return {
        **item,
        "project_name": _get_project_name(store, item.get("project_id", "")) if item.get("project_id") else None,
        "is_overdue": is_overdue,
    }


# ==================== CONNECTORS ====================

def list_connectors(store: dict[str, Any], connector_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CONNECTORS].values())
    
    if connector_type:
        items = [i for i in items if i.get("type") == connector_type]
    
    items.sort(key=lambda i: i.get("name") or "")
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    return store[CONNECTORS].get(connector_id)


# ==================== FILE UPLOADS ====================

def upload_file(store: dict[str, Any], file: UploadFile, chat_id: str = None) -> Optional[dict]:
    record_id = str(uuid.uuid4())
    now = _now()
    
    # Read file content (in real app, would store to cloud storage)
    content = file.file.read()
    file.file.seek(0)
    
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "chat_id": chat_id,
        "filename": file.filename,
        "content_type": file.content_type or "application/octet-stream",
        "size": len(content),
        "storage_path": f"/uploads/{record_id}/{file.filename}",
        "url": f"/api/v1/files/{record_id}",
        "created_at": now,
    }
    store[FILE_UPLOADS][record_id] = record
    return record


# ==================== MARKETPLACE ====================

def get_featured_agents(store: dict[str, Any], limit: int = 3) -> dict:
    agents = [a for a in store[AGENTS].values() if a.get("status") == "active"]
    agents.sort(key=lambda a: (a.get("rating") or 0, a.get("usage_count") or 0), reverse=True)
    
    featured = []
    for agent in agents[:limit]:
        featured.append({
            "id": agent["id"],
            "name": agent["name"],
            "description": agent["description"][:500] if agent.get("description") else "",
            "icon": agent.get("icon_url") or "agent-default",
            "category_name": _get_category_name(store, agent.get("category_id", "")) or "General",
            "average_rating": agent.get("rating"),
            "usage_count": agent.get("usage_count") or 0,
        })
    
    return {"items": featured}


def search_marketplace(store: dict[str, Any], q: str = None, category_id: str = None,
                       min_rating: float = None, pricing_type: str = None,
                       sort_by: str = "relevance", order: str = "desc",
                       page: int = 1, page_size: int = 12) -> dict:
    items = [a for a in store[AGENTS].values() if a.get("status") == "active"]
    
    if q:
        q_lower = q.lower()
        items = [i for i in items if q_lower in i.get("name", "").lower() 
                 or q_lower in i.get("description", "").lower()
                 or any(q_lower in c.lower() for c in (i.get("capabilities") or []))]
    
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    if min_rating is not None:
        items = [i for i in items if (i.get("rating") or 0) >= min_rating]
    
    if pricing_type:
        items = [i for i in items if _get_pricing_type(i.get("price") or 0) == pricing_type]
    
    reverse = (order == "desc")
    
    if sort_by == "relevance" and q:
        def relevance_score(item):
            score = 0
            if q.lower() in item.get("name", "").lower():
                score += 10
            if q.lower() in item.get("description", "").lower():
                score += 5
            return score
        items.sort(key=relevance_score, reverse=True)
    elif sort_by == "rating":
        items.sort(key=lambda i: i.get("rating") or 0, reverse=reverse)
    elif sort_by == "popularity":
        items.sort(key=lambda i: i.get("usage_count") or 0, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or "", reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name") or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    marketplace_items = []
    for item in paginated:
        marketplace_items.append({
            "id": item["id"],
            "name": item["name"],
            "description": item.get("description", "")[:1000],
            "category_id": item.get("category_id", ""),
            "category_name": _get_category_name(store, item.get("category_id", "")) or "General",
            "pricing_type": _get_pricing_type(item.get("price") or 0),
            "average_rating": item.get("rating"),
            "review_count": item.get("review_count") or 0,
            "usage_count": item.get("usage_count") or 0,
            "is_favorited": _is_agent_favorited(store, item["id"]),
            "thumbnail_url": item.get("icon_url"),
            "created_at": item.get("created_at"),
        })
    
    return {
        "items": marketplace_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_search_suggestions(store: dict[str, Any], q: str, limit: int = 5) -> dict:
    q_lower = q.lower()
    suggestions = []
    
    # Search agents
    for agent in store[AGENTS].values():
        if agent.get("status") != "active":
            continue
        if q_lower in agent.get("name", "").lower():
            suggestions.append({
                "text": agent["name"],
                "type": "agent",
                "agent_id": agent["id"]
            })
    
    # Search categories
    for category in store[CATEGORIES].values():
        if q_lower in category.get("name", "").lower():
            suggestions.append({
                "text": category["name"],
                "type": "category",
                "agent_id": None
            })
    
    # Search capabilities
    seen_caps = set()
    for agent in store[AGENTS].values():
        for cap in (agent.get("capabilities") or []):
            if q_lower in cap.lower() and cap not in seen_caps:
                seen_caps.add(cap)
                suggestions.append({
                    "text": cap,
                    "type": "capability",
                    "agent_id": None
                })
    
    return {"suggestions": suggestions[:limit]}


def get_quick_actions(store: dict[str, Any]) -> dict:
    items = [qa for qa in store[QUICK_ACTIONS].values() if qa.get("is_active", True)]
    items.sort(key=lambda i: i.get("display_order") or 0)
    return {"items": items}


def get_recent_chats(store: dict[str, Any], limit: int = 5) -> dict:
    chats = [c for c in store[CHATS].values() 
             if c.get("user_id") == DEFAULT_USER_ID and not c.get("archived")]
    chats.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    
    recent = []
    for chat in chats[:limit]:
        # Get last message preview
        messages = [m for m in store[CHAT_MESSAGES].values() if m.get("chat_id") == chat["id"]]
        messages.sort(key=lambda m: m.get("created_at") or "", reverse=True)
        preview = messages[0]["content"][:100] if messages else None
        
        recent.append({
            "id": chat["id"],
            "title": chat["title"],
            "preview": preview,
            "project_id": chat.get("project_id"),
            "project_name": _get_project_name(store, chat.get("project_id", "")) if chat.get("project_id") else None,
            "last_message_at": chat.get("last_message_at") or chat.get("created_at"),
        })
    
    return {"items": recent}


def get_archived_chats(store: dict[str, Any], page: int = 1, page_size: int = 10) -> dict:
    chats = [c for c in store[CHATS].values() 
             if c.get("user_id") == DEFAULT_USER_ID and c.get("archived")]
    chats.sort(key=lambda c: c.get("archived_at") or c.get("updated_at") or "", reverse=True)
    
    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]
    
    archived = []
    for chat in paginated:
        archived.append({
            "id": chat["id"],
            "title": chat["title"],
            "project_name": _get_project_name(store, chat.get("project_id", "")) if chat.get("project_id") else None,
            "archived_at": chat.get("archived_at") or chat.get("updated_at"),
        })
    
    return {
        "items": archived,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_home(store: dict[str, Any]) -> dict:
    hero_content = {
        "title": "Reinvent",
        "subtitle": "What's Next.",
        "chat_placeholder": "Ask anything..."
    }
    
    value_props = [vp for vp in store[VALUE_PROPOSITIONS].values() if vp.get("is_active", True)]
    value_props.sort(key=lambda v: v.get("display_order") or 0)
    
    featured_cats = get_featured_categories(store, limit=6)["categories"]
    
    return {
        "hero_content": hero_content,
        "value_propositions": value_props,
        "featured_categories": featured_cats
    }


def get_featured_categories(store: dict[str, Any], limit: int = 6) -> dict:
    categories = []
    for cat in store[CATEGORIES].values():
        agent_count = _count_agents_in_category(store, cat["id"])
        if agent_count > 0:
            categories.append({
                "id": cat["id"],
                "name": cat["name"],
                "description": cat.get("description"),
                "agent_count": agent_count,
                "icon": cat.get("icon"),
            })
    
    categories.sort(key=lambda c: c["agent_count"], reverse=True)
    return {"categories": categories[:limit]}


def get_promotional_content(store: dict[str, Any]) -> dict:
    cards = [pc for pc in store[PROMOTIONAL_CARDS].values() if pc.get("is_active", True)]
    cards.sort(key=lambda c: c.get("display_order") or 0)
    return {"cards": cards}


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS]:
        return  # Already seeded
    
    now = _now()
    
    # Create default user
    store[USERS][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Developer",
        "avatar_url": None,
        "created_at": now,
    }
    
    # Create categories
    cat_ids = {}
    categories_data = [
        {"name": "Data Analysis", "description": "AI agents for data processing and insights", "icon": "chart-bar"},
        {"name": "Content Creation", "description": "AI agents for generating written content", "icon": "document-text"},
        {"name": "Code Assistant", "description": "AI agents for coding and development", "icon": "code"},
        {"name": "Customer Service", "description": "AI agents for customer support", "icon": "chat-bubble"},
        {"name": "Research", "description": "AI agents for research and discovery", "icon": "search"},
    ]
    
    for cat_data in categories_data:
        cat_id = str(uuid.uuid4())
        cat_ids[cat_data["name"]] = cat_id
        store[CATEGORIES][cat_id] = {
            "id": cat_id,
            "name": cat_data["name"],
            "description": cat_data["description"],
            "icon": cat_data["icon"],
            "created_at": now,
            "updated_at": now,
        }
    
    # Create agents
    agents_data = [
        {
            "name": "DataInsight Pro",
            "description": "Advanced data analysis agent that transforms raw data into actionable insights. Supports multiple data formats and provides visualization recommendations.",
            "category": "Data Analysis",
            "price": 29.99,
            "rating": 4.8,
            "capabilities": ["CSV Analysis", "Data Visualization", "Statistical Analysis", "Trend Detection"],
            "status": "active",
            "usage_count": 1250,
        },
        {
            "name": "ContentGenius",
            "description": "AI-powered content creation assistant that generates high-quality articles, blog posts, and marketing copy tailored to your brand voice.",
            "category": "Content Creation",
            "price": 0,
            "rating": 4.5,
            "capabilities": ["Blog Writing", "SEO Optimization", "Social Media Content", "Email Copy"],
            "status": "active",
            "usage_count": 2100,
        },
        {
            "name": "CodePilot",
            "description": "Your intelligent coding companion that helps with code review, debugging, and generating boilerplate code across multiple programming languages.",
            "category": "Code Assistant",
            "price": 49.99,
            "rating": 4.9,
            "capabilities": ["Code Review", "Bug Detection", "Code Generation", "Documentation"],
            "status": "active",
            "usage_count": 3500,
        },
        {
            "name": "SupportBot Elite",
            "description": "Enterprise-grade customer service agent that handles inquiries, resolves issues, and provides 24/7 support with human-like conversations.",
            "category": "Customer Service",
            "price": 199.99,
            "rating": 4.7,
            "capabilities": ["Ticket Management", "FAQ Responses", "Escalation Handling", "Multi-language Support"],
            "status": "active",
            "usage_count": 890,
        },
        {
            "name": "ResearchBot",
            "description": "Intelligent research assistant that scours academic papers, web sources, and databases to compile comprehensive research reports.",
            "category": "Research",
            "price": 15.99,
            "rating": 4.6,
            "capabilities": ["Literature Review", "Citation Management", "Summary Generation", "Fact Checking"],
            "status": "active",
            "usage_count": 620,
        },
    ]
    
    for agent_data in agents_data:
        agent_id = str(uuid.uuid4())
        store[AGENTS][agent_id] = {
            "id": agent_id,
            "name": agent_data["name"],
            "description": agent_data["description"],
            "category_id": cat_ids[agent_data["category"]],
            "owner_id": DEFAULT_USER_ID,
            "price": agent_data["price"],
            "rating": agent_data["rating"],
            "capabilities": agent_data["capabilities"],
            "icon_url": None,
            "status": agent_data["status"],
            "configuration_schema": None,
            "usage_count": agent_data["usage_count"],
            "review_count": agent_data["usage_count"] // 10,
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
    
    # Create projects
    projects_data = [
        {"name": "Q4 Marketing Campaign", "description": "Marketing initiative for Q4 product launch"},
        {"name": "API Integration", "description": "Third-party API integration project"},
        {"name": "Customer Research", "description": "Research on customer satisfaction and feedback"},
    ]
    
    project_ids = []
    for proj_data in projects_data:
        proj_id = str(uuid.uuid4())
        project_ids.append(proj_id)
        store[PROJECTS][proj_id] = {
            "id": proj_id,
            "name": proj_data["name"],
            "description": proj_data["description"],
            "owner_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=14),
            "updated_at": now,
        }
    
    # Create chats
    chats_data = [
        {"title": "Help with data analysis", "project_id": project_ids[0]},
        {"title": "Code review request", "project_id": project_ids[1]},
        {"title": "Content ideas brainstorm", "project_id": None},
    ]
    
    for chat_data in chats_data:
        chat_id = str(uuid.uuid4())
        store[CHATS][chat_id] = {
            "id": chat_id,
            "title": chat_data["title"],
            "project_id": chat_data["project_id"],
            "agent_id": None,
            "user_id": DEFAULT_USER_ID,
            "archived": False,
            "last_message_at": now - timedelta(hours=2),
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(hours=2),
        }
        
        # Add messages
        msg1_id = str(uuid.uuid4())
        store[CHAT_MESSAGES][msg1_id] = {
            "id": msg1_id,
            "chat_id": chat_id,
            "role": "user",
            "content": f"I need help with {chat_data['title'].lower()}",
            "created_at": now - timedelta(hours=3),
        }
        
        msg2_id = str(uuid.uuid4())
        store[CHAT_MESSAGES][msg2_id] = {
            "id": msg2_id,
            "chat_id": chat_id,
            "role": "assistant",
            "content": "I'd be happy to help you with that! Could you provide more details about what you're working on?",
            "created_at": now - timedelta(hours=2),
        }
    
    # Create notifications
    notifications_data = [
        {"type": "info", "title": "Welcome!", "message": "Welcome to AI Marketplace. Explore our agents to get started."},
        {"type": "success", "title": "Agent Added", "message": "CodePilot has been successfully added to your workspace."},
        {"type": "warning", "title": "Subscription Expiring", "message": "Your premium subscription will expire in 7 days."},
    ]
    
    for notif_data in notifications_data:
        notif_id = str(uuid.uuid4())
        store[NOTIFICATIONS][notif_id] = {
            "id": notif_id,
            "user_id": DEFAULT_USER_ID,
            "type": notif_data["type"],
            "title": notif_data["title"],
            "message": notif_data["message"],
            "read": False,
            "link": None,
            "created_at": now - timedelta(days=1),
        }
    
    # Create worklist items
    worklist_data = [
        {"title": "Review AI agent proposals", "description": "Review and approve new AI agents for the marketplace", "priority": "high", "due_date": date.today() + timedelta(days=3)},
        {"title": "Update documentation", "description": "Update API documentation with new endpoints", "priority": "medium", "due_date": date.today() + timedelta(days=7)},
        {"title": "Customer feedback analysis", "description": "Analyze Q3 customer feedback data", "priority": "low", "due_date": date.today() + timedelta(days=14)},
    ]
    
    for wl_data in worklist_data:
        wl_id = str(uuid.uuid4())
        store[WORKLIST_ITEMS][wl_id] = {
            "id": wl_id,
            "title": wl_data["title"],
            "description": wl_data["description"],
            "user_id": DEFAULT_USER_ID,
            "project_id": project_ids[0] if wl_data["priority"] == "high" else None,
            "status": "pending",
            "priority": wl_data["priority"],
            "due_date": wl_data["due_date"],
            "created_at": now - timedelta(days=5),
            "updated_at": now,
        }
    
    # Create connectors
    connectors_data = [
        {"name": "Google Sheets", "description": "Connect to Google Sheets for data import/export", "type": "data_source", "status": "available"},
        {"name": "Slack", "description": "Integrate with Slack for notifications and commands", "type": "api", "status": "available"},
        {"name": "PostgreSQL", "description": "Connect to PostgreSQL databases", "type": "database", "status": "available"},
        {"name": "Dropbox", "description": "Access files from Dropbox", "type": "file", "status": "coming_soon"},
    ]
    
    for conn_data in connectors_data:
        conn_id = str(uuid.uuid4())
        store[CONNECTORS][conn_id] = {
            "id": conn_id,
            "name": conn_data["name"],
            "description": conn_data["description"],
            "type": conn_data["type"],
            "icon_url": None,
            "status": conn_data["status"],
            "configuration_schema": None,
            "created_at": now,
        }
    
    # Create quick actions
    quick_actions_data = [
        {"title": "Surface white-space", "description": "Identify untapped market opportunities and gaps in your strategy", "icon": "dataflow-01", "action_type": "start_chat", "display_order": 0},
        {"title": "Identify next-wave reinvention", "description": "Discover emerging trends and transformation opportunities", "icon": "stars-01", "action_type": "start_chat", "display_order": 1},
        {"title": "Analyze competitors", "description": "Get comprehensive competitive intelligence and insights", "icon": "chart-bar", "action_type": "start_chat", "display_order": 2},
        {"title": "Browse all agents", "description": "Explore our full catalog of AI agents", "icon": "grid", "action_type": "browse_category", "display_order": 3},
    ]
    
    for qa_data in quick_actions_data:
        qa_id = str(uuid.uuid4())
        store[QUICK_ACTIONS][qa_id] = {
            "id": qa_id,
            "title": qa_data["title"],
            "description": qa_data["description"],
            "icon": qa_data["icon"],
            "action_type": qa_data["action_type"],
            "action_payload": None,
            "display_order": qa_data["display_order"],
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create value propositions
    value_props_data = [
        {"title": "AI-Powered Insights", "description": "Leverage cutting-edge AI to transform your data into actionable insights", "icon": "lightbulb", "display_order": 0},
        {"title": "Seamless Integration", "description": "Connect with your existing tools and workflows effortlessly", "icon": "puzzle", "display_order": 1},
        {"title": "Enterprise Security", "description": "Bank-grade security to keep your data safe and compliant", "icon": "shield-check", "display_order": 2},
    ]
    
    for vp_data in value_props_data:
        vp_id = str(uuid.uuid4())
        store[VALUE_PROPOSITIONS][vp_id] = {
            "id": vp_id,
            "title": vp_data["title"],
            "description": vp_data["description"],
            "icon": vp_data["icon"],
            "display_order": vp_data["display_order"],
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create promotional cards
    promo_cards_data = [
        {"title": "New: CodePilot 2.0", "description": "Experience the next generation of AI-assisted coding with improved context understanding", "icon": "rocket", "action_url": "/agents/codepilot", "display_order": 0},
        {"title": "Enterprise Plan", "description": "Unlock unlimited access and priority support for your team", "icon": "building", "action_url": "/pricing", "display_order": 1},
    ]
    
    for pc_data in promo_cards_data:
        pc_id = str(uuid.uuid4())
        store[PROMOTIONAL_CARDS][pc_id] = {
            "id": pc_id,
            "title": pc_data["title"],
            "description": pc_data["description"],
            "icon": pc_data["icon"],
            "action_url": pc_data["action_url"],
            "display_order": pc_data["display_order"],
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
    
    # Add some favorites
    agent_ids = list(store[AGENTS].keys())
    if agent_ids:
        fav_id = str(uuid.uuid4())
        store[FAVORITES][fav_id] = {
            "id": fav_id,
            "user_id": DEFAULT_USER_ID,
            "agent_id": agent_ids[0],
            "created_at": now - timedelta(days=3),
        }