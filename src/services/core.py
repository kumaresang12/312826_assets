import uuid
import time
from datetime import datetime, timedelta
from typing import Any, Optional, Union
from fastapi import UploadFile

from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate,
    ChatCreate, ChatUpdate,
    MessageCreate, MessageFeedbackUpdate,
    AgentCreate, AgentUpdate, AgentPreviewRequest,
    GenerateInstructionsRequest, ImproveInstructionsRequest,
    ModelRecommendationRequest,
    FavoriteCreate,
    WorklistItemCreate, WorklistItemUpdate, WorklistItemStatusUpdate,
    ConnectorConnectRequest
)

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    return store["users"].get(DEFAULT_USER_ID)


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": "active",
        "user_id": DEFAULT_USER_ID,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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
    if project:
        return _enrich_project(store, project)
    return None


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    # Cascade delete chats
    chats_to_delete = [c["id"] for c in store["chats"].values() if c.get("project_id") == project_id]
    for chat_id in chats_to_delete:
        delete_chat(store, chat_id)
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["status"] = "archived"
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    chat_count = sum(1 for c in store["chats"].values() if c.get("project_id") == project["id"])
    return {**project, "chat_count": chat_count}


# Chat functions
def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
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
        "agent_id": data.agent_id,
        "user_id": DEFAULT_USER_ID,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        msg_data = MessageCreate(content=data.initial_message, agent_id=data.agent_id)
        send_message(store, record_id, msg_data)
    
    return _enrich_chat(store, record)


def get_chats(store: dict[str, Any], search: str = None, project_id: str = None,
              is_archived: bool = None, sort_by: str = "updated_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["chats"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    enriched = _enrich_chat(store, chat)
    enriched["messages"] = messages
    return enriched


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, record)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    # Delete messages
    msgs_to_delete = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in msgs_to_delete:
        del store["messages"][msg_id]
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    record["is_archived"] = True
    record["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, record)


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat["id"])
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project.get("name")
    agent_name = None
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        if agent:
            agent_name = agent.get("name")
    return {**chat, "message_count": message_count, "project_name": project_name, "agent_name": agent_name}


# Message functions
def send_message(store: dict[str, Any], chat_id: str, data: MessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = datetime.utcnow()
    
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "feedback": None,
        "response_time_seconds": None,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_msg
    
    start_time = time.time()
    ai_response = _generate_ai_response(store, data.content, chat.get("agent_id") or data.agent_id)
    response_time = round(time.time() - start_time, 3)
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response,
        "feedback": None,
        "response_time_seconds": response_time,
        "created_at": datetime.utcnow(),
    }
    store["messages"][assistant_msg_id] = assistant_msg
    
    chat["updated_at"] = datetime.utcnow()
    
    return {"user_message": user_msg, "assistant_message": assistant_msg}


def update_message_feedback(store: dict[str, Any], chat_id: str, message_id: str,
                            data: MessageFeedbackUpdate) -> Optional[dict]:
    message = store["messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    message["feedback"] = data.feedback
    return message


def copy_message(store: dict[str, Any], chat_id: str, message_id: str) -> Optional[dict]:
    message = store["messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    return {"content": message.get("content", "")}


def _generate_ai_response(store: dict[str, Any], user_message: str, agent_id: str = None) -> str:
    agent_context = ""
    if agent_id:
        agent = store["agents"].get(agent_id)
        if agent and agent.get("instructions"):
            agent_context = f"[Using agent: {agent.get('name')}] "
    
    return f"{agent_context}Thank you for your message: \"{user_message[:100]}{'...' if len(user_message) > 100 else ''}\". I'm here to assist you with any questions or tasks you may have."


# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "instructions": data.instructions,
        "instruction_template_id": data.instruction_template_id,
        "model_id": data.model_id,
        "prompt_examples": data.prompt_examples or [],
        "status": "draft",
        "current_step": 1,
        "user_id": DEFAULT_USER_ID,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return _enrich_agent(store, record)


def get_agents(store: dict[str, Any], search: str = None, status: str = None,
               sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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
    if agent:
        return _enrich_agent(store, agent)
    return None


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_agent(store, record)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    agent = store["agents"].get(agent_id)
    if not agent:
        return False
    if agent.get("status") == "published":
        return False
    # Delete knowledge files
    files_to_delete = [f["id"] for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    for file_id in files_to_delete:
        del store["knowledge_files"][file_id]
    del store["agents"][agent_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Union[dict, str, None]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if not agent.get("name"):
        return "Agent name is required"
    if not agent.get("instructions"):
        return "Agent instructions are required"
    if not agent.get("model_id"):
        return "AI model selection is required"
    
    agent["status"] = "published"
    agent["updated_at"] = datetime.utcnow()
    
    _create_notification(store, "agent_published", f"Agent Published",
                         f"Your agent '{agent['name']}' has been published successfully.",
                         "agent", agent_id)
    
    return _enrich_agent(store, agent)


def preview_agent(store: dict[str, Any], agent_id: str, data: AgentPreviewRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    start_time = time.time()
    response = _generate_ai_response(store, data.message, agent_id)
    response_time = round(time.time() - start_time, 3)
    
    return {"response": response, "response_time_seconds": response_time}


def clear_agent_preview(store: dict[str, Any], agent_id: str) -> bool:
    return store["agents"].get(agent_id) is not None


def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    knowledge_file_count = sum(1 for f in store["knowledge_files"].values()
                               if f.get("agent_id") == agent["id"])
    
    template_name = None
    if agent.get("instruction_template_id"):
        template = store["instruction_templates"].get(agent["instruction_template_id"])
        if template:
            template_name = template.get("name")
    
    model_name = None
    if agent.get("model_id"):
        model = store["ai_models"].get(agent["model_id"])
        if model:
            model_name = model.get("name")
    
    completion = _calculate_completion(agent, knowledge_file_count)
    
    return {
        **agent,
        "knowledge_file_count": knowledge_file_count,
        "instruction_template_name": template_name,
        "model_name": model_name,
        "completion_percentage": completion,
        "prompt_examples": agent.get("prompt_examples") or [],
    }


def _calculate_completion(agent: dict, knowledge_file_count: int) -> int:
    total = 0
    if agent.get("name"):
        total += 10
    if agent.get("description"):
        total += 5
    if agent.get("instructions"):
        total += 30
    if agent.get("model_id"):
        total += 15
    if agent.get("prompt_examples"):
        total += 10
    if knowledge_file_count > 0:
        total += 30
    return min(total, 100)


# Instruction functions
def generate_agent_instructions(store: dict[str, Any], data: GenerateInstructionsRequest) -> dict:
    template = store["instruction_templates"].get(data.template_id)
    template_content = template.get("template_content", "") if template else ""
    
    instructions = f"""# Agent Instructions

Based on template: {template.get('name') if template else 'Custom'}

## Agent Name
{data.agent_name or 'Unnamed Agent'}

## Description
{data.agent_description or 'No description provided.'}

## Instructions
{template_content}

## Behavior Guidelines
1. Be helpful and professional
2. Provide accurate information
3. Ask clarifying questions when needed
4. Maintain context throughout the conversation
"""
    return {"instructions": instructions}


def improve_agent_instructions(store: dict[str, Any], data: ImproveInstructionsRequest) -> dict:
    improved = f"""# Improved Instructions

{data.instructions}

## Additional Recommendations
- Consider edge cases in user queries
- Provide structured responses when appropriate
- Include examples where helpful
- Maintain a consistent tone and style
"""
    return {"instructions": improved}


def get_instruction_templates(store: dict[str, Any]) -> list:
    return list(store["instruction_templates"].values())


def get_instruction_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["instruction_templates"].get(template_id)


# AI Model functions
def get_ai_models(store: dict[str, Any]) -> list:
    return list(store["ai_models"].values())


def get_model_recommendation(store: dict[str, Any], model_id: str,
                             data: ModelRecommendationRequest) -> Optional[dict]:
    model = store["ai_models"].get(model_id)
    if not model:
        return None
    
    recommended = None
    for m in store["ai_models"].values():
        if m.get("is_recommended"):
            recommended = m
            break
    
    if not recommended:
        recommended = model
    
    return {
        "recommended_model_id": recommended["id"],
        "reason": f"Based on your instructions, we recommend {recommended['name']} for optimal performance and quality."
    }


# Knowledge File functions
def get_knowledge_files(store: dict[str, Any], agent_id: str, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    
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


def upload_knowledge_file(store: dict[str, Any], agent_id: str, file: UploadFile) -> Union[dict, str]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return "Agent not found"
    
    filename = file.filename or "unknown"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    
    valid_types = {"pdf", "docx", "csv", "txt"}
    if ext not in valid_types:
        return f"Invalid file type. Allowed: {', '.join(valid_types)}"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": ext,
        "file_size_bytes": 0,
        "status": "ready",
        "created_at": now,
    }
    store["knowledge_files"][record_id] = record
    return record


def delete_knowledge_file(store: dict[str, Any], file_id: str) -> bool:
    if file_id not in store["knowledge_files"]:
        return False
    del store["knowledge_files"][file_id]
    return True


# Favorite functions
def get_favorites(store: dict[str, Any], entity_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["favorites"].values())
    
    if entity_type:
        items = [f for f in items if f.get("entity_type") == entity_type]
    
    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    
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


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Union[dict, str]:
    entity_map = {"agent": "agents", "chat": "chats", "project": "projects"}
    collection = entity_map.get(data.entity_type)
    if not collection or data.entity_id not in store[collection]:
        return "Entity not found"
    
    for f in store["favorites"].values():
        if f.get("entity_type") == data.entity_type and f.get("entity_id") == data.entity_id:
            return "Already favorited"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return _enrich_favorite(store, record)


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def _enrich_favorite(store: dict[str, Any], favorite: dict) -> dict:
    entity_map = {"agent": "agents", "chat": "chats", "project": "projects"}
    collection = entity_map.get(favorite.get("entity_type"))
    entity_name = "Unknown"
    if collection:
        entity = store[collection].get(favorite.get("entity_id"))
        if entity:
            entity_name = entity.get("name") or entity.get("title") or "Unknown"
    return {**favorite, "entity_name": entity_name}


# Marketplace functions
def get_marketplace_agents(store: dict[str, Any], search: str = None, category: str = None,
                           sort_by: str = "popularity", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()
                 or search_lower in i.get("description", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    sort_key = "install_count" if sort_by == "popularity" else sort_by
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or 0, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_marketplace_agent(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["marketplace_agents"].get(agent_id)
    if agent:
        return _enrich_marketplace_agent(store, agent)
    return None


def install_marketplace_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    marketplace_agent = store["marketplace_agents"].get(agent_id)
    if not marketplace_agent:
        return None
    
    marketplace_agent["install_count"] = marketplace_agent.get("install_count", 0) + 1
    
    new_agent_data = AgentCreate(
        name=marketplace_agent.get("name"),
        description=marketplace_agent.get("description"),
        icon=marketplace_agent.get("icon"),
        instructions=marketplace_agent.get("template_instructions"),
        model_id=marketplace_agent.get("template_model_id"),
    )
    return create_agent(store, new_agent_data)


def _enrich_marketplace_agent(store: dict[str, Any], agent: dict) -> dict:
    is_installed = any(
        a.get("name") == agent.get("name") and a.get("user_id") == DEFAULT_USER_ID
        for a in store["agents"].values()
    )
    return {**agent, "is_installed": is_installed}


# Worklist functions
def create_worklist_item(store: dict[str, Any], data: WorklistItemCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "title": data.title,
        "description": data.description,
        "priority": data.priority,
        "status": "pending",
        "due_date": data.due_date,
        "project_id": data.project_id,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][record_id] = record
    return _enrich_worklist_item(store, record)


def get_worklist_items(store: dict[str, Any], status: str = None, priority: str = None,
                       sort_by: str = "due_date", order: str = "asc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["worklist_items"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "due_date":
            return val or datetime.max
        if sort_by == "priority":
            priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
            return priority_order.get(val, 4)
        return val or datetime.min
    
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


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if item:
        return _enrich_worklist_item(store, item)
    return None


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdate) -> Optional[dict]:
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_worklist_item(store, record)


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


def update_worklist_item_status(store: dict[str, Any], item_id: str,
                                 data: WorklistItemStatusUpdate) -> Optional[dict]:
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()
    return _enrich_worklist_item(store, record)


def _enrich_worklist_item(store: dict[str, Any], item: dict) -> dict:
    now = datetime.utcnow()
    is_overdue = False
    if item.get("due_date") and item.get("status") not in ("completed", "cancelled"):
        due_date = item["due_date"]
        if isinstance(due_date, datetime):
            is_overdue = due_date < now
    
    project_name = None
    if item.get("project_id"):
        project = store["projects"].get(item["project_id"])
        if project:
            project_name = project.get("name")
    
    return {**item, "is_overdue": is_overdue, "project_name": project_name}


# Notification functions
def get_notifications(store: dict[str, Any], is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if is_read is not None:
        items = [n for n in items if n.get("is_read") == is_read]
    
    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)
    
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


def get_notification_count(store: dict[str, Any]) -> dict:
    count = sum(1 for n in store["notifications"].values() if not n.get("is_read"))
    return {"unread_count": count}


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


def _create_notification(store: dict[str, Any], notification_type: str, title: str,
                         message: str, entity_type: str = None, entity_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "type": notification_type,
        "title": title,
        "message": message,
        "is_read": False,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


# Connector functions
def get_connectors(store: dict[str, Any], category: str = None, is_connected: bool = None) -> list:
    items = list(store["connectors"].values())
    
    if category:
        items = [c for c in items if c.get("category") == category]
    
    enriched = [_enrich_connector(store, c) for c in items]
    
    if is_connected is not None:
        enriched = [c for c in enriched if c.get("is_connected") == is_connected]
    
    return enriched


def connect_connector(store: dict[str, Any], connector_id: str,
                      data: ConnectorConnectRequest) -> Optional[dict]:
    connector = store["connectors"].get(connector_id)
    if not connector:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_connector = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "connector_id": connector_id,
        "config": data.config,
        "connected_at": now,
    }
    store["user_connectors"][record_id] = user_connector
    
    return _enrich_connector(store, connector)


def _enrich_connector(store: dict[str, Any], connector: dict) -> dict:
    user_connector = next(
        (uc for uc in store["user_connectors"].values()
         if uc.get("connector_id") == connector["id"] and uc.get("user_id") == DEFAULT_USER_ID),
        None
    )
    is_connected = user_connector is not None
    connected_at = user_connector.get("connected_at") if user_connector else None
    return {**connector, "is_connected": is_connected, "connected_at": connected_at}


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    agents = list(store["agents"].values())
    chats = list(store["chats"].values())
    projects = list(store["projects"].values())
    worklist_items = list(store["worklist_items"].values())
    
    total_agents = len(agents)
    published_agents = sum(1 for a in agents if a.get("status") == "published")
    total_chats = len(chats)
    total_projects = len(projects)
    pending_worklist_items = sum(1 for w in worklist_items if w.get("status") == "pending")
    
    recent_chats = sorted(chats, key=lambda c: c.get("updated_at") or datetime.min, reverse=True)[:5]
    recent_chats_enriched = [_enrich_chat(store, c) for c in recent_chats]
    
    return {
        "total_agents": total_agents,
        "published_agents": published_agents,
        "total_chats": total_chats,
        "total_projects": total_projects,
        "pending_worklist_items": pending_worklist_items,
        "recent_chats": recent_chats_enriched,
    }


# Search functions
def global_search(store: dict[str, Any], q: str, entity_types: list = None) -> dict:
    q_lower = q.lower()
    
    result = {"agents": [], "chats": [], "projects": []}
    
    search_agents = not entity_types or "agent" in entity_types
    search_chats = not entity_types or "chat" in entity_types
    search_projects = not entity_types or "project" in entity_types
    
    if search_agents:
        agents = [a for a in store["agents"].values() if q_lower in a.get("name", "").lower()]
        result["agents"] = [_enrich_agent(store, a) for a in agents[:10]]
    
    if search_chats:
        chats = [c for c in store["chats"].values() if q_lower in c.get("title", "").lower()]
        result["chats"] = [_enrich_chat(store, c) for c in chats[:10]]
    
    if search_projects:
        projects = [p for p in store["projects"].values() if q_lower in p.get("name", "").lower()]
        result["projects"] = [_enrich_project(store, p) for p in projects[:10]]
    
    return result


# Seed data function
def seed_data() -> None:
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    # Create default user
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Product Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create AI Models
    models = [
        {
            "id": str(uuid.uuid4()),
            "name": "GPT-4 Turbo",
            "description": "Most capable model for complex tasks with excellent reasoning",
            "is_recommended": True,
            "capabilities": ["reasoning", "coding", "analysis", "creative"],
            "speed_rating": "balanced",
            "quality_rating": "excellent",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "GPT-3.5 Turbo",
            "description": "Fast and efficient for straightforward tasks",
            "is_recommended": False,
            "capabilities": ["general", "coding", "chat"],
            "speed_rating": "fast",
            "quality_rating": "good",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Claude 3 Opus",
            "description": "Advanced reasoning with nuanced understanding",
            "is_recommended": False,
            "capabilities": ["reasoning", "analysis", "writing", "research"],
            "speed_rating": "slow",
            "quality_rating": "excellent",
        },
    ]
    for model in models:
        store["ai_models"][model["id"]] = model
    
    default_model_id = models[0]["id"]
    
    # Create Instruction Templates
    templates = [
        {
            "id": str(uuid.uuid4()),
            "name": "News Digest Agent",
            "description": "Create an agent that summarizes and analyzes news articles",
            "template_content": "You are a news analysis agent. Summarize key points, identify trends, and provide balanced perspectives on news topics.",
            "category": "news_digest",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Data Analyst",
            "description": "Create an agent that helps analyze and interpret data",
            "template_content": "You are a data analysis assistant. Help users understand their data, identify patterns, and generate insights.",
            "category": "data_analyst",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Customer Support Agent",
            "description": "Create an agent for handling customer inquiries",
            "template_content": "You are a helpful customer support agent. Assist customers with their questions, resolve issues, and provide excellent service.",
            "category": "support_agent",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Research Assistant",
            "description": "Create an agent for research and information gathering",
            "template_content": "You are a research assistant. Help users find information, synthesize sources, and provide comprehensive answers.",
            "category": "researcher",
        },
    ]
    for template in templates:
        store["instruction_templates"][template["id"]] = template
    
    # Create Connectors
    connectors = [
        {
            "id": str(uuid.uuid4()),
            "name": "Slack",
            "description": "Connect to Slack workspaces for team communication",
            "icon": "slack",
            "category": "communication",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Google Drive",
            "description": "Access and manage files from Google Drive",
            "icon": "google-drive",
            "category": "storage",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Salesforce",
            "description": "Integrate with Salesforce CRM data",
            "icon": "salesforce",
            "category": "data",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "REST API",
            "description": "Connect to any REST API endpoint",
            "icon": "api",
            "category": "api",
        },
    ]
    for connector in connectors:
        store["connectors"][connector["id"]] = connector
    
    # Create Marketplace Agents
    marketplace_agents = [
        {
            "id": str(uuid.uuid4()),
            "name": "Email Writer Pro",
            "description": "Professional email composition assistant that helps craft clear, effective emails for any business situation.",
            "icon": "mail",
            "category": "creative",
            "author": "Reinvention.AI",
            "install_count": 1250,
            "rating": 4.8,
            "template_instructions": "You are a professional email writing assistant. Help users compose clear, effective business emails.",
            "template_model_id": default_model_id,
            "created_at": now - timedelta(days=30),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Code Review Assistant",
            "description": "AI-powered code review helper that identifies issues and suggests improvements.",
            "icon": "code",
            "category": "automation",
            "author": "DevTools Inc",
            "install_count": 890,
            "rating": 4.6,
            "template_instructions": "You are a code review assistant. Analyze code for bugs, performance issues, and best practices.",
            "template_model_id": default_model_id,
            "created_at": now - timedelta(days=45),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Market Research Analyst",
            "description": "Comprehensive market research agent for competitive analysis and market insights.",
            "icon": "chart",
            "category": "research",
            "author": "Analytics Pro",
            "install_count": 675,
            "rating": 4.5,
            "template_instructions": "You are a market research analyst. Provide insights on market trends, competitors, and opportunities.",
            "template_model_id": default_model_id,
            "created_at": now - timedelta(days=60),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Data Visualization Expert",
            "description": "Transform raw data into compelling visualizations and reports.",
            "icon": "bar-chart",
            "category": "data_analysis",
            "author": "DataViz Labs",
            "install_count": 520,
            "rating": 4.4,
            "template_instructions": "You are a data visualization expert. Help users create effective charts and dashboards.",
            "template_model_id": default_model_id,
            "created_at": now - timedelta(days=75),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Customer Success Bot",
            "description": "Automated customer support agent for handling common inquiries and issues.",
            "icon": "headphones",
            "category": "support",
            "author": "Support Solutions",
            "install_count": 1100,
            "rating": 4.7,
            "template_instructions": "You are a customer success agent. Help customers resolve issues and answer questions.",
            "template_model_id": default_model_id,
            "created_at": now - timedelta(days=20),
        },
    ]
    for agent in marketplace_agents:
        store["marketplace_agents"][agent["id"]] = agent
    
    # Create Projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    
    projects = [
        {
            "id": project1_id,
            "name": "Q4 Marketing Campaign",
            "description": "AI-assisted marketing strategy for Q4 product launches",
            "status": "active",
            "user_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=14),
            "updated_at": now - timedelta(days=2),
        },
        {
            "id": project2_id,
            "name": "Customer Feedback Analysis",
            "description": "Analyze customer feedback from multiple channels",
            "status": "active",
            "user_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
        },
        {
            "id": project3_id,
            "name": "Product Documentation",
            "description": "Generate and maintain product documentation",
            "status": "completed",
            "user_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=10),
        },
    ]
    for project in projects:
        store["projects"][project["id"]] = project
    
    # Create Agents
    agent1_id = str(uuid.uuid4())
    agent2_id = str(uuid.uuid4())
    agent3_id = str(uuid.uuid4())
    
    agents = [
        {
            "id": agent1_id,
            "name": "Marketing Strategist",
            "description": "AI agent specialized in marketing strategy and campaign planning",
            "icon": "megaphone",
            "instructions": "You are a marketing strategist. Help users develop marketing campaigns, analyze market trends, and create compelling content strategies.",
            "instruction_template_id": None,
            "model_id": default_model_id,
            "prompt_examples": ["Create a social media strategy for product launch", "Analyze competitor marketing"],
            "status": "published",
            "current_step": 6,
            "user_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=3),
        },
        {
            "id": agent2_id,
            "name": "Technical Writer",
            "description": "AI agent for creating technical documentation and user guides",
            "icon": "file-text",
            "instructions": "You are a technical writer. Create clear, comprehensive documentation for software products.",
            "instruction_template_id": None,
            "model_id": default_model_id,
            "prompt_examples": ["Write API documentation", "Create user guide for feature X"],
            "status": "draft",
            "current_step": 4,
            "user_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(days=1),
        },
        {
            "id": agent3_id,
            "name": "Data Insights Agent",
            "description": "Analyze data and provide actionable insights",
            "icon": "trending-up",
            "instructions": None,
            "instruction_template_id": templates[1]["id"],
            "model_id": None,
            "prompt_examples": [],
            "status": "draft",
            "current_step": 2,
            "user_id": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(hours=5),
        },
    ]
    for agent in agents:
        store["agents"][agent["id"]] = agent
    
    # Create Chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    chat3_id = str(uuid.uuid4())
    
    chats = [
        {
            "id": chat1_id,
            "title": "Q4 Campaign Brainstorming",
            "project_id": project1_id,
            "agent_id": agent1_id,
            "user_id": DEFAULT_USER_ID,
            "is_archived": False,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(hours=2),
        },
        {
            "id": chat2_id,
            "title": "Feedback Summary Report",
            "project_id": project2_id,
            "agent_id": None,
            "user_id": DEFAULT_USER_ID,
            "is_archived": False,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
        },
        {
            "id": chat3_id,
            "title": "General Questions",
            "project_id": None,
            "agent_id": None,
            "user_id": DEFAULT_USER_ID,
            "is_archived": False,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(hours=5),
        },
    ]
    for chat in chats:
        store["chats"][chat["id"]] = chat
    
    # Create Messages
    messages = [
        {
            "id": str(uuid.uuid4()),
            "chat_id": chat1_id,
            "role": "user",
            "content": "Can you help me brainstorm ideas for our Q4 marketing campaign?",
            "feedback": None,
            "response_time_seconds": None,
            "created_at": now - timedelta(days=10, hours=1),
        },
        {
            "id": str(uuid.uuid4()),
            "chat_id": chat1_id,
            "role": "assistant",
            "content": "I'd be happy to help with Q4 campaign ideas! Here are some strategies to consider:\n\n1. **Holiday-themed promotions** - Leverage seasonal themes\n2. **Year-end review campaign** - Highlight achievements\n3. **Early-bird specials** - Create urgency\n4. **Customer appreciation** - Reward loyalty\n\nWhich direction interests you most?",
            "feedback": "positive",
            "response_time_seconds": 1.2,
            "created_at": now - timedelta(days=10, hours=1) + timedelta(seconds=2),
        },
        {
            "id": str(uuid.uuid4()),
            "chat_id": chat2_id,
            "role": "user",
            "content": "Summarize the main themes from our customer feedback this quarter.",
            "feedback": None,
            "response_time_seconds": None,
            "created_at": now - timedelta(days=5, hours=2),
        },
        {
            "id": str(uuid.uuid4()),
            "chat_id": chat2_id,
            "role": "assistant",
            "content": "Based on the feedback analysis, here are the key themes:\n\n**Positive feedback:**\n- Product quality and reliability\n- Responsive customer support\n- Easy-to-use interface\n\n**Areas for improvement:**\n- Mobile app performance\n- More detailed documentation\n- Faster feature releases\n\nWould you like me to dive deeper into any of these areas?",
            "feedback": None,
            "response_time_seconds": 1.5,
            "created_at": now - timedelta(days=5, hours=2) + timedelta(seconds=2),
        },
    ]
    for message in messages:
        store["messages"][message["id"]] = message
    
    # Create Worklist Items
    worklist_items = [
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "title": "Review Q4 campaign proposals",
            "description": "Review and approve the final marketing campaign proposals for Q4",
            "priority": "high",
            "status": "pending",
            "due_date": now + timedelta(days=3),
            "project_id": project1_id,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "title": "Finalize feedback report",
            "description": "Complete the customer feedback analysis report for stakeholders",
            "priority": "medium",
            "status": "in_progress",
            "due_date": now + timedelta(days=5),
            "project_id": project2_id,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "title": "Train new agent model",
            "description": "Configure and train the new data insights agent",
            "priority": "low",
            "status": "pending",
            "due_date": now + timedelta(days=14),
            "project_id": None,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(days=1),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "title": "Update API documentation",
            "description": "Urgent update required for new API endpoints",
            "priority": "urgent",
            "status": "pending",
            "due_date": now + timedelta(days=1),
            "project_id": project3_id,
            "created_at": now - timedelta(hours=12),
            "updated_at": now - timedelta(hours=12),
        },
    ]
    for item in worklist_items:
        store["worklist_items"][item["id"]] = item
    
    # Create Notifications
    notifications = [
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "type": "agent_published",
            "title": "Agent Published",
            "message": "Your agent 'Marketing Strategist' has been published successfully.",
            "is_read": False,
            "entity_type": "agent",
            "entity_id": agent1_id,
            "created_at": now - timedelta(days=3),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "type": "worklist_due",
            "title": "Task Due Soon",
            "message": "Your task 'Update API documentation' is due tomorrow.",
            "is_read": False,
            "entity_type": "worklist",
            "entity_id": None,
            "created_at": now - timedelta(hours=6),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "type": "system",
            "title": "Welcome to Reinvention.AI",
            "message": "Get started by creating your first AI agent or exploring the marketplace.",
            "is_read": True,
            "entity_type": None,
            "entity_id": None,
            "created_at": now - timedelta(days=30),
        },
    ]
    for notification in notifications:
        store["notifications"][notification["id"]] = notification
    
    # Create Favorites
    favorites = [
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "entity_type": "agent",
            "entity_id": agent1_id,
            "created_at": now - timedelta(days=5),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": DEFAULT_USER_ID,
            "entity_type": "project",
            "entity_id": project1_id,
            "created_at": now - timedelta(days=10),
        },
    ]
    for favorite in favorites:
        store["favorites"][favorite["id"]] = favorite