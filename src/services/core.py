import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from fastapi import UploadFile

from src.schemas import (
    UserUpdateRequest,
    WorkspaceCreateRequest, WorkspaceUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest, ChatUpdateRequest, ChatMessageCreateRequest, MessageFeedbackRequest,
    AgentCreateRequest, AgentUpdateRequest, AgentPreviewRequest,
    ExamplePromptCreateRequest, ExamplePromptUpdateRequest,
    InstructionGenerateRequest, InstructionImproveRequest,
    ConnectorConnectRequest,
    WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemStatusUpdate,
)
from src.database import get_store

# Current user ID (simulated)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"
DEFAULT_WORKSPACE_ID = "00000000-0000-0000-0000-000000000010"


# ============== USERS ==============
def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    return store["users"].get(CURRENT_USER_ID)


def update_current_user(store: dict[str, Any], data: UserUpdateRequest) -> Optional[dict]:
    user = store["users"].get(CURRENT_USER_ID)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user


# ============== WORKSPACES ==============
def create_workspace(store: dict[str, Any], data: WorkspaceCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "owner_id": CURRENT_USER_ID,
        "created_at": now,
        "updated_at": now,
    }
    store["workspaces"][record_id] = record
    return record


def get_workspaces(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workspaces"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_workspace(store: dict[str, Any], workspace_id: str) -> Optional[dict]:
    return store["workspaces"].get(workspace_id)


def update_workspace(store: dict[str, Any], workspace_id: str, data: WorkspaceUpdateRequest) -> Optional[dict]:
    record = store["workspaces"].get(workspace_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_workspace(store: dict[str, Any], workspace_id: str) -> bool:
    if workspace_id not in store["workspaces"]:
        return False
    del store["workspaces"][workspace_id]
    # Cascade delete projects and agents
    projects_to_delete = [p["id"] for p in store["projects"].values() if p.get("workspace_id") == workspace_id]
    for pid in projects_to_delete:
        delete_project(store, pid)
    agents_to_delete = [a["id"] for a in store["agents"].values() if a.get("workspace_id") == workspace_id]
    for aid in agents_to_delete:
        delete_agent(store, aid)
    return True


# ============== PROJECTS ==============
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    workspace_id = data.workspace_id or DEFAULT_WORKSPACE_ID
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "workspace_id": workspace_id,
        "owner_id": CURRENT_USER_ID,
        "is_favorite": False,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, workspace_id: str = None, is_favorite: bool = None,
                 is_archived: bool = False, sort_by: str = "updated_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if workspace_id:
        items = [i for i in items if i.get("workspace_id") == workspace_id]
    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_project(store, i) for i in items[start: start + page_size]]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    chat_count = sum(1 for c in store["chats"].values() if c.get("project_id") == project["id"])
    return {**project, "chat_count": chat_count}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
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
    del store["projects"][project_id]
    # Cascade delete chats
    chats_to_delete = [c["id"] for c in store["chats"].values() if c.get("project_id") == project_id]
    for cid in chats_to_delete:
        delete_chat(store, cid)
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["is_favorite"] = not project.get("is_favorite", False)
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def toggle_project_archive(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["is_archived"] = not project.get("is_archived", False)
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


# ============== CHATS ==============
def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    if not title:
        title = "New Chat"
    agent_name = None
    if data.agent_id and data.agent_id in store["agents"]:
        agent_name = store["agents"][data.agent_id].get("name")
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "agent_name": agent_name,
        "owner_id": CURRENT_USER_ID,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    if data.initial_message:
        send_chat_message(store, record_id, ChatMessageCreateRequest(content=data.initial_message))
    return _enrich_chat(store, record)


def get_chats(store: dict[str, Any], search: str = None, project_id: str = None, agent_id: str = None,
              is_archived: bool = False, sort_by: str = "updated_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["chats"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_chat(store, i) for i in items[start: start + page_size]]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
    return {**chat, "message_count": message_count}


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    messages = sorted(
        [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id],
        key=lambda m: m.get("created_at") or datetime.min
    )
    return {**chat, "messages": messages}


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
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
    del store["chats"][chat_id]
    # Cascade delete messages
    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    return True


def toggle_chat_archive(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = not chat.get("is_archived", False)
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreateRequest) -> Optional[dict]:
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
        "content": data.content,
        "response_time_ms": None,
        "feedback": None,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg
    # Generate AI response
    response_start = datetime.utcnow()
    ai_content = _generate_ai_response(store, chat, data.content)
    response_time = int((datetime.utcnow() - response_start).total_seconds() * 1000) + random.randint(50, 200)
    ai_msg_id = str(uuid.uuid4())
    ai_msg = {
        "id": ai_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_content,
        "response_time_ms": response_time,
        "feedback": None,
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][ai_msg_id] = ai_msg
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    return ai_msg


def _generate_ai_response(store: dict[str, Any], chat: dict, user_message: str) -> str:
    agent_id = chat.get("agent_id")
    if agent_id and agent_id in store["agents"]:
        agent = store["agents"][agent_id]
        name = agent.get("name", "Agent")
        instructions = agent.get("instructions", "")
        if instructions:
            return f"As {name}, based on my instructions: {user_message[:100]}... I would suggest focusing on the key aspects you've mentioned. Let me help you with that."
        return f"I'm {name}. Thank you for your message: '{user_message[:50]}...'. How can I assist you further?"
    return f"Thank you for your message. You said: '{user_message[:50]}...'. I'm here to help with any questions you have."


def submit_message_feedback(store: dict[str, Any], chat_id: str, message_id: str, data: MessageFeedbackRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    message = store["chat_messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    message["feedback"] = data.feedback
    return message


def copy_message_content(store: dict[str, Any], chat_id: str, message_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    message = store["chat_messages"].get(message_id)
    if not message or message.get("chat_id") != chat_id:
        return None
    return {"success": True, "content": message.get("content", "")}


# ============== AGENTS ==============
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    workspace_id = data.workspace_id or DEFAULT_WORKSPACE_ID
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon or "stars-01",
        "status": "draft",
        "workspace_id": workspace_id,
        "owner_id": CURRENT_USER_ID,
        "intelligence_model_id": None,
        "intelligence_model_name": None,
        "instructions": None,
        "instruction_template": None,
        "is_favorite": False,
        "current_step": "identity",
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return _enrich_agent(store, record)


def get_agents(store: dict[str, Any], search: str = None, workspace_id: str = None, status: str = None,
               is_favorite: bool = None, sort_by: str = "updated_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if workspace_id:
        items = [i for i in items if i.get("workspace_id") == workspace_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_agent(store, i) for i in items[start: start + page_size]]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _calculate_completion(agent: dict, store: dict[str, Any]) -> int:
    step = agent.get("current_step", "identity")
    steps = ["identity", "instructions", "intelligence", "knowledge", "preview", "publish"]
    step_percentages = {"identity": 10, "instructions": 30, "intelligence": 50, "knowledge": 70, "preview": 90, "publish": 97}
    base = step_percentages.get(step, 0)
    if agent.get("status") == "published":
        return 100
    return base


def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    knowledge_file_count = sum(1 for f in store["knowledge_files"].values() if f.get("agent_id") == agent["id"])
    example_prompt_count = sum(1 for p in store["example_prompts"].values() if p.get("agent_id") == agent["id"])
    completion = _calculate_completion(agent, store)
    model_name = None
    if agent.get("intelligence_model_id") and agent["intelligence_model_id"] in store["intelligence_models"]:
        model_name = store["intelligence_models"][agent["intelligence_model_id"]].get("display_name")
    return {
        **agent,
        "knowledge_file_count": knowledge_file_count,
        "example_prompt_count": example_prompt_count,
        "completion_percentage": completion,
        "intelligence_model_name": model_name,
    }


def get_agent_detail(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    knowledge_files = sorted(
        [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id],
        key=lambda f: f.get("created_at") or datetime.min
    )
    example_prompts = sorted(
        [p for p in store["example_prompts"].values() if p.get("agent_id") == agent_id],
        key=lambda p: p.get("display_order", 0)
    )
    intelligence_model = None
    if agent.get("intelligence_model_id") and agent["intelligence_model_id"] in store["intelligence_models"]:
        intelligence_model = store["intelligence_models"][agent["intelligence_model_id"]]
    enriched = _enrich_agent(store, agent)
    return {
        **enriched,
        "knowledge_files": knowledge_files,
        "example_prompts": example_prompts,
        "intelligence_model": intelligence_model,
    }


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    if data.intelligence_model_id and data.intelligence_model_id in store["intelligence_models"]:
        record["intelligence_model_name"] = store["intelligence_models"][data.intelligence_model_id].get("display_name")
    record["updated_at"] = datetime.utcnow()
    return _enrich_agent(store, record)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    # Cascade delete knowledge files and example prompts
    files_to_delete = [f["id"] for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    for fid in files_to_delete:
        del store["knowledge_files"][fid]
    prompts_to_delete = [p["id"] for p in store["example_prompts"].values() if p.get("agent_id") == agent_id]
    for pid in prompts_to_delete:
        del store["example_prompts"][pid]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Union[dict, str, None]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    if not agent.get("name"):
        return "Agent name is required"
    if not agent.get("instructions"):
        return "Agent instructions are required"
    if not agent.get("intelligence_model_id"):
        return "Intelligence model selection is required"
    now = datetime.utcnow()
    agent["status"] = "published"
    agent["published_at"] = now
    agent["current_step"] = "publish"
    agent["updated_at"] = now
    # Create notification
    create_notification(store, "agent_published", f"Agent Published: {agent['name']}", f"Your agent '{agent['name']}' has been successfully published.", f"/agents/{agent_id}")
    return _enrich_agent(store, agent)


def preview_agent_chat(store: dict[str, Any], agent_id: str, data: AgentPreviewRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    start = datetime.utcnow()
    response = _generate_agent_preview_response(agent, data.message)
    response_time = int((datetime.utcnow() - start).total_seconds() * 1000) + random.randint(50, 150)
    # Store preview session
    session_key = f"preview_{agent_id}"
    if session_key not in store["agent_preview_sessions"]:
        store["agent_preview_sessions"][session_key] = []
    store["agent_preview_sessions"][session_key].append({"user": data.message, "assistant": response})
    return {
        "agent_id": agent_id,
        "user_message": data.message,
        "agent_response": response,
        "response_time_ms": response_time,
    }


def _generate_agent_preview_response(agent: dict, message: str) -> str:
    name = agent.get("name", "Agent")
    instructions = agent.get("instructions", "")
    if instructions:
        return f"[Preview] As {name}, following my instructions, I would respond: Based on your query '{message[:40]}...', here's my analysis and recommendations for your consideration."
    return f"[Preview] Hello! I'm {name}. You asked: '{message[:40]}...'. I'm configured to help you with various tasks. What would you like me to do?"


def clear_agent_preview(store: dict[str, Any], agent_id: str) -> bool:
    agent = store["agents"].get(agent_id)
    if not agent:
        return False
    session_key = f"preview_{agent_id}"
    store["agent_preview_sessions"][session_key] = []
    return True


def toggle_agent_favorite(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    agent["is_favorite"] = not agent.get("is_favorite", False)
    agent["updated_at"] = datetime.utcnow()
    return _enrich_agent(store, agent)


def clone_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    original = store["agents"].get(agent_id)
    if not original:
        return None
    new_id = str(uuid.uuid4())
    now = datetime.utcnow()
    cloned = {
        **original,
        "id": new_id,
        "name": f"Copy of {original['name']}",
        "status": "draft",
        "is_favorite": False,
        "current_step": "identity",
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][new_id] = cloned
    # Clone knowledge files
    for f in store["knowledge_files"].values():
        if f.get("agent_id") == agent_id:
            new_file_id = str(uuid.uuid4())
            store["knowledge_files"][new_file_id] = {**f, "id": new_file_id, "agent_id": new_id, "created_at": now}
    # Clone example prompts
    for p in store["example_prompts"].values():
        if p.get("agent_id") == agent_id:
            new_prompt_id = str(uuid.uuid4())
            store["example_prompts"][new_prompt_id] = {**p, "id": new_prompt_id, "agent_id": new_id, "created_at": now, "updated_at": now}
    return _enrich_agent(store, cloned)


# ============== KNOWLEDGE FILES ==============
def list_agent_knowledge_files(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    files = sorted(
        [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id],
        key=lambda f: f.get("created_at") or datetime.min
    )
    return {"items": files}


def upload_knowledge_file(store: dict[str, Any], agent_id: str, file: UploadFile) -> Union[dict, str, None]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    allowed_extensions = ["pdf", "docx", "csv", "txt"]
    filename = file.filename or "unknown"
    ext = filename.split(".")[-1].lower() if "." in filename else ""
    if ext not in allowed_extensions:
        return f"Invalid file type. Allowed: {', '.join(allowed_extensions)}"
    file_id = str(uuid.uuid4())
    now = datetime.utcnow()
    # Simulate file size
    file_size = random.randint(10000, 5000000)
    record = {
        "id": file_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": ext,
        "file_size_bytes": file_size,
        "file_path": f"/uploads/{agent_id}/{file_id}.{ext}",
        "status": "ready",
        "created_at": now,
    }
    store["knowledge_files"][file_id] = record
    return record


def delete_knowledge_file(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    file = store["knowledge_files"].get(file_id)
    if not file or file.get("agent_id") != agent_id:
        return False
    del store["knowledge_files"][file_id]
    return True


# ============== EXAMPLE PROMPTS ==============
def list_example_prompts(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    prompts = sorted(
        [p for p in store["example_prompts"].values() if p.get("agent_id") == agent_id],
        key=lambda p: p.get("display_order", 0)
    )
    return {"items": prompts}


def create_example_prompt(store: dict[str, Any], agent_id: str, data: ExamplePromptCreateRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    existing_prompts = [p for p in store["example_prompts"].values() if p.get("agent_id") == agent_id]
    max_order = max([p.get("display_order", 0) for p in existing_prompts], default=-1)
    prompt_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": prompt_id,
        "agent_id": agent_id,
        "prompt_text": data.prompt_text,
        "is_visible": data.is_visible,
        "display_order": max_order + 1,
        "created_at": now,
        "updated_at": now,
    }
    store["example_prompts"][prompt_id] = record
    return record


def update_example_prompt(store: dict[str, Any], agent_id: str, prompt_id: str, data: ExamplePromptUpdateRequest) -> Optional[dict]:
    prompt = store["example_prompts"].get(prompt_id)
    if not prompt or prompt.get("agent_id") != agent_id:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        prompt[field] = value
    prompt["updated_at"] = datetime.utcnow()
    return prompt


def delete_example_prompt(store: dict[str, Any], agent_id: str, prompt_id: str) -> bool:
    prompt = store["example_prompts"].get(prompt_id)
    if not prompt or prompt.get("agent_id") != agent_id:
        return False
    del store["example_prompts"][prompt_id]
    return True


def toggle_prompt_visibility(store: dict[str, Any], agent_id: str, prompt_id: str) -> Optional[dict]:
    prompt = store["example_prompts"].get(prompt_id)
    if not prompt or prompt.get("agent_id") != agent_id:
        return None
    prompt["is_visible"] = not prompt.get("is_visible", True)
    prompt["updated_at"] = datetime.utcnow()
    return prompt


# ============== INTELLIGENCE MODELS ==============
def list_intelligence_models(store: dict[str, Any]) -> dict:
    items = list(store["intelligence_models"].values())
    items.sort(key=lambda m: (not m.get("is_recommended", False), m.get("name", "")))
    return {"items": items}


def get_intelligence_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    return store["intelligence_models"].get(model_id)


# ============== INSTRUCTION TEMPLATES ==============
def list_instruction_templates(store: dict[str, Any]) -> dict:
    return {"items": list(store["instruction_templates"].values())}


def generate_instructions_ai(store: dict[str, Any], data: InstructionGenerateRequest) -> dict:
    template_prefix = ""
    if data.template_type:
        templates = {
            "news_digest": "You are a news curator and summarizer.",
            "data_analyst": "You are a data analysis expert.",
            "support_agent": "You are a customer support specialist.",
            "researcher": "You are a research assistant.",
            "custom": "",
        }
        template_prefix = templates.get(data.template_type, "")
    instructions = f"""# Agent: {data.agent_name}

## Purpose
{template_prefix}
{data.agent_description}

## Core Responsibilities
- Understand and respond to user queries accurately
- Provide helpful, relevant information
- Maintain a professional and friendly tone

## Behavior Guidelines
1. Always be helpful and courteous
2. Provide clear, concise responses
3. Ask clarifying questions when needed
4. Acknowledge limitations when appropriate

## Response Format
- Use clear, structured responses
- Include relevant examples when helpful
- Summarize key points for complex topics"""
    return {
        "instructions": instructions,
        "sections": {
            "purpose": f"{template_prefix} {data.agent_description}",
            "core_responsibilities": "Understand queries, provide information, maintain professional tone",
            "behavior_guidelines": "Be helpful, clear, ask clarifying questions, acknowledge limitations",
        }
    }


def improve_instructions_ai(store: dict[str, Any], data: InstructionImproveRequest) -> dict:
    improved = data.current_instructions + """

## Enhanced Guidelines (AI-Improved)
- Added structured response formatting
- Improved clarity in communication
- Enhanced user interaction patterns
- Better error handling suggestions"""
    return {
        "instructions": improved,
        "sections": {
            "purpose": "Enhanced purpose based on original instructions",
            "core_responsibilities": "Improved responsibility definitions",
            "behavior_guidelines": "Refined behavior patterns for better user experience",
        }
    }


# ============== CONNECTORS ==============
def get_connectors(store: dict[str, Any], search: str = None, category: str = None, is_connected: bool = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["connectors"].values())
    # Check user connections
    user_connections = {uc["connector_id"]: uc for uc in store["user_connectors"].values() if uc.get("user_id") == CURRENT_USER_ID}
    enriched_items = []
    for item in items:
        connected = item["id"] in user_connections
        connected_at = user_connections.get(item["id"], {}).get("connected_at")
        enriched_items.append({**item, "is_connected": connected, "connected_at": connected_at})
    items = enriched_items
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_connected is not None:
        items = [i for i in items if i.get("is_connected") == is_connected]
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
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
    connector = store["connectors"].get(connector_id)
    if not connector:
        return None
    user_conn = next((uc for uc in store["user_connectors"].values() if uc.get("connector_id") == connector_id and uc.get("user_id") == CURRENT_USER_ID), None)
    return {**connector, "is_connected": bool(user_conn), "connected_at": user_conn.get("connected_at") if user_conn else None}


def connect_connector(store: dict[str, Any], connector_id: str, data: ConnectorConnectRequest) -> Optional[dict]:
    connector = store["connectors"].get(connector_id)
    if not connector:
        return None
    conn_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["user_connectors"][conn_id] = {
        "id": conn_id,
        "user_id": CURRENT_USER_ID,
        "connector_id": connector_id,
        "credentials_encrypted": str(data.credentials) if data.credentials else None,
        "is_connected": True,
        "connected_at": now,
    }
    return {**connector, "is_connected": True, "connected_at": now}


def disconnect_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    connector = store["connectors"].get(connector_id)
    if not connector:
        return None
    conn_to_delete = [k for k, v in store["user_connectors"].items() if v.get("connector_id") == connector_id and v.get("user_id") == CURRENT_USER_ID]
    for k in conn_to_delete:
        del store["user_connectors"][k]
    return {**connector, "is_connected": False, "connected_at": None}


# ============== DASHBOARD ==============
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    agents = list(store["agents"].values())
    total_agents = len(agents)
    published_agents = sum(1 for a in agents if a.get("status") == "published")
    draft_agents = sum(1 for a in agents if a.get("status") == "draft")
    total_chats = len(store["chats"])
    total_projects = len(store["projects"])
    today = date.today()
    total_messages_today = sum(1 for m in store["chat_messages"].values() if isinstance(m.get("created_at"), datetime) and m["created_at"].date() == today)
    pending_worklist_items = sum(1 for w in store["worklist_items"].values() if w.get("status") == "pending")
    recent_agents = sorted(agents, key=lambda a: a.get("updated_at") or datetime.min, reverse=True)[:5]
    recent_agents = [_enrich_agent(store, a) for a in recent_agents]
    recent_chats = sorted(store["chats"].values(), key=lambda c: c.get("updated_at") or datetime.min, reverse=True)[:5]
    recent_chats = [_enrich_chat(store, c) for c in recent_chats]
    return {
        "total_agents": total_agents,
        "published_agents": published_agents,
        "draft_agents": draft_agents,
        "total_chats": total_chats,
        "total_projects": total_projects,
        "total_messages_today": total_messages_today,
        "pending_worklist_items": pending_worklist_items,
        "recent_agents": recent_agents,
        "recent_chats": recent_chats,
    }


# ============== WORKLIST ==============
def create_worklist_item(store: dict[str, Any], data: WorklistItemCreateRequest) -> dict:
    item_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": item_id,
        "title": data.title,
        "description": data.description,
        "status": data.status,
        "priority": data.priority,
        "due_date": data.due_date,
        "assignee_id": None,
        "owner_id": CURRENT_USER_ID,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][item_id] = record
    return _enrich_worklist_item(record)


def get_worklist_items(store: dict[str, Any], search: str = None, status: str = None, priority: str = None,
                       due_date_from: str = None, due_date_to: str = None, sort_by: str = "due_date",
                       order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["worklist_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if due_date_from:
        try:
            from_date = date.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
        except ValueError:
            pass
    if due_date_to:
        try:
            to_date = date.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
        except ValueError:
            pass
    reverse = (order == "desc")

    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if reverse else "zzz"
        return val
    items.sort(key=sort_key, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_worklist_item(i) for i in items[start: start + page_size]]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _enrich_worklist_item(item: dict) -> dict:
    today = date.today()
    due = item.get("due_date")
    is_overdue = False
    if due and item.get("status") not in ["completed"]:
        if isinstance(due, date):
            is_overdue = due < today
    return {**item, "is_overdue": is_overdue}


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if not item:
        return None
    return _enrich_worklist_item(item)


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_worklist_item(record)


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


def update_worklist_item_status(store: dict[str, Any], item_id: str, data: WorklistItemStatusUpdate) -> Optional[dict]:
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()
    return _enrich_worklist_item(record)


# ============== MARKETPLACE ==============
def get_marketplace_agents(store: dict[str, Any], search: str = None, category: str = None,
                           sort_by: str = "rating", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_agents"].values())
    # Check installations
    user_installs = {ui["marketplace_agent_id"] for ui in store["user_marketplace_installs"].values() if ui.get("user_id") == CURRENT_USER_ID}
    enriched_items = [{**item, "is_installed": item["id"] in user_installs} for item in items]
    items = enriched_items
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["marketplace_agents"].get(agent_id)
    if not agent:
        return None
    user_installs = {ui["marketplace_agent_id"] for ui in store["user_marketplace_installs"].values() if ui.get("user_id") == CURRENT_USER_ID}
    return {**agent, "is_installed": agent["id"] in user_installs}


def install_marketplace_agent(store: dict[str, Any], marketplace_agent_id: str) -> Optional[dict]:
    mp_agent = store["marketplace_agents"].get(marketplace_agent_id)
    if not mp_agent:
        return None
    # Create new agent from marketplace config
    new_agent_id = str(uuid.uuid4())
    now = datetime.utcnow()
    config = mp_agent.get("agent_config", {})
    new_agent = {
        "id": new_agent_id,
        "name": mp_agent["name"],
        "description": mp_agent["description"],
        "icon": mp_agent["icon"],
        "status": "draft",
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "owner_id": CURRENT_USER_ID,
        "intelligence_model_id": config.get("intelligence_model_id"),
        "intelligence_model_name": None,
        "instructions": config.get("instructions"),
        "instruction_template": config.get("instruction_template"),
        "is_favorite": False,
        "current_step": "preview",
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][new_agent_id] = new_agent
    # Record installation
    install_id = str(uuid.uuid4())
    store["user_marketplace_installs"][install_id] = {
        "id": install_id,
        "user_id": CURRENT_USER_ID,
        "marketplace_agent_id": marketplace_agent_id,
        "installed_agent_id": new_agent_id,
        "installed_at": now,
    }
    # Increment install count
    mp_agent["install_count"] = mp_agent.get("install_count", 0) + 1
    return _enrich_agent(store, new_agent)


# ============== FAVORITES ==============
def list_favorites(store: dict[str, Any], type_filter: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    if type_filter is None or type_filter == "agent":
        for agent in store["agents"].values():
            if agent.get("is_favorite"):
                items.append({
                    "id": agent["id"],
                    "type": "agent",
                    "name": agent["name"],
                    "description": agent.get("description"),
                    "icon": agent.get("icon"),
                    "created_at": agent["created_at"],
                })
    if type_filter is None or type_filter == "project":
        for project in store["projects"].values():
            if project.get("is_favorite"):
                items.append({
                    "id": project["id"],
                    "type": "project",
                    "name": project["name"],
                    "description": project.get("description"),
                    "icon": None,
                    "created_at": project["created_at"],
                })
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


# ============== NOTIFICATIONS ==============
def create_notification(store: dict[str, Any], type: str, title: str, message: str, action_url: str = None) -> dict:
    notif_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": notif_id,
        "user_id": CURRENT_USER_ID,
        "type": type,
        "title": title,
        "message": message,
        "is_read": False,
        "action_url": action_url,
        "created_at": now,
    }
    store["notifications"][notif_id] = record
    return record


def list_notifications(store: dict[str, Any], is_read: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    unread_count = sum(1 for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read"))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        },
        "unread_count": unread_count,
    }


def get_unread_notification_count(store: dict[str, Any]) -> dict:
    count = sum(1 for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read"))
    return {"unread_count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notif = store["notifications"].get(notification_id)
    if not notif or notif.get("user_id") != CURRENT_USER_ID:
        return None
    notif["is_read"] = True
    return notif


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notif in store["notifications"].values():
        if notif.get("user_id") == CURRENT_USER_ID and not notif.get("is_read"):
            notif["is_read"] = True
            count += 1
    return {"updated_count": count}


# ============== FILE UPLOAD ==============
def upload_file(store: dict[str, Any], file: UploadFile, project_id: str = None) -> dict:
    file_id = str(uuid.uuid4())
    now = datetime.utcnow()
    filename = file.filename or "unknown"
    ext = filename.split(".")[-1].lower() if "." in filename else "bin"
    file_size = random.randint(10000, 10000000)
    record = {
        "id": file_id,
        "user_id": CURRENT_USER_ID,
        "project_id": project_id,
        "filename": filename,
        "file_type": ext,
        "file_size_bytes": file_size,
        "file_path": f"/uploads/{file_id}.{ext}",
        "url": f"/api/v1/files/{file_id}",
        "created_at": now,
    }
    store["uploaded_files"][file_id] = record
    return record


# ============== SEARCH ==============
def global_search(store: dict[str, Any], q: str, type_filter: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    q_lower = q.lower()
    if type_filter is None or type_filter == "all" or type_filter == "agent":
        for agent in store["agents"].values():
            name = str(agent.get("name", "")).lower()
            desc = str(agent.get("description", "")).lower()
            if q_lower in name or q_lower in desc:
                highlight = name if q_lower in name else desc[:100]
                items.append({
                    "id": agent["id"],
                    "type": "agent",
                    "name": agent["name"],
                    "description": agent.get("description"),
                    "highlight": highlight,
                    "created_at": agent["created_at"],
                })
    if type_filter is None or type_filter == "all" or type_filter == "project":
        for project in store["projects"].values():
            name = str(project.get("name", "")).lower()
            desc = str(project.get("description", "")).lower()
            if q_lower in name or q_lower in desc:
                highlight = name if q_lower in name else desc[:100]
                items.append({
                    "id": project["id"],
                    "type": "project",
                    "name": project["name"],
                    "description": project.get("description"),
                    "highlight": highlight,
                    "created_at": project["created_at"],
                })
    if type_filter is None or type_filter == "all" or type_filter == "chat":
        for chat in store["chats"].values():
            title = str(chat.get("title", "")).lower()
            if q_lower in title:
                items.append({
                    "id": chat["id"],
                    "type": "chat",
                    "name": chat["title"],
                    "description": None,
                    "highlight": chat["title"],
                    "created_at": chat["created_at"],
                })
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        },
        "query": q,
    }


# ============== SEED DATA ==============
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["users"]:
        return
    now = datetime.utcnow()
    # Create default user
    store["users"][CURRENT_USER_ID] = {
        "id": CURRENT_USER_ID,
        "email": "user@reinvention.ai",
        "full_name": "John Developer",
        "job_title": "AI Solutions Architect",
        "avatar_url": None,
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "preferences": {"theme": "light", "notifications_enabled": True},
        "created_at": now,
        "updated_at": now,
    }
    # Create default workspace
    store["workspaces"][DEFAULT_WORKSPACE_ID] = {
        "id": DEFAULT_WORKSPACE_ID,
        "name": "Default Workspace",
        "description": "Primary workspace for AI agent development",
        "owner_id": CURRENT_USER_ID,
        "created_at": now,
        "updated_at": now,
    }
    # Create intelligence models
    models = [
        {"id": "model-001", "name": "gpt-4-turbo", "display_name": "GPT-4 Turbo", "description": "Most capable GPT-4 model for complex tasks", "provider": "openai", "capabilities": ["text", "code", "analysis"], "is_recommended": True, "is_available": True},
        {"id": "model-002", "name": "gpt-3.5-turbo", "display_name": "GPT-3.5 Turbo", "description": "Fast and efficient for most tasks", "provider": "openai", "capabilities": ["text", "code"], "is_recommended": False, "is_available": True},
        {"id": "model-003", "name": "claude-3-opus", "display_name": "Claude 3 Opus", "description": "Advanced reasoning and analysis", "provider": "anthropic", "capabilities": ["text", "code", "analysis", "research"], "is_recommended": True, "is_available": True},
        {"id": "model-004", "name": "claude-3-sonnet", "display_name": "Claude 3 Sonnet", "description": "Balanced performance and speed", "provider": "anthropic", "capabilities": ["text", "code"], "is_recommended": False, "is_available": True},
        {"id": "model-005", "name": "gemini-pro", "display_name": "Gemini Pro", "description": "Google's advanced multimodal model", "provider": "google", "capabilities": ["text", "code", "vision"], "is_recommended": False, "is_available": True},
    ]
    for m in models:
        store["intelligence_models"][m["id"]] = m
    # Create instruction templates
    templates = [
        {"id": "news_digest", "name": "News Digest", "description": "Curate and summarize news articles", "template_text": "You are a news curator. Summarize articles clearly and highlight key points."},
        {"id": "data_analyst", "name": "Data Analyst", "description": "Analyze data and provide insights", "template_text": "You are a data analyst. Interpret data, identify trends, and provide actionable insights."},
        {"id": "support_agent", "name": "Support Agent", "description": "Handle customer support inquiries", "template_text": "You are a support specialist. Be helpful, patient, and provide clear solutions."},
        {"id": "researcher", "name": "Researcher", "description": "Conduct research and summarize findings", "template_text": "You are a research assistant. Gather information, verify sources, and synthesize findings."},
        {"id": "custom", "name": "Custom", "description": "Create your own custom instructions", "template_text": ""},
    ]
    for t in templates:
        store["instruction_templates"][t["id"]] = t
    # Create connectors
    connectors = [
        {"id": "conn-001", "name": "Slack", "description": "Connect to Slack workspaces", "icon": "slack", "category": "communication", "config_schema": {}},
        {"id": "conn-002", "name": "Google Drive", "description": "Access Google Drive documents", "icon": "google-drive", "category": "data", "config_schema": {}},
        {"id": "conn-003", "name": "Notion", "description": "Integrate with Notion workspaces", "icon": "notion", "category": "productivity", "config_schema": {}},
        {"id": "conn-004", "name": "Salesforce", "description": "Connect to Salesforce CRM", "icon": "salesforce", "category": "data", "config_schema": {}},
        {"id": "conn-005", "name": "GitHub", "description": "Access GitHub repositories", "icon": "github", "category": "productivity", "config_schema": {}},
    ]
    for c in connectors:
        store["connectors"][c["id"]] = c
    # Create marketplace agents
    marketplace_agents = [
        {"id": "mp-001", "name": "Research Assistant Pro", "description": "Advanced research and analysis agent", "icon": "search", "category": "research", "author_name": "AI Labs", "agent_config": {"instructions": "Research and analyze topics thoroughly", "intelligence_model_id": "model-003"}, "rating": 4.8, "rating_count": 124, "install_count": 1520, "created_at": now - timedelta(days=30)},
        {"id": "mp-002", "name": "Data Analyst Expert", "description": "Professional data analysis and visualization", "icon": "chart", "category": "analysis", "author_name": "DataTech", "agent_config": {"instructions": "Analyze data and create insights", "intelligence_model_id": "model-001"}, "rating": 4.6, "rating_count": 89, "install_count": 980, "created_at": now - timedelta(days=45)},
        {"id": "mp-003", "name": "Creative Writer", "description": "AI-powered creative content generation", "icon": "pen", "category": "creative", "author_name": "ContentAI", "agent_config": {"instructions": "Create engaging and creative content", "intelligence_model_id": "model-001"}, "rating": 4.5, "rating_count": 156, "install_count": 2100, "created_at": now - timedelta(days=20)},
        {"id": "mp-004", "name": "Customer Support Bot", "description": "Automated customer support assistant", "icon": "headset", "category": "support", "author_name": "SupportAI", "agent_config": {"instructions": "Help customers with their inquiries", "intelligence_model_id": "model-002"}, "rating": 4.7, "rating_count": 203, "install_count": 3400, "created_at": now - timedelta(days=60)},
    ]
    for mp in marketplace_agents:
        store["marketplace_agents"][mp["id"]] = mp
    # Create sample projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Q1 Marketing Campaign",
        "description": "Marketing strategy and content planning for Q1",
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "owner_id": CURRENT_USER_ID,
        "is_favorite": True,
        "is_archived": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Product Research",
        "description": "Market research and competitor analysis",
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "owner_id": CURRENT_USER_ID,
        "is_favorite": False,
        "is_archived": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=5),
    }
    # Create sample agents
    agent1_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Marketing Assistant",
        "description": "Helps with marketing content and strategy",
        "icon": "megaphone",
        "status": "published",
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "owner_id": CURRENT_USER_ID,
        "intelligence_model_id": "model-001",
        "intelligence_model_name": "GPT-4 Turbo",
        "instructions": "You are a marketing assistant. Help create compelling content and marketing strategies.",
        "instruction_template": "custom",
        "is_favorite": True,
        "current_step": "publish",
        "published_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    }
    agent2_id = str(uuid.uuid4())
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Code Review Helper",
        "description": "Assists with code review and best practices",
        "icon": "code",
        "status": "draft",
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "owner_id": CURRENT_USER_ID,
        "intelligence_model_id": "model-003",
        "intelligence_model_name": "Claude 3 Opus",
        "instructions": "Review code and suggest improvements following best practices.",
        "instruction_template": "custom",
        "is_favorite": False,
        "current_step": "preview",
        "published_at": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=1),
    }
    agent3_id = str(uuid.uuid4())
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "Data Insights Agent",
        "description": "Analyzes data and provides business insights",
        "icon": "chart-bar",
        "status": "published",
        "workspace_id": DEFAULT_WORKSPACE_ID,
        "owner_id": CURRENT_USER_ID,
        "intelligence_model_id": "model-001",
        "intelligence_model_name": "GPT-4 Turbo",
        "instructions": "Analyze data patterns and provide actionable business insights.",
        "instruction_template": "data_analyst",
        "is_favorite": False,
        "current_step": "publish",
        "published_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=3),
    }
    # Create example prompts for agent1
    prompt1_id = str(uuid.uuid4())
    store["example_prompts"][prompt1_id] = {
        "id": prompt1_id,
        "agent_id": agent1_id,
        "prompt_text": "Create a social media post for our new product launch",
        "is_visible": True,
        "display_order": 0,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    prompt2_id = str(uuid.uuid4())
    store["example_prompts"][prompt2_id] = {
        "id": prompt2_id,
        "agent_id": agent1_id,
        "prompt_text": "What are the current marketing trends for B2B companies?",
        "is_visible": True,
        "display_order": 1,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    # Create sample chats
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Marketing Strategy Discussion",
        "project_id": project1_id,
        "agent_id": agent1_id,
        "agent_name": "Marketing Assistant",
        "owner_id": CURRENT_USER_ID,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=2),
    }
    chat2_id = str(uuid.uuid4())
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Product Analysis Session",
        "project_id": project2_id,
        "agent_id": agent3_id,
        "agent_name": "Data Insights Agent",
        "owner_id": CURRENT_USER_ID,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=5),
    }
    # Create sample messages
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Can you help me create a marketing plan for Q1?",
        "response_time_ms": None,
        "feedback": None,
        "created_at": now - timedelta(hours=3),
    }
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "I'd be happy to help with your Q1 marketing plan! Let's start by identifying your key objectives and target audience. What are the main goals you want to achieve this quarter?",
        "response_time_ms": 150,
        "feedback": "positive",
        "created_at": now - timedelta(hours=3) + timedelta(seconds=5),
    }
    msg3_id = str(uuid.uuid4())
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "We want to increase brand awareness and generate more leads.",
        "response_time_ms": None,
        "feedback": None,
        "created_at": now - timedelta(hours=2),
    }
    msg4_id = str(uuid.uuid4())
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Great objectives! For brand awareness and lead generation, I recommend a multi-channel approach: 1) Content marketing with SEO-optimized blog posts, 2) Social media campaigns, 3) Email nurture sequences, and 4) Targeted paid advertising. Would you like me to elaborate on any of these strategies?",
        "response_time_ms": 180,
        "feedback": None,
        "created_at": now - timedelta(hours=2) + timedelta(seconds=8),
    }
    # Create sample worklist items
    work1_id = str(uuid.uuid4())
    store["worklist_items"][work1_id] = {
        "id": work1_id,
        "title": "Review marketing agent performance",
        "description": "Analyze response quality and make improvements",
        "status": "pending",
        "priority": "high",
        "due_date": date.today() + timedelta(days=2),
        "assignee_id": None,
        "owner_id": CURRENT_USER_ID,
        "project_id": project1_id,
        "agent_id": agent1_id,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    work2_id = str(uuid.uuid4())
    store["worklist_items"][work2_id] = {
        "id": work2_id,
        "title": "Complete agent training documentation",
        "description": "Write documentation for agent customization",
        "status": "in_progress",
        "priority": "medium",
        "due_date": date.today() + timedelta(days=5),
        "assignee_id": None,
        "owner_id": CURRENT_USER_ID,
        "project_id": None,
        "agent_id": agent2_id,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=12),
    }
    work3_id = str(uuid.uuid4())
    store["worklist_items"][work3_id] = {
        "id": work3_id,
        "title": "Set up new data connector",
        "description": "Integrate Salesforce connector with agents",
        "status": "pending",
        "priority": "low",
        "due_date": date.today() + timedelta(days=10),
        "assignee_id": None,
        "owner_id": CURRENT_USER_ID,
        "project_id": project2_id,
        "agent_id": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    # Create sample notifications
    notif1_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": CURRENT_USER_ID,
        "type": "agent_published",
        "title": "Agent Published Successfully",
        "message": "Your Marketing Assistant agent is now live and ready to use.",
        "is_read": False,
        "action_url": f"/agents/{agent1_id}",
        "created_at": now - timedelta(hours=4),
    }
    notif2_id = str(uuid.uuid4())
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": CURRENT_USER_ID,
        "type": "worklist_due",
        "title": "Task Due Soon",
        "message": "Review marketing agent performance is due in 2 days.",
        "is_read": False,
        "action_url": f"/worklist/{work1_id}",
        "created_at": now - timedelta(hours=1),
    }
    notif3_id = str(uuid.uuid4())
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": CURRENT_USER_ID,
        "type": "system",
        "title": "Welcome to Reinvention.AI",
        "message": "Start creating your first AI agent to automate tasks and boost productivity.",
        "is_read": True,
        "action_url": "/agents/new",
        "created_at": now - timedelta(days=7),
    }