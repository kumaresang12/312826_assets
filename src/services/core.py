import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    AgentCreate, AgentUpdate,
    PromptExampleCreate, PromptExampleUpdate,
    ChatSessionCreate,
    WorklistItemCreate, WorklistItemUpdate
)
from src.database import get_store


# Collection constants
USERS = "users"
NOTIFICATIONS = "notifications"
PROJECTS = "projects"
INTELLIGENCE_MODELS = "intelligence_models"
INSTRUCTION_TEMPLATES = "instruction_templates"
AGENTS = "agents"
KNOWLEDGE_FILES = "knowledge_files"
PROMPT_EXAMPLES = "prompt_examples"
CHAT_SESSIONS = "chat_sessions"
CHAT_MESSAGES = "chat_messages"
FAVORITES = "favorites"
WORKLIST_ITEMS = "worklist_items"
ACTIVITY_LOGS = "activity_logs"
CONNECTORS = "connectors"
UPLOADED_FILES = "uploaded_files"

# Default user ID for the session
DEFAULT_USER_ID = "default-user-001"


def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    """Returns the current user from session/context."""
    return store[USERS].get(DEFAULT_USER_ID)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Fetches user by ID."""
    return store[USERS].get(user_id)


def _create_activity_log(
    store: dict[str, Any],
    user_id: str,
    activity_type: str,
    entity_type: str,
    entity_id: str,
    entity_name: Optional[str] = None,
    description: Optional[str] = None
) -> dict:
    """Create an activity log entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "description": description,
        "created_at": now
    }
    store[ACTIVITY_LOGS][record_id] = record
    return record


# Notification functions
def get_notifications(
    store: dict[str, Any],
    user_id: str,
    is_read: Optional[bool],
    page: int,
    page_size: int
) -> dict:
    """Get notifications for a user with filtering and pagination."""
    items = [n for n in store[NOTIFICATIONS].values() if n["user_id"] == user_id]
    
    if is_read is not None:
        items = [n for n in items if n["is_read"] == is_read]
    
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "notifications": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Mark a notification as read."""
    notification = store[NOTIFICATIONS].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def get_notification_count(store: dict[str, Any], user_id: str) -> dict:
    """Get count of unread notifications."""
    count = sum(1 for n in store[NOTIFICATIONS].values() 
                if n["user_id"] == user_id and not n["is_read"])
    return {"count": count}


# Project functions
def create_project(store: dict[str, Any], user_id: str, data: ProjectCreate) -> dict:
    """Create a new project."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_by": user_id,
        "created_at": now,
        "updated_at": now,
        "agent_count": 0
    }
    store[PROJECTS][record_id] = record
    
    _create_activity_log(
        store, user_id, "project_created", "project",
        record_id, data.name, f"Created project: {data.name}"
    )
    
    return record


def get_projects(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str],
    sort_by: str,
    order: str,
    page: int,
    page_size: int
) -> dict:
    """Get projects for a user with filtering and pagination."""
    items = [p for p in store[PROJECTS].values() if p["created_by"] == user_id]
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if (
            search_lower in str(p.get("name", "")).lower() or
            search_lower in str(p.get("description", "")).lower()
        )]
    
    # Compute agent_count
    for project in items:
        project["agent_count"] = sum(
            1 for a in store[AGENTS].values() 
            if a.get("project_id") == project["id"]
        )
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get a project by ID."""
    project = store[PROJECTS].get(project_id)
    if project:
        project["agent_count"] = sum(
            1 for a in store[AGENTS].values() 
            if a.get("project_id") == project_id
        )
    return project


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    """Update a project."""
    project = store[PROJECTS].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    project["agent_count"] = sum(
        1 for a in store[AGENTS].values() 
        if a.get("project_id") == project_id
    )
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and cascade to agents."""
    if project_id not in store[PROJECTS]:
        return False
    
    # Cascade delete agents
    agent_ids_to_delete = [
        a["id"] for a in store[AGENTS].values() 
        if a.get("project_id") == project_id
    ]
    for agent_id in agent_ids_to_delete:
        delete_agent(store, agent_id)
    
    del store[PROJECTS][project_id]
    return True


# Intelligence Model functions
def get_intelligence_models(store: dict[str, Any]) -> List[dict]:
    """Get all intelligence models sorted by capability level."""
    capability_order = {"basic": 0, "standard": 1, "advanced": 2, "premium": 3}
    models = list(store[INTELLIGENCE_MODELS].values())
    models.sort(key=lambda x: capability_order.get(x.get("capability_level", "basic"), 0))
    return models


def get_intelligence_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    """Get an intelligence model by ID."""
    return store[INTELLIGENCE_MODELS].get(model_id)


def get_model_recommendation(
    store: dict[str, Any],
    instructions: str,
    template_type: Optional[str]
) -> dict:
    """Get a model recommendation based on instructions."""
    models = list(store[INTELLIGENCE_MODELS].values())
    
    # Simple recommendation logic
    recommended = None
    reasoning = ""
    
    if template_type == "data_analyst":
        recommended = next((m for m in models if m.get("optimization_type") == "quality"), None)
        reasoning = "Data analysis tasks benefit from high accuracy models."
    elif template_type == "support_agent":
        recommended = next((m for m in models if m.get("optimization_type") == "speed"), None)
        reasoning = "Support agents need fast response times."
    elif template_type == "researcher":
        recommended = next((m for m in models if m.get("capability_level") == "premium"), None)
        reasoning = "Research tasks require advanced reasoning capabilities."
    elif len(instructions) > 500:
        recommended = next((m for m in models if m.get("capability_level") == "advanced"), None)
        reasoning = "Complex instructions benefit from advanced models."
    else:
        recommended = next((m for m in models if m.get("is_recommended")), models[0] if models else None)
        reasoning = "This model provides a good balance of capabilities."
    
    if not recommended and models:
        recommended = models[0]
        reasoning = "Default recommendation for general use."
    
    return {
        "model": recommended,
        "reasoning": reasoning
    }


# Agent functions
def create_agent(store: dict[str, Any], user_id: str, data: AgentCreate) -> dict:
    """Create a new agent."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "created_by": user_id,
        "created_at": now,
        "updated_at": now,
        "published_at": None,
        "model": None,
        "knowledge_files": [],
        "prompt_examples": []
    }
    
    if data.model_id:
        record["model"] = store[INTELLIGENCE_MODELS].get(data.model_id)
    
    store[AGENTS][record_id] = record
    
    _create_activity_log(
        store, user_id, "agent_created", "agent",
        record_id, data.name, f"Created agent: {data.name}"
    )
    
    return record


def get_agents(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str],
    status: Optional[List[str]],
    model_id: Optional[str],
    created_by: Optional[str],
    sort_by: str,
    order: str,
    page: int,
    page_size: int
) -> dict:
    """Get agents with filtering and pagination."""
    items = [a for a in store[AGENTS].values() if a["created_by"] == user_id]
    
    if search:
        search_lower = search.lower()
        items = [a for a in items if (
            search_lower in str(a.get("name", "")).lower() or
            search_lower in str(a.get("description", "")).lower()
        )]
    
    if status:
        items = [a for a in items if a.get("status") in status]
    
    if model_id:
        items = [a for a in items if a.get("model_id") == model_id]
    
    if created_by:
        items = [a for a in items if a.get("created_by") == created_by]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "agents": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get an agent by ID with related data."""
    agent = store[AGENTS].get(agent_id)
    if not agent:
        return None
    
    # Load model
    if agent.get("model_id"):
        agent["model"] = store[INTELLIGENCE_MODELS].get(agent["model_id"])
    else:
        agent["model"] = None
    
    # Load knowledge files
    agent["knowledge_files"] = [
        f for f in store[KNOWLEDGE_FILES].values() 
        if f.get("agent_id") == agent_id
    ]
    
    # Load prompt examples
    examples = [
        e for e in store[PROMPT_EXAMPLES].values() 
        if e.get("agent_id") == agent_id
    ]
    examples.sort(key=lambda x: x.get("order", 0))
    agent["prompt_examples"] = examples
    
    return agent


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    """Update an agent."""
    agent = store[AGENTS].get(agent_id)
    if not agent:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = datetime.utcnow()
    
    # Reload model if model_id changed
    if agent.get("model_id"):
        agent["model"] = store[INTELLIGENCE_MODELS].get(agent["model_id"])
    else:
        agent["model"] = None
    
    return get_agent(store, agent_id)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    """Delete an agent and cascade to related data."""
    if agent_id not in store[AGENTS]:
        return False
    
    # Cascade delete knowledge files
    file_ids = [f["id"] for f in store[KNOWLEDGE_FILES].values() if f.get("agent_id") == agent_id]
    for fid in file_ids:
        del store[KNOWLEDGE_FILES][fid]
    
    # Cascade delete prompt examples
    example_ids = [e["id"] for e in store[PROMPT_EXAMPLES].values() if e.get("agent_id") == agent_id]
    for eid in example_ids:
        del store[PROMPT_EXAMPLES][eid]
    
    # Delete favorites
    favorite_ids = [f["id"] for f in store[FAVORITES].values() if f.get("agent_id") == agent_id]
    for fid in favorite_ids:
        del store[FAVORITES][fid]
    
    del store[AGENTS][agent_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> dict:
    """Publish an agent."""
    agent = store[AGENTS].get(agent_id)
    if not agent:
        return {"error": "Agent not found"}
    
    # Validation
    if not agent.get("name"):
        return {"error": "Agent name is required"}
    if not agent.get("instructions"):
        return {"error": "Agent instructions are required"}
    if not agent.get("model_id"):
        return {"error": "Agent model is required"}
    
    now = datetime.utcnow()
    agent["status"] = "published"
    agent["published_at"] = now
    agent["updated_at"] = now
    
    _create_activity_log(
        store, agent["created_by"], "agent_published", "agent",
        agent_id, agent["name"], f"Published agent: {agent['name']}"
    )
    
    return get_agent(store, agent_id)


def archive_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Archive an agent."""
    agent = store[AGENTS].get(agent_id)
    if not agent:
        return None
    
    agent["status"] = "archived"
    agent["updated_at"] = datetime.utcnow()
    
    return get_agent(store, agent_id)


def test_agent(
    store: dict[str, Any],
    agent_id: str,
    message: str,
    conversation_history: Optional[List[dict]]
) -> dict:
    """Test an agent with a message."""
    agent = store[AGENTS].get(agent_id)
    if not agent:
        return {"error": "Agent not found"}
    
    # Simulate AI response based on instructions
    instructions = agent.get("instructions", "")
    response = f"[Agent Response based on instructions: '{instructions[:100]}...']\n\nProcessed message: {message}"
    
    if conversation_history:
        response += f"\n\n(Conversation context: {len(conversation_history)} previous messages)"
    
    return {
        "response": response,
        "agent_id": agent_id
    }


# Knowledge File functions
def upload_knowledge_file(store: dict[str, Any], agent_id: str, file: Any) -> dict:
    """Upload a knowledge file for an agent."""
    valid_types = ["pdf", "docx", "csv", "txt"]
    
    filename = file.filename if hasattr(file, 'filename') else "unknown.txt"
    ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ""
    
    if ext not in valid_types:
        return {"error": f"Invalid file type. Allowed: {', '.join(valid_types)}"}
    
    file_size = file.size if hasattr(file, 'size') else 1024
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": ext,
        "file_size": file_size,
        "file_path": f"/uploads/knowledge/{agent_id}/{record_id}.{ext}",
        "upload_date": now
    }
    store[KNOWLEDGE_FILES][record_id] = record
    return record


def get_agent_knowledge_files(store: dict[str, Any], agent_id: str) -> List[dict]:
    """Get all knowledge files for an agent."""
    return [f for f in store[KNOWLEDGE_FILES].values() if f.get("agent_id") == agent_id]


def delete_knowledge_file(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    """Delete a knowledge file."""
    file = store[KNOWLEDGE_FILES].get(file_id)
    if not file or file.get("agent_id") != agent_id:
        return False
    del store[KNOWLEDGE_FILES][file_id]
    return True


# Prompt Example functions
def create_prompt_example(store: dict[str, Any], agent_id: str, data: PromptExampleCreate) -> dict:
    """Create a prompt example for an agent."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-increment order if not provided
    existing = [e for e in store[PROMPT_EXAMPLES].values() if e.get("agent_id") == agent_id]
    order = data.order if data.order > 0 else len(existing)
    
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "prompt_text": data.prompt_text,
        "order": order,
        "created_at": now
    }
    store[PROMPT_EXAMPLES][record_id] = record
    return record


def get_prompt_examples(store: dict[str, Any], agent_id: str) -> List[dict]:
    """Get all prompt examples for an agent."""
    examples = [e for e in store[PROMPT_EXAMPLES].values() if e.get("agent_id") == agent_id]
    examples.sort(key=lambda x: x.get("order", 0))
    return examples


def update_prompt_example(
    store: dict[str, Any],
    agent_id: str,
    example_id: str,
    data: PromptExampleUpdate
) -> Optional[dict]:
    """Update a prompt example."""
    example = store[PROMPT_EXAMPLES].get(example_id)
    if not example or example.get("agent_id") != agent_id:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        example[field] = value
    
    return example


def delete_prompt_example(store: dict[str, Any], agent_id: str, example_id: str) -> bool:
    """Delete a prompt example and reorder remaining."""
    example = store[PROMPT_EXAMPLES].get(example_id)
    if not example or example.get("agent_id") != agent_id:
        return False
    
    deleted_order = example.get("order", 0)
    del store[PROMPT_EXAMPLES][example_id]
    
    # Reorder remaining
    for e in store[PROMPT_EXAMPLES].values():
        if e.get("agent_id") == agent_id and e.get("order", 0) > deleted_order:
            e["order"] = e["order"] - 1
    
    return True


# Chat Session functions
def create_chat_session(store: dict[str, Any], user_id: str, data: ChatSessionCreate) -> dict:
    """Create a new chat session."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "agent_id": data.agent_id,
        "title": data.title or "New Chat",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
        "message_count": 0,
        "messages": []
    }
    store[CHAT_SESSIONS][record_id] = record
    
    _create_activity_log(
        store, user_id, "chat_started", "chat_session",
        record_id, record["title"], f"Started chat: {record['title']}"
    )
    
    return record


def get_chat_sessions(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str],
    agent_id: Optional[str],
    is_archived: Optional[bool],
    sort_by: str,
    order: str,
    page: int,
    page_size: int
) -> dict:
    """Get chat sessions with filtering and pagination."""
    items = [s for s in store[CHAT_SESSIONS].values() if s["user_id"] == user_id]
    
    if search:
        search_lower = search.lower()
        items = [s for s in items if search_lower in str(s.get("title", "")).lower()]
    
    if agent_id:
        items = [s for s in items if s.get("agent_id") == agent_id]
    
    if is_archived is not None:
        items = [s for s in items if s.get("is_archived") == is_archived]
    
    # Compute message_count
    for session in items:
        session["message_count"] = sum(
            1 for m in store[CHAT_MESSAGES].values() 
            if m.get("session_id") == session["id"]
        )
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "chat_sessions": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chat_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    """Get a chat session with messages."""
    session = store[CHAT_SESSIONS].get(session_id)
    if not session:
        return None
    
    messages = [m for m in store[CHAT_MESSAGES].values() if m.get("session_id") == session_id]
    messages.sort(key=lambda x: x.get("created_at", datetime.min))
    session["messages"] = messages
    session["message_count"] = len(messages)
    
    return session


def delete_chat_session(store: dict[str, Any], session_id: str) -> bool:
    """Delete a chat session and its messages."""
    if session_id not in store[CHAT_SESSIONS]:
        return False
    
    # Cascade delete messages
    message_ids = [m["id"] for m in store[CHAT_MESSAGES].values() if m.get("session_id") == session_id]
    for mid in message_ids:
        del store[CHAT_MESSAGES][mid]
    
    del store[CHAT_SESSIONS][session_id]
    return True


def archive_chat_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    """Archive a chat session."""
    session = store[CHAT_SESSIONS].get(session_id)
    if not session:
        return None
    
    session["is_archived"] = True
    session["updated_at"] = datetime.utcnow()
    
    return get_chat_session(store, session_id)


def send_chat_message(store: dict[str, Any], session_id: str, content: str) -> dict:
    """Send a message in a chat session."""
    session = store[CHAT_SESSIONS].get(session_id)
    if not session:
        return {"error": "Session not found"}
    
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "session_id": session_id,
        "role": "user",
        "content": content,
        "created_at": now
    }
    store[CHAT_MESSAGES][user_msg_id] = user_msg
    
    # Generate AI response
    agent_id = session.get("agent_id")
    ai_response = "I understand your request. How can I help you further?"
    
    if agent_id:
        agent = store[AGENTS].get(agent_id)
        if agent and agent.get("instructions"):
            ai_response = f"Based on my instructions, here's my response to: '{content}'"
    
    # Create assistant message
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "session_id": session_id,
        "role": "assistant",
        "content": ai_response,
        "created_at": datetime.utcnow()
    }
    store[CHAT_MESSAGES][assistant_msg_id] = assistant_msg
    
    session["updated_at"] = datetime.utcnow()
    
    return assistant_msg


def clear_chat_session(store: dict[str, Any], session_id: str) -> bool:
    """Clear all messages in a chat session."""
    if session_id not in store[CHAT_SESSIONS]:
        return False
    
    message_ids = [m["id"] for m in store[CHAT_MESSAGES].values() if m.get("session_id") == session_id]
    for mid in message_ids:
        del store[CHAT_MESSAGES][mid]
    
    store[CHAT_SESSIONS][session_id]["updated_at"] = datetime.utcnow()
    return True


# Instruction Template functions
def get_instruction_templates(store: dict[str, Any]) -> List[dict]:
    """Get all instruction templates."""
    return list(store[INSTRUCTION_TEMPLATES].values())


def get_instruction_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    """Get an instruction template by ID."""
    return store[INSTRUCTION_TEMPLATES].get(template_id)


def generate_agent_instructions(
    store: dict[str, Any],
    agent_name: str,
    agent_description: str,
    template_type: Optional[str]
) -> dict:
    """Generate instructions for an agent."""
    base_instruction = f"""You are {agent_name}, an AI assistant.

Description: {agent_description}

Your responsibilities:
1. Respond helpfully and accurately to user queries
2. Maintain a professional and friendly tone
3. Provide clear and concise information
4. Ask clarifying questions when needed
"""
    
    if template_type == "news_digest":
        base_instruction += """
Special Focus: News and Information
- Summarize news articles and current events
- Provide balanced perspectives on topics
- Cite sources when possible
"""
    elif template_type == "data_analyst":
        base_instruction += """
Special Focus: Data Analysis
- Analyze data patterns and trends
- Provide statistical insights
- Create visualizations when helpful
"""
    elif template_type == "support_agent":
        base_instruction += """
Special Focus: Customer Support
- Resolve issues efficiently
- Maintain empathy and patience
- Escalate complex issues appropriately
"""
    elif template_type == "researcher":
        base_instruction += """
Special Focus: Research
- Conduct thorough research on topics
- Synthesize information from multiple sources
- Provide well-cited conclusions
"""
    
    return {"instructions": base_instruction}


def improve_agent_instructions(
    store: dict[str, Any],
    current_instructions: str,
    agent_name: str,
    agent_description: str
) -> dict:
    """Improve existing agent instructions."""
    improved = f"""# {agent_name} - Enhanced Instructions

## Overview
{agent_description}

## Core Behavior
{current_instructions}

## Additional Guidelines

### Communication Style
- Be clear and concise
- Use appropriate technical language for the audience
- Maintain a helpful and professional tone

### Best Practices
- Always verify information before responding
- Acknowledge limitations when appropriate
- Provide actionable recommendations

### Error Handling
- Gracefully handle unclear requests
- Ask for clarification when needed
- Provide alternative suggestions when unable to fulfill a request
"""
    
    return {"instructions": improved}


# Marketplace functions
def get_marketplace_agents(
    store: dict[str, Any],
    search: Optional[str],
    category: Optional[str],
    sort_by: str,
    order: str,
    page: int,
    page_size: int
) -> dict:
    """Get published agents for the marketplace."""
    items = [a for a in store[AGENTS].values() if a.get("status") == "published"]
    
    if search:
        search_lower = search.lower()
        items = [a for a in items if (
            search_lower in str(a.get("name", "")).lower() or
            search_lower in str(a.get("description", "")).lower()
        )]
    
    if category:
        items = [a for a in items if a.get("template_type") == category]
    
    # Add favorite count for popularity sorting
    for agent in items:
        agent["favorite_count"] = sum(
            1 for f in store[FAVORITES].values() 
            if f.get("agent_id") == agent["id"]
        )
    
    reverse = order == "desc"
    if sort_by == "popularity":
        items.sort(key=lambda x: x.get("favorite_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "agents": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


# Favorite functions
def get_favorites(store: dict[str, Any], user_id: str, page: int, page_size: int) -> dict:
    """Get favorites for a user."""
    items = [f for f in store[FAVORITES].values() if f["user_id"] == user_id]
    
    # Add agent details
    for favorite in items:
        favorite["agent"] = store[AGENTS].get(favorite.get("agent_id"))
    
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "favorites": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, agent_id: str) -> dict:
    """Add an agent to favorites."""
    # Check for existing favorite
    existing = next(
        (f for f in store[FAVORITES].values() 
         if f["user_id"] == user_id and f["agent_id"] == agent_id),
        None
    )
    if existing:
        return {"error": "Agent is already in favorites"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "agent_id": agent_id,
        "created_at": now,
        "agent": store[AGENTS].get(agent_id)
    }
    store[FAVORITES][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], user_id: str, agent_id: str) -> bool:
    """Remove an agent from favorites."""
    favorite = next(
        (f for f in store[FAVORITES].values() 
         if f["user_id"] == user_id and f["agent_id"] == agent_id),
        None
    )
    if not favorite:
        return False
    del store[FAVORITES][favorite["id"]]
    return True


# Worklist functions
def create_worklist_item(store: dict[str, Any], user_id: str, data: WorklistItemCreate) -> dict:
    """Create a worklist item."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    due_date = data.due_date
    is_overdue = False
    if due_date and due_date < date.today():
        is_overdue = True
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "user_id": user_id,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
        "is_overdue": is_overdue
    }
    store[WORKLIST_ITEMS][record_id] = record
    return record


def get_worklist_items(
    store: dict[str, Any],
    user_id: str,
    status: Optional[List[str]],
    priority: Optional[List[str]],
    sort_by: str,
    order: str,
    page: int,
    page_size: int
) -> dict:
    """Get worklist items with filtering."""
    items = [i for i in store[WORKLIST_ITEMS].values() if i["user_id"] == user_id]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    if priority:
        items = [i for i in items if i.get("priority") in priority]
    
    # Compute is_overdue
    today = date.today()
    for item in items:
        due = item.get("due_date")
        if due and item.get("status") != "completed":
            if isinstance(due, str):
                due = date.fromisoformat(due)
            item["is_overdue"] = due < today
        else:
            item["is_overdue"] = False
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "worklist_items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get a worklist item by ID."""
    item = store[WORKLIST_ITEMS].get(item_id)
    if item:
        today = date.today()
        due = item.get("due_date")
        if due and item.get("status") != "completed":
            if isinstance(due, str):
                due = date.fromisoformat(due)
            item["is_overdue"] = due < today
        else:
            item["is_overdue"] = False
    return item


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdate) -> Optional[dict]:
    """Update a worklist item."""
    item = store[WORKLIST_ITEMS].get(item_id)
    if not item:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        item[field] = value
    item["updated_at"] = datetime.utcnow()
    
    return get_worklist_item(store, item_id)


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    """Delete a worklist item."""
    if item_id not in store[WORKLIST_ITEMS]:
        return False
    del store[WORKLIST_ITEMS][item_id]
    return True


def update_worklist_item_status(store: dict[str, Any], item_id: str, status: str) -> Optional[dict]:
    """Update the status of a worklist item."""
    item = store[WORKLIST_ITEMS].get(item_id)
    if not item:
        return None
    
    item["status"] = status
    item["updated_at"] = datetime.utcnow()
    
    return get_worklist_item(store, item_id)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    """Get dashboard statistics for a user."""
    user_agents = [a for a in store[AGENTS].values() if a.get("created_by") == user_id]
    
    return {
        "total_agents": len(user_agents),
        "published_agents": sum(1 for a in user_agents if a.get("status") == "published"),
        "draft_agents": sum(1 for a in user_agents if a.get("status") == "draft"),
        "total_projects": sum(1 for p in store[PROJECTS].values() if p.get("created_by") == user_id),
        "total_chats": sum(1 for c in store[CHAT_SESSIONS].values() if c.get("user_id") == user_id),
        "pending_worklist_items": sum(
            1 for w in store[WORKLIST_ITEMS].values() 
            if w.get("user_id") == user_id and w.get("status") == "pending"
        ),
        "favorites_count": sum(1 for f in store[FAVORITES].values() if f.get("user_id") == user_id)
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int) -> List[dict]:
    """Get recent activity for a user."""
    activities = [a for a in store[ACTIVITY_LOGS].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    return activities[:limit]


# Connector functions
def get_connectors(store: dict[str, Any], connector_type: Optional[str], page: int, page_size: int) -> dict:
    """Get available connectors."""
    items = list(store[CONNECTORS].values())
    
    if connector_type:
        items = [c for c in items if c.get("type") == connector_type]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "connectors": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_connector(store: dict[str, Any], connector_id: str) -> Optional[dict]:
    """Get a connector by ID."""
    return store[CONNECTORS].get(connector_id)


# File upload function
def upload_file(store: dict[str, Any], user_id: str, file: Any, project_id: Optional[str]) -> dict:
    """Upload a general file."""
    filename = file.filename if hasattr(file, 'filename') else "unknown.txt"
    ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else "unknown"
    file_size = file.size if hasattr(file, 'size') else 1024
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "project_id": project_id,
        "filename": filename,
        "file_type": ext,
        "file_size": file_size,
        "file_path": f"/uploads/files/{user_id}/{record_id}.{ext}",
        "upload_date": now
    }
    store[UPLOADED_FILES][record_id] = record
    
    _create_activity_log(
        store, user_id, "file_uploaded", "file",
        record_id, filename, f"Uploaded file: {filename}"
    )
    
    return record


# Search function
def global_search(
    store: dict[str, Any],
    user_id: str,
    query: str,
    search_type: Optional[str],
    limit: int
) -> dict:
    """Perform a global search across entities."""
    results = []
    query_lower = query.lower()
    
    if not search_type or search_type == "agents":
        agents = [a for a in store[AGENTS].values() if a.get("created_by") == user_id]
        for agent in agents:
            if (query_lower in str(agent.get("name", "")).lower() or
                query_lower in str(agent.get("description", "")).lower()):
                results.append({
                    "type": "agent",
                    "id": agent["id"],
                    "name": agent.get("name", ""),
                    "description": agent.get("description")
                })
    
    if not search_type or search_type == "projects":
        projects = [p for p in store[PROJECTS].values() if p.get("created_by") == user_id]
        for project in projects:
            if (query_lower in str(project.get("name", "")).lower() or
                query_lower in str(project.get("description", "")).lower()):
                results.append({
                    "type": "project",
                    "id": project["id"],
                    "name": project.get("name", ""),
                    "description": project.get("description")
                })
    
    if not search_type or search_type == "chats":
        sessions = [s for s in store[CHAT_SESSIONS].values() if s.get("user_id") == user_id]
        for session in sessions:
            if query_lower in str(session.get("title", "")).lower():
                results.append({
                    "type": "chat",
                    "id": session["id"],
                    "name": session.get("title", ""),
                    "description": None
                })
    
    return {
        "results": results[:limit],
        "total": len(results)
    }


# Icon options function
def get_icon_options() -> dict:
    """Get available icon options."""
    icons = [
        {"id": "robot", "name": "Robot", "icon": "🤖"},
        {"id": "brain", "name": "Brain", "icon": "🧠"},
        {"id": "star", "name": "Star", "icon": "⭐"},
        {"id": "lightning", "name": "Lightning", "icon": "⚡"},
        {"id": "chart", "name": "Chart", "icon": "📊"},
        {"id": "document", "name": "Document", "icon": "📄"},
        {"id": "search", "name": "Search", "icon": "🔍"},
        {"id": "chat", "name": "Chat", "icon": "💬"},
        {"id": "code", "name": "Code", "icon": "💻"},
        {"id": "gear", "name": "Gear", "icon": "⚙️"},
    ]
    return {"icons": icons}


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store.get(USERS):
        return
    
    now = datetime.utcnow()
    
    # Create default user
    default_user = {
        "id": DEFAULT_USER_ID,
        "name": "Alex Developer",
        "email": "alex@example.com",
        "role": "developer",
        "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=alex",
        "created_at": now,
        "updated_at": now
    }
    store[USERS][DEFAULT_USER_ID] = default_user
    
    # Create intelligence models
    models_data = [
        {
            "id": "model-001",
            "name": "GPT-4 Turbo",
            "description": "Most capable model for complex tasks requiring advanced reasoning",
            "capability_level": "premium",
            "optimization_type": "quality",
            "is_recommended": True
        },
        {
            "id": "model-002",
            "name": "GPT-3.5 Turbo",
            "description": "Fast and efficient model for everyday tasks",
            "capability_level": "standard",
            "optimization_type": "speed",
            "is_recommended": False
        },
        {
            "id": "model-003",
            "name": "Claude 3 Sonnet",
            "description": "Balanced model with strong analytical capabilities",
            "capability_level": "advanced",
            "optimization_type": "balanced",
            "is_recommended": False
        },
        {
            "id": "model-004",
            "name": "Claude 3 Opus",
            "description": "Premium model for creative and nuanced tasks",
            "capability_level": "premium",
            "optimization_type": "creative",
            "is_recommended": False
        },
        {
            "id": "model-005",
            "name": "Gemini Pro",
            "description": "Versatile model with multimodal capabilities",
            "capability_level": "advanced",
            "optimization_type": "balanced",
            "is_recommended": False
        }
    ]
    for model in models_data:
        store[INTELLIGENCE_MODELS][model["id"]] = model
    
    # Create instruction templates
    templates_data = [
        {
            "id": "template-001",
            "name": "News Digest Agent",
            "type": "news_digest",
            "description": "Template for creating news summarization agents",
            "template_content": "You are a news digest agent. Your role is to summarize news articles, provide key insights, and highlight important trends."
        },
        {
            "id": "template-002",
            "name": "Data Analyst Agent",
            "type": "data_analyst",
            "description": "Template for creating data analysis agents",
            "template_content": "You are a data analyst agent. Your role is to analyze data, identify patterns, and provide actionable insights."
        },
        {
            "id": "template-003",
            "name": "Customer Support Agent",
            "type": "support_agent",
            "description": "Template for creating customer support agents",
            "template_content": "You are a customer support agent. Your role is to help customers resolve issues, answer questions, and provide excellent service."
        },
        {
            "id": "template-004",
            "name": "Research Assistant",
            "type": "researcher",
            "description": "Template for creating research assistant agents",
            "template_content": "You are a research assistant. Your role is to help with research tasks, find relevant information, and synthesize findings."
        },
        {
            "id": "template-005",
            "name": "Custom Agent",
            "type": "custom",
            "description": "Start from scratch with a blank template",
            "template_content": "You are a helpful AI assistant. Define your specific role and capabilities below."
        }
    ]
    for template in templates_data:
        store[INSTRUCTION_TEMPLATES][template["id"]] = template
    
    # Create projects
    projects_data = [
        {
            "id": "project-001",
            "name": "Customer Experience",
            "description": "Agents focused on improving customer interactions",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
            "agent_count": 0
        },
        {
            "id": "project-002",
            "name": "Internal Tools",
            "description": "Productivity agents for internal team use",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=2),
            "agent_count": 0
        },
        {
            "id": "project-003",
            "name": "Research & Analytics",
            "description": "Data analysis and research assistance agents",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=1),
            "agent_count": 0
        }
    ]
    for project in projects_data:
        store[PROJECTS][project["id"]] = project
    
    # Create agents
    agents_data = [
        {
            "id": "agent-001",
            "name": "Support Hero",
            "description": "Expert customer support agent that resolves issues quickly and empathetically",
            "icon": "robot",
            "instructions": "You are Support Hero, a customer support specialist. Handle inquiries professionally, resolve issues efficiently, and always maintain a friendly tone.",
            "template_type": "support_agent",
            "status": "published",
            "model_id": "model-002",
            "project_id": "project-001",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=25),
            "updated_at": now - timedelta(days=5),
            "published_at": now - timedelta(days=5),
            "model": models_data[1],
            "knowledge_files": [],
            "prompt_examples": []
        },
        {
            "id": "agent-002",
            "name": "Data Insights Pro",
            "description": "Advanced data analysis agent for business intelligence",
            "icon": "chart",
            "instructions": "You are Data Insights Pro, a data analyst. Analyze data sets, identify trends, and provide actionable business recommendations.",
            "template_type": "data_analyst",
            "status": "published",
            "model_id": "model-001",
            "project_id": "project-003",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=3),
            "published_at": now - timedelta(days=3),
            "model": models_data[0],
            "knowledge_files": [],
            "prompt_examples": []
        },
        {
            "id": "agent-003",
            "name": "News Curator",
            "description": "Intelligent news summarization and curation agent",
            "icon": "document",
            "instructions": "You are News Curator, a news summarization specialist. Digest news articles, highlight key points, and provide balanced perspectives.",
            "template_type": "news_digest",
            "status": "draft",
            "model_id": "model-003",
            "project_id": "project-002",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=1),
            "published_at": None,
            "model": models_data[2],
            "knowledge_files": [],
            "prompt_examples": []
        },
        {
            "id": "agent-004",
            "name": "Research Assistant Max",
            "description": "Comprehensive research assistant for academic and business research",
            "icon": "search",
            "instructions": "You are Research Assistant Max, a dedicated researcher. Help with literature reviews, data collection, and synthesis of research findings.",
            "template_type": "researcher",
            "status": "published",
            "model_id": "model-004",
            "project_id": "project-003",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=2),
            "published_at": now - timedelta(days=2),
            "model": models_data[3],
            "knowledge_files": [],
            "prompt_examples": []
        },
        {
            "id": "agent-005",
            "name": "Code Review Bot",
            "description": "AI-powered code review assistant",
            "icon": "code",
            "instructions": "You are Code Review Bot. Review code for bugs, security issues, and best practices. Provide constructive feedback.",
            "template_type": "custom",
            "status": "draft",
            "model_id": "model-001",
            "project_id": "project-002",
            "created_by": DEFAULT_USER_ID,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
            "published_at": None,
            "model": models_data[0],
            "knowledge_files": [],
            "prompt_examples": []
        }
    ]
    for agent in agents_data:
        store[AGENTS][agent["id"]] = agent
    
    # Create prompt examples
    prompt_examples_data = [
        {
            "id": "example-001",
            "agent_id": "agent-001",
            "prompt_text": "I'm having trouble logging into my account. Can you help?",
            "order": 0,
            "created_at": now - timedelta(days=20)
        },
        {
            "id": "example-002",
            "agent_id": "agent-001",
            "prompt_text": "How do I reset my password?",
            "order": 1,
            "created_at": now - timedelta(days=20)
        },
        {
            "id": "example-003",
            "agent_id": "agent-002",
            "prompt_text": "Analyze our Q3 sales data and identify trends",
            "order": 0,
            "created_at": now - timedelta(days=15)
        },
        {
            "id": "example-004",
            "agent_id": "agent-004",
            "prompt_text": "Find recent papers on machine learning in healthcare",
            "order": 0,
            "created_at": now - timedelta(days=10)
        }
    ]
    for example in prompt_examples_data:
        store[PROMPT_EXAMPLES][example["id"]] = example
    
    # Create chat sessions
    sessions_data = [
        {
            "id": "session-001",
            "user_id": DEFAULT_USER_ID,
            "agent_id": "agent-001",
            "title": "Account Login Issue",
            "is_archived": False,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=5),
            "message_count": 0,
            "messages": []
        },
        {
            "id": "session-002",
            "user_id": DEFAULT_USER_ID,
            "agent_id": "agent-002",
            "title": "Q3 Sales Analysis",
            "is_archived": False,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3),
            "message_count": 0,
            "messages": []
        },
        {
            "id": "session-003",
            "user_id": DEFAULT_USER_ID,
            "agent_id": "agent-004",
            "title": "Healthcare ML Research",
            "is_archived": True,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=7),
            "message_count": 0,
            "messages": []
        }
    ]
    for session in sessions_data:
        store[CHAT_SESSIONS][session["id"]] = session
    
    # Create chat messages
    messages_data = [
        {
            "id": "msg-001",
            "session_id": "session-001",
            "role": "user",
            "content": "Hi, I can't log into my account. It says my password is incorrect.",
            "created_at": now - timedelta(days=5, hours=2)
        },
        {
            "id": "msg-002",
            "session_id": "session-001",
            "role": "assistant",
            "content": "I'm sorry to hear you're having trouble logging in. Let me help you resolve this. Have you tried resetting your password?",
            "created_at": now - timedelta(days=5, hours=1, minutes=58)
        },
        {
            "id": "msg-003",
            "session_id": "session-002",
            "role": "user",
            "content": "Can you analyze our Q3 sales data?",
            "created_at": now - timedelta(days=3, hours=4)
        },
        {
            "id": "msg-004",
            "session_id": "session-002",
            "role": "assistant",
            "content": "I'd be happy to analyze your Q3 sales data. Please share the data or specify the metrics you'd like me to focus on.",
            "created_at": now - timedelta(days=3, hours=3, minutes=55)
        }
    ]
    for msg in messages_data:
        store[CHAT_MESSAGES][msg["id"]] = msg
    
    # Create notifications
    notifications_data = [
        {
            "id": "notif-001",
            "user_id": DEFAULT_USER_ID,
            "title": "Agent Published",
            "message": "Your agent 'Support Hero' has been successfully published to the marketplace.",
            "notification_type": "success",
            "is_read": True,
            "created_at": now - timedelta(days=5)
        },
        {
            "id": "notif-002",
            "user_id": DEFAULT_USER_ID,
            "title": "New Feature Available",
            "message": "You can now add knowledge files to your agents for enhanced responses.",
            "notification_type": "info",
            "is_read": False,
            "created_at": now - timedelta(days=2)
        },
        {
            "id": "notif-003",
            "user_id": DEFAULT_USER_ID,
            "title": "Agent Review Pending",
            "message": "Your agent 'News Curator' is ready for review before publishing.",
            "notification_type": "warning",
            "is_read": False,
            "created_at": now - timedelta(days=1)
        }
    ]
    for notif in notifications_data:
        store[NOTIFICATIONS][notif["id"]] = notif
    
    # Create favorites
    favorites_data = [
        {
            "id": "fav-001",
            "user_id": DEFAULT_USER_ID,
            "agent_id": "agent-002",
            "created_at": now - timedelta(days=10),
            "agent": agents_data[1]
        },
        {
            "id": "fav-002",
            "user_id": DEFAULT_USER_ID,
            "agent_id": "agent-004",
            "created_at": now - timedelta(days=8),
            "agent": agents_data[3]
        }
    ]
    for fav in favorites_data:
        store[FAVORITES][fav["id"]] = fav
    
    # Create worklist items
    worklist_data = [
        {
            "id": "work-001",
            "user_id": DEFAULT_USER_ID,
            "title": "Review News Curator instructions",
            "description": "Finalize the instructions for the News Curator agent before publishing",
            "priority": "high",
            "status": "pending",
            "due_date": (date.today() + timedelta(days=3)),
            "agent_id": "agent-003",
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2),
            "is_overdue": False
        },
        {
            "id": "work-002",
            "user_id": DEFAULT_USER_ID,
            "title": "Add knowledge files to Support Hero",
            "description": "Upload FAQ documents and support guidelines",
            "priority": "medium",
            "status": "in_progress",
            "due_date": (date.today() + timedelta(days=7)),
            "agent_id": "agent-001",
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
            "is_overdue": False
        },
        {
            "id": "work-003",
            "user_id": DEFAULT_USER_ID,
            "title": "Test Code Review Bot",
            "description": "Run comprehensive tests on the code review agent",
            "priority": "low",
            "status": "pending",
            "due_date": (date.today() + timedelta(days=14)),
            "agent_id": "agent-005",
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3),
            "is_overdue": False
        },
        {
            "id": "work-004",
            "user_id": DEFAULT_USER_ID,
            "title": "Update project documentation",
            "description": "Document all agents in the Customer Experience project",
            "priority": "medium",
            "status": "completed",
            "due_date": (date.today() - timedelta(days=2)),
            "agent_id": None,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=2),
            "is_overdue": False
        }
    ]
    for work in worklist_data:
        store[WORKLIST_ITEMS][work["id"]] = work
    
    # Create connectors
    connectors_data = [
        {
            "id": "conn-001",
            "name": "PostgreSQL",
            "type": "database",
            "description": "Connect to PostgreSQL databases for data analysis",
            "icon": "database",
            "is_available": True
        },
        {
            "id": "conn-002",
            "name": "REST API",
            "type": "api",
            "description": "Connect to external REST APIs",
            "icon": "api",
            "is_available": True
        },
        {
            "id": "conn-003",
            "name": "Amazon S3",
            "type": "file_storage",
            "description": "Access files from Amazon S3 buckets",
            "icon": "cloud",
            "is_available": True
        },
        {
            "id": "conn-004",
            "name": "Salesforce",
            "type": "saas",
            "description": "Integrate with Salesforce CRM",
            "icon": "salesforce",
            "is_available": True
        },
        {
            "id": "conn-005",
            "name": "MongoDB",
            "type": "database",
            "description": "Connect to MongoDB databases",
            "icon": "database",
            "is_available": False
        }
    ]
    for conn in connectors_data:
        store[CONNECTORS][conn["id"]] = conn
    
    # Create activity logs
    activity_logs_data = [
        {
            "id": "log-001",
            "user_id": DEFAULT_USER_ID,
            "activity_type": "agent_created",
            "entity_type": "agent",
            "entity_id": "agent-001",
            "entity_name": "Support Hero",
            "description": "Created agent: Support Hero",
            "created_at": now - timedelta(days=25)
        },
        {
            "id": "log-002",
            "user_id": DEFAULT_USER_ID,
            "activity_type": "agent_published",
            "entity_type": "agent",
            "entity_id": "agent-001",
            "entity_name": "Support Hero",
            "description": "Published agent: Support Hero",
            "created_at": now - timedelta(days=5)
        },
        {
            "id": "log-003",
            "user_id": DEFAULT_USER_ID,
            "activity_type": "project_created",
            "entity_type": "project",
            "entity_id": "project-001",
            "entity_name": "Customer Experience",
            "description": "Created project: Customer Experience",
            "created_at": now - timedelta(days=30)
        },
        {
            "id": "log-004",
            "user_id": DEFAULT_USER_ID,
            "activity_type": "chat_started",
            "entity_type": "chat_session",
            "entity_id": "session-001",
            "entity_name": "Account Login Issue",
            "description": "Started chat: Account Login Issue",
            "created_at": now - timedelta(days=5)
        },
        {
            "id": "log-005",
            "user_id": DEFAULT_USER_ID,
            "activity_type": "agent_created",
            "entity_type": "agent",
            "entity_id": "agent-005",
            "entity_name": "Code Review Bot",
            "description": "Created agent: Code Review Bot",
            "created_at": now - timedelta(days=5)
        }
    ]
    for log in activity_logs_data:
        store[ACTIVITY_LOGS][log["id"]] = log