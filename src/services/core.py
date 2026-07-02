"""Core business logic services using in-memory store."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
import time

from src.schemas import (
    UserUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    GenerateInstructionsRequest, ImproveInstructionsRequest,
    ModelRecommendationRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest, ChatUpdateRequest,
    MessageCreateRequest, MessageFeedbackRequest,
    FavoriteCreateRequest,
    ConnectorCreateRequest, ConnectorUpdateRequest,
    WorklistItemCreateRequest, WorklistItemUpdateRequest,
)


def _now() -> datetime:
    return datetime.utcnow()


def _now_iso() -> str:
    return _now().isoformat() + "Z"


# User services
def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_current_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = _now()
    return user


# Agent services
def create_agent(store: dict[str, Any], user_id: str, data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "usage_count": 0,
        "created_by": user_id,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("prompt_examples") is None:
        record["prompt_examples"] = []
    if record.get("category") is None:
        record["category"] = "custom"
    store["agents"][record_id] = record
    return _enrich_agent(store, record)


def get_agents(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    model_id: str = None,
    category: str = None,
    created_by: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if model_id:
        items = [i for i in items if i.get("model_id") == model_id]
    if category:
        items = [i for i in items if i.get("category") == category]
    if created_by:
        items = [i for i in items if i.get("created_by") == created_by]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_agent(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    return _enrich_agent(store, agent)


def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    enriched = dict(agent)
    if agent.get("model_id"):
        enriched["model"] = store["ai_models"].get(agent["model_id"])
    else:
        enriched["model"] = None
    if agent.get("created_by"):
        enriched["creator"] = store["users"].get(agent["created_by"])
    else:
        enriched["creator"] = None
    knowledge_files = [f for f in store["files"].values() if f.get("agent_id") == agent["id"]]
    enriched["knowledge_files"] = knowledge_files
    return enriched


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = _now()
    return _enrich_agent(store, agent)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    for file_id, file_record in list(store["files"].items()):
        if file_record.get("agent_id") == agent_id:
            file_record["agent_id"] = None
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> dict:
    agent = store["agents"][agent_id]
    agent["status"] = "published"
    agent["updated_at"] = _now()
    return _enrich_agent(store, agent)


def clone_agent(store: dict[str, Any], agent_id: str, user_id: str) -> dict:
    original = store["agents"][agent_id]
    record_id = str(uuid.uuid4())
    now = _now()
    cloned = {
        "id": record_id,
        "name": f"{original['name']} (Copy)",
        "description": original.get("description"),
        "icon": original.get("icon"),
        "instructions": original.get("instructions"),
        "instruction_template": original.get("instruction_template"),
        "model_id": original.get("model_id"),
        "prompt_examples": list(original.get("prompt_examples", [])),
        "category": original.get("category", "custom"),
        "status": "draft",
        "usage_count": 0,
        "created_by": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = cloned
    return _enrich_agent(store, cloned)


def archive_agent(store: dict[str, Any], agent_id: str) -> dict:
    agent = store["agents"][agent_id]
    agent["status"] = "archived"
    agent["updated_at"] = _now()
    return _enrich_agent(store, agent)


def generate_instructions(store: dict[str, Any], data: GenerateInstructionsRequest) -> dict:
    template_content = ""
    if data.template:
        for t in store["instruction_templates"].values():
            if t["id"] == data.template:
                template_content = t.get("template_content", "")
                break
    
    instructions = f"""# Agent: {data.agent_name}

## Purpose
{data.agent_description or 'A helpful AI assistant.'}

## Core Responsibilities
- Assist users with their queries
- Provide accurate and helpful information
- Maintain a professional and friendly tone

## Behavior Guidelines
- Be clear and concise in responses
- Ask clarifying questions when needed
- Respect user privacy and confidentiality
{template_content}
"""
    return {
        "instructions": instructions,
        "sections": {
            "purpose": data.agent_description or "A helpful AI assistant.",
            "core_responsibilities": "Assist users, provide information, maintain professional tone",
            "behavior_guidelines": "Be clear, ask questions, respect privacy"
        }
    }


def improve_instructions(store: dict[str, Any], data: ImproveInstructionsRequest) -> dict:
    improved = f"""{data.current_instructions}

## Enhanced Guidelines
- Provide structured and organized responses
- Use examples when helpful
- Summarize key points at the end of long responses
- Offer follow-up suggestions when appropriate
"""
    return {
        "instructions": improved,
        "sections": {
            "purpose": data.agent_description or "Enhanced AI assistant",
            "core_responsibilities": "Improved assistance with structured responses",
            "behavior_guidelines": "Enhanced clarity and organization"
        }
    }


def get_model_recommendation(store: dict[str, Any], data: ModelRecommendationRequest) -> dict:
    models = list(store["ai_models"].values())
    recommended = None
    for m in models:
        if m.get("is_recommended"):
            recommended = m
            break
    if not recommended and models:
        recommended = models[0]
    
    return {
        "recommended_model_id": recommended["id"] if recommended else "",
        "recommended_model": recommended,
        "reasoning": "Based on the instructions provided, this model offers the best balance of speed and quality for your use case."
    }


# AI Model services
def list_ai_models(store: dict[str, Any]) -> list:
    return list(store["ai_models"].values())


# Instruction Template services
def list_instruction_templates(store: dict[str, Any]) -> list:
    return list(store["instruction_templates"].values())


# Project services
def create_project(store: dict[str, Any], user_id: str, data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "owner_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [p for p in store["projects"].values() if p.get("owner_id") == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    enriched = dict(project)
    project_id = project["id"]
    enriched["agent_count"] = 0
    enriched["file_count"] = sum(1 for f in store["files"].values() if f.get("project_id") == project_id)
    enriched["chat_count"] = sum(1 for c in store["chats"].values() if c.get("project_id") == project_id)
    return enriched


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["project_id"] = None
    for file_record in store["files"].values():
        if file_record.get("project_id") == project_id:
            file_record["project_id"] = None
    return True


# Chat services
def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "title": data.title,
        "agent_id": data.agent_id,
        "project_id": data.project_id,
        "owner_id": user_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        msg_request = MessageCreateRequest(content=data.initial_message, attachments=[])
        send_message(store, record_id, msg_request)
    
    return _enrich_chat(store, record)


def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    project_id: str = None,
    agent_id: str = None,
    is_archived: bool = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [c for c in store["chats"].values() if c.get("owner_id") == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or i.get("created_at") or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_chat(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    enriched = _enrich_chat(store, chat)
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    enriched_messages = [_enrich_message(store, m) for m in messages]
    enriched["messages"] = enriched_messages
    return enriched


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    enriched = dict(chat)
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        enriched["agent"] = _enrich_agent(store, agent) if agent else None
    else:
        enriched["agent"] = None
    enriched["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat["id"])
    return enriched


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    msg_ids_to_delete = [m_id for m_id, m in store["messages"].items() if m.get("chat_id") == chat_id]
    for m_id in msg_ids_to_delete:
        del store["messages"][m_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    return _enrich_chat(store, chat)


# Message services
def list_chat_messages(store: dict[str, Any], chat_id: str, page: int = 1, page_size: int = 50) -> dict:
    items = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    items.sort(key=lambda m: m.get("created_at") or "")
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_message(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def send_message(store: dict[str, Any], chat_id: str, data: MessageCreateRequest) -> dict:
    now = _now()
    
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "feedback": None,
        "response_time_ms": None,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_message
    
    for attachment_id in (data.attachments or []):
        attach_id = str(uuid.uuid4())
        store["message_attachments"][attach_id] = {
            "id": attach_id,
            "message_id": user_msg_id,
            "file_id": attachment_id
        }
    
    start_time = time.time()
    ai_response = f"I understand you said: '{data.content}'. How can I assist you further?"
    response_time_ms = int((time.time() - start_time) * 1000) + 50
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response,
        "feedback": None,
        "response_time_ms": response_time_ms,
        "created_at": _now(),
    }
    store["messages"][assistant_msg_id] = assistant_message
    
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = _now()
        chat["updated_at"] = _now()
        if chat.get("agent_id"):
            agent = store["agents"].get(chat["agent_id"])
            if agent:
                agent["usage_count"] = agent.get("usage_count", 0) + 1
    
    return {
        "user_message": _enrich_message(store, user_message),
        "assistant_message": _enrich_message(store, assistant_message)
    }


def _enrich_message(store: dict[str, Any], message: dict) -> dict:
    enriched = dict(message)
    attachments = []
    for ma in store["message_attachments"].values():
        if ma.get("message_id") == message["id"]:
            file_record = store["files"].get(ma.get("file_id"))
            if file_record:
                attachments.append(file_record)
    enriched["attachments"] = attachments
    return enriched


def submit_message_feedback(store: dict[str, Any], chat_id: str, message_id: str, data: MessageFeedbackRequest) -> Optional[dict]:
    message = store["messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    message["feedback"] = data.feedback
    return _enrich_message(store, message)


def copy_message_content(store: dict[str, Any], chat_id: str, message_id: str) -> Optional[dict]:
    message = store["messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    return {"content": message.get("content", "")}


# File services
def upload_file(store: dict[str, Any], user_id: str, file, agent_id: str = None, project_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    filename = file.filename or "unnamed_file"
    content_type = file.content_type or "application/octet-stream"
    
    ext = filename.lower().split(".")[-1] if "." in filename else ""
    file_type_map = {
        "pdf": "pdf",
        "docx": "docx",
        "doc": "docx",
        "csv": "csv",
        "txt": "txt",
        "png": "image",
        "jpg": "image",
        "jpeg": "image",
        "gif": "image",
    }
    file_type = file_type_map.get(ext, "txt")
    
    try:
        content = file.file.read()
        file_size = len(content)
    except Exception:
        content = b""
        file_size = 0
    
    record = {
        "id": record_id,
        "filename": f"{record_id}_{filename}",
        "original_filename": filename,
        "file_type": file_type,
        "mime_type": content_type,
        "file_size": file_size,
        "storage_path": f"/uploads/{record_id}",
        "agent_id": agent_id,
        "project_id": project_id,
        "uploaded_by": user_id,
        "content": content,
        "created_at": now,
    }
    store["files"][record_id] = record
    return record


def get_files(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    file_type: str = None,
    agent_id: str = None,
    project_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [f for f in store["files"].values() if f.get("uploaded_by") == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("filename", "")).lower() or search_lower in str(i.get("original_filename", "")).lower()]
    if file_type:
        items = [i for i in items if i.get("file_type") == file_type]
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_file(store: dict[str, Any], file_id: str) -> Optional[dict]:
    return store["files"].get(file_id)


def delete_file(store: dict[str, Any], file_id: str) -> bool:
    if file_id not in store["files"]:
        return False
    del store["files"][file_id]
    return True


# Marketplace services
def list_marketplace_agents(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    category: str = None,
    model_id: str = None,
    sort_by: str = "usage_count",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [a for a in store["agents"].values() if a.get("status") == "published"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    if model_id:
        items = [i for i in items if i.get("model_id") == model_id]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_marketplace_agent(store, a, user_id) for a in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_agent(store: dict[str, Any], agent_id: str, user_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent or agent.get("status") != "published":
        return None
    enriched = _enrich_marketplace_agent(store, agent, user_id)
    enriched["instructions"] = agent.get("instructions")
    enriched["prompt_examples"] = agent.get("prompt_examples", [])
    return enriched


def _enrich_marketplace_agent(store: dict[str, Any], agent: dict, user_id: str) -> dict:
    enriched = {
        "id": agent["id"],
        "name": agent["name"],
        "description": agent.get("description"),
        "icon": agent.get("icon"),
        "category": agent.get("category", "custom"),
        "usage_count": agent.get("usage_count", 0),
        "created_at": agent.get("created_at"),
    }
    if agent.get("model_id"):
        enriched["model"] = store["ai_models"].get(agent["model_id"])
    else:
        enriched["model"] = None
    if agent.get("created_by"):
        enriched["creator"] = store["users"].get(agent["created_by"])
    else:
        enriched["creator"] = None
    
    favorite_count = sum(1 for f in store["favorites"].values() if f.get("item_type") == "agent" and f.get("item_id") == agent["id"])
    enriched["favorite_count"] = favorite_count
    
    is_favorited = any(f for f in store["favorites"].values() if f.get("user_id") == user_id and f.get("item_type") == "agent" and f.get("item_id") == agent["id"])
    enriched["is_favorited"] = is_favorited
    
    return enriched


# Favorite services
def list_favorites(store: dict[str, Any], user_id: str, item_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_favorite(store, f) for f in paginated]
    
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
    enriched = dict(favorite)
    if favorite.get("item_type") == "agent":
        agent = store["agents"].get(favorite.get("item_id"))
        enriched["agent"] = _enrich_agent(store, agent) if agent else None
        enriched["project"] = None
    elif favorite.get("item_type") == "project":
        project = store["projects"].get(favorite.get("item_id"))
        enriched["project"] = _enrich_project(store, project) if project else None
        enriched["agent"] = None
    else:
        enriched["agent"] = None
        enriched["project"] = None
    return enriched


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return _enrich_favorite(store, record)


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Connector services
def create_connector(store: dict[str, Any], user_id: str, data: ConnectorCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "inactive",
        "owner_id": user_id,
        "last_tested_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["connectors"][record_id] = record
    return record


def get_connectors(
    store: dict[str, Any],
    user_id: str,
    status: str = None,
    connector_type: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [c for c in store["connectors"].values() if c.get("owner_id") == user_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if connector_type:
        items = [i for i in items if i.get("type") == connector_type]
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    return store["connectors"].get(connector_id)


def update_connector(store: dict[str, Any], connector_id: str, data: ConnectorUpdateRequest) -> Optional[dict]:
    connector = store["connectors"].get(connector_id)
    if not connector:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        connector[field] = value
    connector["updated_at"] = _now()
    return connector


def delete_connector(store: dict[str, Any], connector_id: str) -> bool:
    if connector_id not in store["connectors"]:
        return False
    del store["connectors"][connector_id]
    return True


def test_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    connector = store["connectors"].get(connector_id)
    if not connector:
        return None
    
    now = _now()
    connector["last_tested_at"] = now
    connector["status"] = "active"
    connector["updated_at"] = now
    
    return {
        "success": True,
        "message": "Connection successful",
        "tested_at": now
    }


# Notification services
def list_notifications(store: dict[str, Any], user_id: str, is_read: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    unread_count = sum(1 for n in store["notifications"].values() if n.get("user_id") == user_id and not n.get("is_read"))
    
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


def get_unread_notification_count(store: dict[str, Any], user_id: str) -> dict:
    count = sum(1 for n in store["notifications"].values() if n.get("user_id") == user_id and not n.get("is_read"))
    return {"count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# Worklist services
def create_worklist_item(store: dict[str, Any], user_id: str, data: WorklistItemCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "owner_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("priority") is None:
        record["priority"] = "medium"
    store["worklist_items"][record_id] = record
    return _enrich_worklist_item(record)


def get_worklist_items(
    store: dict[str, Any],
    user_id: str,
    status: str = None,
    priority: str = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [w for w in store["worklist_items"].values() if w.get("owner_id") == user_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.max if not reverse else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_worklist_item(w) for w in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if not item:
        return None
    return _enrich_worklist_item(item)


def _enrich_worklist_item(item: dict) -> dict:
    enriched = dict(item)
    now = _now()
    due_date = item.get("due_date")
    status = item.get("status")
    is_overdue = False
    if due_date and status not in ("completed", "cancelled"):
        if isinstance(due_date, datetime):
            is_overdue = due_date < now
        elif isinstance(due_date, str):
            try:
                parsed = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
                is_overdue = parsed < now
            except Exception:
                pass
    enriched["is_overdue"] = is_overdue
    return enriched


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if not item:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        item[field] = value
    item["updated_at"] = _now()
    return _enrich_worklist_item(item)


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


# Dashboard services
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    agents = list(store["agents"].values())
    total_agents = len([a for a in agents if a.get("created_by") == user_id])
    published_agents = len([a for a in agents if a.get("created_by") == user_id and a.get("status") == "published"])
    
    total_projects = len([p for p in store["projects"].values() if p.get("owner_id") == user_id])
    total_chats = len([c for c in store["chats"].values() if c.get("owner_id") == user_id])
    total_messages = len(store["messages"])
    
    pending_tasks = len([w for w in store["worklist_items"].values() if w.get("owner_id") == user_id and w.get("status") == "pending"])
    
    recent_activity = []
    all_items = []
    
    for agent in agents:
        if agent.get("created_by") == user_id:
            all_items.append({
                "type": "agent_created",
                "description": f"Created agent: {agent.get('name')}",
                "timestamp": agent.get("created_at")
            })
    
    for chat in store["chats"].values():
        if chat.get("owner_id") == user_id:
            all_items.append({
                "type": "chat_created",
                "description": f"Started chat: {chat.get('title') or 'Untitled'}",
                "timestamp": chat.get("created_at")
            })
    
    all_items.sort(key=lambda x: x.get("timestamp") or "", reverse=True)
    recent_activity = all_items[:10]
    
    return {
        "total_agents": total_agents,
        "published_agents": published_agents,
        "total_projects": total_projects,
        "total_chats": total_chats,
        "total_messages": total_messages,
        "pending_tasks": pending_tasks,
        "recent_activity": recent_activity
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store.get("users"):
        return
    
    now = _now()
    
    # Seed users
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "email": "john.doe@example.com",
        "full_name": "John Doe",
        "title": "AI Engineer",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    user_id_2 = "00000000-0000-0000-0000-000000000002"
    store["users"][user_id_2] = {
        "id": user_id_2,
        "email": "jane.smith@example.com",
        "full_name": "Jane Smith",
        "title": "Data Scientist",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Seed AI models
    model_1_id = str(uuid.uuid4())
    store["ai_models"][model_1_id] = {
        "id": model_1_id,
        "name": "GPT-4 Turbo",
        "description": "Most capable model for complex tasks requiring advanced reasoning",
        "capabilities": ["reasoning", "coding", "analysis", "creative writing"],
        "is_recommended": True,
        "speed_rating": "balanced",
        "quality_rating": "best",
        "created_at": now,
    }
    
    model_2_id = str(uuid.uuid4())
    store["ai_models"][model_2_id] = {
        "id": model_2_id,
        "name": "GPT-3.5 Turbo",
        "description": "Fast and efficient model for general tasks",
        "capabilities": ["chat", "summarization", "translation"],
        "is_recommended": False,
        "speed_rating": "fast",
        "quality_rating": "standard",
        "created_at": now,
    }
    
    model_3_id = str(uuid.uuid4())
    store["ai_models"][model_3_id] = {
        "id": model_3_id,
        "name": "Claude 3 Opus",
        "description": "Excellent for nuanced understanding and detailed analysis",
        "capabilities": ["analysis", "research", "writing", "coding"],
        "is_recommended": False,
        "speed_rating": "slow",
        "quality_rating": "best",
        "created_at": now,
    }
    
    # Seed instruction templates
    templates = [
        {
            "id": "news_digest",
            "name": "News Digest Agent",
            "description": "Template for creating news aggregation and summarization agents",
            "template_content": """
## News Digest Specific Guidelines
- Aggregate news from multiple sources
- Summarize key points concisely
- Identify trending topics
- Provide balanced perspectives
"""
        },
        {
            "id": "data_analyst",
            "name": "Data Analyst Agent",
            "description": "Template for creating data analysis and visualization agents",
            "template_content": """
## Data Analyst Specific Guidelines
- Analyze datasets thoroughly
- Identify patterns and trends
- Provide statistical insights
- Suggest visualizations
"""
        },
        {
            "id": "support_agent",
            "name": "Support Agent",
            "description": "Template for creating customer support agents",
            "template_content": """
## Support Agent Specific Guidelines
- Be empathetic and patient
- Follow escalation procedures
- Document issues properly
- Provide clear solutions
"""
        },
        {
            "id": "researcher",
            "name": "Research Agent",
            "description": "Template for creating research and information gathering agents",
            "template_content": """
## Research Agent Specific Guidelines
- Cite sources accurately
- Verify information
- Provide comprehensive analysis
- Identify gaps in knowledge
"""
        },
        {
            "id": "custom",
            "name": "Custom Agent",
            "description": "Start from scratch with a blank template",
            "template_content": ""
        }
    ]
    
    for t in templates:
        store["instruction_templates"][t["id"]] = t
    
    # Seed agents
    agent_1_id = str(uuid.uuid4())
    store["agents"][agent_1_id] = {
        "id": agent_1_id,
        "name": "Research Assistant",
        "description": "Helps with academic research and literature reviews",
        "icon": "📚",
        "instructions": "You are a research assistant. Help users find and analyze academic papers.",
        "instruction_template": "researcher",
        "model_id": model_1_id,
        "prompt_examples": ["Find papers on machine learning", "Summarize this research"],
        "category": "research",
        "status": "published",
        "usage_count": 145,
        "created_by": user_id,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    agent_2_id = str(uuid.uuid4())
    store["agents"][agent_2_id] = {
        "id": agent_2_id,
        "name": "Data Analyzer",
        "description": "Analyzes datasets and provides insights",
        "icon": "📊",
        "instructions": "You are a data analyst. Help users understand their data.",
        "instruction_template": "data_analyst",
        "model_id": model_1_id,
        "prompt_examples": ["Analyze this CSV", "What patterns do you see?"],
        "category": "data_analysis",
        "status": "published",
        "usage_count": 89,
        "created_by": user_id,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    
    agent_3_id = str(uuid.uuid4())
    store["agents"][agent_3_id] = {
        "id": agent_3_id,
        "name": "Creative Writer",
        "description": "Helps with creative writing projects",
        "icon": "✍️",
        "instructions": "You are a creative writing assistant. Help users with stories and content.",
        "instruction_template": "custom",
        "model_id": model_3_id,
        "prompt_examples": ["Write a short story", "Help me with dialogue"],
        "category": "creative",
        "status": "draft",
        "usage_count": 0,
        "created_by": user_id,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    
    agent_4_id = str(uuid.uuid4())
    store["agents"][agent_4_id] = {
        "id": agent_4_id,
        "name": "Customer Support Bot",
        "description": "Handles customer inquiries and support tickets",
        "icon": "🎧",
        "instructions": "You are a customer support agent. Be helpful and resolve issues.",
        "instruction_template": "support_agent",
        "model_id": model_2_id,
        "prompt_examples": ["Track my order", "I need help with billing"],
        "category": "support",
        "status": "published",
        "usage_count": 312,
        "created_by": user_id_2,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    
    # Seed projects
    project_1_id = str(uuid.uuid4())
    store["projects"][project_1_id] = {
        "id": project_1_id,
        "name": "AI Research Project",
        "description": "Research project on AI applications in healthcare",
        "owner_id": user_id,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }
    
    project_2_id = str(uuid.uuid4())
    store["projects"][project_2_id] = {
        "id": project_2_id,
        "name": "Marketing Analysis",
        "description": "Q4 marketing campaign analysis and optimization",
        "owner_id": user_id,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    
    # Seed chats
    chat_1_id = str(uuid.uuid4())
    store["chats"][chat_1_id] = {
        "id": chat_1_id,
        "title": "Research Discussion",
        "agent_id": agent_1_id,
        "project_id": project_1_id,
        "owner_id": user_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(hours=2),
    }
    
    chat_2_id = str(uuid.uuid4())
    store["chats"][chat_2_id] = {
        "id": chat_2_id,
        "title": "Data Analysis Session",
        "agent_id": agent_2_id,
        "project_id": project_2_id,
        "owner_id": user_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=5),
    }
    
    # Seed messages
    msg_1_id = str(uuid.uuid4())
    store["messages"][msg_1_id] = {
        "id": msg_1_id,
        "chat_id": chat_1_id,
        "role": "user",
        "content": "Can you help me find papers on deep learning in medical imaging?",
        "feedback": None,
        "response_time_ms": None,
        "created_at": now - timedelta(hours=3),
    }
    
    msg_2_id = str(uuid.uuid4())
    store["messages"][msg_2_id] = {
        "id": msg_2_id,
        "chat_id": chat_1_id,
        "role": "assistant",
        "content": "Of course! I found several relevant papers on deep learning applications in medical imaging. Key areas include radiology, pathology, and ophthalmology. Would you like me to summarize the top findings?",
        "feedback": "positive",
        "response_time_ms": 1250,
        "created_at": now - timedelta(hours=3) + timedelta(seconds=2),
    }
    
    # Seed notifications
    notif_1_id = str(uuid.uuid4())
    store["notifications"][notif_1_id] = {
        "id": notif_1_id,
        "user_id": user_id,
        "title": "Agent Published",
        "message": "Your agent 'Research Assistant' has been published successfully.",
        "type": "success",
        "is_read": False,
        "action_url": f"/agents/{agent_1_id}",
        "created_at": now - timedelta(hours=1),
    }
    
    notif_2_id = str(uuid.uuid4())
    store["notifications"][notif_2_id] = {
        "id": notif_2_id,
        "user_id": user_id,
        "title": "New Feature Available",
        "message": "Check out the new model recommendation feature for your agents!",
        "type": "info",
        "is_read": True,
        "action_url": "/agents/new",
        "created_at": now - timedelta(days=2),
    }
    
    # Seed worklist items
    work_1_id = str(uuid.uuid4())
    store["worklist_items"][work_1_id] = {
        "id": work_1_id,
        "title": "Review agent instructions",
        "description": "Review and improve the instructions for the Research Assistant agent",
        "priority": "high",
        "status": "pending",
        "due_date": now + timedelta(days=2),
        "agent_id": agent_1_id,
        "project_id": None,
        "owner_id": user_id,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    work_2_id = str(uuid.uuid4())
    store["worklist_items"][work_2_id] = {
        "id": work_2_id,
        "title": "Upload research papers",
        "description": "Add relevant papers to the knowledge base",
        "priority": "medium",
        "status": "in_progress",
        "due_date": now + timedelta(days=5),
        "agent_id": None,
        "project_id": project_1_id,
        "owner_id": user_id,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=6),
    }
    
    work_3_id = str(uuid.uuid4())
    store["worklist_items"][work_3_id] = {
        "id": work_3_id,
        "title": "Analyze Q3 metrics",
        "description": "Complete analysis of Q3 marketing metrics",
        "priority": "low",
        "status": "completed",
        "due_date": now - timedelta(days=5),
        "agent_id": agent_2_id,
        "project_id": project_2_id,
        "owner_id": user_id,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    
    # Seed connectors
    conn_1_id = str(uuid.uuid4())
    store["connectors"][conn_1_id] = {
        "id": conn_1_id,
        "name": "Google Drive",
        "type": "file_storage",
        "description": "Connect to Google Drive for file storage",
        "status": "active",
        "configuration": {"client_id": "***", "connected": True},
        "owner_id": user_id,
        "last_tested_at": now - timedelta(hours=12),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=12),
    }
    
    # Seed favorites
    fav_1_id = str(uuid.uuid4())
    store["favorites"][fav_1_id] = {
        "id": fav_1_id,
        "user_id": user_id,
        "item_type": "agent",
        "item_id": agent_4_id,
        "created_at": now - timedelta(days=5),
    }