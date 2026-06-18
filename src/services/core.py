"""Core business logic services using in-memory store."""
import uuid
import time
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import UploadFile

from src.database import get_store
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    ChatCreateRequest,
)


# Task Services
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
    """Filter tasks by assigned_to_user_id with search, filter, sort capabilities."""
    items = list(store["tasks"].values())
    
    # Filter by assigned user
    items = [i for i in items if i.get("assigned_to_user_id") == user_id]
    
    # Search across project_name, client_name, step_name, task_type
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]
    
    # Filter by client_id
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by task_type
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    # Filter by status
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
    """Fetch single task with client/project names."""
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    """Toggle task status between 'Mark as completed' and 'Completed'."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    return task


# Client Services
def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """List clients with optional name search."""
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    items.sort(key=lambda i: i.get("name", ""))
    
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


# Project Services
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Filter projects with search, client filter, status filter."""
    items = list(store["projects"].values())
    
    # Enrich with client_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("name") if client else "Unknown"
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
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
    """Fetch single project with client_name."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else "Unknown"
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    """Verify client_id exists, create with status='active'."""
    if data.client_id not in store["clients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client.get("name") if client else "Unknown",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    """Partial update project."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else "Unknown"
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete project."""
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    return True


# Agent Services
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
    """List agents with filters and compute knowledge_files_count."""
    items = list(store["agents"].values())
    
    # Compute knowledge_files_count for each agent
    for item in items:
        count = sum(
            1 for f in store["knowledge_files"].values()
            if f.get("agent_id") == item["id"]
        )
        item["knowledge_files_count"] = count
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if model:
        items = [i for i in items if i.get("model") == model]
    
    reverse = order == "desc"
    if sort_by == "rating":
        items.sort(key=lambda i: i.get("rating") or 0, reverse=reverse)
    elif sort_by == "usage_count":
        items.sort(key=lambda i: i.get("usage_count") or 0, reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)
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
    """Fetch single agent with knowledge_files_count."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    count = sum(
        1 for f in store["knowledge_files"].values()
        if f.get("agent_id") == agent_id
    )
    agent["knowledge_files_count"] = count
    return agent


def create_agent(store: dict[str, Any], user_id: str, data: AgentCreateRequest) -> dict:
    """Create agent in 'draft' status."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "category": data.category,
        "instructions": data.instructions,
        "instruction_template": data.instruction_template,
        "model": data.model or "GPT-5.4",
        "model_description": None,
        "prompt_examples": data.prompt_examples,
        "status": "draft",
        "rating": None,
        "usage_count": 0,
        "knowledge_files_count": 0,
        "created_by_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    """Partial update agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = datetime.utcnow()
    
    count = sum(
        1 for f in store["knowledge_files"].values()
        if f.get("agent_id") == agent_id
    )
    agent["knowledge_files_count"] = count
    
    return agent


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    """Delete agent and cascade to knowledge files."""
    if agent_id not in store["agents"]:
        return False
    
    # Delete related knowledge files
    files_to_delete = [
        fid for fid, f in store["knowledge_files"].items()
        if f.get("agent_id") == agent_id
    ]
    for fid in files_to_delete:
        del store["knowledge_files"][fid]
    
    del store["agents"][agent_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Any:
    """Change agent status from 'draft' to 'published'."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if agent["status"] != "draft":
        return "invalid_status"
    
    agent["status"] = "published"
    agent["updated_at"] = datetime.utcnow()
    
    count = sum(
        1 for f in store["knowledge_files"].values()
        if f.get("agent_id") == agent_id
    )
    agent["knowledge_files_count"] = count
    
    return agent


# Knowledge File Services
ALLOWED_FILE_TYPES = {
    "application/pdf": "PDF",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
    "text/csv": "CSV",
    "text/plain": "TXT",
}

EXTENSION_TO_TYPE = {
    ".pdf": "PDF",
    ".docx": "DOCX",
    ".csv": "CSV",
    ".txt": "TXT",
}


async def upload_agent_knowledge(
    store: dict[str, Any],
    agent_id: str,
    file: UploadFile,
) -> Any:
    """Upload knowledge file to agent."""
    if agent_id not in store["agents"]:
        return None
    
    # Determine file type
    file_type = None
    if file.content_type in ALLOWED_FILE_TYPES:
        file_type = ALLOWED_FILE_TYPES[file.content_type]
    else:
        # Try by extension
        filename_lower = (file.filename or "").lower()
        for ext, ftype in EXTENSION_TO_TYPE.items():
            if filename_lower.endswith(ext):
                file_type = ftype
                break
    
    if not file_type:
        return "invalid_type"
    
    # Read file content to get size
    content = await file.read()
    file_size = len(content)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": file.filename,
        "file_type": file_type,
        "file_size": file_size,
        "storage_path": f"/storage/{agent_id}/{record_id}",
        "created_at": now,
    }
    store["knowledge_files"][record_id] = record
    return record


def get_agent_knowledge_files(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """List all knowledge files for agent."""
    if agent_id not in store["agents"]:
        return None
    
    items = [
        f for f in store["knowledge_files"].values()
        if f.get("agent_id") == agent_id
    ]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    return {"items": items}


def delete_agent_knowledge_file(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    """Delete knowledge file."""
    file = store["knowledge_files"].get(file_id)
    if not file or file.get("agent_id") != agent_id:
        return False
    del store["knowledge_files"][file_id]
    return True


# Chat with Agent Services
def chat_with_agent(
    store: dict[str, Any],
    agent_id: str,
    message: str,
    chat_id: Optional[str],
    user_id: str,
) -> Optional[dict]:
    """Send message to agent and receive response."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    start_time = time.time()
    now = datetime.utcnow()
    
    # Create or get chat
    if chat_id:
        chat = store["chats"].get(chat_id)
        if not chat:
            # Create new chat if not found
            chat_id = str(uuid.uuid4())
            chat = {
                "id": chat_id,
                "title": message[:50] + ("..." if len(message) > 50 else ""),
                "project_id": None,
                "agent_id": agent_id,
                "user_id": user_id,
                "is_archived": False,
                "created_at": now,
                "updated_at": now,
            }
            store["chats"][chat_id] = chat
    else:
        chat_id = str(uuid.uuid4())
        chat = {
            "id": chat_id,
            "title": message[:50] + ("..." if len(message) > 50 else ""),
            "project_id": None,
            "agent_id": agent_id,
            "user_id": user_id,
            "is_archived": False,
            "created_at": now,
            "updated_at": now,
        }
        store["chats"][chat_id] = chat
    
    # Save user message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": message,
        "response_time_ms": None,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg
    
    # Generate mock assistant response
    response_content = f"I'm {agent['name']}, an AI assistant. I received your message: \"{message[:100]}...\". How can I help you further?"
    if agent.get("instructions"):
        response_content = f"Based on my instructions, I'll help you with your request. {response_content}"
    
    response_time_ms = int((time.time() - start_time) * 1000) + 150  # Add simulated processing time
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": response_content,
        "response_time_ms": response_time_ms,
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    # Update agent usage count
    agent["usage_count"] = agent.get("usage_count", 0) + 1
    
    # Update chat updated_at
    chat["updated_at"] = datetime.utcnow()
    
    return assistant_msg


def generate_agent_instructions(
    store: dict[str, Any],
    agent_id: str,
    template: str,
    current_instructions: Optional[str],
    action: str,
) -> Optional[dict]:
    """Generate or improve agent instructions based on template."""
    if agent_id not in store["agents"]:
        return None
    
    templates = {
        "News Digest": "You are a news digest agent. Your role is to:\n1. Collect and summarize news from various sources\n2. Categorize news by topic and relevance\n3. Provide concise, accurate summaries\n4. Highlight key facts and figures\n5. Maintain objectivity and cite sources",
        "Data Analyst": "You are a data analysis agent. Your role is to:\n1. Analyze datasets and identify patterns\n2. Generate statistical summaries and insights\n3. Create visualizations when helpful\n4. Explain findings in clear, accessible language\n5. Suggest actionable recommendations based on data",
        "Support Agent": "You are a customer support agent. Your role is to:\n1. Respond promptly and professionally to inquiries\n2. Troubleshoot issues step-by-step\n3. Provide accurate information about products/services\n4. Escalate complex issues appropriately\n5. Maintain a helpful and empathetic tone",
        "Researcher": "You are a research assistant agent. Your role is to:\n1. Conduct thorough research on requested topics\n2. Synthesize information from multiple sources\n3. Provide well-organized findings with citations\n4. Identify gaps in available information\n5. Suggest areas for further investigation",
        "Custom": "You are a custom AI agent. Define your specific:\n1. Primary purpose and goals\n2. Key capabilities and limitations\n3. Communication style and tone\n4. Response format preferences\n5. Domain expertise areas",
    }
    
    if action == "improve" and current_instructions:
        instructions = f"{current_instructions}\n\n[Enhanced with {template} template best practices]\n{templates.get(template, templates['Custom'])}"
    else:
        instructions = templates.get(template, templates["Custom"])
    
    return {"instructions": instructions}


# AI Models Services
def get_ai_models() -> dict:
    """Return static list of AI models."""
    models = [
        {
            "id": "gpt-5.4",
            "name": "GPT-5.4",
            "description": "Most capable model for complex tasks with advanced reasoning",
            "is_recommended": True,
            "capabilities": ["text-generation", "code", "analysis", "creative-writing"],
        },
        {
            "id": "gpt-4-turbo",
            "name": "GPT-4 Turbo",
            "description": "Fast and efficient model for general-purpose tasks",
            "is_recommended": False,
            "capabilities": ["text-generation", "code", "analysis"],
        },
        {
            "id": "claude-3",
            "name": "Claude 3",
            "description": "Excellent for nuanced analysis and long-form content",
            "is_recommended": False,
            "capabilities": ["text-generation", "analysis", "creative-writing"],
        },
        {
            "id": "gemini-pro",
            "name": "Gemini Pro",
            "description": "Multi-modal capabilities with strong reasoning",
            "is_recommended": False,
            "capabilities": ["text-generation", "multi-modal", "analysis"],
        },
    ]
    return {"items": models}


# Chat Services
def get_chats(
    store: dict[str, Any],
    user_id: str,
    project_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List chats for user with optional project filter."""
    items = [
        c for c in store["chats"].values()
        if c.get("user_id") == user_id
    ]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Compute message_count for each chat
    for item in items:
        count = sum(
            1 for m in store["chat_messages"].values()
            if m.get("chat_id") == item["id"]
        )
        item["message_count"] = count
    
    items.sort(key=lambda i: i.get("updated_at") or i.get("created_at") or datetime.min, reverse=True)
    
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
    """Fetch chat with all messages ordered by created_at."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    return {
        **chat,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> Any:
    """Create new chat session."""
    # Verify project exists if provided
    if data.project_id and data.project_id not in store["projects"]:
        return "project_not_found"
    
    # Verify agent exists if provided
    if data.agent_id and data.agent_id not in store["agents"]:
        return "agent_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-generate title from initial_message if not provided
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    elif not title:
        title = "New Chat"
    
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "user_id": user_id,
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Create initial message if provided
    if data.initial_message:
        msg_id = str(uuid.uuid4())
        msg = {
            "id": msg_id,
            "chat_id": record_id,
            "role": "user",
            "content": data.initial_message,
            "response_time_ms": None,
            "created_at": now,
        }
        store["chat_messages"][msg_id] = msg
        record["message_count"] = 1
    
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    """Delete chat and cascade to messages."""
    if chat_id not in store["chats"]:
        return False
    
    # Delete related messages
    msgs_to_delete = [
        mid for mid, m in store["chat_messages"].items()
        if m.get("chat_id") == chat_id
    ]
    for mid in msgs_to_delete:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Set is_archived=true."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    
    # Compute message_count
    count = sum(
        1 for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    )
    chat["message_count"] = count
    
    return chat


# Favorite Services
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List favorites with optional type filter."""
    items = [
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id
    ]
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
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


def add_favorite(
    store: dict[str, Any],
    user_id: str,
    item_type: str,
    item_id: str,
) -> Any:
    """Add item to favorites."""
    # Verify item exists
    if item_type == "agent":
        item = store["agents"].get(item_id)
    elif item_type == "chat":
        item = store["chats"].get(item_id)
    elif item_type == "project":
        item = store["projects"].get(item_id)
    else:
        return None
    
    if not item:
        return None
    
    # Check for duplicate
    for f in store["favorites"].values():
        if (f.get("user_id") == user_id and 
            f.get("item_type") == item_type and 
            f.get("item_id") == item_id):
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": item_type,
        "item_id": item_id,
        "item_name": item.get("name") or item.get("title") or "Unknown",
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Delete favorite."""
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Notification Services
def get_notifications(
    store: dict[str, Any],
    user_id: str,
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List notifications with unread_count."""
    items = [
        n for n in store["notifications"].values()
        if n.get("user_id") == user_id
    ]
    
    # Calculate unread count before filtering
    unread_count = sum(1 for i in items if not i.get("is_read", False))
    
    if unread_only:
        items = [i for i in items if not i.get("is_read", False)]
    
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
    """Set is_read=true."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    """Bulk update is_read=true for user."""
    count = 0
    for n in store["notifications"].values():
        if n.get("user_id") == user_id and not n.get("is_read", False):
            n["is_read"] = True
            count += 1
    return count


# Dashboard Services
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    """Aggregate counts for dashboard."""
    agents = list(store["agents"].values())
    projects = list(store["projects"].values())
    tasks = [t for t in store["tasks"].values() if t.get("assigned_to_user_id") == user_id]
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    # Recent chats (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_chats_count = sum(
        1 for c in chats
        if c.get("created_at") and c["created_at"] > seven_days_ago
    )
    
    return {
        "total_agents": len(agents),
        "published_agents": sum(1 for a in agents if a.get("status") == "published"),
        "total_projects": len(projects),
        "active_projects": sum(1 for p in projects if p.get("status") == "active"),
        "pending_tasks": sum(1 for t in tasks if t.get("status") == "Mark as completed"),
        "recent_chats": recent_chats_count,
    }


# Connector Services
def get_connectors() -> dict:
    """Return static list of available connectors."""
    connectors = [
        {
            "id": "postgresql",
            "name": "PostgreSQL",
            "type": "database",
            "description": "Connect to PostgreSQL databases for data analysis",
            "icon": "database",
        },
        {
            "id": "mysql",
            "name": "MySQL",
            "type": "database",
            "description": "Connect to MySQL databases",
            "icon": "database",
        },
        {
            "id": "rest-api",
            "name": "REST API",
            "type": "api",
            "description": "Connect to any REST API endpoint",
            "icon": "api",
        },
        {
            "id": "google-drive",
            "name": "Google Drive",
            "type": "cloud",
            "description": "Access files from Google Drive",
            "icon": "cloud",
        },
        {
            "id": "dropbox",
            "name": "Dropbox",
            "type": "cloud",
            "description": "Access files from Dropbox",
            "icon": "cloud",
        },
        {
            "id": "csv-upload",
            "name": "CSV Upload",
            "type": "file",
            "description": "Upload and process CSV files",
            "icon": "file",
        },
    ]
    return {"items": connectors}


# User Profile Services
def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Fetch user profile."""
    return store["users"].get(user_id)


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    default_user_id = "00000000-0000-0000-0000-000000000001"
    
    # Create default user
    store["users"][default_user_id] = {
        "id": default_user_id,
        "name": "John Smith",
        "email": "john.smith@example.com",
        "role": "Developer",
        "avatar_url": None,
        "created_at": now,
    }
    
    # Create clients
    clients_data = [
        {"name": "Acme Corporation"},
        {"name": "TechStart Inc"},
        {"name": "Global Solutions LLC"},
        {"name": "Innovate Partners"},
    ]
    
    client_ids = []
    for client_data in clients_data:
        client_id = str(uuid.uuid4())
        store["clients"][client_id] = {
            "id": client_id,
            "name": client_data["name"],
            "created_at": now,
        }
        client_ids.append(client_id)
    
    # Create projects
    projects_data = [
        {"name": "Website Redesign", "description": "Complete overhaul of company website", "client_idx": 0, "status": "active"},
        {"name": "Mobile App Development", "description": "Build iOS and Android mobile application", "client_idx": 1, "status": "active"},
        {"name": "Data Migration", "description": "Migrate legacy data to new platform", "client_idx": 2, "status": "completed"},
        {"name": "API Integration", "description": "Integrate third-party APIs", "client_idx": 0, "status": "active"},
    ]
    
    project_ids = []
    for proj_data in projects_data:
        project_id = str(uuid.uuid4())
        client_id = client_ids[proj_data["client_idx"]]
        client = store["clients"][client_id]
        store["projects"][project_id] = {
            "id": project_id,
            "name": proj_data["name"],
            "description": proj_data["description"],
            "client_id": client_id,
            "client_name": client["name"],
            "status": proj_data["status"],
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
        project_ids.append(project_id)
    
    # Create tasks
    tasks_data = [
        {"project_idx": 0, "step_name": "Design Review", "task_type": "Review", "status": "Mark as completed"},
        {"project_idx": 0, "step_name": "Content Approval", "task_type": "Approve", "status": "Mark as completed"},
        {"project_idx": 1, "step_name": "Requirements Gathering", "task_type": "Input Required", "status": "Mark as completed"},
        {"project_idx": 1, "step_name": "Sprint Planning", "task_type": "Review", "status": "Completed"},
        {"project_idx": 3, "step_name": "API Documentation", "task_type": "Review", "status": "Mark as completed"},
    ]
    
    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        project_id = project_ids[task_data["project_idx"]]
        project = store["projects"][project_id]
        store["tasks"][task_id] = {
            "id": task_id,
            "client_id": project["client_id"],
            "client_name": project["client_name"],
            "project_id": project_id,
            "project_name": project["name"],
            "step_name": task_data["step_name"],
            "task_type": task_data["task_type"],
            "status": task_data["status"],
            "assigned_to_user_id": default_user_id,
            "assigned_at": now - timedelta(days=5),
            "created_at": now - timedelta(days=7),
            "updated_at": now,
        }
    
    # Create agents
    agents_data = [
        {
            "name": "Research Assistant",
            "description": "Helps with research tasks and information gathering",
            "category": "Research",
            "model": "GPT-5.4",
            "status": "published",
            "rating": 4.5,
            "usage_count": 150,
        },
        {
            "name": "Data Analyzer",
            "description": "Analyzes datasets and provides insights",
            "category": "Data Analysis",
            "model": "GPT-5.4",
            "status": "published",
            "rating": 4.8,
            "usage_count": 230,
        },
        {
            "name": "Support Bot",
            "description": "Customer support automation agent",
            "category": "Support",
            "model": "GPT-4 Turbo",
            "status": "draft",
            "rating": None,
            "usage_count": 0,
        },
        {
            "name": "Creative Writer",
            "description": "Helps with creative writing and content generation",
            "category": "Creative",
            "model": "Claude 3",
            "status": "published",
            "rating": 4.2,
            "usage_count": 89,
        },
    ]
    
    agent_ids = []
    for agent_data in agents_data:
        agent_id = str(uuid.uuid4())
        store["agents"][agent_id] = {
            "id": agent_id,
            "name": agent_data["name"],
            "description": agent_data["description"],
            "icon": None,
            "category": agent_data["category"],
            "instructions": f"You are {agent_data['name']}. {agent_data['description']}",
            "instruction_template": "Custom",
            "model": agent_data["model"],
            "model_description": None,
            "prompt_examples": ["How can you help me?", "What are your capabilities?"],
            "status": agent_data["status"],
            "rating": agent_data["rating"],
            "usage_count": agent_data["usage_count"],
            "knowledge_files_count": 0,
            "created_by_user_id": default_user_id,
            "created_at": now - timedelta(days=14),
            "updated_at": now,
        }
        agent_ids.append(agent_id)
    
    # Create knowledge files for first agent
    knowledge_files_data = [
        {"filename": "research_guidelines.pdf", "file_type": "PDF", "file_size": 245000},
        {"filename": "data_sources.csv", "file_type": "CSV", "file_size": 15000},
    ]
    
    for kf_data in knowledge_files_data:
        kf_id = str(uuid.uuid4())
        store["knowledge_files"][kf_id] = {
            "id": kf_id,
            "agent_id": agent_ids[0],
            "filename": kf_data["filename"],
            "file_type": kf_data["file_type"],
            "file_size": kf_data["file_size"],
            "storage_path": f"/storage/{agent_ids[0]}/{kf_id}",
            "created_at": now - timedelta(days=10),
        }
    
    # Update knowledge_files_count for first agent
    store["agents"][agent_ids[0]]["knowledge_files_count"] = 2
    
    # Create chats
    chats_data = [
        {"title": "Research Help Session", "agent_idx": 0},
        {"title": "Data Analysis Query", "agent_idx": 1},
        {"title": "Writing Assistance", "agent_idx": 3},
    ]
    
    chat_ids = []
    for chat_data in chats_data:
        chat_id = str(uuid.uuid4())
        agent_id = agent_ids[chat_data["agent_idx"]]
        store["chats"][chat_id] = {
            "id": chat_id,
            "title": chat_data["title"],
            "project_id": None,
            "agent_id": agent_id,
            "user_id": default_user_id,
            "is_archived": False,
            "message_count": 2,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(hours=2),
        }
        chat_ids.append(chat_id)
        
        # Create messages for each chat
        user_msg_id = str(uuid.uuid4())
        store["chat_messages"][user_msg_id] = {
            "id": user_msg_id,
            "chat_id": chat_id,
            "role": "user",
            "content": f"Hello, I need help with {chat_data['title'].lower()}",
            "response_time_ms": None,
            "created_at": now - timedelta(days=3),
        }
        
        assistant_msg_id = str(uuid.uuid4())
        store["chat_messages"][assistant_msg_id] = {
            "id": assistant_msg_id,
            "chat_id": chat_id,
            "role": "assistant",
            "content": "Hello! I'd be happy to help. What specifically would you like assistance with?",
            "response_time_ms": 250,
            "created_at": now - timedelta(days=3) + timedelta(seconds=1),
        }
    
    # Create favorites
    favorites_data = [
        {"item_type": "agent", "item_id": agent_ids[0]},
        {"item_type": "agent", "item_id": agent_ids[1]},
        {"item_type": "project", "item_id": project_ids[0]},
    ]
    
    for fav_data in favorites_data:
        fav_id = str(uuid.uuid4())
        item = store[f"{fav_data['item_type']}s"].get(fav_data["item_id"]) if fav_data["item_type"] != "chat" else store["chats"].get(fav_data["item_id"])
        store["favorites"][fav_id] = {
            "id": fav_id,
            "user_id": default_user_id,
            "item_type": fav_data["item_type"],
            "item_id": fav_data["item_id"],
            "item_name": item.get("name") or item.get("title") if item else "Unknown",
            "created_at": now - timedelta(days=5),
        }
    
    # Create notifications
    notifications_data = [
        {"type": "task_assigned", "title": "New task assigned", "message": "You have been assigned to Design Review", "is_read": False},
        {"type": "agent_published", "title": "Agent published", "message": "Research Assistant is now live", "is_read": True},
        {"type": "chat_message", "title": "New chat message", "message": "You have a response in Research Help Session", "is_read": False},
        {"type": "system", "title": "Welcome to AI Marketplace", "message": "Start creating your first AI agent", "is_read": True},
    ]
    
    for notif_data in notifications_data:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": default_user_id,
            "type": notif_data["type"],
            "title": notif_data["title"],
            "message": notif_data["message"],
            "is_read": notif_data["is_read"],
            "link": None,
            "created_at": now - timedelta(hours=12),
        }