"""Core business logic for AI Marketplace API."""
import uuid
from datetime import datetime, timedelta, date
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
    AgentDraftCreateRequest,
    AgentIdentityUpdateRequest, AgentInstructionsUpdateRequest,
)


# ============== AGENTS ==============
def list_agents(store: dict[str, Any], search: str = None, category_id: str = None,
                is_featured: bool = None, status: str = None, sort_by: str = "created_at",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()
                 or search_lower in str(i.get("description", "")).lower()]
    
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        _enrich_agent(store, item)
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_agent(store: dict[str, Any], data: AgentCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "is_featured": False,
        "rating": 0.0,
        "usage_count": 0,
        "creator_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    _enrich_agent(store, record)
    return record


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if agent:
        _enrich_agent(store, agent)
    return agent


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    _enrich_agent(store, record)
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    return True


def _enrich_agent(store: dict[str, Any], agent: dict) -> None:
    category = store["categories"].get(agent.get("category_id"))
    agent["category_name"] = category["name"] if category else None
    user = store["users"].get(agent.get("creator_id"))
    agent["creator_name"] = user["name"] if user else None


# ============== CATEGORIES ==============
def list_categories(store: dict[str, Any]) -> dict:
    items = list(store["categories"].values())
    for item in items:
        item["agent_count"] = sum(1 for a in store["agents"].values() if a.get("category_id") == item["id"])
    return {"items": items}


def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "agent_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["categories"][record_id] = record
    return record


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store["categories"].get(category_id)
    if category:
        category["agent_count"] = sum(1 for a in store["agents"].values() if a.get("category_id") == category_id)
    return category


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    record = store["categories"].get(category_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["agent_count"] = sum(1 for a in store["agents"].values() if a.get("category_id") == category_id)
    return record


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store["categories"]:
        return False
    del store["categories"][category_id]
    return True


# ============== USERS ==============
def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


# ============== PROJECTS ==============
def list_projects(store: dict[str, Any], user_id: str, search: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [p for p in store["projects"].values() if p.get("owner_id") == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        item["chat_count"] = sum(1 for c in store["chats"].values() if c.get("project_id") == item["id"])
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "owner_id": user_id,
        "chat_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        project["chat_count"] = sum(1 for c in store["chats"].values() if c.get("project_id") == project_id)
    return project


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["chat_count"] = sum(1 for c in store["chats"].values() if c.get("project_id") == project_id)
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    return True


# ============== CHATS ==============
def list_chats(store: dict[str, Any], user_id: str, project_id: str = None,
               is_archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items = [i for i in items if i.get("is_archived") == is_archived]
    
    items.sort(key=lambda i: i.get("updated_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        _enrich_chat(store, item)
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_chat(store: dict[str, Any], data: ChatCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "user_id": user_id,
        "is_archived": False,
        "last_message_at": None,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        send_message(store, record_id, MessageCreateRequest(content=data.initial_message))
    
    _enrich_chat(store, record)
    return record


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if chat:
        _enrich_chat(store, chat)
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    to_delete = [m_id for m_id, m in store["messages"].items() if m.get("chat_id") == chat_id]
    for m_id in to_delete:
        del store["messages"][m_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()
    _enrich_chat(store, chat)
    return chat


def _enrich_chat(store: dict[str, Any], chat: dict) -> None:
    chat["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat["id"])
    project = store["projects"].get(chat.get("project_id"))
    chat["project_name"] = project["name"] if project else None


def send_message(store: dict[str, Any], chat_id: str, data: MessageCreateRequest) -> dict:
    now = datetime.utcnow()
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_msg
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I received your message: '{data.content}'. How can I help you further?",
        "created_at": datetime.utcnow(),
    }
    store["messages"][assistant_msg_id] = assistant_msg
    
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = assistant_msg["created_at"]
        chat["updated_at"] = assistant_msg["created_at"]
    
    return assistant_msg


# ============== FAVORITES ==============
def list_favorites(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        agent = store["agents"].get(item.get("agent_id"))
        if agent:
            _enrich_agent(store, agent)
            item["agent"] = agent
        else:
            item["agent"] = None
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "agent_id": data.agent_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    
    agent = store["agents"].get(data.agent_id)
    if agent:
        _enrich_agent(store, agent)
        record["agent"] = agent
    else:
        record["agent"] = None
    
    return record


def remove_favorite(store: dict[str, Any], user_id: str, agent_id: str) -> bool:
    to_remove = [f_id for f_id, f in store["favorites"].items()
                 if f.get("user_id") == user_id and f.get("agent_id") == agent_id]
    if not to_remove:
        return False
    for f_id in to_remove:
        del store["favorites"][f_id]
    return True


# ============== NOTIFICATIONS ==============
def list_notifications(store: dict[str, Any], user_id: str, is_read: bool = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    unread_count = sum(1 for n in store["notifications"].values()
                       if n.get("user_id") == user_id and not n.get("is_read"))
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        },
        "unread_count": unread_count
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for n in store["notifications"].values():
        if n.get("user_id") == user_id and not n.get("is_read"):
            n["is_read"] = True
            count += 1
    return count


# ============== CONNECTORS ==============
def list_connectors(store: dict[str, Any], connector_type: str = None) -> dict:
    items = list(store["connectors"].values())
    if connector_type:
        items = [i for i in items if i.get("type") == connector_type]
    return {"items": items}


def get_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    return store["connectors"].get(connector_id)


# ============== WORKLIST ==============
def list_worklist_items(store: dict[str, Any], user_id: str, status: str = None,
                        priority: str = None, sort_by: str = "due_date",
                        order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = [w for w in store["worklist_items"].values() if w.get("assigned_to_id") == user_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.max if not reverse else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        project = store["projects"].get(item.get("project_id"))
        item["project_name"] = project["name"] if project else None
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_worklist_item(store: dict[str, Any], data: WorklistItemCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": data.status or "pending",
        "priority": data.priority or "medium",
        "assigned_to_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][record_id] = record
    project = store["projects"].get(record.get("project_id"))
    record["project_name"] = project["name"] if project else None
    return record


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if item:
        project = store["projects"].get(item.get("project_id"))
        item["project_name"] = project["name"] if project else None
    return item


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    project = store["projects"].get(record.get("project_id"))
    record["project_name"] = project["name"] if project else None
    return record


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


# ============== DASHBOARD ==============
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    projects = [p for p in store["projects"].values() if p.get("owner_id") == user_id]
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    worklist = [w for w in store["worklist_items"].values()
                if w.get("assigned_to_id") == user_id and w.get("status") == "pending"]
    
    agent_ids = set()
    for chat in chats:
        agent_ids.add(chat.get("agent_id"))
    agent_ids.discard(None)
    
    recent_chats = sorted(chats, key=lambda c: c.get("updated_at") or "", reverse=True)[:5]
    for chat in recent_chats:
        _enrich_chat(store, chat)
    
    favorite_agents = []
    for fav in favorites[:5]:
        agent = store["agents"].get(fav.get("agent_id"))
        if agent:
            _enrich_agent(store, agent)
            favorite_agents.append(agent)
    
    return {
        "total_projects": len(projects),
        "total_chats": len(chats),
        "total_agents_used": len(agent_ids),
        "pending_worklist_items": len(worklist),
        "recent_chats": recent_chats,
        "favorite_agents": favorite_agents
    }


# ============== FILE UPLOAD ==============
async def upload_file(store: dict[str, Any], file, chat_id: str, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    content = await file.read()
    
    record = {
        "id": record_id,
        "filename": file.filename,
        "file_size": len(content),
        "mime_type": file.content_type or "application/octet-stream",
        "url": f"/files/{record_id}/{file.filename}",
        "chat_id": chat_id,
        "user_id": user_id,
        "created_at": now,
    }
    store["file_uploads"][record_id] = record
    return record


# ============== AGENT DRAFTS ==============
def create_agent_draft(store: dict[str, Any], user_id: str, data: AgentDraftCreateRequest) -> dict:
    draft_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    draft = {
        "id": draft_id,
        "user_id": user_id,
        "status": "in_progress",
        "current_step": 1,
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["agent_drafts"][draft_id] = draft
    
    identity_id = str(uuid.uuid4())
    identity = {
        "id": identity_id,
        "draft_id": draft_id,
        "name": data.name,
        "description": data.description,
        "icon_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agent_identities"][identity_id] = identity
    
    instruction_id = str(uuid.uuid4())
    instruction = {
        "id": instruction_id,
        "draft_id": draft_id,
        "template_id": None,
        "content": None,
        "purpose": None,
        "responsibilities": None,
        "behavior_guidelines": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agent_instructions"][instruction_id] = instruction
    
    _calculate_completion(store, draft_id)
    return _build_draft_response(store, draft_id)


def list_agent_drafts(store: dict[str, Any], user_id: str, status: str = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = [d for d in store["agent_drafts"].values() if d.get("user_id") == user_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("updated_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = [_build_draft_response(store, d["id"]) for d in paginated]
    
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_agent_draft(store: dict[str, Any], draft_id: str, user_id: str) -> Optional[dict]:
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft.get("user_id") != user_id:
        return None
    return _build_draft_response(store, draft_id)


def delete_agent_draft(store: dict[str, Any], draft_id: str, user_id: str) -> bool:
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft.get("user_id") != user_id:
        return False
    
    del store["agent_drafts"][draft_id]
    
    to_delete_identity = [i_id for i_id, i in store["agent_identities"].items() if i.get("draft_id") == draft_id]
    for i_id in to_delete_identity:
        del store["agent_identities"][i_id]
    
    to_delete_instruction = [i_id for i_id, i in store["agent_instructions"].items() if i.get("draft_id") == draft_id]
    for i_id in to_delete_instruction:
        del store["agent_instructions"][i_id]
    
    to_delete_files = [f_id for f_id, f in store["knowledge_files"].items() if f.get("draft_id") == draft_id]
    for f_id in to_delete_files:
        del store["knowledge_files"][f_id]
    
    return True


def update_agent_identity(store: dict[str, Any], draft_id: str, user_id: str,
                          data: AgentIdentityUpdateRequest) -> Optional[dict]:
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft.get("user_id") != user_id:
        return None
    
    identity = next((i for i in store["agent_identities"].values() if i.get("draft_id") == draft_id), None)
    if not identity:
        return None
    
    identity["name"] = data.name
    identity["description"] = data.description
    identity["icon_id"] = data.icon_id
    identity["updated_at"] = datetime.utcnow()
    
    if data.name and draft["current_step"] < 2:
        draft["current_step"] = 2
    
    draft["updated_at"] = datetime.utcnow()
    _calculate_completion(store, draft_id)
    return _build_draft_response(store, draft_id)


def update_agent_instructions(store: dict[str, Any], draft_id: str, user_id: str,
                              data: AgentInstructionsUpdateRequest) -> Optional[dict]:
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft.get("user_id") != user_id:
        return None
    
    instruction = next((i for i in store["agent_instructions"].values() if i.get("draft_id") == draft_id), None)
    if not instruction:
        return None
    
    instruction["template_id"] = data.template_id
    instruction["content"] = data.content
    instruction["purpose"] = data.purpose
    instruction["responsibilities"] = data.responsibilities
    instruction["behavior_guidelines"] = data.behavior_guidelines
    instruction["updated_at"] = datetime.utcnow()
    
    if data.template_id:
        template = store["instruction_templates"].get(data.template_id)
        instruction["template_name"] = template["name"] if template else None
    else:
        instruction["template_name"] = None
    
    if data.content and draft["current_step"] < 3:
        draft["current_step"] = 3
    
    draft["updated_at"] = datetime.utcnow()
    _calculate_completion(store, draft_id)
    return _build_draft_response(store, draft_id)


def generate_instructions(store: dict[str, Any], template_id: str, context: str = None) -> dict:
    template = store["instruction_templates"].get(template_id)
    if not template:
        return {"content": "Generated instructions based on your input."}
    
    content = template.get("content", "")
    if context:
        content = f"{content}\n\nAdditional context: {context}"
    
    return {
        "content": content,
        "purpose": template.get("purpose_template"),
        "responsibilities": template.get("responsibilities_template"),
        "behavior_guidelines": template.get("behavior_guidelines_template")
    }


def improve_instructions(current_instructions: str, improvement_focus: str = "all") -> dict:
    improved = f"[Improved for {improvement_focus}]\n\n{current_instructions}\n\n"
    
    if improvement_focus in ["clarity", "all"]:
        improved += "Enhanced clarity: Instructions have been refined for clearer understanding.\n"
    if improvement_focus in ["completeness", "all"]:
        improved += "Enhanced completeness: Additional guidelines have been added.\n"
    if improvement_focus in ["specificity", "all"]:
        improved += "Enhanced specificity: More specific instructions have been provided.\n"
    
    return {
        "content": improved,
        "purpose": "Provide clear and helpful assistance to users.",
        "responsibilities": "- Respond accurately\n- Be helpful and professional\n- Follow guidelines",
        "behavior_guidelines": "- Maintain a professional tone\n- Be concise yet thorough\n- Ask clarifying questions when needed"
    }


def get_knowledge_files(store: dict[str, Any], draft_id: str) -> dict:
    files = [f for f in store["knowledge_files"].values() if f.get("draft_id") == draft_id]
    total_size = sum(f.get("file_size", 0) for f in files)
    return {
        "items": files,
        "total_size": total_size
    }


def upload_knowledge_file(store: dict[str, Any], draft_id: str, filename: str,
                          file_type: str, file_size: int, user_id: str) -> dict:
    file_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": file_id,
        "draft_id": draft_id,
        "filename": filename,
        "original_filename": filename,
        "file_type": file_type,
        "file_size": file_size,
        "storage_path": f"/storage/{draft_id}/{file_id}/{filename}",
        "status": "ready",
        "error_message": None,
        "created_at": now,
    }
    store["knowledge_files"][file_id] = record
    
    draft = store["agent_drafts"].get(draft_id)
    if draft:
        draft["updated_at"] = now
        _calculate_completion(store, draft_id)
    
    return record


def delete_knowledge_file(store: dict[str, Any], draft_id: str, file_id: str) -> bool:
    file = store["knowledge_files"].get(file_id)
    if not file or file.get("draft_id") != draft_id:
        return False
    
    del store["knowledge_files"][file_id]
    
    draft = store["agent_drafts"].get(draft_id)
    if draft:
        draft["updated_at"] = datetime.utcnow()
        _calculate_completion(store, draft_id)
    
    return True


def get_draft_progress(store: dict[str, Any], draft_id: str) -> dict:
    draft = store["agent_drafts"].get(draft_id)
    if not draft:
        return None
    
    identity = next((i for i in store["agent_identities"].values() if i.get("draft_id") == draft_id), None)
    instruction = next((i for i in store["agent_instructions"].values() if i.get("draft_id") == draft_id), None)
    knowledge_files = [f for f in store["knowledge_files"].values()
                       if f.get("draft_id") == draft_id and f.get("status") == "ready"]
    
    current_step = draft.get("current_step", 1)
    
    step_names = ["Identity", "Instructions", "Intelligence", "Knowledge", "Test & Preview", "Publish"]
    steps = []
    
    for i, name in enumerate(step_names, 1):
        if i < current_step:
            status = "completed"
        elif i == current_step:
            status = "in_progress"
        else:
            status = "not_started"
        
        steps.append({
            "step_number": i,
            "name": name,
            "status": status,
            "is_current": i == current_step
        })
    
    if identity and identity.get("name"):
        steps[0]["status"] = "completed"
    
    if instruction and instruction.get("content"):
        steps[1]["status"] = "completed"
    
    if knowledge_files:
        steps[3]["status"] = "completed"
    
    return {
        "draft_id": draft_id,
        "current_step": current_step,
        "completion_percentage": draft.get("completion_percentage", 0),
        "steps": steps
    }


def list_instruction_templates(store: dict[str, Any]) -> dict:
    items = [t for t in store["instruction_templates"].values() if t.get("is_active", True)]
    items.sort(key=lambda t: t.get("display_order", 0))
    return {"items": items}


def get_instruction_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    template = store["instruction_templates"].get(template_id)
    if template and not template.get("is_active", True):
        return None
    return template


def list_agent_icons(store: dict[str, Any]) -> dict:
    items = [i for i in store["agent_icons"].values() if i.get("is_active", True)]
    items.sort(key=lambda i: (i.get("category", ""), i.get("display_order", 0)))
    return {"items": items}


def _calculate_completion(store: dict[str, Any], draft_id: str) -> None:
    draft = store["agent_drafts"].get(draft_id)
    if not draft:
        return
    
    identity = next((i for i in store["agent_identities"].values() if i.get("draft_id") == draft_id), None)
    instruction = next((i for i in store["agent_instructions"].values() if i.get("draft_id") == draft_id), None)
    knowledge_files = [f for f in store["knowledge_files"].values()
                       if f.get("draft_id") == draft_id and f.get("status") == "ready"]
    
    percentage = 0
    
    if identity and identity.get("name"):
        percentage += 17
    
    if instruction and instruction.get("content"):
        percentage += 17
    
    if knowledge_files:
        percentage += 17
    
    draft["completion_percentage"] = percentage


def _build_draft_response(store: dict[str, Any], draft_id: str) -> dict:
    draft = store["agent_drafts"].get(draft_id)
    if not draft:
        return None
    
    identity = next((i for i in store["agent_identities"].values() if i.get("draft_id") == draft_id), None)
    instruction = next((i for i in store["agent_instructions"].values() if i.get("draft_id") == draft_id), None)
    knowledge_file_count = sum(1 for f in store["knowledge_files"].values() if f.get("draft_id") == draft_id)
    
    identity_data = None
    if identity:
        identity_data = {
            "name": identity.get("name"),
            "description": identity.get("description"),
            "icon_id": identity.get("icon_id")
        }
    
    instructions_data = None
    if instruction:
        template_name = None
        if instruction.get("template_id"):
            template = store["instruction_templates"].get(instruction["template_id"])
            template_name = template["name"] if template else None
        
        instructions_data = {
            "template_id": instruction.get("template_id"),
            "template_name": template_name,
            "content": instruction.get("content"),
            "purpose": instruction.get("purpose"),
            "responsibilities": instruction.get("responsibilities"),
            "behavior_guidelines": instruction.get("behavior_guidelines")
        }
    
    return {
        "id": draft["id"],
        "status": draft["status"],
        "current_step": draft["current_step"],
        "completion_percentage": draft["completion_percentage"],
        "identity": identity_data,
        "instructions": instructions_data,
        "knowledge_file_count": knowledge_file_count,
        "created_at": draft["created_at"],
        "updated_at": draft["updated_at"]
    }


# ============== SEED DATA ==============
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "title": "AI Developer",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    cat1_id = str(uuid.uuid4())
    store["categories"][cat1_id] = {
        "id": cat1_id,
        "name": "Productivity",
        "description": "Agents that help with productivity tasks",
        "icon": "productivity",
        "created_at": now,
        "updated_at": now,
    }
    
    cat2_id = str(uuid.uuid4())
    store["categories"][cat2_id] = {
        "id": cat2_id,
        "name": "Data Analysis",
        "description": "Agents for analyzing and visualizing data",
        "icon": "chart",
        "created_at": now,
        "updated_at": now,
    }
    
    cat3_id = str(uuid.uuid4())
    store["categories"][cat3_id] = {
        "id": cat3_id,
        "name": "Customer Support",
        "description": "Agents for customer service and support",
        "icon": "support",
        "created_at": now,
        "updated_at": now,
    }
    
    agent1_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Task Manager Pro",
        "description": "An AI assistant that helps you manage tasks, set priorities, and track deadlines.",
        "short_description": "Manage tasks and deadlines efficiently",
        "category_id": cat1_id,
        "icon_url": "/icons/task-manager.png",
        "status": "active",
        "is_featured": True,
        "rating": 4.5,
        "usage_count": 1250,
        "creator_id": user_id,
        "capabilities": ["task creation", "deadline tracking", "priority management"],
        "tags": ["productivity", "tasks", "planning"],
        "created_at": now,
        "updated_at": now,
    }
    
    agent2_id = str(uuid.uuid4())
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Data Insight Wizard",
        "description": "Analyzes your data and provides actionable insights with beautiful visualizations.",
        "short_description": "Transform data into insights",
        "category_id": cat2_id,
        "icon_url": "/icons/data-wizard.png",
        "status": "active",
        "is_featured": True,
        "rating": 4.8,
        "usage_count": 890,
        "creator_id": user_id,
        "capabilities": ["data analysis", "visualization", "reporting"],
        "tags": ["data", "analytics", "visualization"],
        "created_at": now,
        "updated_at": now,
    }
    
    agent3_id = str(uuid.uuid4())
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "Support Bot",
        "description": "Handles customer inquiries and provides instant support responses.",
        "short_description": "24/7 customer support automation",
        "category_id": cat3_id,
        "icon_url": "/icons/support-bot.png",
        "status": "active",
        "is_featured": False,
        "rating": 4.2,
        "usage_count": 2100,
        "creator_id": user_id,
        "capabilities": ["ticket handling", "FAQ responses", "escalation"],
        "tags": ["support", "customer service", "automation"],
        "created_at": now,
        "updated_at": now,
    }
    
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Marketing Campaign Q1",
        "description": "Q1 marketing campaign planning and execution",
        "owner_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Product Launch",
        "description": "New product launch preparation",
        "owner_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Marketing Strategy Discussion",
        "project_id": project1_id,
        "user_id": user_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    msg1_id = str(uuid.uuid4())
    store["messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Can you help me plan the Q1 marketing campaign?",
        "created_at": now,
    }
    
    msg2_id = str(uuid.uuid4())
    store["messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Of course! I'd be happy to help you plan your Q1 marketing campaign. Let's start by identifying your key objectives and target audience.",
        "created_at": now,
    }
    
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user_id,
        "agent_id": agent1_id,
        "created_at": now,
    }
    
    notif1_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user_id,
        "title": "Welcome to AI Marketplace",
        "message": "Start exploring our AI agents to boost your productivity!",
        "type": "info",
        "is_read": False,
        "link": "/agents",
        "created_at": now,
    }
    
    notif2_id = str(uuid.uuid4())
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user_id,
        "title": "New Agent Available",
        "message": "Check out our new Data Insight Wizard agent!",
        "type": "success",
        "is_read": False,
        "link": f"/agents/{agent2_id}",
        "created_at": now,
    }
    
    conn1_id = str(uuid.uuid4())
    store["connectors"][conn1_id] = {
        "id": conn1_id,
        "name": "Google Drive",
        "description": "Connect to your Google Drive for file access",
        "type": "file_storage",
        "icon_url": "/icons/google-drive.png",
        "is_available": True,
        "configuration_schema": {"client_id": "string", "client_secret": "string"},
        "created_at": now,
    }
    
    conn2_id = str(uuid.uuid4())
    store["connectors"][conn2_id] = {
        "id": conn2_id,
        "name": "Salesforce",
        "description": "Connect to Salesforce CRM",
        "type": "api",
        "icon_url": "/icons/salesforce.png",
        "is_available": True,
        "configuration_schema": {"api_key": "string", "instance_url": "string"},
        "created_at": now,
    }
    
    conn3_id = str(uuid.uuid4())
    store["connectors"][conn3_id] = {
        "id": conn3_id,
        "name": "PostgreSQL",
        "description": "Connect to PostgreSQL database",
        "type": "database",
        "icon_url": "/icons/postgresql.png",
        "is_available": True,
        "configuration_schema": {"host": "string", "port": "integer", "database": "string"},
        "created_at": now,
    }
    
    work1_id = str(uuid.uuid4())
    store["worklist_items"][work1_id] = {
        "id": work1_id,
        "title": "Review Q1 Campaign Draft",
        "description": "Review and approve the Q1 marketing campaign draft",
        "status": "pending",
        "priority": "high",
        "due_date": (date.today() + timedelta(days=3)),
        "project_id": project1_id,
        "assigned_to_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    work2_id = str(uuid.uuid4())
    store["worklist_items"][work2_id] = {
        "id": work2_id,
        "title": "Create Product Demo Video",
        "description": "Record and edit product demonstration video",
        "status": "in_progress",
        "priority": "medium",
        "due_date": (date.today() + timedelta(days=7)),
        "project_id": project2_id,
        "assigned_to_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    template1_id = str(uuid.uuid4())
    store["instruction_templates"][template1_id] = {
        "id": template1_id,
        "name": "News Digest",
        "description": "Template for creating news summarization agents",
        "content": "You are a news digest agent. Your role is to summarize news articles, identify key points, and present information in a clear, concise manner.",
        "purpose_template": "Summarize and present news content effectively",
        "responsibilities_template": "- Summarize articles accurately\n- Identify key points\n- Maintain objectivity",
        "behavior_guidelines_template": "- Be concise\n- Cite sources\n- Avoid bias",
        "icon": "news",
        "display_order": 1,
        "is_active": True,
        "created_at": now,
    }
    
    template2_id = str(uuid.uuid4())
    store["instruction_templates"][template2_id] = {
        "id": template2_id,
        "name": "Data Analyst",
        "description": "Template for creating data analysis agents",
        "content": "You are a data analysis agent. Your role is to analyze data, identify patterns, and provide actionable insights to users.",
        "purpose_template": "Analyze data and provide insights",
        "responsibilities_template": "- Analyze datasets\n- Identify trends\n- Create visualizations",
        "behavior_guidelines_template": "- Be accurate\n- Explain methodology\n- Provide context",
        "icon": "chart",
        "display_order": 2,
        "is_active": True,
        "created_at": now,
    }
    
    template3_id = str(uuid.uuid4())
    store["instruction_templates"][template3_id] = {
        "id": template3_id,
        "name": "Customer Support",
        "description": "Template for creating customer support agents",
        "content": "You are a customer support agent. Your role is to help customers resolve issues, answer questions, and provide excellent service.",
        "purpose_template": "Provide helpful customer support",
        "responsibilities_template": "- Answer questions\n- Resolve issues\n- Escalate when needed",
        "behavior_guidelines_template": "- Be patient\n- Be empathetic\n- Follow protocols",
        "icon": "support",
        "display_order": 3,
        "is_active": True,
        "created_at": now,
    }
    
    icon1_id = str(uuid.uuid4())
    store["agent_icons"][icon1_id] = {
        "id": icon1_id,
        "name": "Robot",
        "url": "/icons/robot.png",
        "category": "Technology",
        "display_order": 1,
        "is_active": True,
    }
    
    icon2_id = str(uuid.uuid4())
    store["agent_icons"][icon2_id] = {
        "id": icon2_id,
        "name": "Brain",
        "url": "/icons/brain.png",
        "category": "Technology",
        "display_order": 2,
        "is_active": True,
    }
    
    icon3_id = str(uuid.uuid4())
    store["agent_icons"][icon3_id] = {
        "id": icon3_id,
        "name": "Chat Bubble",
        "url": "/icons/chat.png",
        "category": "Communication",
        "display_order": 1,
        "is_active": True,
    }
    
    icon4_id = str(uuid.uuid4())
    store["agent_icons"][icon4_id] = {
        "id": icon4_id,
        "name": "Lightbulb",
        "url": "/icons/lightbulb.png",
        "category": "Ideas",
        "display_order": 1,
        "is_active": True,
    }
    
    icon5_id = str(uuid.uuid4())
    store["agent_icons"][icon5_id] = {
        "id": icon5_id,
        "name": "Gear",
        "url": "/icons/gear.png",
        "category": "Technology",
        "display_order": 3,
        "is_active": True,
    }