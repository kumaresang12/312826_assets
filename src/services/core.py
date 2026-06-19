import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    FAQCreate, FAQUpdate,
    SupportGuideCreate, SupportGuideUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdateRequest,
    AgentCreate, AgentUpdate,
    ChatCreateRequest, ChatUpdateRequest,
    FavoriteCreateRequest,
)
from src.database import get_store


# FAQ Functions
def create_faq(store: dict[str, Any], data: FAQCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "view_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["faqs"][record_id] = record
    return record


def get_faq(store: dict[str, Any], faq_id: str) -> Optional[dict]:
    return store["faqs"].get(faq_id)


def get_faqs(store: dict[str, Any], search: str = None, category: str = None,
             is_published: bool = None, sort_by: str = "created_at", order: str = "desc",
             page: int = 1, page_size: int = 10) -> dict:
    items = list(store["faqs"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("question", "").lower() or 
                 search_lower in i.get("answer", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_published is not None:
        items = [i for i in items if i.get("is_published") == is_published]
    
    reverse = (order == "desc")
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


def update_faq(store: dict[str, Any], faq_id: str, data: FAQUpdate) -> Optional[dict]:
    record = store["faqs"].get(faq_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_faq(store: dict[str, Any], faq_id: str) -> bool:
    if faq_id not in store["faqs"]:
        return False
    del store["faqs"][faq_id]
    return True


# Support Guide Functions
def create_support_guide(store: dict[str, Any], data: SupportGuideCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "view_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["support_guides"][record_id] = record
    return record


def get_support_guide(store: dict[str, Any], guide_id: str) -> Optional[dict]:
    return store["support_guides"].get(guide_id)


def get_support_guides(store: dict[str, Any], search: str = None, category: str = None,
                       difficulty: str = None, is_published: bool = None,
                       sort_by: str = "created_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    items = list(store["support_guides"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or 
                 search_lower in i.get("content", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if difficulty:
        items = [i for i in items if i.get("difficulty") == difficulty]
    
    if is_published is not None:
        items = [i for i in items if i.get("is_published") == is_published]
    
    reverse = (order == "desc")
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


def update_support_guide(store: dict[str, Any], guide_id: str, data: SupportGuideUpdate) -> Optional[dict]:
    record = store["support_guides"].get(guide_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_support_guide(store: dict[str, Any], guide_id: str) -> bool:
    if guide_id not in store["support_guides"]:
        return False
    del store["support_guides"][guide_id]
    return True


# Client Functions
def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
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


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client["name"] if client else "",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client["name"] if client else ""
    return project


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 10) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add client_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else ""
    
    reverse = (order == "desc")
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


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client["name"] if client else ""
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    return True


# Task Functions
def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if task:
        client = store["clients"].get(task.get("client_id"))
        project = store["projects"].get(task.get("project_id"))
        task["client_name"] = client["name"] if client else ""
        task["project_name"] = project["name"] if project else ""
    return task


def get_tasks(store: dict[str, Any], search: str = None, client_id: str = None,
              project_id: str = None, task_type: list = None, status: list = None,
              sort_by: str = "assigned_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    
    # Add client_name and project_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        project = store["projects"].get(item.get("project_id"))
        item["client_name"] = client["name"] if client else ""
        item["project_name"] = project["name"] if project else ""
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("project_name", "").lower() or
                 search_lower in i.get("client_name", "").lower() or
                 search_lower in i.get("step_name", "").lower() or
                 search_lower in i.get("task_type", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    reverse = (order == "desc")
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


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdateRequest) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()
    if data.status == "Completed":
        record["completed_at"] = datetime.utcnow()
    else:
        record["completed_at"] = None
    
    client = store["clients"].get(record.get("client_id"))
    project = store["projects"].get(record.get("project_id"))
    record["client_name"] = client["name"] if client else ""
    record["project_name"] = project["name"] if project else ""
    return record


# AI Model Functions
def get_ai_models(store: dict[str, Any]) -> dict:
    return {"items": list(store["ai_models"].values())}


# Agent Functions
def _calculate_agent_completion(agent: dict) -> int:
    completion = 0
    if agent.get("name"):
        completion += 20
    if agent.get("description"):
        completion += 10
    if agent.get("instructions"):
        completion += 30
    if agent.get("model_id"):
        completion += 20
    if agent.get("prompt_examples") and len(agent.get("prompt_examples", [])) > 0:
        completion += 20
    return completion


def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "created_at": now,
        "updated_at": now,
    }
    record["completion_percentage"] = _calculate_agent_completion(record)
    
    model = store["ai_models"].get(data.model_id) if data.model_id else None
    record["model_name"] = model["name"] if model else None
    
    store["agents"][record_id] = record
    return record


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if agent:
        model = store["ai_models"].get(agent.get("model_id"))
        agent["model_name"] = model["name"] if model else None
        agent["completion_percentage"] = _calculate_agent_completion(agent)
    return agent


def get_agents(store: dict[str, Any], search: str = None, status: str = None,
               sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 10) -> dict:
    items = list(store["agents"].values())
    
    for item in items:
        model = store["ai_models"].get(item.get("model_id"))
        item["model_name"] = model["name"] if model else None
        item["completion_percentage"] = _calculate_agent_completion(item)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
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


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["completion_percentage"] = _calculate_agent_completion(record)
    
    model = store["ai_models"].get(record.get("model_id"))
    record["model_name"] = model["name"] if model else None
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    # Delete associated knowledge files
    files_to_delete = [fid for fid, f in store["knowledge_files"].items() if f.get("agent_id") == agent_id]
    for fid in files_to_delete:
        del store["knowledge_files"][fid]
    del store["agents"][agent_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str):
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    if not agent.get("name") or not agent.get("instructions") or not agent.get("model_id"):
        return "incomplete"
    agent["status"] = "published"
    agent["updated_at"] = datetime.utcnow()
    model = store["ai_models"].get(agent.get("model_id"))
    agent["model_name"] = model["name"] if model else None
    agent["completion_percentage"] = _calculate_agent_completion(agent)
    return agent


# Knowledge File Functions
def upload_agent_knowledge(store: dict[str, Any], agent_id: str, filename: str, file_type: str, file_size: int) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": file_type,
        "file_size_bytes": file_size,
        "status": "ready",
        "created_at": now,
    }
    store["knowledge_files"][record_id] = record
    return record


def get_agent_knowledge_files(store: dict[str, Any], agent_id: str) -> dict:
    items = [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    return {"items": items}


def delete_agent_knowledge_file(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    file = store["knowledge_files"].get(file_id)
    if not file or file.get("agent_id") != agent_id:
        return False
    del store["knowledge_files"][file_id]
    return True


# Agent Preview Functions
def preview_agent_chat(store: dict[str, Any], agent_id: str, message: str) -> dict:
    agent = store["agents"].get(agent_id)
    instructions = agent.get("instructions", "") if agent else ""
    
    response = f"Based on my instructions: '{instructions[:100]}...', here's my response to '{message}': This is a simulated response from the agent."
    
    return {
        "response": response,
        "response_time_ms": 150
    }


# Chat Functions
def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50]
    if not title:
        title = "New Chat"
    
    project = store["projects"].get(data.project_id) if data.project_id else None
    agent = store["agents"].get(data.agent_id) if data.agent_id else None
    
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "project_name": project["name"] if project else None,
        "agent_id": data.agent_id,
        "agent_name": agent["name"] if agent else None,
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        send_chat_message(store, record_id, data.initial_message)
        record["message_count"] = 2
    
    return record


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    project = store["projects"].get(chat.get("project_id")) if chat.get("project_id") else None
    agent = store["agents"].get(chat.get("agent_id")) if chat.get("agent_id") else None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at"))
    
    return {
        "id": chat["id"],
        "title": chat.get("title"),
        "project_id": chat.get("project_id"),
        "project_name": project["name"] if project else None,
        "agent_id": chat.get("agent_id"),
        "agent_name": agent["name"] if agent else None,
        "is_archived": chat.get("is_archived", False),
        "messages": messages,
        "created_at": chat["created_at"],
        "updated_at": chat["updated_at"],
    }


def get_chats(store: dict[str, Any], search: str = None, project_id: str = None,
              is_archived: bool = None, sort_by: str = "updated_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["chats"].values())
    
    for item in items:
        project = store["projects"].get(item.get("project_id")) if item.get("project_id") else None
        agent = store["agents"].get(item.get("agent_id")) if item.get("agent_id") else None
        item["project_name"] = project["name"] if project else None
        item["agent_name"] = agent["name"] if agent else None
        item["message_count"] = len([m for m in store["chat_messages"].values() if m.get("chat_id") == item["id"]])
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in (i.get("title") or "").lower()]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    reverse = (order == "desc")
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


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    project = store["projects"].get(record.get("project_id")) if record.get("project_id") else None
    agent = store["agents"].get(record.get("agent_id")) if record.get("agent_id") else None
    record["project_name"] = project["name"] if project else None
    record["agent_name"] = agent["name"] if agent else None
    record["message_count"] = len([m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id])
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    # Delete associated messages
    messages_to_delete = [mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> dict:
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "response_time_ms": None,
        "feedback": None,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    # Create assistant message
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I understand you said: '{content}'. This is a simulated assistant response.",
        "response_time_ms": 120,
        "feedback": None,
        "created_at": now,
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    # Update chat
    chat = store["chats"].get(chat_id)
    if chat:
        chat["updated_at"] = now
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message
    }


def submit_message_feedback(store: dict[str, Any], chat_id: str, message_id: str, feedback: str) -> Optional[dict]:
    message = store["chat_messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    message["feedback"] = feedback
    return {
        "message_id": message_id,
        "feedback": feedback
    }


# Favorite Functions
def get_favorites(store: dict[str, Any], item_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["favorites"].values())
    
    for item in items:
        type_to_collection = {"project": "projects", "chat": "chats", "agent": "agents"}
        collection = type_to_collection.get(item.get("item_type"))
        if collection:
            entity = store[collection].get(item.get("item_id"))
            item["item_name"] = entity.get("name") or entity.get("title", "") if entity else ""
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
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


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest):
    # Check for duplicate
    for fav in store["favorites"].values():
        if fav.get("item_type") == data.item_type and fav.get("item_id") == data.item_id:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    type_to_collection = {"project": "projects", "chat": "chats", "agent": "agents"}
    collection = type_to_collection.get(data.item_type)
    entity = store[collection].get(data.item_id) if collection else None
    item_name = entity.get("name") or entity.get("title", "") if entity else ""
    
    record = {
        "id": record_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Notification Functions
def get_notifications(store: dict[str, Any], is_read: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    unread_count = len([i for i in items if not i.get("is_read")])
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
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
        },
        "unread_count": unread_count
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    agents = list(store["agents"].values())
    chats = list(store["chats"].values())
    
    pending_tasks = len([t for t in tasks if t.get("status") == "Mark as completed"])
    active_projects = len([p for p in projects if p.get("status") == "active"])
    published_agents = len([a for a in agents if a.get("status") == "published"])
    recent_chats = len([c for c in chats if not c.get("is_archived")])
    
    return {
        "pending_tasks": pending_tasks,
        "active_projects": active_projects,
        "published_agents": published_agents,
        "recent_chats": recent_chats
    }


# Marketplace Functions
def get_marketplace_agents(store: dict[str, Any], search: str = None, category: str = None,
                           sort_by: str = "created_at", order: str = "desc",
                           page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_agents"].values())
    
    # Check if installed
    installed_agent_names = {a.get("name") for a in store["agents"].values()}
    for item in items:
        item["is_installed"] = item.get("name") in installed_agent_names
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in (i.get("description") or "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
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


def install_marketplace_agent(store: dict[str, Any], marketplace_agent_id: str) -> dict:
    marketplace_agent = store["marketplace_agents"].get(marketplace_agent_id)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": marketplace_agent["name"],
        "description": marketplace_agent.get("description"),
        "icon": marketplace_agent.get("icon"),
        "instructions": "",
        "instruction_template": None,
        "model_id": None,
        "model_name": None,
        "prompt_examples": [],
        "status": "draft",
        "completion_percentage": 20,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    
    # Increment downloads
    marketplace_agent["downloads"] = marketplace_agent.get("downloads", 0) + 1
    
    return record


# Connector Functions
def get_connectors(store: dict[str, Any]) -> dict:
    items = list(store["connectors"].values())
    for item in items:
        item["is_connected"] = False
    return {"items": items}


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    
    # Seed Clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    store["clients"][client1_id] = {"id": client1_id, "name": "Acme Corporation", "created_at": now}
    store["clients"][client2_id] = {"id": client2_id, "name": "Global Industries", "created_at": now}
    store["clients"][client3_id] = {"id": client3_id, "name": "Tech Solutions Inc", "created_at": now}
    
    # Seed AI Models
    model1_id = str(uuid.uuid4())
    model2_id = str(uuid.uuid4())
    model3_id = str(uuid.uuid4())
    store["ai_models"][model1_id] = {
        "id": model1_id,
        "name": "GPT-4 Turbo",
        "description": "Most capable model for complex tasks",
        "is_recommended": True
    }
    store["ai_models"][model2_id] = {
        "id": model2_id,
        "name": "GPT-3.5 Turbo",
        "description": "Fast and efficient for most tasks",
        "is_recommended": False
    }
    store["ai_models"][model3_id] = {
        "id": model3_id,
        "name": "Claude 3 Opus",
        "description": "Advanced reasoning and analysis",
        "is_recommended": False
    }
    
    # Seed FAQs
    faq1_id = str(uuid.uuid4())
    faq2_id = str(uuid.uuid4())
    faq3_id = str(uuid.uuid4())
    store["faqs"][faq1_id] = {
        "id": faq1_id,
        "question": "How do I reset my password?",
        "answer": "Navigate to Settings > Security > Reset Password. Follow the prompts to create a new password.",
        "category": "Account",
        "tags": ["password", "security", "account"],
        "is_published": True,
        "view_count": 125,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    store["faqs"][faq2_id] = {
        "id": faq2_id,
        "question": "What file formats are supported for uploads?",
        "answer": "We support PDF, DOCX, CSV, TXT, PNG, and JPG file formats for uploads.",
        "category": "Features",
        "tags": ["files", "upload", "formats"],
        "is_published": True,
        "view_count": 89,
        "sort_order": 2,
        "created_at": now,
        "updated_at": now
    }
    store["faqs"][faq3_id] = {
        "id": faq3_id,
        "question": "How do I create a new agent?",
        "answer": "Click on 'Create Agent' from the dashboard, fill in the required details, and click Save.",
        "category": "Agents",
        "tags": ["agent", "create", "setup"],
        "is_published": True,
        "view_count": 56,
        "sort_order": 3,
        "created_at": now,
        "updated_at": now
    }
    
    # Seed Support Guides
    guide1_id = str(uuid.uuid4())
    guide2_id = str(uuid.uuid4())
    store["support_guides"][guide1_id] = {
        "id": guide1_id,
        "title": "Getting Started with Agent Builder",
        "content": "This guide walks you through creating your first AI agent. Step 1: Navigate to Agents section...",
        "category": "Getting Started",
        "difficulty": "beginner",
        "tags": ["agent", "tutorial", "beginner"],
        "is_published": True,
        "view_count": 234,
        "estimated_time_minutes": 15,
        "created_at": now,
        "updated_at": now
    }
    store["support_guides"][guide2_id] = {
        "id": guide2_id,
        "title": "Advanced Prompt Engineering",
        "content": "Learn advanced techniques for crafting effective prompts. Topics covered include context setting...",
        "category": "Advanced",
        "difficulty": "advanced",
        "tags": ["prompts", "advanced", "optimization"],
        "is_published": True,
        "view_count": 78,
        "estimated_time_minutes": 45,
        "created_at": now,
        "updated_at": now
    }
    
    # Seed Projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Q4 Marketing Campaign",
        "description": "End of year marketing initiative",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of company website",
        "client_id": client2_id,
        "client_name": "Global Industries",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Data Migration",
        "description": "Legacy system data migration",
        "client_id": client3_id,
        "client_name": "Tech Solutions Inc",
        "status": "completed",
        "created_at": now - timedelta(days=30),
        "updated_at": now
    }
    
    # Seed Tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id,
        "client_id": client1_id,
        "project_id": project1_id,
        "step_name": "Review Campaign Brief",
        "task_type": "Review",
        "status": "Mark as completed",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "client_id": client1_id,
        "project_id": project1_id,
        "step_name": "Approve Budget",
        "task_type": "Approve",
        "status": "Mark as completed",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "client_id": client2_id,
        "project_id": project2_id,
        "step_name": "Provide Design Feedback",
        "task_type": "Input Required",
        "status": "Mark as completed",
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "client_id": client3_id,
        "project_id": project3_id,
        "step_name": "Verify Data Integrity",
        "task_type": "Review",
        "status": "Completed",
        "assigned_at": now - timedelta(days=5),
        "completed_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3)
    }
    
    # Seed Agents
    agent1_id = str(uuid.uuid4())
    agent2_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Customer Support Bot",
        "description": "Handles common customer inquiries",
        "icon": "support",
        "instructions": "You are a helpful customer support agent. Answer questions politely and accurately.",
        "instruction_template": "Support Agent",
        "model_id": model1_id,
        "model_name": "GPT-4 Turbo",
        "prompt_examples": ["How do I track my order?", "What is your return policy?"],
        "status": "published",
        "completion_percentage": 100,
        "created_at": now - timedelta(days=10),
        "updated_at": now
    }
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Data Analyzer",
        "description": "Analyzes data and provides insights",
        "icon": "chart",
        "instructions": "You are a data analyst. Analyze provided data and give clear insights.",
        "instruction_template": "Data Analyst",
        "model_id": model2_id,
        "model_name": "GPT-3.5 Turbo",
        "prompt_examples": ["Analyze this sales data", "What trends do you see?"],
        "status": "draft",
        "completion_percentage": 80,
        "created_at": now - timedelta(days=5),
        "updated_at": now
    }
    
    # Seed Chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Project Status Discussion",
        "project_id": project1_id,
        "project_name": "Q4 Marketing Campaign",
        "agent_id": None,
        "agent_name": None,
        "is_archived": False,
        "message_count": 4,
        "created_at": now - timedelta(days=1),
        "updated_at": now
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Customer Inquiry Help",
        "project_id": None,
        "project_name": None,
        "agent_id": agent1_id,
        "agent_name": "Customer Support Bot",
        "is_archived": False,
        "message_count": 2,
        "created_at": now,
        "updated_at": now
    }
    
    # Seed Chat Messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What is the current status of the Q4 campaign?",
        "response_time_ms": None,
        "feedback": None,
        "created_at": now - timedelta(hours=2)
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The Q4 campaign is currently in the planning phase. Key milestones have been set.",
        "response_time_ms": 145,
        "feedback": "positive",
        "created_at": now - timedelta(hours=2)
    }
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How do I track my order?",
        "response_time_ms": None,
        "feedback": None,
        "created_at": now - timedelta(minutes=30)
    }
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "You can track your order by logging into your account and navigating to Orders > Track Order.",
        "response_time_ms": 98,
        "feedback": None,
        "created_at": now - timedelta(minutes=30)
    }
    
    # Seed Notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "title": "New Task Assigned",
        "message": "You have been assigned a new task: Review Campaign Brief",
        "type": "task",
        "is_read": False,
        "action_url": f"/tasks/{task1_id}",
        "created_at": now - timedelta(hours=1)
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "title": "Agent Published",
        "message": "Your agent 'Customer Support Bot' has been published successfully",
        "type": "agent",
        "is_read": True,
        "action_url": f"/agents/{agent1_id}",
        "created_at": now - timedelta(days=1)
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "title": "System Update",
        "message": "New features have been added to the platform",
        "type": "system",
        "is_read": False,
        "action_url": None,
        "created_at": now - timedelta(hours=6)
    }
    
    # Seed Marketplace Agents
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    store["marketplace_agents"][mp1_id] = {
        "id": mp1_id,
        "name": "Legal Document Assistant",
        "description": "Helps analyze and summarize legal documents",
        "category": "Legal",
        "icon": "legal",
        "rating": 4.8,
        "downloads": 1520,
        "author": "LegalTech Solutions",
        "created_at": now - timedelta(days=60)
    }
    store["marketplace_agents"][mp2_id] = {
        "id": mp2_id,
        "name": "Code Review Helper",
        "description": "Reviews code and suggests improvements",
        "category": "Development",
        "icon": "code",
        "rating": 4.5,
        "downloads": 2340,
        "author": "DevTools Inc",
        "created_at": now - timedelta(days=45)
    }
    store["marketplace_agents"][mp3_id] = {
        "id": mp3_id,
        "name": "Financial Analyst",
        "description": "Analyzes financial data and creates reports",
        "category": "Finance",
        "icon": "finance",
        "rating": 4.7,
        "downloads": 890,
        "author": "FinanceAI Corp",
        "created_at": now - timedelta(days=30)
    }
    
    # Seed Connectors
    conn1_id = str(uuid.uuid4())
    conn2_id = str(uuid.uuid4())
    conn3_id = str(uuid.uuid4())
    conn4_id = str(uuid.uuid4())
    store["connectors"][conn1_id] = {
        "id": conn1_id,
        "name": "Salesforce",
        "description": "Connect to Salesforce CRM",
        "icon": "salesforce",
        "category": "CRM"
    }
    store["connectors"][conn2_id] = {
        "id": conn2_id,
        "name": "Slack",
        "description": "Integrate with Slack messaging",
        "icon": "slack",
        "category": "Communication"
    }
    store["connectors"][conn3_id] = {
        "id": conn3_id,
        "name": "Google Drive",
        "description": "Access files from Google Drive",
        "icon": "google-drive",
        "category": "Storage"
    }
    store["connectors"][conn4_id] = {
        "id": conn4_id,
        "name": "Jira",
        "description": "Connect to Jira project management",
        "icon": "jira",
        "category": "Project Management"
    }