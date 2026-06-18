import uuid
import time
import random
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    InstructionGenerateRequest, InstructionImproveRequest,
    FavoriteCreateRequest,
)


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Notifications
def get_notifications(store: dict[str, Any], user_id: str, unread_only: bool, page: int, page_size: int) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    if unread_only:
        items = [n for n in items if not n.get("is_read")]
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def get_notification_count(store: dict[str, Any], user_id: str) -> dict:
    count = sum(1 for n in store["notifications"].values() if n.get("user_id") == user_id and not n.get("is_read"))
    return {"unread_count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


# Tasks
def get_tasks(store: dict[str, Any], user_id: str, search: Optional[str], client_id: Optional[str],
              project_id: Optional[str], task_type: Optional[str], status: Optional[str],
              sort_by: str, order: str, page: int, page_size: int) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by assigned user
    items = [t for t in items if t.get("assigned_to_id") == user_id]
    
    # Exclude tasks where project is archived or doesn't exist
    valid_items = []
    for task in items:
        project = store["projects"].get(task.get("project_id"))
        if project and project.get("status") != "archived":
            valid_items.append(task)
    items = valid_items
    
    # Add client_name and project_name
    for task in items:
        client = store["clients"].get(task.get("client_id"))
        project = store["projects"].get(task.get("project_id"))
        task["client_name"] = client.get("name") if client else ""
        task["project_name"] = project.get("name") if project else ""
    
    # Search
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    # Filters
    if client_id:
        items = [t for t in items if t.get("client_id") == client_id]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    if task_type:
        items = [t for t in items if t.get("task_type") == task_type]
    if status:
        items = [t for t in items if t.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    task["client_name"] = client.get("name") if client else ""
    task["project_name"] = project.get("name") if project else ""
    return task


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    task["status"] = status
    task["updated_at"] = _now()
    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    task["client_name"] = client.get("name") if client else ""
    task["project_name"] = project.get("name") if project else ""
    return task


# Clients
def get_clients(store: dict[str, Any]) -> dict:
    items = list(store["clients"].values())
    items.sort(key=lambda x: x.get("name", ""))
    return {"items": items}


# Projects
def get_projects(store: dict[str, Any], user_id: str, search: Optional[str], client_id: Optional[str],
                 status: Optional[str], sort_by: str, order: str, page: int, page_size: int) -> dict:
    items = [p for p in store["projects"].values() if p.get("owner_id") == user_id]
    
    # Add client_name
    for project in items:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("name") if client else None
    
    # Search
    if search:
        search_lower = search.lower()
        items = [p for p in items if (
            search_lower in p.get("name", "").lower() or
            search_lower in (p.get("description") or "").lower()
        )]
    
    # Filters
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    if status:
        items = [p for p in items if p.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else None
    return project


def create_project(store: dict[str, Any], user_id: str, data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "owner_id": user_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    client = store["clients"].get(data.client_id)
    record["client_name"] = client.get("name") if client else None
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else None
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    # Cascade delete related chats
    chats_to_delete = [c["id"] for c in store["chats"].values() if c.get("project_id") == project_id]
    for chat_id in chats_to_delete:
        delete_chat(store, chat_id)
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["status"] = "archived"
    project["updated_at"] = _now()
    
    # Create archive entry
    archive_id = str(uuid.uuid4())
    store["archives"][archive_id] = {
        "id": archive_id,
        "item_type": "project",
        "item_id": project_id,
        "item_name": project["name"],
        "archived_at": _now(),
        "user_id": project.get("owner_id"),
    }
    
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else None
    return project


# Chats
def get_chats(store: dict[str, Any], user_id: str, project_id: Optional[str], page: int, page_size: int) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id and not c.get("is_archived")]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    # Add last_message_preview
    for chat in items:
        messages = [m for m in store["messages"].values() if m.get("chat_id") == chat["id"]]
        if messages:
            messages.sort(key=lambda x: x.get("created_at", ""))
            last_msg = messages[-1]
            chat["last_message_preview"] = last_msg.get("content", "")[:200]
        else:
            chat["last_message_preview"] = None
    
    items.sort(key=lambda x: x.get("updated_at") or "", reverse=True)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda x: x.get("created_at", ""))
    return {**chat, "messages": messages}


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    title = data.title if data.title else "New Chat"
    record = {
        "id": record_id,
        "title": title,
        "user_id": user_id,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Handle initial message
    if data.initial_message:
        send_message(store, record_id, data.initial_message)
    
    record["last_message_preview"] = data.initial_message[:200] if data.initial_message else None
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    # Delete related messages
    messages_to_delete = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in messages_to_delete:
        del store["messages"][msg_id]
    return True


def send_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = _now()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "feedback": None,
        "response_time_ms": None,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_msg
    
    # Simulate AI response
    start_time = time.time()
    ai_response = f"I understand you're asking about: {content[:100]}. This is a simulated AI response. How can I help you further?"
    response_time_ms = int((time.time() - start_time) * 1000) + random.randint(100, 500)
    
    # Create assistant message
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response,
        "feedback": None,
        "response_time_ms": response_time_ms,
        "created_at": _now(),
    }
    store["messages"][assistant_msg_id] = assistant_msg
    
    # Update chat timestamp
    chat["updated_at"] = _now()
    
    return assistant_msg


def submit_message_feedback(store: dict[str, Any], chat_id: str, message_id: str, feedback: str) -> Optional[dict]:
    message = store["messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    message["feedback"] = feedback
    return message


def copy_message(store: dict[str, Any], chat_id: str, message_id: str) -> bool:
    message = store["messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return False
    return True


# Agents
def get_agents(store: dict[str, Any], user_id: str, search: Optional[str], category: Optional[str],
               status: Optional[str], created_by_me: Optional[bool], sort_by: str, order: str,
               page: int, page_size: int) -> dict:
    items = list(store["agents"].values())
    
    if created_by_me:
        items = [a for a in items if a.get("created_by_id") == user_id]
    
    # Add model_name
    for agent in items:
        model = store["models"].get(agent.get("model_id"))
        agent["model_name"] = model.get("name") if model else None
    
    # Search
    if search:
        search_lower = search.lower()
        items = [a for a in items if (
            search_lower in a.get("name", "").lower() or
            search_lower in (a.get("description") or "").lower()
        )]
    
    # Filters
    if category:
        items = [a for a in items if a.get("category") == category]
    if status:
        items = [a for a in items if a.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    model = store["models"].get(agent.get("model_id"))
    agent["model_name"] = model.get("name") if model else None
    return agent


def create_agent(store: dict[str, Any], user_id: str, data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "instructions": None,
        "instruction_template": None,
        "model_id": None,
        "model_name": None,
        "prompt_examples": [],
        "status": "draft",
        "category": data.category,
        "usage_count": 0,
        "current_step": 1,
        "created_by_id": user_id,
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
    agent["updated_at"] = _now()
    model = store["models"].get(agent.get("model_id"))
    agent["model_name"] = model.get("name") if model else None
    return agent


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    # Delete related knowledge files
    files_to_delete = [f["id"] for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    for file_id in files_to_delete:
        del store["knowledge_files"][file_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Validate required fields
    if not agent.get("name") or not agent.get("instructions") or not agent.get("model_id"):
        return {"error": "Agent must have name, instructions, and model_id to be published"}
    
    agent["status"] = "published"
    agent["updated_at"] = _now()
    model = store["models"].get(agent.get("model_id"))
    agent["model_name"] = model.get("name") if model else None
    return agent


def preview_agent(store: dict[str, Any], agent_id: str, message: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    start_time = time.time()
    instructions = agent.get("instructions") or "You are a helpful assistant."
    response = f"Based on my instructions ({instructions[:50]}...), here's my response to '{message[:50]}': This is a preview response."
    response_time_ms = int((time.time() - start_time) * 1000) + random.randint(100, 500)
    
    return {
        "user_message": message,
        "assistant_response": response,
        "response_time_ms": response_time_ms
    }


def clear_agent_preview(store: dict[str, Any], agent_id: str) -> bool:
    agent = store["agents"].get(agent_id)
    return agent is not None


# Agent Knowledge
def get_agent_knowledge(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    files = [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    return {"items": files}


def upload_agent_knowledge(store: dict[str, Any], agent_id: str, file) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    filename = file.filename
    ext = filename.split(".")[-1].upper() if "." in filename else ""
    
    if ext not in ["PDF", "DOCX", "CSV", "TXT"]:
        return {"error": "Invalid file type. Allowed: PDF, DOCX, CSV, TXT"}
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": ext,
        "file_size_bytes": random.randint(1000, 100000),
        "file_path": f"/uploads/{record_id}/{filename}",
        "status": "processing",
        "created_at": _now(),
    }
    store["knowledge_files"][record_id] = record
    
    # Simulate processing completion
    record["status"] = "ready"
    
    return record


def delete_agent_knowledge(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    file = store["knowledge_files"].get(file_id)
    if not file or file.get("agent_id") != agent_id:
        return False
    del store["knowledge_files"][file_id]
    return True


# Instruction Generation
def generate_agent_instructions(data: InstructionGenerateRequest) -> dict:
    templates = {
        "News Digest": "You are a News Digest AI agent. Your role is to summarize and present news articles in a clear, concise manner. Focus on key facts, maintain objectivity, and provide relevant context.",
        "Data Analyst": "You are a Data Analyst AI agent. Your role is to analyze data, identify patterns, and provide insights. Present findings clearly with supporting evidence and visualizations when helpful.",
        "Support Agent": "You are a Support Agent AI. Your role is to help users resolve issues efficiently and empathetically. Always acknowledge concerns, provide clear solutions, and ensure customer satisfaction.",
        "Researcher": "You are a Research AI agent. Your role is to conduct thorough research, synthesize information from multiple sources, and present well-structured findings with proper citations.",
        "Custom": "You are a helpful AI assistant. Provide accurate, helpful responses while being respectful and professional."
    }
    
    base_instructions = templates.get(data.template, templates["Custom"])
    
    if data.agent_name:
        base_instructions = f"Your name is {data.agent_name}. " + base_instructions
    
    if data.agent_description:
        base_instructions += f" Additional context: {data.agent_description}"
    
    return {"instructions": base_instructions}


def improve_agent_instructions(data: InstructionImproveRequest) -> dict:
    current = data.current_instructions
    improved = current + "\n\nAdditional guidelines:\n- Be concise and clear\n- Ask clarifying questions when needed\n- Provide examples when helpful\n- Maintain a professional tone"
    return {"instructions": improved}


# Models
def get_models(store: dict[str, Any]) -> dict:
    items = list(store["models"].values())
    return {"items": items}


def recommend_model(store: dict[str, Any], instructions: str) -> dict:
    instructions_lower = instructions.lower()
    
    if "code" in instructions_lower or "programming" in instructions_lower:
        return {"recommended_model_id": "gpt-4", "reason": "GPT-4 excels at code-related tasks with strong reasoning capabilities."}
    elif "creative" in instructions_lower or "writing" in instructions_lower:
        return {"recommended_model_id": "claude-3", "reason": "Claude-3 is excellent for creative writing and nuanced content."}
    elif "fast" in instructions_lower or "quick" in instructions_lower:
        return {"recommended_model_id": "gpt-3.5-turbo", "reason": "GPT-3.5 Turbo offers fast responses for quick tasks."}
    else:
        return {"recommended_model_id": "gpt-4", "reason": "GPT-4 provides the best balance of capability and reliability for general tasks."}


# Favorites
def get_favorites(store: dict[str, Any], user_id: str, item_type: Optional[str], page: int, page_size: int) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> dict:
    # Check for duplicates
    for fav in store["favorites"].values():
        if (fav.get("user_id") == user_id and 
            fav.get("item_type") == data.item_type and 
            fav.get("item_id") == data.item_id):
            return {"error": "Item already in favorites"}
    
    # Get item details
    item_name = ""
    item_description = None
    
    if data.item_type == "agent":
        item = store["agents"].get(data.item_id)
        if item:
            item_name = item.get("name", "")
            item_description = item.get("description")
    elif data.item_type == "project":
        item = store["projects"].get(data.item_id)
        if item:
            item_name = item.get("name", "")
            item_description = item.get("description")
    elif data.item_type == "chat":
        item = store["chats"].get(data.item_id)
        if item:
            item_name = item.get("title", "")
    
    if not item_name:
        return {"error": "Item not found"}
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "item_description": item_description,
        "created_at": _now(),
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Dashboard
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    today = datetime.utcnow().date()
    
    projects = [p for p in store["projects"].values() if p.get("owner_id") == user_id]
    tasks = [t for t in store["tasks"].values() if t.get("assigned_to_id") == user_id]
    agents = list(store["agents"].values())
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    completed_today = sum(1 for t in tasks if t.get("status") == "Completed" and 
                         t.get("updated_at") and t["updated_at"].date() == today)
    
    chats_today = sum(1 for c in chats if c.get("created_at") and c["created_at"].date() == today)
    
    return {
        "total_projects": len(projects),
        "active_projects": sum(1 for p in projects if p.get("status") == "active"),
        "pending_tasks": sum(1 for t in tasks if t.get("status") == "Mark as completed"),
        "completed_tasks_today": completed_today,
        "total_agents": len(agents),
        "published_agents": sum(1 for a in agents if a.get("status") == "published"),
        "total_chats": len(chats),
        "chats_today": chats_today,
    }


# Connectors
def get_connectors(store: dict[str, Any]) -> dict:
    items = list(store["connectors"].values())
    return {"items": items}


# User Profile
def get_user_profile(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if user:
        return user
    return {
        "id": user_id,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Admin",
        "avatar_url": None
    }


# Archives
def get_archives(store: dict[str, Any], user_id: str, item_type: Optional[str], page: int, page_size: int) -> dict:
    items = [a for a in store["archives"].values() if a.get("user_id") == user_id]
    
    if item_type:
        items = [a for a in items if a.get("item_type") == item_type]
    
    items.sort(key=lambda x: x.get("archived_at") or "", reverse=True)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def restore_archive(store: dict[str, Any], archive_id: str) -> Optional[dict]:
    archive = store["archives"].get(archive_id)
    if not archive:
        return None
    
    item_type = archive.get("item_type")
    item_id = archive.get("item_id")
    
    if item_type == "project":
        project = store["projects"].get(item_id)
        if project:
            project["status"] = "active"
            project["updated_at"] = _now()
    elif item_type == "chat":
        chat = store["chats"].get(item_id)
        if chat:
            chat["is_archived"] = False
            chat["updated_at"] = _now()
    elif item_type == "agent":
        agent = store["agents"].get(item_id)
        if agent:
            agent["status"] = "draft"
            agent["updated_at"] = _now()
    
    del store["archives"][archive_id]
    return archive


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    # Default User
    default_user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][default_user_id] = {
        "id": default_user_id,
        "name": "John Smith",
        "email": "john.smith@example.com",
        "role": "Admin",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation"},
        {"name": "TechStart Inc"},
        {"name": "Global Ventures"},
        {"name": "Innovation Labs"},
    ]
    for data in clients_data:
        client_id = str(uuid.uuid4())
        client_ids.append(client_id)
        store["clients"][client_id] = {
            "id": client_id,
            "name": data["name"],
            "created_at": now,
        }
    
    # Projects
    project_ids = []
    projects_data = [
        {"name": "E-commerce Platform Redesign", "description": "Complete redesign of the main e-commerce platform", "client_idx": 0, "status": "active"},
        {"name": "Mobile App Development", "description": "Native mobile app for iOS and Android", "client_idx": 1, "status": "active"},
        {"name": "Data Analytics Dashboard", "description": "Real-time analytics dashboard for business metrics", "client_idx": 2, "status": "active"},
        {"name": "Legacy System Migration", "description": "Migration from legacy systems to cloud infrastructure", "client_idx": 3, "status": "completed"},
    ]
    for data in projects_data:
        project_id = str(uuid.uuid4())
        project_ids.append(project_id)
        store["projects"][project_id] = {
            "id": project_id,
            "name": data["name"],
            "description": data["description"],
            "client_id": client_ids[data["client_idx"]],
            "owner_id": default_user_id,
            "status": data["status"],
            "created_at": now - timedelta(days=random.randint(10, 60)),
            "updated_at": now - timedelta(days=random.randint(0, 5)),
        }
    
    # Tasks
    tasks_data = [
        {"project_idx": 0, "client_idx": 0, "step_name": "UI Design Review", "task_type": "Review", "status": "Mark as completed"},
        {"project_idx": 0, "client_idx": 0, "step_name": "Budget Approval", "task_type": "Approve", "status": "Mark as completed"},
        {"project_idx": 1, "client_idx": 1, "step_name": "API Integration", "task_type": "Input Required", "status": "Mark as completed"},
        {"project_idx": 2, "client_idx": 2, "step_name": "Dashboard Mockup", "task_type": "Review", "status": "Completed"},
        {"project_idx": 2, "client_idx": 2, "step_name": "Data Source Config", "task_type": "Input Required", "status": "Mark as completed"},
    ]
    for data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "project_id": project_ids[data["project_idx"]],
            "client_id": client_ids[data["client_idx"]],
            "step_name": data["step_name"],
            "task_type": data["task_type"],
            "status": data["status"],
            "assigned_to_id": default_user_id,
            "assigned_at": now - timedelta(days=random.randint(1, 10)),
            "created_at": now - timedelta(days=random.randint(5, 15)),
            "updated_at": now - timedelta(days=random.randint(0, 3)),
        }
    
    # Models
    models_data = [
        {"id": "gpt-4", "name": "GPT-4", "description": "Most capable model for complex tasks", "is_recommended": True, "capabilities": ["reasoning", "coding", "analysis"]},
        {"id": "gpt-3.5-turbo", "name": "GPT-3.5 Turbo", "description": "Fast and efficient for common tasks", "is_recommended": False, "capabilities": ["chat", "summarization"]},
        {"id": "claude-3", "name": "Claude 3", "description": "Excellent for creative and nuanced tasks", "is_recommended": False, "capabilities": ["writing", "analysis", "coding"]},
        {"id": "gemini-pro", "name": "Gemini Pro", "description": "Google's advanced multimodal model", "is_recommended": False, "capabilities": ["multimodal", "reasoning"]},
    ]
    for data in models_data:
        store["models"][data["id"]] = data
    
    # Agents
    agent_ids = []
    agents_data = [
        {"name": "Research Assistant", "description": "Helps with research and data gathering", "category": "Research", "status": "published", "instructions": "You are a research assistant. Help users find and analyze information."},
        {"name": "Code Reviewer", "description": "Reviews code and suggests improvements", "category": "Data Analysis", "status": "published", "instructions": "You are a code reviewer. Analyze code for bugs, improvements, and best practices."},
        {"name": "Customer Support Bot", "description": "Handles customer inquiries efficiently", "category": "Support", "status": "published", "instructions": "You are a customer support agent. Help users resolve issues professionally."},
        {"name": "Content Writer", "description": "Creates engaging content for various purposes", "category": "Creative", "status": "draft", "instructions": None},
    ]
    for data in agents_data:
        agent_id = str(uuid.uuid4())
        agent_ids.append(agent_id)
        store["agents"][agent_id] = {
            "id": agent_id,
            "name": data["name"],
            "description": data["description"],
            "icon": "🤖",
            "instructions": data["instructions"],
            "instruction_template": "Custom",
            "model_id": "gpt-4" if data["status"] == "published" else None,
            "model_name": "GPT-4" if data["status"] == "published" else None,
            "prompt_examples": ["How can you help me?", "What are your capabilities?"],
            "status": data["status"],
            "category": data["category"],
            "usage_count": random.randint(10, 500) if data["status"] == "published" else 0,
            "current_step": 6 if data["status"] == "published" else 1,
            "created_by_id": default_user_id,
            "created_at": now - timedelta(days=random.randint(20, 90)),
            "updated_at": now - timedelta(days=random.randint(0, 10)),
        }
    
    # Chats
    chat_ids = []
    chats_data = [
        {"title": "Project Planning Discussion", "project_idx": 0, "agent_idx": 0},
        {"title": "Code Review Session", "project_idx": 1, "agent_idx": 1},
        {"title": "Customer Inquiry #1234", "project_idx": None, "agent_idx": 2},
    ]
    for data in chats_data:
        chat_id = str(uuid.uuid4())
        chat_ids.append(chat_id)
        store["chats"][chat_id] = {
            "id": chat_id,
            "title": data["title"],
            "user_id": default_user_id,
            "project_id": project_ids[data["project_idx"]] if data["project_idx"] is not None else None,
            "agent_id": agent_ids[data["agent_idx"]] if data["agent_idx"] is not None else None,
            "is_archived": False,
            "created_at": now - timedelta(days=random.randint(1, 20)),
            "updated_at": now - timedelta(hours=random.randint(1, 48)),
        }
    
    # Messages for chats
    messages_data = [
        {"chat_idx": 0, "role": "user", "content": "What are the key milestones for this project?"},
        {"chat_idx": 0, "role": "assistant", "content": "Based on the project scope, here are the key milestones:\n1. Requirements gathering (Week 1-2)\n2. Design phase (Week 3-4)\n3. Development sprint 1 (Week 5-8)\n4. Testing (Week 9-10)\n5. Launch (Week 11)"},
        {"chat_idx": 1, "role": "user", "content": "Can you review this function for potential issues?"},
        {"chat_idx": 1, "role": "assistant", "content": "I'd be happy to review the function. Please share the code and I'll analyze it for bugs, performance issues, and best practices."},
        {"chat_idx": 2, "role": "user", "content": "I'm having trouble with my order #5678"},
        {"chat_idx": 2, "role": "assistant", "content": "I'm sorry to hear you're having trouble with your order. Let me look up order #5678 for you. Could you please confirm the email address associated with this order?"},
    ]
    for data in messages_data:
        msg_id = str(uuid.uuid4())
        store["messages"][msg_id] = {
            "id": msg_id,
            "chat_id": chat_ids[data["chat_idx"]],
            "role": data["role"],
            "content": data["content"],
            "feedback": None,
            "response_time_ms": random.randint(100, 800) if data["role"] == "assistant" else None,
            "created_at": now - timedelta(hours=random.randint(1, 48)),
        }
    
    # Notifications
    notifications_data = [
        {"title": "New Task Assigned", "message": "You have been assigned a new task: UI Design Review", "type": "info", "is_read": False},
        {"title": "Project Update", "message": "E-commerce Platform Redesign status has been updated", "type": "success", "is_read": False},
        {"title": "Deadline Approaching", "message": "Budget Approval task is due in 2 days", "type": "warning", "is_read": True},
        {"title": "Agent Published", "message": "Your Research Assistant agent is now live", "type": "success", "is_read": True},
    ]
    for data in notifications_data:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": default_user_id,
            "title": data["title"],
            "message": data["message"],
            "type": data["type"],
            "is_read": data["is_read"],
            "link": None,
            "created_at": now - timedelta(hours=random.randint(1, 72)),
        }
    
    # Connectors
    connectors_data = [
        {"id": "slack", "name": "Slack", "description": "Connect with Slack for notifications", "icon": "💬", "is_available": True},
        {"id": "jira", "name": "Jira", "description": "Integrate with Jira for project management", "icon": "📋", "is_available": True},
        {"id": "github", "name": "GitHub", "description": "Connect to GitHub repositories", "icon": "🐙", "is_available": True},
        {"id": "salesforce", "name": "Salesforce", "description": "Sync with Salesforce CRM", "icon": "☁️", "is_available": False},
    ]
    for data in connectors_data:
        store["connectors"][data["id"]] = data
    
    # Favorites
    fav_id = str(uuid.uuid4())
    store["favorites"][fav_id] = {
        "id": fav_id,
        "user_id": default_user_id,
        "item_type": "agent",
        "item_id": agent_ids[0],
        "item_name": "Research Assistant",
        "item_description": "Helps with research and data gathering",
        "created_at": now - timedelta(days=5),
    }