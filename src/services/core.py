import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    ChatCreateRequest, FavoriteCreateRequest,
)
from src.database import get_store


# Task functions
def get_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by user
    items = [i for i in items if i.get("assigned_user_id") == user_id]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("project_name", "")).lower() or
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("step_name", "")).lower() or
            search_lower in str(i.get("task_type", "")).lower()
        )]
    
    # Filters
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    if status == "Completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    return task


# Client functions
def get_clients(store: dict[str, Any]) -> dict:
    items = list(store["clients"].values())
    items.sort(key=lambda i: i.get("name", ""))
    return {"items": items}


# Project functions
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add task counts
    for item in items:
        task_count = sum(1 for t in store["tasks"].values() if t.get("project_id") == item["id"])
        item["task_count"] = task_count
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
        task_count = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
        project["task_count"] = task_count
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client["name"] if client else "Unknown",
        "status": "Active",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    # Cascade delete tasks
    task_ids = [tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["status"] = "Archived"
    project["updated_at"] = datetime.utcnow()
    return project


# Agent functions
def get_agents(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    model: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    if model:
        items = [i for i in items if i.get("model") == model]
    
    # Add knowledge file counts
    for item in items:
        count = sum(1 for kf in store["knowledge_files"].values() if kf.get("agent_id") == item["id"])
        item["knowledge_file_count"] = count
    
    reverse = order == "desc"
    if sort_by == "usage_count":
        items.sort(key=lambda i: i.get("usage_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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
        count = sum(1 for kf in store["knowledge_files"].values() if kf.get("agent_id") == agent_id)
        agent["knowledge_file_count"] = count
        user = store["users"].get(agent.get("created_by_id"))
        agent["created_by_name"] = user["name"] if user else "Unknown"
    return agent


def create_agent(store: dict[str, Any], user_id: str, data: AgentCreateRequest) -> dict:
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    user = store["users"].get(user_id)
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "category": data.category or "Custom",
        "instructions": data.instructions,
        "instruction_template": data.instruction_template,
        "model": data.model,
        "prompt_examples": data.prompt_examples or [],
        "status": "Draft",
        "usage_count": 0,
        "knowledge_file_count": 0,
        "created_by_id": user_id,
        "created_by_name": user["name"] if user else "Unknown",
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = datetime.utcnow()
    return agent


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    # Cascade delete knowledge files
    kf_ids = [kfid for kfid, kf in store["knowledge_files"].items() if kf.get("agent_id") == agent_id]
    for kfid in kf_ids:
        del store["knowledge_files"][kfid]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    if not agent.get("name") or not agent.get("instructions") or not agent.get("model"):
        return {"error": "Agent must have name, instructions, and model to publish"}
    agent["status"] = "Published"
    agent["published_at"] = datetime.utcnow()
    agent["updated_at"] = datetime.utcnow()
    return agent


def clone_agent(store: dict[str, Any], agent_id: str, user_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    user = store["users"].get(user_id)
    record = {
        "id": record_id,
        "name": f"Copy of {agent['name']}",
        "description": agent.get("description"),
        "icon": agent.get("icon"),
        "category": agent.get("category"),
        "instructions": agent.get("instructions"),
        "instruction_template": agent.get("instruction_template"),
        "model": agent.get("model"),
        "prompt_examples": agent.get("prompt_examples", []),
        "status": "Draft",
        "usage_count": 0,
        "knowledge_file_count": 0,
        "created_by_id": user_id,
        "created_by_name": user["name"] if user else "Unknown",
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def preview_agent(store: dict[str, Any], agent_id: str, message: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    instructions = agent.get("instructions") or "I am an AI assistant."
    response = f"Based on my instructions: '{instructions[:100]}...', here is my response to '{message[:50]}...': This is a simulated response from the {agent['name']} agent."
    return {
        "response": response,
        "response_time_ms": 150,
    }


# Knowledge file functions
def upload_agent_knowledge(store: dict[str, Any], agent_id: str, filename: str, file_type: str, file_size: int) -> dict:
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": file_type,
        "file_size_bytes": file_size,
        "status": "Ready",
        "uploaded_at": now,
    }
    store["knowledge_files"][record_id] = record
    return record


def get_agent_knowledge(store: dict[str, Any], agent_id: str) -> dict:
    items = [kf for kf in store["knowledge_files"].values() if kf.get("agent_id") == agent_id]
    return {"items": items}


def delete_agent_knowledge(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    kf = store["knowledge_files"].get(file_id)
    if not kf or kf.get("agent_id") != agent_id:
        return False
    del store["knowledge_files"][file_id]
    return True


# Chat functions
def get_chats(
    store: dict[str, Any],
    user_id: str,
    project_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id and not c.get("is_archived")]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)
    
    # Add agent/project names
    for item in items:
        if item.get("agent_id"):
            agent = store["agents"].get(item["agent_id"])
            item["agent_name"] = agent["name"] if agent else None
        if item.get("project_id"):
            project = store["projects"].get(item["project_id"])
            item["project_name"] = project["name"] if project else None
    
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
    if not chat:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    result = {**chat, "messages": messages}
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        result["agent_name"] = agent["name"] if agent else None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        result["project_name"] = project["name"] if project else None
    
    return result


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50]
    elif not title:
        title = "New Chat"
    
    agent_name = None
    project_name = None
    if data.agent_id:
        agent = store["agents"].get(data.agent_id)
        agent_name = agent["name"] if agent else None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None
    
    record = {
        "id": record_id,
        "title": title,
        "user_id": user_id,
        "agent_id": data.agent_id,
        "agent_name": agent_name,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "last_message_at": now if data.initial_message else None,
        "created_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        send_chat_message(store, record_id, data.initial_message)
    
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    msg_ids = [mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "response_time_ms": None,
        "feedback": None,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg
    
    # Generate AI response
    agent = store["agents"].get(chat.get("agent_id")) if chat.get("agent_id") else None
    agent_name = agent["name"] if agent else "AI Assistant"
    response_content = f"Hello! I'm {agent_name}. You said: '{content[:100]}'. How can I help you further?"
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": response_content,
        "response_time_ms": 120,
        "feedback": None,
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    chat["last_message_at"] = datetime.utcnow()
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


def submit_message_feedback(store: dict[str, Any], chat_id: str, message_id: str, feedback: str) -> Optional[dict]:
    msg = store["chat_messages"].get(message_id)
    if not msg or msg.get("chat_id") != chat_id:
        return None
    msg["feedback"] = feedback
    return {"message_id": message_id, "feedback": feedback}


def copy_message(store: dict[str, Any], chat_id: str, message_id: str) -> Optional[dict]:
    msg = store["chat_messages"].get(message_id)
    if not msg or msg.get("chat_id") != chat_id:
        return None
    return {"success": True}


# Favorite functions
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = "all",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if item_type and item_type != "all":
        items = [i for i in items if i.get("item_type") == item_type]
    
    # Enrich with item names
    for item in items:
        if item.get("item_type") == "agent":
            agent = store["agents"].get(item.get("item_id"))
            item["item_name"] = agent["name"] if agent else "Unknown"
            item["item_description"] = agent.get("description")[:500] if agent and agent.get("description") else None
        elif item.get("item_type") == "project":
            project = store["projects"].get(item.get("item_id"))
            item["item_name"] = project["name"] if project else "Unknown"
            item["item_description"] = project.get("description")[:500] if project and project.get("description") else None
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> dict:
    # Check for duplicate
    for fav in store["favorites"].values():
        if fav.get("user_id") == user_id and fav.get("item_type") == data.item_type and fav.get("item_id") == data.item_id:
            return {"error": "Item already in favorites"}
    
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    item_name = "Unknown"
    item_description = None
    if data.item_type == "agent":
        agent = store["agents"].get(data.item_id)
        if agent:
            item_name = agent["name"]
            item_description = agent.get("description")[:500] if agent.get("description") else None
    elif data.item_type == "project":
        project = store["projects"].get(data.item_id)
        if project:
            item_name = project["name"]
            item_description = project.get("description")[:500] if project.get("description") else None
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "item_description": item_description,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Notification functions
def get_notifications(
    store: dict[str, Any],
    user_id: str,
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if unread_only:
        items = [i for i in items if not i.get("is_read")]
    
    unread_count = sum(1 for n in store["notifications"].values() if n.get("user_id") == user_id and not n.get("is_read"))
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
    notif = store["notifications"].get(notification_id)
    if not notif:
        return None
    notif["is_read"] = True
    return notif


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for notif in store["notifications"].values():
        if notif.get("user_id") == user_id and not notif.get("is_read"):
            notif["is_read"] = True
            count += 1
    return count


# Static data functions
def get_connectors() -> dict:
    return {
        "items": [
            {"id": str(uuid.uuid4()), "name": "PostgreSQL", "description": "Connect to PostgreSQL databases", "type": "database", "icon": "postgresql", "is_available": True},
            {"id": str(uuid.uuid4()), "name": "MySQL", "description": "Connect to MySQL databases", "type": "database", "icon": "mysql", "is_available": True},
            {"id": str(uuid.uuid4()), "name": "REST API", "description": "Connect to REST APIs", "type": "api", "icon": "api", "is_available": True},
            {"id": str(uuid.uuid4()), "name": "CSV Upload", "description": "Upload CSV files", "type": "file", "icon": "csv", "is_available": True},
            {"id": str(uuid.uuid4()), "name": "AWS S3", "description": "Connect to AWS S3 buckets", "type": "cloud_storage", "icon": "s3", "is_available": True},
            {"id": str(uuid.uuid4()), "name": "Google Cloud Storage", "description": "Connect to GCS buckets", "type": "cloud_storage", "icon": "gcs", "is_available": False},
        ]
    }


def get_ai_models() -> dict:
    return {
        "items": [
            {"id": "GPT-5.4", "name": "GPT-5.4", "description": "Most advanced model with superior reasoning", "is_recommended": True, "capabilities": ["text", "code", "analysis", "creative"]},
            {"id": "GPT-5.3", "name": "GPT-5.3", "description": "Fast and efficient for most tasks", "is_recommended": False, "capabilities": ["text", "code", "analysis"]},
            {"id": "GPT-40", "name": "GPT-40", "description": "Balanced performance and cost", "is_recommended": False, "capabilities": ["text", "code"]},
            {"id": "Claude Sonnet", "name": "Claude Sonnet", "description": "Excellent for nuanced conversations", "is_recommended": False, "capabilities": ["text", "analysis", "creative"]},
        ]
    }


def get_instruction_templates() -> dict:
    return {
        "items": [
            {"id": "news-digest", "name": "News Digest", "description": "Create daily news summaries", "content": "You are a news analyst. Your job is to summarize news articles, identify key themes, and present information in a clear, unbiased manner."},
            {"id": "data-analyst", "name": "Data Analyst", "description": "Analyze data and provide insights", "content": "You are a data analyst. Your role is to analyze data, identify patterns, create visualizations descriptions, and provide actionable insights."},
            {"id": "support-agent", "name": "Support Agent", "description": "Customer support assistant", "content": "You are a customer support agent. Be helpful, empathetic, and solution-oriented. Always aim to resolve issues efficiently."},
            {"id": "researcher", "name": "Researcher", "description": "Research and document findings", "content": "You are a research assistant. Conduct thorough research, cite sources, and present findings in a structured format."},
            {"id": "custom", "name": "Custom", "description": "Start from scratch", "content": ""},
        ]
    }


def generate_instructions(agent_name: str, agent_description: str) -> dict:
    instructions = f"""You are {agent_name}, an AI assistant designed for the following purpose:

{agent_description}

Core Responsibilities:
1. Understand and respond to user queries related to your domain
2. Provide accurate, helpful, and professional responses
3. Ask clarifying questions when needed
4. Maintain context throughout conversations

Communication Style:
- Be clear and concise
- Use appropriate technical terminology when relevant
- Adapt your tone to match the user's needs
- Always be respectful and professional"""
    return {"instructions": instructions}


def improve_instructions(current_instructions: str) -> dict:
    improved = f"""{current_instructions}

Enhanced Guidelines:
- Structure responses with clear sections when appropriate
- Provide examples to illustrate complex concepts
- Offer follow-up suggestions to guide users
- Acknowledge limitations and uncertainties
- Prioritize accuracy over speed"""
    return {"instructions": improved}


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    pending_tasks = sum(1 for t in store["tasks"].values() if t.get("assigned_user_id") == user_id and t.get("status") == "Mark as completed")
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "Active")
    published_agents = sum(1 for a in store["agents"].values() if a.get("status") == "Published")
    total_chats = sum(1 for c in store["chats"].values() if c.get("user_id") == user_id)
    
    # Get recent activity
    recent_activity = []
    
    # Recent tasks
    for task in sorted(store["tasks"].values(), key=lambda t: t.get("created_at") or datetime.min, reverse=True)[:3]:
        recent_activity.append({
            "type": "task",
            "description": f"Task assigned: {task.get('step_name')}",
            "link_url": f"/tasks/{task['id']}",
            "timestamp": task.get("created_at"),
        })
    
    # Recent agents
    for agent in sorted(store["agents"].values(), key=lambda a: a.get("created_at") or datetime.min, reverse=True)[:2]:
        recent_activity.append({
            "type": "agent",
            "description": f"Agent created: {agent.get('name')}",
            "link_url": f"/agents/{agent['id']}",
            "timestamp": agent.get("created_at"),
        })
    
    recent_activity.sort(key=lambda x: x.get("timestamp") or datetime.min, reverse=True)
    
    return {
        "pending_tasks": pending_tasks,
        "active_projects": active_projects,
        "published_agents": published_agents,
        "total_chats": total_chats,
        "recent_activity": recent_activity[:10],
    }


# Global search function
def global_search(store: dict[str, Any], user_id: str, query: str) -> dict:
    results = []
    query_lower = query.lower()
    
    # Search agents
    for agent in store["agents"].values():
        if query_lower in str(agent.get("name", "")).lower() or query_lower in str(agent.get("description", "")).lower():
            results.append({
                "type": "agent",
                "id": agent["id"],
                "title": agent["name"],
                "subtitle": agent.get("description", "")[:100] if agent.get("description") else None,
                "url": f"/agents/{agent['id']}",
            })
    
    # Search projects
    for project in store["projects"].values():
        if query_lower in str(project.get("name", "")).lower():
            results.append({
                "type": "project",
                "id": project["id"],
                "title": project["name"],
                "subtitle": project.get("client_name"),
                "url": f"/projects/{project['id']}",
            })
    
    # Search chats
    for chat in store["chats"].values():
        if chat.get("user_id") == user_id and query_lower in str(chat.get("title", "")).lower():
            results.append({
                "type": "chat",
                "id": chat["id"],
                "title": chat["title"],
                "subtitle": chat.get("agent_name"),
                "url": f"/chats/{chat['id']}",
            })
    
    # Search tasks
    for task in store["tasks"].values():
        if task.get("assigned_user_id") == user_id and query_lower in str(task.get("step_name", "")).lower():
            results.append({
                "type": "task",
                "id": task["id"],
                "title": task["step_name"],
                "subtitle": task.get("project_name"),
                "url": f"/tasks/{task['id']}",
            })
    
    return {"results": results[:20]}


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    default_user_id = "550e8400-e29b-41d4-a716-446655440000"
    
    # Create default user
    store["users"][default_user_id] = {
        "id": default_user_id,
        "name": "John Smith",
        "email": "john.smith@example.com",
        "role": "Admin",
        "avatar_url": None,
        "created_at": now,
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {"id": client1_id, "name": "Acme Corporation", "created_at": now, "updated_at": now}
    store["clients"][client2_id] = {"id": client2_id, "name": "TechStart Inc.", "created_at": now, "updated_at": now}
    store["clients"][client3_id] = {"id": client3_id, "name": "Global Finance Ltd", "created_at": now, "updated_at": now}
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id, "name": "Website Redesign", "description": "Complete overhaul of the corporate website",
        "client_id": client1_id, "client_name": "Acme Corporation", "status": "Active",
        "created_at": now - timedelta(days=30), "updated_at": now,
    }
    store["projects"][project2_id] = {
        "id": project2_id, "name": "Mobile App Development", "description": "Native iOS and Android application",
        "client_id": client2_id, "client_name": "TechStart Inc.", "status": "Active",
        "created_at": now - timedelta(days=20), "updated_at": now,
    }
    store["projects"][project3_id] = {
        "id": project3_id, "name": "Data Migration", "description": "Migrate legacy systems to cloud",
        "client_id": client3_id, "client_name": "Global Finance Ltd", "status": "On Hold",
        "created_at": now - timedelta(days=60), "updated_at": now,
    }
    store["projects"][project4_id] = {
        "id": project4_id, "name": "Security Audit", "description": "Comprehensive security assessment",
        "client_id": client1_id, "client_name": "Acme Corporation", "status": "Completed",
        "created_at": now - timedelta(days=90), "updated_at": now,
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id, "client_id": client1_id, "client_name": "Acme Corporation",
        "project_id": project1_id, "project_name": "Website Redesign",
        "step_name": "Review wireframes", "task_type": "Review", "status": "Mark as completed",
        "assigned_user_id": default_user_id, "assigned_at": now - timedelta(days=2),
        "completed_at": None, "created_at": now - timedelta(days=2), "updated_at": now,
    }
    store["tasks"][task2_id] = {
        "id": task2_id, "client_id": client1_id, "client_name": "Acme Corporation",
        "project_id": project1_id, "project_name": "Website Redesign",
        "step_name": "Approve design mockups", "task_type": "Approve", "status": "Mark as completed",
        "assigned_user_id": default_user_id, "assigned_at": now - timedelta(days=1),
        "completed_at": None, "created_at": now - timedelta(days=1), "updated_at": now,
    }
    store["tasks"][task3_id] = {
        "id": task3_id, "client_id": client2_id, "client_name": "TechStart Inc.",
        "project_id": project2_id, "project_name": "Mobile App Development",
        "step_name": "Provide API specifications", "task_type": "Input Required", "status": "Mark as completed",
        "assigned_user_id": default_user_id, "assigned_at": now - timedelta(hours=12),
        "completed_at": None, "created_at": now - timedelta(hours=12), "updated_at": now,
    }
    store["tasks"][task4_id] = {
        "id": task4_id, "client_id": client2_id, "client_name": "TechStart Inc.",
        "project_id": project2_id, "project_name": "Mobile App Development",
        "step_name": "Review sprint deliverables", "task_type": "Review", "status": "Completed",
        "assigned_user_id": default_user_id, "assigned_at": now - timedelta(days=5),
        "completed_at": now - timedelta(days=3), "created_at": now - timedelta(days=5), "updated_at": now,
    }
    store["tasks"][task5_id] = {
        "id": task5_id, "client_id": client3_id, "client_name": "Global Finance Ltd",
        "project_id": project3_id, "project_name": "Data Migration",
        "step_name": "Approve data mapping", "task_type": "Approve", "status": "Mark as completed",
        "assigned_user_id": default_user_id, "assigned_at": now - timedelta(days=7),
        "completed_at": None, "created_at": now - timedelta(days=7), "updated_at": now,
    }
    
    # Create agents
    agent1_id = str(uuid.uuid4())
    agent2_id = str(uuid.uuid4())
    agent3_id = str(uuid.uuid4())
    agent4_id = str(uuid.uuid4())
    
    store["agents"][agent1_id] = {
        "id": agent1_id, "name": "Research Assistant", "description": "Helps with research tasks and literature reviews",
        "icon": "research", "category": "Research",
        "instructions": "You are a research assistant specialized in academic and market research. Help users find information, summarize papers, and analyze data.",
        "instruction_template": "Researcher", "model": "GPT-5.4",
        "prompt_examples": ["Summarize this research paper", "Find recent studies on AI ethics", "Compare these two technologies"],
        "status": "Published", "usage_count": 156, "created_by_id": default_user_id, "created_by_name": "John Smith",
        "published_at": now - timedelta(days=15), "created_at": now - timedelta(days=20), "updated_at": now,
    }
    store["agents"][agent2_id] = {
        "id": agent2_id, "name": "Data Analyst Bot", "description": "Analyzes data and creates visualizations",
        "icon": "chart", "category": "Data Analysis",
        "instructions": "You are a data analyst. Help users understand their data, identify trends, and create meaningful insights.",
        "instruction_template": "Data Analyst", "model": "GPT-5.3",
        "prompt_examples": ["Analyze this dataset", "Create a summary of sales trends", "Identify outliers in the data"],
        "status": "Published", "usage_count": 89, "created_by_id": default_user_id, "created_by_name": "John Smith",
        "published_at": now - timedelta(days=10), "created_at": now - timedelta(days=15), "updated_at": now,
    }
    store["agents"][agent3_id] = {
        "id": agent3_id, "name": "Customer Support Agent", "description": "Handles customer inquiries and support tickets",
        "icon": "support", "category": "Support",
        "instructions": "You are a friendly customer support agent. Help customers resolve issues quickly and professionally.",
        "instruction_template": "Support Agent", "model": "Claude Sonnet",
        "prompt_examples": ["Help me with my order", "I have a billing question", "How do I reset my password"],
        "status": "Draft", "usage_count": 0, "created_by_id": default_user_id, "created_by_name": "John Smith",
        "published_at": None, "created_at": now - timedelta(days=5), "updated_at": now,
    }
    store["agents"][agent4_id] = {
        "id": agent4_id, "name": "Content Creator", "description": "Generates creative content and marketing copy",
        "icon": "pencil", "category": "Creative",
        "instructions": "You are a creative content writer. Help users create engaging content for various platforms.",
        "instruction_template": "Custom", "model": "GPT-5.4",
        "prompt_examples": ["Write a blog post about AI", "Create social media captions", "Draft an email newsletter"],
        "status": "Published", "usage_count": 234, "created_by_id": default_user_id, "created_by_name": "John Smith",
        "published_at": now - timedelta(days=25), "created_at": now - timedelta(days=30), "updated_at": now,
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id, "title": "Research on AI trends", "user_id": default_user_id,
        "agent_id": agent1_id, "agent_name": "Research Assistant", "project_id": None, "project_name": None,
        "is_archived": False, "last_message_at": now - timedelta(hours=2), "created_at": now - timedelta(days=3),
    }
    store["chats"][chat2_id] = {
        "id": chat2_id, "title": "Sales data analysis", "user_id": default_user_id,
        "agent_id": agent2_id, "agent_name": "Data Analyst Bot", "project_id": project1_id, "project_name": "Website Redesign",
        "is_archived": False, "last_message_at": now - timedelta(hours=5), "created_at": now - timedelta(days=1),
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id, "chat_id": chat1_id, "role": "user",
        "content": "What are the latest trends in AI for 2024?",
        "response_time_ms": None, "feedback": None, "created_at": now - timedelta(hours=3),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id, "chat_id": chat1_id, "role": "assistant",
        "content": "The key AI trends for 2024 include: 1) Multimodal AI systems, 2) AI agents and autonomous systems, 3) Edge AI deployment, 4) AI governance and regulation, 5) Generative AI in enterprise applications.",
        "response_time_ms": 150, "feedback": "thumbs_up", "created_at": now - timedelta(hours=3) + timedelta(seconds=5),
    }
    store["chat_messages"][msg3_id] = {
        "id": msg3_id, "chat_id": chat2_id, "role": "user",
        "content": "Can you analyze the Q3 sales data?",
        "response_time_ms": None, "feedback": None, "created_at": now - timedelta(hours=6),
    }
    store["chat_messages"][msg4_id] = {
        "id": msg4_id, "chat_id": chat2_id, "role": "assistant",
        "content": "Based on the Q3 sales data, I can see a 15% increase in overall revenue compared to Q2. The top performing products were in the electronics category.",
        "response_time_ms": 200, "feedback": None, "created_at": now - timedelta(hours=6) + timedelta(seconds=8),
    }
    
    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    
    store["notifications"][notif1_id] = {
        "id": notif1_id, "user_id": default_user_id, "type": "task_assigned",
        "title": "New Task Assigned", "message": "You have been assigned to review wireframes for Website Redesign project.",
        "is_read": False, "link_url": f"/tasks/{task1_id}", "created_at": now - timedelta(days=2),
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id, "user_id": default_user_id, "type": "agent_published",
        "title": "Agent Published", "message": "Your agent 'Research Assistant' has been published to the marketplace.",
        "is_read": True, "link_url": f"/agents/{agent1_id}", "created_at": now - timedelta(days=15),
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id, "user_id": default_user_id, "type": "system",
        "title": "System Update", "message": "New features have been added to the AI Marketplace platform.",
        "is_read": False, "link_url": None, "created_at": now - timedelta(hours=12),
    }
    
    # Create favorites
    fav1_id = str(uuid.uuid4())
    fav2_id = str(uuid.uuid4())
    
    store["favorites"][fav1_id] = {
        "id": fav1_id, "user_id": default_user_id, "item_type": "agent",
        "item_id": agent1_id, "item_name": "Research Assistant", "item_description": "Helps with research tasks and literature reviews",
        "created_at": now - timedelta(days=10),
    }
    store["favorites"][fav2_id] = {
        "id": fav2_id, "user_id": default_user_id, "item_type": "project",
        "item_id": project1_id, "item_name": "Website Redesign", "item_description": "Complete overhaul of the corporate website",
        "created_at": now - timedelta(days=5),
    }