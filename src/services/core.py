import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from fastapi import UploadFile

from src.schemas import (
    UserUpdateRequest,
    WorkspaceCreateRequest, WorkspaceUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    InstructionGenerateRequest, InstructionImproveRequest,
    ModelRecommendRequest,
    PromptExampleCreateRequest, PromptExampleUpdateRequest,
    ChatCreateRequest, ChatUpdateRequest,
    MessageCreateRequest, MessageFeedbackRequest,
    ConnectorCreateRequest, ConnectorUpdateRequest,
    FavoriteCreateRequest,
    WorklistItemCreateRequest, WorklistItemUpdateRequest,
)
from src.database import get_store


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


# User functions
def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = _now()
    return user


# Workspace functions
def create_workspace(store: dict[str, Any], data: WorkspaceCreateRequest, owner_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "owner_id": owner_id,
        "created_at": now,
        "updated_at": now,
    }
    store["workspaces"][record_id] = record
    return record


def get_workspace(store: dict[str, Any], workspace_id: str) -> Optional[dict]:
    return store["workspaces"].get(workspace_id)


def get_workspaces(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workspaces"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def update_workspace(store: dict[str, Any], workspace_id: str, data: WorkspaceUpdateRequest) -> Optional[dict]:
    workspace = store["workspaces"].get(workspace_id)
    if not workspace:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        workspace[field] = value
    workspace["updated_at"] = _now()
    return workspace


def delete_workspace(store: dict[str, Any], workspace_id: str) -> bool:
    if workspace_id not in store["workspaces"]:
        return False
    del store["workspaces"][workspace_id]
    # Cascade delete projects
    for pid in list(store["projects"].keys()):
        if store["projects"][pid].get("workspace_id") == workspace_id:
            delete_project(store, pid)
    # Cascade delete agents
    for aid in list(store["agents"].keys()):
        if store["agents"][aid].get("workspace_id") == workspace_id:
            delete_agent(store, aid)
    return True


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "file_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        file_count = sum(1 for f in store["project_files"].values() if f.get("project_id") == project_id)
        project["file_count"] = file_count
    return project


def get_projects(store: dict[str, Any], search: str = None, workspace_id: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if workspace_id:
        items = [i for i in items if i.get("workspace_id") == workspace_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    for item in items:
        item["file_count"] = sum(1 for f in store["project_files"].values() if f.get("project_id") == item["id"])
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    project["file_count"] = sum(1 for f in store["project_files"].values() if f.get("project_id") == project_id)
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    for fid in list(store["project_files"].keys()):
        if store["project_files"][fid].get("project_id") == project_id:
            del store["project_files"][fid]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["status"] = "archived"
    project["updated_at"] = _now()
    project["file_count"] = sum(1 for f in store["project_files"].values() if f.get("project_id") == project_id)
    return project


# Project File functions
def create_project_file(store: dict[str, Any], project_id: str, file: UploadFile, description: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    filename = file.filename or "unknown"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "txt"
    type_map = {"pdf": "pdf", "docx": "docx", "csv": "csv", "txt": "txt", "png": "image", "jpg": "image", "jpeg": "image", "gif": "image"}
    file_type = type_map.get(ext, "txt")
    record = {
        "id": record_id,
        "project_id": project_id,
        "file_name": filename,
        "file_type": file_type,
        "file_size": 1024,
        "file_url": f"/files/{record_id}/{filename}",
        "description": description,
        "created_at": now,
    }
    store["project_files"][record_id] = record
    return record


def get_project_file(store: dict[str, Any], file_id: str) -> Optional[dict]:
    return store["project_files"].get(file_id)


def get_project_files(store: dict[str, Any], project_id: str, file_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["project_files"].values() if f.get("project_id") == project_id]
    if file_type:
        items = [f for f in items if f.get("file_type") == file_type]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def delete_project_file(store: dict[str, Any], file_id: str) -> bool:
    if file_id not in store["project_files"]:
        return False
    del store["project_files"][file_id]
    return True


# Agent functions
def _calculate_completion(agent: dict, store: dict[str, Any]) -> int:
    percentage = 0
    if agent.get("name"):
        percentage += 10
    if agent.get("instructions"):
        percentage += 20
    if agent.get("model_id"):
        percentage += 20
    knowledge_files = [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent["id"]]
    if knowledge_files:
        percentage += 30
    if agent.get("creation_step", 1) >= 5:
        percentage += 17
    return min(percentage, 97)


def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon or "default-agent",
        "instructions": None,
        "instruction_template_id": None,
        "model_id": None,
        "model_name": None,
        "workspace_id": data.workspace_id,
        "status": "draft",
        "creation_step": 1,
        "completion_percentage": 10,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if agent:
        agent["completion_percentage"] = _calculate_completion(agent, store)
        if agent.get("model_id"):
            model = store["intelligence_models"].get(agent["model_id"])
            agent["model_name"] = model.get("display_name") if model else None
    return agent


def get_agents(store: dict[str, Any], search: str = None, workspace_id: str = None, status: str = None,
               model_id: str = None, sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if workspace_id:
        items = [i for i in items if i.get("workspace_id") == workspace_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if model_id:
        items = [i for i in items if i.get("model_id") == model_id]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    for item in items:
        item["completion_percentage"] = _calculate_completion(item, store)
        if item.get("model_id"):
            model = store["intelligence_models"].get(item["model_id"])
            item["model_name"] = model.get("display_name") if model else None
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = _now()
    agent["completion_percentage"] = _calculate_completion(agent, store)
    if agent.get("model_id"):
        model = store["intelligence_models"].get(agent["model_id"])
        agent["model_name"] = model.get("display_name") if model else None
    return agent


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    for fid in list(store["knowledge_files"].keys()):
        if store["knowledge_files"][fid].get("agent_id") == agent_id:
            del store["knowledge_files"][fid]
    for eid in list(store["prompt_examples"].keys()):
        if store["prompt_examples"][eid].get("agent_id") == agent_id:
            del store["prompt_examples"][eid]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Union[dict, str, None]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    if not agent.get("name") or not agent.get("instructions") or not agent.get("model_id"):
        return "Agent must have name, instructions, and model_id to publish"
    agent["status"] = "published"
    agent["published_at"] = _now()
    agent["updated_at"] = _now()
    agent["completion_percentage"] = _calculate_completion(agent, store)
    if agent.get("model_id"):
        model = store["intelligence_models"].get(agent["model_id"])
        agent["model_name"] = model.get("display_name") if model else None
    return agent


def clone_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    original = store["agents"].get(agent_id)
    if not original:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        **original,
        "id": record_id,
        "name": f"{original['name']} (Copy)",
        "status": "draft",
        "creation_step": 1,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    record["completion_percentage"] = _calculate_completion(record, store)
    store["agents"][record_id] = record
    return record


# Instruction Template functions
def get_instruction_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["instruction_templates"].get(template_id)


def get_instruction_templates(store: dict[str, Any], category: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["instruction_templates"].values())
    if category:
        items = [i for i in items if i.get("category") == category]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def generate_instructions(store: dict[str, Any], data: InstructionGenerateRequest) -> dict:
    base = f"You are {data.agent_name}."
    if data.agent_description:
        base += f" {data.agent_description}"
    if data.template_id:
        template = store["instruction_templates"].get(data.template_id)
        if template:
            base = template["template_content"].replace("{{agent_name}}", data.agent_name)
    instructions = f"""{base}

Your primary responsibilities include:
1. Responding to user queries accurately and helpfully
2. Maintaining a professional and friendly tone
3. Providing detailed explanations when needed
4. Asking clarifying questions when the request is ambiguous

Always strive to be helpful, accurate, and concise in your responses."""
    return {"generated_instructions": instructions}


def improve_instructions(store: dict[str, Any], data: InstructionImproveRequest) -> dict:
    improved = data.current_instructions
    if data.improvement_focus:
        improved += f"\n\nAdditional focus on: {data.improvement_focus}"
    improved += "\n\nEnhanced guidelines:\n- Be more specific in your responses\n- Use examples when helpful\n- Structure your answers clearly"
    return {"generated_instructions": improved}


# Intelligence Model functions
def get_intelligence_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    return store["intelligence_models"].get(model_id)


def get_intelligence_models(store: dict[str, Any], capability: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["intelligence_models"].values())
    if capability:
        items = [i for i in items if i.get("capability") == capability]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def recommend_intelligence_model(store: dict[str, Any], data: ModelRecommendRequest) -> dict:
    instructions_lower = data.instructions.lower()
    models = list(store["intelligence_models"].values())
    recommended = None
    reason = ""
    if "complex" in instructions_lower or "reasoning" in instructions_lower or "analysis" in instructions_lower:
        recommended = next((m for m in models if m.get("capability") == "reasoning"), None)
        reason = "Your instructions require complex reasoning and analysis capabilities."
    elif "fast" in instructions_lower or "quick" in instructions_lower or "simple" in instructions_lower:
        recommended = next((m for m in models if m.get("capability") == "speed"), None)
        reason = "Your instructions are suited for fast, efficient responses."
    elif "creative" in instructions_lower or "story" in instructions_lower or "write" in instructions_lower:
        recommended = next((m for m in models if m.get("capability") == "creative"), None)
        reason = "Your instructions require creative writing capabilities."
    if not recommended:
        recommended = next((m for m in models if m.get("is_recommended")), models[0] if models else None)
        reason = "This model provides balanced performance for general tasks."
    if recommended:
        return {
            "recommended_model_id": recommended["id"],
            "recommended_model_name": recommended["display_name"],
            "reason": reason
        }
    return {"recommended_model_id": "", "recommended_model_name": "", "reason": "No models available"}


# Prompt Example functions
def create_prompt_example(store: dict[str, Any], data: PromptExampleCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    existing = [e for e in store["prompt_examples"].values() if e.get("agent_id") == data.agent_id]
    max_order = max((e.get("display_order", 0) for e in existing), default=-1)
    record = {
        "id": record_id,
        **data.model_dump(),
        "display_order": max_order + 1,
        "created_at": now,
        "updated_at": now,
    }
    store["prompt_examples"][record_id] = record
    return record


def get_prompt_example(store: dict[str, Any], example_id: str) -> Optional[dict]:
    return store["prompt_examples"].get(example_id)


def get_prompt_examples(store: dict[str, Any], agent_id: str, page: int = 1, page_size: int = 20) -> dict:
    items = [e for e in store["prompt_examples"].values() if e.get("agent_id") == agent_id]
    items.sort(key=lambda i: i.get("display_order", 0))
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def update_prompt_example(store: dict[str, Any], example_id: str, data: PromptExampleUpdateRequest) -> Optional[dict]:
    example = store["prompt_examples"].get(example_id)
    if not example:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        example[field] = value
    example["updated_at"] = _now()
    return example


def delete_prompt_example(store: dict[str, Any], example_id: str) -> bool:
    if example_id not in store["prompt_examples"]:
        return False
    del store["prompt_examples"][example_id]
    return True


def toggle_prompt_example_visibility(store: dict[str, Any], example_id: str) -> Optional[dict]:
    example = store["prompt_examples"].get(example_id)
    if not example:
        return None
    example["is_visible"] = not example.get("is_visible", True)
    example["updated_at"] = _now()
    return example


# Knowledge File functions
def create_knowledge_file(store: dict[str, Any], agent_id: str, file: UploadFile) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    filename = file.filename or "unknown"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "txt"
    type_map = {"pdf": "pdf", "docx": "docx", "csv": "csv", "txt": "txt"}
    file_type = type_map.get(ext, "txt")
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "file_name": filename,
        "file_type": file_type,
        "file_size": 2048,
        "status": "ready",
        "created_at": now,
    }
    store["knowledge_files"][record_id] = record
    return record


def get_knowledge_file(store: dict[str, Any], file_id: str) -> Optional[dict]:
    return store["knowledge_files"].get(file_id)


def get_knowledge_files(store: dict[str, Any], agent_id: str, file_type: str = None, status: str = None,
                        page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    if file_type:
        items = [f for f in items if f.get("file_type") == file_type]
    if status:
        items = [f for f in items if f.get("status") == status]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def delete_knowledge_file(store: dict[str, Any], file_id: str) -> bool:
    if file_id not in store["knowledge_files"]:
        return False
    del store["knowledge_files"][file_id]
    return True


# Chat functions
def create_chat(store: dict[str, Any], data: ChatCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    title = data.title or "New Chat"
    agent_name = None
    if data.agent_id:
        agent = store["agents"].get(data.agent_id)
        if agent:
            agent_name = agent.get("name")
    record = {
        "id": record_id,
        "title": title,
        "agent_id": data.agent_id,
        "agent_name": agent_name,
        "project_id": data.project_id,
        "user_id": user_id,
        "status": "active",
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if chat:
        chat["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
        if chat.get("agent_id"):
            agent = store["agents"].get(chat["agent_id"])
            chat["agent_name"] = agent.get("name") if agent else None
    return chat


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        chat["agent_name"] = agent.get("name") if agent else None
    return {**chat, "messages": messages}


def get_chats(store: dict[str, Any], user_id: str, search: str = None, agent_id: str = None, project_id: str = None,
              status: str = None, sort_by: str = "updated_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in (i.get("title") or "").lower()]
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    for item in items:
        item["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == item["id"])
        if item.get("agent_id"):
            agent = store["agents"].get(item["agent_id"])
            item["agent_name"] = agent.get("name") if agent else None
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()
    chat["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    for mid in list(store["messages"].keys()):
        if store["messages"][mid].get("chat_id") == chat_id:
            del store["messages"][mid]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["status"] = "archived"
    chat["updated_at"] = _now()
    chat["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
    return chat


def clear_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    for mid in list(store["messages"].keys()):
        if store["messages"][mid].get("chat_id") == chat_id:
            del store["messages"][mid]
    chat["updated_at"] = _now()
    chat["message_count"] = 0
    return chat


# Message functions
def send_message(store: dict[str, Any], data: MessageCreateRequest) -> dict:
    user_msg_id = str(uuid.uuid4())
    assistant_msg_id = str(uuid.uuid4())
    now = _now()
    user_message = {
        "id": user_msg_id,
        "chat_id": data.chat_id,
        "role": "user",
        "content": data.content,
        "feedback": None,
        "response_time_ms": None,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_message
    response_time = random.randint(100, 500)
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": data.chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: \"{data.content[:100]}...\" and I'm here to help you with any questions or tasks you may have.",
        "feedback": None,
        "response_time_ms": response_time,
        "created_at": _now(),
    }
    store["messages"][assistant_msg_id] = assistant_message
    chat = store["chats"].get(data.chat_id)
    if chat:
        chat["updated_at"] = _now()
    return {"user_message": user_message, "assistant_message": assistant_message}


def get_message(store: dict[str, Any], message_id: str) -> Optional[dict]:
    return store["messages"].get(message_id)


def get_messages(store: dict[str, Any], chat_id: str, page: int = 1, page_size: int = 50) -> dict:
    items = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    items.sort(key=lambda m: m.get("created_at") or "")
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def submit_message_feedback(store: dict[str, Any], message_id: str, data: MessageFeedbackRequest) -> Optional[dict]:
    message = store["messages"].get(message_id)
    if not message:
        return None
    message["feedback"] = data.feedback
    return message


# Connector functions
def create_connector(store: dict[str, Any], data: ConnectorCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "inactive",
        "last_connected_at": None,
        "error_message": None,
        "user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["connectors"][record_id] = record
    return record


def get_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    return store["connectors"].get(connector_id)


def get_connectors(store: dict[str, Any], search: str = None, connector_type: str = None, status: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["connectors"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if connector_type:
        items = [i for i in items if i.get("type") == connector_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def update_connector(store: dict[str, Any], connector_id: str, data: ConnectorUpdateRequest) -> Optional[dict]:
    connector = store["connectors"].get(connector_id)
    if not connector:
        return None
    if data.configuration is not None:
        connector["status"] = "inactive"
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
    latency = random.randint(50, 200)
    success = random.random() > 0.2
    if success:
        connector["status"] = "active"
        connector["last_connected_at"] = _now()
        connector["error_message"] = None
        return {"success": True, "message": "Connection successful", "latency_ms": latency}
    else:
        connector["status"] = "error"
        connector["error_message"] = "Connection timeout"
        return {"success": False, "message": "Connection timeout", "latency_ms": latency}


# Favorite functions
def create_favorite(store: dict[str, Any], data: FavoriteCreateRequest, user_id: str) -> Union[dict, str]:
    entity_map = {"agent": "agents", "chat": "chats", "project": "projects"}
    collection = entity_map.get(data.entity_type)
    if not collection or data.entity_id not in store[collection]:
        return "Entity not found"
    existing = [f for f in store["favorites"].values()
                if f.get("user_id") == user_id and f.get("entity_type") == data.entity_type and f.get("entity_id") == data.entity_id]
    if existing:
        return "Favorite already exists"
    record_id = str(uuid.uuid4())
    now = _now()
    entity = store[collection][data.entity_id]
    entity_name = entity.get("name") or entity.get("title") or ""
    record = {
        "id": record_id,
        "user_id": user_id,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def get_favorites(store: dict[str, Any], user_id: str, entity_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    if entity_type:
        items = [f for f in items if f.get("entity_type") == entity_type]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Notification functions
def get_notifications(store: dict[str, Any], user_id: str, is_read: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    if is_read is not None:
        items = [n for n in items if n.get("is_read") == is_read]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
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


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# Worklist functions
def create_worklist_item(store: dict[str, Any], data: WorklistItemCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "assigned_to": user_id,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("due_date"):
        today = date.today()
        record["is_overdue"] = record["due_date"] < today and record["status"] not in ["completed", "cancelled"]
    store["worklist_items"][record_id] = record
    return record


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if item:
        today = date.today()
        due = item.get("due_date")
        item["is_overdue"] = due is not None and due < today and item.get("status") not in ["completed", "cancelled"]
    return item


def get_worklist_items(store: dict[str, Any], user_id: str, search: str = None, status: str = None, priority: str = None,
                       sort_by: str = "due_date", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = [i for i in store["worklist_items"].values() if i.get("assigned_to") == user_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    today = date.today()
    for item in items:
        due = item.get("due_date")
        item["is_overdue"] = due is not None and due < today and item.get("status") not in ["completed", "cancelled"]
    reverse = order == "desc"
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if not reverse else "zzz"
        return val
    items.sort(key=sort_key, reverse=reverse)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if not item:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        item[field] = value
    item["updated_at"] = _now()
    today = date.today()
    due = item.get("due_date")
    item["is_overdue"] = due is not None and due < today and item.get("status") not in ["completed", "cancelled"]
    return item


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


# Marketplace functions
def get_marketplace_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    return store["marketplace_agents"].get(agent_id)


def get_marketplace_agents(store: dict[str, Any], search: str = None, category: str = None,
                           sort_by: str = "rating", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_agents"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def install_marketplace_agent(store: dict[str, Any], agent_id: str, workspace_id: str) -> Optional[dict]:
    mp_agent = store["marketplace_agents"].get(agent_id)
    if not mp_agent:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": mp_agent["name"],
        "description": mp_agent["description"],
        "icon": mp_agent["icon"],
        "instructions": mp_agent.get("instructions", ""),
        "instruction_template_id": None,
        "model_id": None,
        "model_name": None,
        "workspace_id": workspace_id,
        "status": "draft",
        "creation_step": 2,
        "completion_percentage": 30,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    mp_agent["install_count"] = mp_agent.get("install_count", 0) + 1
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    agents = list(store["agents"].values())
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    projects = list(store["projects"].values())
    worklist = [w for w in store["worklist_items"].values() if w.get("assigned_to") == user_id]
    recent_activity = []
    for agent in sorted(agents, key=lambda a: a.get("created_at") or "", reverse=True)[:2]:
        recent_activity.append({
            "type": "agent_created",
            "message": f"Agent '{agent.get('name')}' was created",
            "timestamp": agent.get("created_at")
        })
    for chat in sorted(chats, key=lambda c: c.get("updated_at") or "", reverse=True)[:2]:
        recent_activity.append({
            "type": "chat_updated",
            "message": f"Chat '{chat.get('title')}' was updated",
            "timestamp": chat.get("updated_at")
        })
    recent_activity.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    return {
        "total_agents": len(agents),
        "published_agents": sum(1 for a in agents if a.get("status") == "published"),
        "total_chats": len(chats),
        "active_chats": sum(1 for c in chats if c.get("status") == "active"),
        "total_projects": len(projects),
        "pending_worklist_items": sum(1 for w in worklist if w.get("status") == "pending"),
        "recent_activity": recent_activity[:5]
    }


# Archive functions
def get_archives(store: dict[str, Any], entity_type: str = None, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    if entity_type is None or entity_type == "chat":
        for chat in store["chats"].values():
            if chat.get("status") == "archived":
                items.append({
                    "id": chat["id"],
                    "entity_type": "chat",
                    "entity_id": chat["id"],
                    "entity_name": chat.get("title") or "Untitled Chat",
                    "archived_at": chat.get("updated_at")
                })
    if entity_type is None or entity_type == "project":
        for project in store["projects"].values():
            if project.get("status") == "archived":
                items.append({
                    "id": project["id"],
                    "entity_type": "project",
                    "entity_id": project["id"],
                    "entity_name": project.get("name") or "Untitled Project",
                    "archived_at": project.get("updated_at")
                })
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("entity_name", "").lower()]
    items.sort(key=lambda i: i.get("archived_at") or "", reverse=True)
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "pagination": pagination}


def restore_archive(store: dict[str, Any], archive_id: str) -> Optional[dict]:
    chat = store["chats"].get(archive_id)
    if chat and chat.get("status") == "archived":
        chat["status"] = "active"
        chat["updated_at"] = _now()
        return {
            "id": chat["id"],
            "entity_type": "chat",
            "entity_id": chat["id"],
            "entity_name": chat.get("title") or "Untitled Chat",
            "archived_at": chat.get("updated_at")
        }
    project = store["projects"].get(archive_id)
    if project and project.get("status") == "archived":
        project["status"] = "active"
        project["updated_at"] = _now()
        return {
            "id": project["id"],
            "entity_type": "project",
            "entity_id": project["id"],
            "entity_name": project.get("name") or "Untitled Project",
            "archived_at": project.get("updated_at")
        }
    return None


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["users"]:
        return
    now = _now()
    
    # Create default user
    default_user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][default_user_id] = {
        "id": default_user_id,
        "email": "john.doe@reinvention.ai",
        "full_name": "John Doe",
        "job_title": "AI Engineer",
        "avatar_url": None,
        "theme_preference": "auto",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create workspaces
    ws1_id = str(uuid.uuid4())
    ws2_id = str(uuid.uuid4())
    store["workspaces"][ws1_id] = {
        "id": ws1_id,
        "name": "Marketing Team",
        "description": "Workspace for marketing automation agents",
        "owner_id": default_user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["workspaces"][ws2_id] = {
        "id": ws2_id,
        "name": "Research Division",
        "description": "Research and analysis workspace",
        "owner_id": default_user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create intelligence models
    model1_id = str(uuid.uuid4())
    model2_id = str(uuid.uuid4())
    model3_id = str(uuid.uuid4())
    model4_id = str(uuid.uuid4())
    store["intelligence_models"][model1_id] = {
        "id": model1_id,
        "name": "gpt-4-turbo",
        "display_name": "GPT-4 Turbo",
        "description": "Advanced reasoning model with excellent analytical capabilities",
        "capability": "reasoning",
        "is_recommended": True,
        "created_at": now,
    }
    store["intelligence_models"][model2_id] = {
        "id": model2_id,
        "name": "gpt-3.5-turbo",
        "display_name": "GPT-3.5 Turbo",
        "description": "Fast and efficient model for quick responses",
        "capability": "speed",
        "is_recommended": False,
        "created_at": now,
    }
    store["intelligence_models"][model3_id] = {
        "id": model3_id,
        "name": "claude-3-opus",
        "display_name": "Claude 3 Opus",
        "description": "Excellent for creative writing and nuanced content",
        "capability": "creative",
        "is_recommended": False,
        "created_at": now,
    }
    store["intelligence_models"][model4_id] = {
        "id": model4_id,
        "name": "gemini-pro",
        "display_name": "Gemini Pro",
        "description": "Well-balanced model for general purpose tasks",
        "capability": "balanced",
        "is_recommended": False,
        "created_at": now,
    }
    
    # Create instruction templates
    tpl1_id = str(uuid.uuid4())
    tpl2_id = str(uuid.uuid4())
    tpl3_id = str(uuid.uuid4())
    store["instruction_templates"][tpl1_id] = {
        "id": tpl1_id,
        "name": "News Digest Agent",
        "category": "news_digest",
        "template_content": "You are {{agent_name}}, a news aggregation and summarization assistant. Your role is to gather, analyze, and present news in a clear, unbiased manner.",
        "description": "Template for creating news summary and digest agents",
        "created_at": now,
    }
    store["instruction_templates"][tpl2_id] = {
        "id": tpl2_id,
        "name": "Data Analysis Agent",
        "category": "data_analyst",
        "template_content": "You are {{agent_name}}, a data analysis specialist. You help users understand data patterns, create visualizations, and derive actionable insights.",
        "description": "Template for data analysis and visualization agents",
        "created_at": now,
    }
    store["instruction_templates"][tpl3_id] = {
        "id": tpl3_id,
        "name": "Customer Support Agent",
        "category": "support_agent",
        "template_content": "You are {{agent_name}}, a customer support specialist. You provide helpful, empathetic, and accurate assistance to customer inquiries.",
        "description": "Template for customer service and support agents",
        "created_at": now,
    }
    
    # Create agents
    agent1_id = str(uuid.uuid4())
    agent2_id = str(uuid.uuid4())
    agent3_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Marketing Content Assistant",
        "description": "Helps create engaging marketing content and copy",
        "icon": "sparkles",
        "instructions": "You are a marketing content specialist. Help users create compelling marketing copy, social media posts, and advertising content.",
        "instruction_template_id": None,
        "model_id": model1_id,
        "model_name": "GPT-4 Turbo",
        "workspace_id": ws1_id,
        "status": "published",
        "creation_step": 6,
        "completion_percentage": 97,
        "published_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Research Analyst",
        "description": "Conducts research and provides analytical insights",
        "icon": "magnifying-glass",
        "instructions": "You are a research analyst. Help users find information, analyze data, and provide well-sourced insights.",
        "instruction_template_id": tpl2_id,
        "model_id": model1_id,
        "model_name": "GPT-4 Turbo",
        "workspace_id": ws2_id,
        "status": "published",
        "creation_step": 6,
        "completion_percentage": 97,
        "published_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "Email Draft Assistant",
        "description": "Draft in progress - helps compose professional emails",
        "icon": "envelope",
        "instructions": None,
        "instruction_template_id": None,
        "model_id": None,
        "model_name": None,
        "workspace_id": ws1_id,
        "status": "draft",
        "creation_step": 1,
        "completion_percentage": 10,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create projects
    proj1_id = str(uuid.uuid4())
    proj2_id = str(uuid.uuid4())
    store["projects"][proj1_id] = {
        "id": proj1_id,
        "name": "Q4 Marketing Campaign",
        "description": "Planning and execution of Q4 marketing initiatives",
        "workspace_id": ws1_id,
        "status": "active",
        "file_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][proj2_id] = {
        "id": proj2_id,
        "name": "Market Analysis 2024",
        "description": "Comprehensive market analysis for 2024 planning",
        "workspace_id": ws2_id,
        "status": "active",
        "file_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Blog Post Ideas",
        "agent_id": agent1_id,
        "agent_name": "Marketing Content Assistant",
        "project_id": proj1_id,
        "user_id": default_user_id,
        "status": "active",
        "message_count": 2,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Competitor Analysis",
        "agent_id": agent2_id,
        "agent_name": "Research Analyst",
        "project_id": proj2_id,
        "user_id": default_user_id,
        "status": "active",
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Can you suggest some blog post ideas for our SaaS product launch?",
        "feedback": None,
        "response_time_ms": None,
        "created_at": now,
    }
    store["messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Here are some blog post ideas for your SaaS launch:\n\n1. **The Problem We're Solving** - Share the pain points your product addresses\n2. **Behind the Scenes** - Tell your founding story\n3. **Feature Deep Dive** - Detailed walkthrough of key features\n4. **Customer Success Stories** - Early adopter testimonials\n5. **Industry Trends** - Position your product in the market context",
        "feedback": "positive",
        "response_time_ms": 245,
        "created_at": now,
    }
    
    # Create marketplace agents
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    store["marketplace_agents"][mp1_id] = {
        "id": mp1_id,
        "name": "SEO Optimizer Pro",
        "description": "Advanced SEO analysis and content optimization agent",
        "icon": "chart-line",
        "category": "productivity",
        "author_name": "AI Solutions Inc.",
        "instructions": "You are an SEO optimization specialist. Analyze content for SEO best practices and suggest improvements.",
        "rating": 4.8,
        "install_count": 1250,
        "preview_instructions": "Analyze content for SEO and suggest keyword optimizations...",
        "created_at": now,
    }
    store["marketplace_agents"][mp2_id] = {
        "id": mp2_id,
        "name": "Data Visualization Expert",
        "description": "Creates beautiful data visualizations and charts",
        "icon": "chart-bar",
        "category": "data_analysis",
        "author_name": "DataViz Labs",
        "instructions": "You are a data visualization expert. Help users create effective charts and visual representations of their data.",
        "rating": 4.6,
        "install_count": 890,
        "preview_instructions": "Help create effective data visualizations...",
        "created_at": now,
    }
    store["marketplace_agents"][mp3_id] = {
        "id": mp3_id,
        "name": "Creative Writer",
        "description": "Generates creative content, stories, and narratives",
        "icon": "pencil",
        "category": "creative",
        "author_name": "Creative AI Studio",
        "instructions": "You are a creative writing assistant. Help users with storytelling, creative writing, and narrative development.",
        "rating": 4.7,
        "install_count": 2100,
        "preview_instructions": "Assist with creative writing and storytelling...",
        "created_at": now,
    }
    
    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": default_user_id,
        "title": "Agent Published",
        "message": "Your 'Marketing Content Assistant' agent has been successfully published.",
        "type": "success",
        "is_read": False,
        "link": f"/agents/{agent1_id}",
        "created_at": now,
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": default_user_id,
        "title": "New Marketplace Agent",
        "message": "Check out the new 'SEO Optimizer Pro' agent in the marketplace!",
        "type": "info",
        "is_read": True,
        "link": "/marketplace",
        "created_at": now - timedelta(days=1),
    }
    
    # Create worklist items
    wl1_id = str(uuid.uuid4())
    wl2_id = str(uuid.uuid4())
    wl3_id = str(uuid.uuid4())
    store["worklist_items"][wl1_id] = {
        "id": wl1_id,
        "title": "Complete Email Assistant Agent",
        "description": "Finish setting up the Email Draft Assistant with instructions and model selection",
        "status": "pending",
        "priority": "high",
        "due_date": date.today() + timedelta(days=3),
        "assigned_to": default_user_id,
        "project_id": proj1_id,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][wl2_id] = {
        "id": wl2_id,
        "title": "Review competitor analysis results",
        "description": "Review and summarize the competitor analysis findings",
        "status": "in_progress",
        "priority": "medium",
        "due_date": date.today() + timedelta(days=7),
        "assigned_to": default_user_id,
        "project_id": proj2_id,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][wl3_id] = {
        "id": wl3_id,
        "title": "Test new agent features",
        "description": "Test the latest agent capabilities after the update",
        "status": "pending",
        "priority": "low",
        "due_date": date.today() - timedelta(days=1),
        "assigned_to": default_user_id,
        "project_id": None,
        "is_overdue": True,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create connectors
    conn1_id = str(uuid.uuid4())
    conn2_id = str(uuid.uuid4())
    store["connectors"][conn1_id] = {
        "id": conn1_id,
        "name": "Production Database",
        "type": "database",
        "configuration": {"host": "db.example.com", "port": 5432, "database": "production"},
        "status": "active",
        "last_connected_at": now,
        "error_message": None,
        "user_id": default_user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["connectors"][conn2_id] = {
        "id": conn2_id,
        "name": "Analytics API",
        "type": "api",
        "configuration": {"endpoint": "https://api.analytics.com/v2", "auth_type": "bearer"},
        "status": "inactive",
        "last_connected_at": None,
        "error_message": None,
        "user_id": default_user_id,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create prompt examples
    pe1_id = str(uuid.uuid4())
    pe2_id = str(uuid.uuid4())
    store["prompt_examples"][pe1_id] = {
        "id": pe1_id,
        "agent_id": agent1_id,
        "prompt_text": "Write a catchy headline for our new feature announcement",
        "is_visible": True,
        "display_order": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["prompt_examples"][pe2_id] = {
        "id": pe2_id,
        "agent_id": agent1_id,
        "prompt_text": "Create a social media post promoting our upcoming webinar",
        "is_visible": True,
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create knowledge files
    kf1_id = str(uuid.uuid4())
    store["knowledge_files"][kf1_id] = {
        "id": kf1_id,
        "agent_id": agent1_id,
        "file_name": "brand_guidelines.pdf",
        "file_type": "pdf",
        "file_size": 2048576,
        "status": "ready",
        "created_at": now,
    }