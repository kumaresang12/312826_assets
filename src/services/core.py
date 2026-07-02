import uuid
import random
import time
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import UploadFile

from src.database import get_store
from src.schemas import (
    UserUpdate,
    AgentCreate, AgentUpdate,
    PromptExampleCreate, PromptExampleUpdate,
    ProjectCreate, ProjectUpdate,
    ChatCreate, ChatUpdate,
    FavoriteCreate,
    WorklistItemCreate, WorklistItemUpdate,
    ConnectorCreate, ConnectorUpdate,
)

# Demo user ID - constant for unauthenticated access
DEMO_USER_ID = "00000000-0000-0000-0000-000000000001"


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _get_current_user_id() -> str:
    return DEMO_USER_ID


# User Services
def get_current_user(store: dict[str, Any]) -> dict:
    return store["users"].get(DEMO_USER_ID)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "email":  # Email is immutable
            user[field] = value
    user["updated_at"] = _now()
    return user


# Agent Services
def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    user_id = _get_current_user_id()
    
    # Validate project_id if provided
    if data.project_id and data.project_id not in store["projects"]:
        return {"error": "Project not found"}
    
    # Validate intelligence_model_id if provided
    if data.intelligence_model_id and data.intelligence_model_id not in store["intelligence_models"]:
        return {"error": "Intelligence model not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "created_by": user_id,
        "usage_count": 0,
        "created_at": now,
        "updated_at": now,
        "published_at": None,
    }
    store["agents"][record_id] = record
    
    # Create activity
    _create_activity(store, "agent_created", "agent", record_id, record["agent_name"], f"Created agent '{record['agent_name']}'")
    
    return _enrich_agent(store, record)


def list_agents(
    store: dict[str, Any],
    search: str = None,
    status: list[str] = None,
    template_type: list[str] = None,
    intelligence_model_id: str = None,
    created_by: str = None,
    project_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [a for a in store["agents"].values() if a["created_by"] == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("agent_name", "").lower() or search_lower in str(i.get("agent_description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    if template_type:
        items = [i for i in items if i.get("template_type") in template_type]
    
    if intelligence_model_id:
        items = [i for i in items if i.get("intelligence_model_id") == intelligence_model_id]
    
    if created_by:
        items = [i for i in items if i.get("created_by") == created_by]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_agent(store, a) for a in paginated]
    
    return {
        "agents": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    return _enrich_agent(store, agent)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate project_id if provided
    if "project_id" in update_data and update_data["project_id"]:
        if update_data["project_id"] not in store["projects"]:
            return None
    
    # Validate intelligence_model_id if provided
    if "intelligence_model_id" in update_data and update_data["intelligence_model_id"]:
        if update_data["intelligence_model_id"] not in store["intelligence_models"]:
            return None
    
    for field, value in update_data.items():
        agent[field] = value
    agent["updated_at"] = _now()
    
    return _enrich_agent(store, agent)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    
    # Delete prompt examples
    to_delete = [k for k, v in store["prompt_examples"].items() if v["agent_id"] == agent_id]
    for k in to_delete:
        del store["prompt_examples"][k]
    
    # Delete knowledge files
    to_delete = [k for k, v in store["knowledge_files"].items() if v["agent_id"] == agent_id]
    for k in to_delete:
        del store["knowledge_files"][k]
    
    # Remove from favorites
    to_delete = [k for k, v in store["favorites"].items() if v["entity_type"] == "agent" and v["entity_id"] == agent_id]
    for k in to_delete:
        del store["favorites"][k]
    
    del store["agents"][agent_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Validate required fields
    if not agent.get("agent_name") or not agent.get("instructions") or not agent.get("intelligence_model_id"):
        return {"error": "Agent must have agent_name, instructions, and intelligence_model_id to publish"}
    
    if agent["status"] != "draft":
        return {"error": "Only draft agents can be published"}
    
    agent["status"] = "published"
    agent["published_at"] = _now()
    agent["updated_at"] = _now()
    
    # Create notification
    _create_notification(store, "Agent Published", f"Agent '{agent['agent_name']}' has been published", "success", "agent", agent_id)
    
    # Create activity
    _create_activity(store, "agent_published", "agent", agent_id, agent["agent_name"], f"Published agent '{agent['agent_name']}'")
    
    return _enrich_agent(store, agent)


def unpublish_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    agent["status"] = "draft"
    agent["published_at"] = None
    agent["updated_at"] = _now()
    
    # Create notification
    _create_notification(store, "Agent Unpublished", f"Agent '{agent['agent_name']}' has been unpublished", "info", "agent", agent_id)
    
    return _enrich_agent(store, agent)


def clone_agent(store: dict[str, Any], agent_id: str, new_name: Optional[str] = None) -> Optional[dict]:
    original = store["agents"].get(agent_id)
    if not original:
        return None
    
    user_id = _get_current_user_id()
    clone_name = new_name or f"{original['agent_name']} (Copy)"
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "agent_name": clone_name,
        "agent_description": original.get("agent_description"),
        "agent_icon": original.get("agent_icon"),
        "instructions": original.get("instructions"),
        "template_type": original.get("template_type"),
        "intelligence_model_id": original.get("intelligence_model_id"),
        "project_id": original.get("project_id"),
        "status": "draft",
        "created_by": user_id,
        "usage_count": 0,
        "created_at": now,
        "updated_at": now,
        "published_at": None,
    }
    store["agents"][record_id] = record
    
    # Clone prompt examples
    for pe in store["prompt_examples"].values():
        if pe["agent_id"] == agent_id:
            pe_id = str(uuid.uuid4())
            store["prompt_examples"][pe_id] = {
                "id": pe_id,
                "prompt_text": pe["prompt_text"],
                "sequence_order": pe["sequence_order"],
                "agent_id": record_id,
                "created_at": now,
            }
    
    return _enrich_agent(store, record)


def chat_with_agent(store: dict[str, Any], agent_id: str, message: str, session_id: Optional[str] = None) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    start_time = time.time()
    
    # Simulate response based on instructions
    instructions = agent.get("instructions", "")
    if instructions:
        response = f"Based on my configuration, here's my response to '{message}': I am an AI agent designed to help you. My instructions include: {instructions[:100]}..."
    else:
        response = f"I received your message: '{message}'. As an AI agent, I'm here to assist you."
    
    response_time_ms = int((time.time() - start_time) * 1000) + random.randint(50, 200)
    
    # Increment usage count
    agent["usage_count"] = agent.get("usage_count", 0) + 1
    
    return {
        "response": response,
        "session_id": session_id or str(uuid.uuid4()),
        "response_time_ms": response_time_ms,
    }


def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    enriched = dict(agent)
    
    # Add intelligence model
    if agent.get("intelligence_model_id"):
        enriched["intelligence_model"] = store["intelligence_models"].get(agent["intelligence_model_id"])
    else:
        enriched["intelligence_model"] = None
    
    # Add prompt examples
    enriched["prompt_examples"] = sorted(
        [pe for pe in store["prompt_examples"].values() if pe["agent_id"] == agent["id"]],
        key=lambda x: x.get("sequence_order", 0)
    )
    
    # Add knowledge files
    enriched["knowledge_files"] = [kf for kf in store["knowledge_files"].values() if kf["agent_id"] == agent["id"]]
    
    return enriched


# Agent AI Services
def generate_agent_instructions(store: dict[str, Any], agent_id: str, template_type: Optional[str] = None, context: Optional[str] = None) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    templates = {
        "news_digest": {
            "purpose": "Curate and summarize news articles based on user preferences",
            "core_responsibilities": [
                "Monitor multiple news sources",
                "Filter content based on user interests",
                "Summarize articles in digestible format",
                "Highlight trending topics",
            ],
            "behavior_guidelines": [
                "Maintain objectivity in reporting",
                "Provide source attribution",
                "Prioritize recent and relevant news",
            ],
        },
        "data_analyst": {
            "purpose": "Analyze data and provide insights for decision making",
            "core_responsibilities": [
                "Process and clean data sets",
                "Identify patterns and trends",
                "Generate statistical summaries",
                "Create visualizations and reports",
            ],
            "behavior_guidelines": [
                "Ensure data accuracy",
                "Explain methodology clearly",
                "Highlight limitations and assumptions",
            ],
        },
        "support_agent": {
            "purpose": "Provide customer support and resolve inquiries",
            "core_responsibilities": [
                "Answer customer questions",
                "Troubleshoot common issues",
                "Escalate complex problems",
                "Track resolution status",
            ],
            "behavior_guidelines": [
                "Be polite and professional",
                "Respond promptly",
                "Follow up on unresolved issues",
            ],
        },
        "researcher": {
            "purpose": "Conduct research and compile comprehensive reports",
            "core_responsibilities": [
                "Gather information from multiple sources",
                "Evaluate source credibility",
                "Synthesize findings",
                "Present conclusions clearly",
            ],
            "behavior_guidelines": [
                "Cite all sources",
                "Acknowledge uncertainty",
                "Present balanced perspectives",
            ],
        },
        "custom": {
            "purpose": "Perform custom tasks as defined by the user",
            "core_responsibilities": [
                "Execute assigned tasks",
                "Adapt to user requirements",
                "Provide relevant outputs",
            ],
            "behavior_guidelines": [
                "Follow user instructions",
                "Ask clarifying questions when needed",
                "Maintain consistency",
            ],
        },
    }
    
    template = templates.get(template_type or "custom", templates["custom"])
    
    if context:
        template["purpose"] = f"{template['purpose']} with focus on: {context}"
    
    instructions = f"""Purpose: {template['purpose']}

Core Responsibilities:
{chr(10).join(f'- {r}' for r in template['core_responsibilities'])}

Behavior Guidelines:
{chr(10).join(f'- {g}' for g in template['behavior_guidelines'])}"""
    
    return {
        "purpose": template["purpose"],
        "core_responsibilities": template["core_responsibilities"],
        "behavior_guidelines": template["behavior_guidelines"],
        "instructions": instructions,
    }


def improve_agent_instructions(store: dict[str, Any], agent_id: str, current_instructions: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    improved = f"""Enhanced Instructions:

{current_instructions}

Additional Improvements:
- Added clarity to task definitions
- Improved response formatting guidelines
- Enhanced error handling procedures
- Optimized for better user engagement"""
    
    return {
        "improved_instructions": improved,
        "changes_summary": [
            "Added clarity to task definitions",
            "Improved response formatting guidelines",
            "Enhanced error handling procedures",
            "Optimized for better user engagement",
        ],
    }


def get_model_recommendation(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Find recommended model
    recommended = None
    for model in store["intelligence_models"].values():
        if model.get("is_recommended"):
            recommended = model
            break
    
    if not recommended:
        recommended = list(store["intelligence_models"].values())[0] if store["intelligence_models"] else None
    
    if not recommended:
        return None
    
    instructions = agent.get("instructions", "")
    reasoning = "Based on your agent's configuration"
    
    if instructions and len(instructions) > 500:
        reasoning = "Your agent has complex instructions that would benefit from an advanced model with strong reasoning capabilities."
    elif agent.get("template_type") == "data_analyst":
        reasoning = "Data analysis tasks require strong analytical and reasoning capabilities."
    else:
        reasoning = "This model provides a good balance of performance and cost for your agent's needs."
    
    return {
        "recommended_model": recommended,
        "reasoning": reasoning,
    }


# Prompt Example Services
def list_prompt_examples(store: dict[str, Any], agent_id: str) -> Optional[list]:
    if agent_id not in store["agents"]:
        return None
    
    examples = [pe for pe in store["prompt_examples"].values() if pe["agent_id"] == agent_id]
    return sorted(examples, key=lambda x: x.get("sequence_order", 0))


def create_prompt_example(store: dict[str, Any], agent_id: str, data: PromptExampleCreate) -> Optional[dict]:
    if agent_id not in store["agents"]:
        return None
    
    existing = [pe for pe in store["prompt_examples"].values() if pe["agent_id"] == agent_id]
    max_order = max((pe.get("sequence_order", 0) for pe in existing), default=-1)
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "prompt_text": data.prompt_text,
        "sequence_order": data.sequence_order if data.sequence_order > 0 else max_order + 1,
        "agent_id": agent_id,
        "created_at": _now(),
    }
    store["prompt_examples"][record_id] = record
    return record


def update_prompt_example(store: dict[str, Any], agent_id: str, example_id: str, data: PromptExampleUpdate) -> Optional[dict]:
    if agent_id not in store["agents"]:
        return None
    
    example = store["prompt_examples"].get(example_id)
    if not example or example["agent_id"] != agent_id:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        example[field] = value
    
    return example


def delete_prompt_example(store: dict[str, Any], agent_id: str, example_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    
    example = store["prompt_examples"].get(example_id)
    if not example or example["agent_id"] != agent_id:
        return False
    
    del store["prompt_examples"][example_id]
    return True


# Knowledge File Services
def list_knowledge_files(store: dict[str, Any], agent_id: str) -> Optional[list]:
    if agent_id not in store["agents"]:
        return None
    
    return [kf for kf in store["knowledge_files"].values() if kf["agent_id"] == agent_id]


async def upload_knowledge_file(store: dict[str, Any], agent_id: str, file: UploadFile) -> Optional[dict]:
    if agent_id not in store["agents"]:
        return None
    
    # Validate file type
    allowed_types = {"pdf", "docx", "csv", "txt"}
    file_ext = file.filename.split(".")[-1].lower() if file.filename else ""
    if file_ext not in allowed_types:
        return {"error": f"File type '{file_ext}' not allowed. Allowed types: {', '.join(allowed_types)}"}
    
    # Read file content to get size
    content = await file.read()
    file_size = len(content)
    
    # Check max file size (50MB)
    if file_size > 50 * 1024 * 1024:
        return {"error": "File size exceeds maximum limit of 50MB"}
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "file_name": file.filename,
        "file_type": file_ext,
        "file_size": file_size,
        "file_path": f"/uploads/knowledge/{record_id}/{file.filename}",
        "agent_id": agent_id,
        "upload_date": _now(),
    }
    store["knowledge_files"][record_id] = record
    return record


def delete_knowledge_file(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    
    kf = store["knowledge_files"].get(file_id)
    if not kf or kf["agent_id"] != agent_id:
        return False
    
    del store["knowledge_files"][file_id]
    return True


# Intelligence Model Services
def list_intelligence_models(store: dict[str, Any]) -> list:
    return list(store["intelligence_models"].values())


def get_intelligence_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    return store["intelligence_models"].get(model_id)


# Project Services
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    user_id = _get_current_user_id()
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_by": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Create activity
    _create_activity(store, "project_created", "project", record_id, record["project_name"], f"Created project '{record['project_name']}'")
    
    return _enrich_project(store, record)


def list_projects(
    store: dict[str, Any],
    search: str = None,
    created_by: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [p for p in store["projects"].values() if p["created_by"] == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("project_name", "").lower() or search_lower in str(i.get("description", "")).lower()]
    
    if created_by:
        items = [i for i in items if i.get("created_by") == created_by]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "projects": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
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
    
    # Set project_id to NULL on associated agents
    for agent in store["agents"].values():
        if agent.get("project_id") == project_id:
            agent["project_id"] = None
    
    # Set project_id to NULL on associated files
    for f in store["files"].values():
        if f.get("project_id") == project_id:
            f["project_id"] = None
    
    # Remove from favorites
    to_delete = [k for k, v in store["favorites"].items() if v["entity_type"] == "project" and v["entity_id"] == project_id]
    for k in to_delete:
        del store["favorites"][k]
    
    del store["projects"][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    enriched = dict(project)
    enriched["agent_count"] = sum(1 for a in store["agents"].values() if a.get("project_id") == project["id"])
    enriched["file_count"] = sum(1 for f in store["files"].values() if f.get("project_id") == project["id"])
    return enriched


# Chat Services
def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    user_id = _get_current_user_id()
    
    # Validate agent_id if provided
    if data.agent_id and data.agent_id not in store["agents"]:
        return {"error": "Agent not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "title": data.title or "New Chat",
        "agent_id": data.agent_id,
        "user_id": user_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Create activity
    _create_activity(store, "chat_started", "chat", record_id, record["title"], f"Started new chat '{record['title']}'")
    
    return _enrich_chat(store, record)


def list_chats(
    store: dict[str, Any],
    search: str = None,
    is_archived: bool = None,
    agent_id: str = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [c for c in store["chats"].values() if c["user_id"] == user_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_chat(store, c) for c in paginated]
    
    return {
        "chats": enriched,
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
    
    enriched = _enrich_chat(store, chat)
    enriched["messages"] = sorted(
        [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id],
        key=lambda x: x["created_at"]
    )
    return enriched


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    if data.title is not None:
        chat["title"] = data.title
    chat["updated_at"] = _now()
    
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete messages
    to_delete = [k for k, v in store["chat_messages"].items() if v["chat_id"] == chat_id]
    for k in to_delete:
        del store["chat_messages"][k]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    return _enrich_chat(store, chat)


def unarchive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = False
    chat["updated_at"] = _now()
    return _enrich_chat(store, chat)


def clear_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    # Delete all messages
    to_delete = [k for k, v in store["chat_messages"].items() if v["chat_id"] == chat_id]
    for k in to_delete:
        del store["chat_messages"][k]
    
    chat["updated_at"] = _now()
    return _enrich_chat(store, chat)


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    enriched = dict(chat)
    enriched["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat["id"])
    
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        enriched["agent_name"] = agent["agent_name"] if agent else None
    else:
        enriched["agent_name"] = None
    
    return enriched


# Chat Message Services
def list_chat_messages(store: dict[str, Any], chat_id: str, page: int = 1, page_size: int = 50) -> Optional[dict]:
    if chat_id not in store["chats"]:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda x: x["created_at"])
    
    total = len(messages)
    start = (page - 1) * page_size
    paginated = messages[start:start + page_size]
    
    return {
        "messages": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[list]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = _now()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "response_time_ms": None,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    # Generate assistant response
    start_time = time.time()
    
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        if agent and agent.get("instructions"):
            response = f"Based on my instructions, here's my response to '{content}': I'm ready to assist you with this query."
        else:
            response = f"I received your message: '{content}'. How can I help you further?"
    else:
        response = f"Thank you for your message: '{content}'. I'm here to assist you."
    
    response_time_ms = int((time.time() - start_time) * 1000) + random.randint(50, 150)
    
    # Create assistant message
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": response,
        "response_time_ms": response_time_ms,
        "created_at": _now(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    # Update chat timestamp
    chat["updated_at"] = _now()
    
    return [user_message, assistant_message]


# Favorite Services
def list_favorites(store: dict[str, Any], entity_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    user_id = _get_current_user_id()
    items = [f for f in store["favorites"].values() if f["user_id"] == user_id]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Resolve entity names
    enriched = []
    for fav in paginated:
        fav_enriched = dict(fav)
        entity_name = None
        
        if fav["entity_type"] == "agent":
            entity = store["agents"].get(fav["entity_id"])
            entity_name = entity["agent_name"] if entity else None
        elif fav["entity_type"] == "project":
            entity = store["projects"].get(fav["entity_id"])
            entity_name = entity["project_name"] if entity else None
        elif fav["entity_type"] == "chat":
            entity = store["chats"].get(fav["entity_id"])
            entity_name = entity["title"] if entity else None
        
        fav_enriched["entity_name"] = entity_name
        enriched.append(fav_enriched)
    
    return {
        "favorites": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    user_id = _get_current_user_id()
    
    # Validate entity exists
    entity_exists = False
    entity_name = None
    
    if data.entity_type == "agent":
        entity = store["agents"].get(data.entity_id)
        entity_exists = entity is not None
        entity_name = entity["agent_name"] if entity else None
    elif data.entity_type == "project":
        entity = store["projects"].get(data.entity_id)
        entity_exists = entity is not None
        entity_name = entity["project_name"] if entity else None
    elif data.entity_type == "chat":
        entity = store["chats"].get(data.entity_id)
        entity_exists = entity is not None
        entity_name = entity["title"] if entity else None
    
    if not entity_exists:
        return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if fav["user_id"] == user_id and fav["entity_type"] == data.entity_type and fav["entity_id"] == data.entity_id:
            return {"error": "Favorite already exists"}
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "user_id": user_id,
        "created_at": _now(),
    }
    store["favorites"][record_id] = record
    
    result = dict(record)
    result["entity_name"] = entity_name
    return result


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    user_id = _get_current_user_id()
    
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite["user_id"] != user_id:
        return False
    
    del store["favorites"][favorite_id]
    return True


# Marketplace Services
def list_marketplace_agents(
    store: dict[str, Any],
    search: str = None,
    template_type: list[str] = None,
    intelligence_model_id: str = None,
    sort_by: str = "published_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    # Only published agents
    items = [a for a in store["agents"].values() if a["status"] == "published"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("agent_name", "").lower() or search_lower in str(i.get("agent_description", "")).lower()]
    
    if template_type:
        items = [i for i in items if i.get("template_type") in template_type]
    
    if intelligence_model_id:
        items = [i for i in items if i.get("intelligence_model_id") == intelligence_model_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = []
    for agent in paginated:
        agent_enriched = _enrich_agent(store, agent)
        creator = store["users"].get(agent["created_by"])
        agent_enriched["creator_name"] = creator["name"] if creator else "Unknown"
        enriched.append(agent_enriched)
    
    return {
        "agents": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent or agent["status"] != "published":
        return None
    
    agent_enriched = _enrich_agent(store, agent)
    creator = store["users"].get(agent["created_by"])
    agent_enriched["creator_name"] = creator["name"] if creator else "Unknown"
    return agent_enriched


# Worklist Item Services
def create_worklist_item(store: dict[str, Any], data: WorklistItemCreate) -> dict:
    user_id = _get_current_user_id()
    
    # Validate agent_id if provided
    if data.agent_id and data.agent_id not in store["agents"]:
        return {"error": "Agent not found"}
    
    # Validate project_id if provided
    if data.project_id and data.project_id not in store["projects"]:
        return {"error": "Project not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    
    record_data = data.model_dump()
    if record_data.get("due_date"):
        record_data["due_date"] = record_data["due_date"].isoformat() if isinstance(record_data["due_date"], date) else record_data["due_date"]
    
    record = {
        "id": record_id,
        **record_data,
        "user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][record_id] = record
    
    return _enrich_worklist_item(record)


def list_worklist_items(
    store: dict[str, Any],
    status: list[str] = None,
    priority: list[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [w for w in store["worklist_items"].values() if w["user_id"] == user_id]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    if priority:
        items = [i for i in items if i.get("priority") in priority]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_worklist_item(w) for w in paginated]
    
    return {
        "worklist_items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if not item:
        return None
    return _enrich_worklist_item(item)


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdate) -> Optional[dict]:
    item = store["worklist_items"].get(item_id)
    if not item:
        return None
    
    old_status = item.get("status")
    
    update_data = data.model_dump(exclude_unset=True)
    if "due_date" in update_data and update_data["due_date"]:
        update_data["due_date"] = update_data["due_date"].isoformat() if isinstance(update_data["due_date"], date) else update_data["due_date"]
    
    for field, value in update_data.items():
        item[field] = value
    item["updated_at"] = _now()
    
    # Create activity if status changed to completed
    new_status = item.get("status")
    if old_status != "completed" and new_status == "completed":
        _create_activity(store, "worklist_completed", "worklist_item", item_id, item["title"], f"Completed task '{item['title']}'")
    
    return _enrich_worklist_item(item)


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    user_id = _get_current_user_id()
    
    item = store["worklist_items"].get(item_id)
    if not item or item["user_id"] != user_id:
        return False
    
    del store["worklist_items"][item_id]
    return True


def _enrich_worklist_item(item: dict) -> dict:
    enriched = dict(item)
    
    # Compute is_overdue
    is_overdue = False
    if item.get("due_date") and item.get("status") not in ("completed", "cancelled"):
        due = item["due_date"]
        if isinstance(due, str):
            due = date.fromisoformat(due)
        is_overdue = due < date.today()
    
    enriched["is_overdue"] = is_overdue
    return enriched


# Dashboard Services
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    
    user_agents = [a for a in store["agents"].values() if a["created_by"] == user_id]
    user_projects = [p for p in store["projects"].values() if p["created_by"] == user_id]
    user_chats = [c for c in store["chats"].values() if c["user_id"] == user_id]
    user_worklist = [w for w in store["worklist_items"].values() if w["user_id"] == user_id]
    
    total_agents = len(user_agents)
    published_agents = sum(1 for a in user_agents if a["status"] == "published")
    draft_agents = total_agents - published_agents
    
    pending_worklist = sum(1 for w in user_worklist if w["status"] == "pending")
    
    # Weekly stats
    week_ago = _now() - timedelta(days=7)
    agents_this_week = sum(1 for a in user_agents if a["created_at"] >= week_ago)
    chats_this_week = sum(1 for c in user_chats if c["created_at"] >= week_ago)
    
    return {
        "total_agents": total_agents,
        "published_agents": published_agents,
        "draft_agents": draft_agents,
        "total_projects": len(user_projects),
        "total_chats": len(user_chats),
        "pending_worklist_items": pending_worklist,
        "weekly_stats": {
            "agents_created": agents_this_week,
            "chats_started": chats_this_week,
        }
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    user_id = _get_current_user_id()
    
    activities = [a for a in store["activities"].values() if a["user_id"] == user_id]
    activities.sort(key=lambda x: x["created_at"], reverse=True)
    
    return {"activities": activities[:limit]}


# Notification Services
def list_notifications(store: dict[str, Any], is_read: bool = None, page: int = 1, page_size: int = 20) -> dict:
    user_id = _get_current_user_id()
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "notifications": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_notification_count(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    count = sum(1 for n in store["notifications"].values() if n["user_id"] == user_id and not n["is_read"])
    return {"count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    user_id = _get_current_user_id()
    
    notification = store["notifications"].get(notification_id)
    if not notification or notification["user_id"] != user_id:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> None:
    user_id = _get_current_user_id()
    
    for notification in store["notifications"].values():
        if notification["user_id"] == user_id:
            notification["is_read"] = True


def _create_notification(store: dict[str, Any], title: str, message: str, notification_type: str, entity_type: str = None, entity_id: str = None) -> dict:
    user_id = _get_current_user_id()
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "is_read": False,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "user_id": user_id,
        "created_at": _now(),
    }
    store["notifications"][record_id] = record
    return record


# Connector Services
def list_connectors(store: dict[str, Any], category: str = None, is_enabled: bool = None) -> dict:
    user_id = _get_current_user_id()
    items = [c for c in store["connectors"].values() if c["user_id"] == user_id]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_enabled is not None:
        items = [i for i in items if i.get("is_enabled") == is_enabled]
    
    return {"connectors": items}


def create_connector(store: dict[str, Any], data: ConnectorCreate) -> dict:
    user_id = _get_current_user_id()
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "connection_status": "disconnected",
        "last_connected_at": None,
        "user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["connectors"][record_id] = record
    return record


def get_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    return store["connectors"].get(connector_id)


def update_connector(store: dict[str, Any], connector_id: str, data: ConnectorUpdate) -> Optional[dict]:
    user_id = _get_current_user_id()
    
    connector = store["connectors"].get(connector_id)
    if not connector or connector["user_id"] != user_id:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        connector[field] = value
    connector["updated_at"] = _now()
    
    return connector


def delete_connector(store: dict[str, Any], connector_id: str) -> bool:
    user_id = _get_current_user_id()
    
    connector = store["connectors"].get(connector_id)
    if not connector or connector["user_id"] != user_id:
        return False
    
    del store["connectors"][connector_id]
    return True


# File Services
async def upload_file(store: dict[str, Any], file: UploadFile, project_id: str = None) -> dict:
    user_id = _get_current_user_id()
    
    # Validate project_id if provided
    if project_id and project_id not in store["projects"]:
        return {"error": "Project not found"}
    
    content = await file.read()
    file_size = len(content)
    file_ext = file.filename.split(".")[-1].lower() if file.filename else "unknown"
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "file_name": file.filename,
        "file_type": file_ext,
        "file_size": file_size,
        "file_path": f"/uploads/files/{record_id}/{file.filename}",
        "project_id": project_id,
        "user_id": user_id,
        "created_at": _now(),
    }
    store["files"][record_id] = record
    
    # Create activity
    _create_activity(store, "file_uploaded", "file", record_id, file.filename, f"Uploaded file '{file.filename}'")
    
    return record


def get_file(store: dict[str, Any], file_id: str) -> Optional[dict]:
    return store["files"].get(file_id)


def delete_file(store: dict[str, Any], file_id: str) -> bool:
    user_id = _get_current_user_id()
    
    file_record = store["files"].get(file_id)
    if not file_record or file_record["user_id"] != user_id:
        return False
    
    del store["files"][file_id]
    return True


# Activity Services
def _create_activity(store: dict[str, Any], activity_type: str, entity_type: str, entity_id: str, entity_name: str, description: str) -> dict:
    user_id = _get_current_user_id()
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "description": description,
        "user_id": user_id,
        "created_at": _now(),
    }
    store["activities"][record_id] = record
    return record


# Global Search
def global_search(store: dict[str, Any], q: str, entity_types: list[str] = None, limit: int = 10) -> dict:
    user_id = _get_current_user_id()
    search_lower = q.lower()
    
    if not entity_types:
        entity_types = ["agent", "project", "chat", "file"]
    
    results = {}
    total = 0
    
    if "agent" in entity_types:
        agents = [
            {"entity_type": "agent", "entity_id": a["id"], "name": a["agent_name"], "description": a.get("agent_description")}
            for a in store["agents"].values()
            if a["created_by"] == user_id and (search_lower in a["agent_name"].lower() or search_lower in str(a.get("agent_description", "")).lower())
        ][:limit]
        results["agents"] = agents
        total += len(agents)
    
    if "project" in entity_types:
        projects = [
            {"entity_type": "project", "entity_id": p["id"], "name": p["project_name"], "description": p.get("description")}
            for p in store["projects"].values()
            if p["created_by"] == user_id and (search_lower in p["project_name"].lower() or search_lower in str(p.get("description", "")).lower())
        ][:limit]
        results["projects"] = projects
        total += len(projects)
    
    if "chat" in entity_types:
        chats = [
            {"entity_type": "chat", "entity_id": c["id"], "name": c.get("title", "New Chat"), "description": None}
            for c in store["chats"].values()
            if c["user_id"] == user_id and search_lower in str(c.get("title", "")).lower()
        ][:limit]
        results["chats"] = chats
        total += len(chats)
    
    if "file" in entity_types:
        files = [
            {"entity_type": "file", "entity_id": f["id"], "name": f["file_name"], "description": None}
            for f in store["files"].values()
            if f["user_id"] == user_id and search_lower in f["file_name"].lower()
        ][:limit]
        results["files"] = files
        total += len(files)
    
    return {"results": results, "total": total}


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    now = _now()
    
    # Create demo user
    store["users"][DEMO_USER_ID] = {
        "id": DEMO_USER_ID,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Developer",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create intelligence models
    models = [
        {
            "id": "11111111-1111-1111-1111-111111111111",
            "model_name": "GPT-4 Turbo",
            "description": "Most capable model for complex reasoning and analysis tasks",
            "capability_level": "premium",
            "is_recommended": True,
            "optimization_type": "reasoning",
        },
        {
            "id": "22222222-2222-2222-2222-222222222222",
            "model_name": "GPT-4",
            "description": "Advanced model with strong analytical capabilities",
            "capability_level": "advanced",
            "is_recommended": False,
            "optimization_type": "balanced",
        },
        {
            "id": "33333333-3333-3333-3333-333333333333",
            "model_name": "GPT-3.5 Turbo",
            "description": "Fast and efficient model for everyday tasks",
            "capability_level": "standard",
            "is_recommended": False,
            "optimization_type": "speed",
        },
        {
            "id": "44444444-4444-4444-4444-444444444444",
            "model_name": "Claude 3 Opus",
            "description": "Excellent for creative writing and nuanced conversations",
            "capability_level": "premium",
            "is_recommended": False,
            "optimization_type": "creative",
        },
        {
            "id": "55555555-5555-5555-5555-555555555555",
            "model_name": "Claude 3 Sonnet",
            "description": "Balanced performance for general purpose tasks",
            "capability_level": "advanced",
            "is_recommended": False,
            "optimization_type": "balanced",
        },
    ]
    for model in models:
        store["intelligence_models"][model["id"]] = model
    
    # Create sample projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "project_name": "Customer Support Automation",
        "description": "Automate customer support with AI agents",
        "created_by": DEMO_USER_ID,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "project_name": "Data Analysis Pipeline",
        "description": "AI-powered data analysis and reporting",
        "created_by": DEMO_USER_ID,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create sample agents
    agent1_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "agent_name": "Support Assistant",
        "agent_description": "Handles customer inquiries and provides helpful responses",
        "agent_icon": "support",
        "instructions": "You are a helpful customer support assistant. Answer questions politely and professionally.",
        "template_type": "support_agent",
        "intelligence_model_id": "11111111-1111-1111-1111-111111111111",
        "status": "published",
        "project_id": project1_id,
        "created_by": DEMO_USER_ID,
        "usage_count": 150,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=1),
        "published_at": now - timedelta(days=3),
    }
    
    agent2_id = str(uuid.uuid4())
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "agent_name": "Data Analyst Bot",
        "agent_description": "Analyzes datasets and generates insights",
        "agent_icon": "analytics",
        "instructions": "You are a data analyst. Help users understand their data through analysis and visualization suggestions.",
        "template_type": "data_analyst",
        "intelligence_model_id": "22222222-2222-2222-2222-222222222222",
        "status": "published",
        "project_id": project2_id,
        "created_by": DEMO_USER_ID,
        "usage_count": 75,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=2),
        "published_at": now - timedelta(days=6),
    }
    
    agent3_id = str(uuid.uuid4())
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "agent_name": "Research Helper",
        "agent_description": "Assists with research tasks and information gathering",
        "agent_icon": "research",
        "instructions": "You are a research assistant. Help users find information and summarize findings.",
        "template_type": "researcher",
        "intelligence_model_id": "44444444-4444-4444-4444-444444444444",
        "status": "draft",
        "project_id": None,
        "created_by": DEMO_USER_ID,
        "usage_count": 0,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=2),
        "published_at": None,
    }
    
    # Create prompt examples
    pe1_id = str(uuid.uuid4())
    store["prompt_examples"][pe1_id] = {
        "id": pe1_id,
        "prompt_text": "How do I reset my password?",
        "sequence_order": 0,
        "agent_id": agent1_id,
        "created_at": now - timedelta(days=3),
    }
    
    pe2_id = str(uuid.uuid4())
    store["prompt_examples"][pe2_id] = {
        "id": pe2_id,
        "prompt_text": "What are your business hours?",
        "sequence_order": 1,
        "agent_id": agent1_id,
        "created_at": now - timedelta(days=3),
    }
    
    pe3_id = str(uuid.uuid4())
    store["prompt_examples"][pe3_id] = {
        "id": pe3_id,
        "prompt_text": "Analyze the sales data for Q4",
        "sequence_order": 0,
        "agent_id": agent2_id,
        "created_at": now - timedelta(days=7),
    }
    
    # Create sample chats
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Support Chat Session",
        "agent_id": agent1_id,
        "user_id": DEMO_USER_ID,
        "is_archived": False,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=1),
    }
    
    chat2_id = str(uuid.uuid4())
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Data Analysis Discussion",
        "agent_id": agent2_id,
        "user_id": DEMO_USER_ID,
        "is_archived": False,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Hello, I need help with my account",
        "response_time_ms": None,
        "created_at": now - timedelta(hours=2),
    }
    
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Hello! I'd be happy to help you with your account. What specific issue are you experiencing?",
        "response_time_ms": 120,
        "created_at": now - timedelta(hours=2) + timedelta(seconds=5),
    }
    
    # Create sample worklist items
    wl1_id = str(uuid.uuid4())
    store["worklist_items"][wl1_id] = {
        "id": wl1_id,
        "title": "Review agent performance metrics",
        "description": "Analyze the performance data for published agents",
        "status": "pending",
        "priority": "high",
        "due_date": (date.today() + timedelta(days=2)).isoformat(),
        "agent_id": agent1_id,
        "project_id": project1_id,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    wl2_id = str(uuid.uuid4())
    store["worklist_items"][wl2_id] = {
        "id": wl2_id,
        "title": "Update support agent instructions",
        "description": "Improve the instructions based on user feedback",
        "status": "in_progress",
        "priority": "medium",
        "due_date": (date.today() + timedelta(days=5)).isoformat(),
        "agent_id": agent1_id,
        "project_id": project1_id,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=5),
    }
    
    wl3_id = str(uuid.uuid4())
    store["worklist_items"][wl3_id] = {
        "id": wl3_id,
        "title": "Publish research helper agent",
        "description": "Complete testing and publish the research agent",
        "status": "pending",
        "priority": "low",
        "due_date": (date.today() + timedelta(days=7)).isoformat(),
        "agent_id": agent3_id,
        "project_id": None,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=12),
    }
    
    # Create sample notifications
    notif1_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "title": "Agent Published",
        "message": "Support Assistant has been published to the marketplace",
        "notification_type": "success",
        "is_read": False,
        "entity_type": "agent",
        "entity_id": agent1_id,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=3),
    }
    
    notif2_id = str(uuid.uuid4())
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "title": "New Feature Available",
        "message": "AI-powered instruction generation is now available for your agents",
        "notification_type": "info",
        "is_read": True,
        "entity_type": "system",
        "entity_id": None,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=5),
    }
    
    # Create sample favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "entity_type": "agent",
        "entity_id": agent1_id,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=2),
    }
    
    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "entity_type": "project",
        "entity_id": project1_id,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=4),
    }
    
    # Create sample connectors
    conn1_id = str(uuid.uuid4())
    store["connectors"][conn1_id] = {
        "id": conn1_id,
        "name": "Slack Integration",
        "description": "Connect to Slack for notifications and messaging",
        "category": "communication",
        "connection_config": {"workspace": "myworkspace", "channel": "#general"},
        "is_enabled": True,
        "connection_status": "connected",
        "last_connected_at": now - timedelta(hours=1),
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(hours=1),
    }
    
    conn2_id = str(uuid.uuid4())
    store["connectors"][conn2_id] = {
        "id": conn2_id,
        "name": "Google Drive",
        "description": "Access files from Google Drive",
        "category": "storage",
        "connection_config": {"folder_id": "abc123"},
        "is_enabled": False,
        "connection_status": "disconnected",
        "last_connected_at": None,
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    
    # Create sample activities
    act1_id = str(uuid.uuid4())
    store["activities"][act1_id] = {
        "id": act1_id,
        "activity_type": "agent_published",
        "entity_type": "agent",
        "entity_id": agent1_id,
        "entity_name": "Support Assistant",
        "description": "Published agent 'Support Assistant'",
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=3),
    }
    
    act2_id = str(uuid.uuid4())
    store["activities"][act2_id] = {
        "id": act2_id,
        "activity_type": "project_created",
        "entity_type": "project",
        "entity_id": project2_id,
        "entity_name": "Data Analysis Pipeline",
        "description": "Created project 'Data Analysis Pipeline'",
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=10),
    }
    
    act3_id = str(uuid.uuid4())
    store["activities"][act3_id] = {
        "id": act3_id,
        "activity_type": "chat_started",
        "entity_type": "chat",
        "entity_id": chat1_id,
        "entity_name": "Support Chat Session",
        "description": "Started new chat 'Support Chat Session'",
        "user_id": DEMO_USER_ID,
        "created_at": now - timedelta(days=2),
    }