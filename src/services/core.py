"""Core business logic using in-memory store."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    AgentCreateRequest,
    AgentUpdateRequest,
    KnowledgeFileCreateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    WorklistItemCreateRequest,
    WorklistItemUpdateRequest,
)
from src.database import get_store


# Agent Functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    """Create a new agent."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "current_step": 1,
        "rating": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("price") is None:
        record["price"] = 0.0
    store["agents"][record_id] = record
    return record


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get agent by ID."""
    return store["agents"].get(agent_id)


def get_agents(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    model_type: str = None,
    template_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List agents with filtering and pagination."""
    items = list(store["agents"].values())

    # Search on name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by model_type
    if model_type:
        items = [i for i in items if i.get("model_type") == model_type]

    # Filter by template_type
    if template_type:
        items = [i for i in items if i.get("template_type") == template_type]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    """Update an agent."""
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    """Delete an agent and cascade to related entities."""
    if agent_id not in store["agents"]:
        return False
    
    # Cascade delete knowledge files
    files_to_delete = [
        fid for fid, f in store["knowledge_files"].items()
        if f.get("agent_id") == agent_id
    ]
    for fid in files_to_delete:
        del store["knowledge_files"][fid]
    
    # Cascade delete favorites
    favs_to_delete = [
        fid for fid, f in store["favorites"].items()
        if f.get("agent_id") == agent_id
    ]
    for fid in favs_to_delete:
        del store["favorites"][fid]
    
    # Cascade delete worklist items
    items_to_delete = [
        iid for iid, i in store["worklist_items"].items()
        if i.get("agent_id") == agent_id
    ]
    for iid in items_to_delete:
        del store["worklist_items"][iid]
    
    del store["agents"][agent_id]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> dict:
    """Publish agent to marketplace."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return {"error": "Agent not found"}
    
    # Validate requirements for publishing
    if agent.get("current_step", 1) < 6:
        return {"error": "Agent must complete all steps (current_step=6) before publishing"}
    
    if not agent.get("name"):
        return {"error": "Agent must have a name to be published"}
    
    if not agent.get("instructions"):
        return {"error": "Agent must have instructions to be published"}
    
    if not agent.get("model_type"):
        return {"error": "Agent must have a model_type to be published"}
    
    agent["status"] = "published"
    agent["updated_at"] = datetime.utcnow()
    return agent


def test_agent(store: dict[str, Any], agent_id: str, message: str) -> dict:
    """Test an agent with a message."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return {"error": "Agent not found"}
    
    if not agent.get("instructions"):
        return {"error": "Agent must have instructions set for testing"}
    
    if not agent.get("model_type"):
        return {"error": "Agent must have model_type set for testing"}
    
    # Simulate AI response (in real implementation, would call external API)
    model_used = agent.get("model_type", "gpt-5.4")
    simulated_response = f"This is a simulated response from {model_used} agent '{agent.get('name')}' to your message: '{message[:50]}...'"
    tokens_used = len(message.split()) + len(simulated_response.split())
    
    return {
        "response": simulated_response,
        "model_used": model_used,
        "tokens_used": tokens_used,
    }


# Knowledge File Functions
def upload_knowledge_file(store: dict[str, Any], data: KnowledgeFileCreateRequest) -> dict:
    """Upload a knowledge file."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "processing_status": "pending",
        "created_at": now,
    }
    store["knowledge_files"][record_id] = record
    return record


def list_knowledge_files(
    store: dict[str, Any],
    agent_id: str,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List knowledge files for an agent."""
    items = [
        f for f in store["knowledge_files"].values()
        if f.get("agent_id") == agent_id
    ]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_knowledge_file(store: dict[str, Any], file_id: str) -> bool:
    """Delete a knowledge file."""
    if file_id not in store["knowledge_files"]:
        return False
    del store["knowledge_files"][file_id]
    return True


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    """Create a new project."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    # Add computed agent_count
    record["agent_count"] = _get_project_agent_count(store, record_id)
    return record


def _get_project_agent_count(store: dict[str, Any], project_id: str) -> int:
    """Get the number of agents in a project."""
    return sum(
        1 for a in store["agents"].values()
        if a.get("project_id") == project_id
    )


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get project by ID with computed agent_count."""
    project = store["projects"].get(project_id)
    if project:
        project["agent_count"] = _get_project_agent_count(store, project_id)
    return project


def get_projects(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List projects with filtering and pagination."""
    items = list(store["projects"].values())

    # Search on name
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed agent_count to each project
    for item in paginated:
        item["agent_count"] = _get_project_agent_count(store, item["id"])

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    """Update a project."""
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["agent_count"] = _get_project_agent_count(store, project_id)
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and set associated agents' project_id to null."""
    if project_id not in store["projects"]:
        return False
    
    # Set project_id to None for all associated agents
    for agent in store["agents"].values():
        if agent.get("project_id") == project_id:
            agent["project_id"] = None
    
    del store["projects"][project_id]
    return True


# Favorite Functions
def add_favorite(store: dict[str, Any], agent_id: str) -> dict:
    """Add an agent to favorites."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return {"error": "Agent not found"}
    
    if agent.get("status") != "published":
        return {"error": "Only published agents can be favorited"}
    
    # Check if already favorited
    for fav in store["favorites"].values():
        if fav.get("agent_id") == agent_id:
            return {"error": "Agent is already favorited"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "agent": agent,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def list_favorites(
    store: dict[str, Any],
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List favorites with nested agent details."""
    items = list(store["favorites"].values())
    
    # Enrich with agent details
    for item in items:
        agent = store["agents"].get(item.get("agent_id"))
        item["agent"] = agent
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Remove a favorite."""
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Worklist Item Functions
def create_worklist_item(store: dict[str, Any], data: WorklistItemCreateRequest) -> dict:
    """Create a new worklist item."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    if record.get("priority") is None:
        record["priority"] = "medium"
    
    # Add computed fields
    agent = store["agents"].get(data.agent_id)
    record["agent_name"] = agent.get("name") if agent else None
    record["is_overdue"] = _is_overdue(record)
    
    store["worklist_items"][record_id] = record
    return record


def _is_overdue(item: dict) -> bool:
    """Check if a worklist item is overdue."""
    due_date = item.get("due_date")
    status = item.get("status")
    
    if not due_date or status in ("completed", "failed"):
        return False
    
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
    
    return due_date < datetime.utcnow()


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get worklist item by ID with computed fields."""
    item = store["worklist_items"].get(item_id)
    if item:
        agent = store["agents"].get(item.get("agent_id"))
        item["agent_name"] = agent.get("name") if agent else None
        item["is_overdue"] = _is_overdue(item)
    return item


def get_worklist_items(
    store: dict[str, Any],
    status: str = None,
    priority: str = None,
    agent_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List worklist items with filtering and pagination."""
    items = list(store["worklist_items"].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by agent_id
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]

    # Add computed fields
    for item in items:
        agent = store["agents"].get(item.get("agent_id"))
        item["agent_name"] = agent.get("name") if agent else None
        item["is_overdue"] = _is_overdue(item)

    # Sort - handle special case for priority
    reverse = order == "desc"
    if sort_by == "priority":
        priority_order = {"high": 3, "medium": 2, "low": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    """Update a worklist item."""
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update computed fields
    agent = store["agents"].get(record.get("agent_id"))
    record["agent_name"] = agent.get("name") if agent else None
    record["is_overdue"] = _is_overdue(record)
    
    return record


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    """Delete a worklist item."""
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


# Marketplace Functions
def list_marketplace_agents(
    store: dict[str, Any],
    search: str = None,
    model_type: str = None,
    template_type: str = None,
    min_price: float = None,
    max_price: float = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List published agents in marketplace."""
    # Only published agents
    items = [a for a in store["agents"].values() if a.get("status") == "published"]

    # Search on name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by model_type
    if model_type:
        items = [i for i in items if i.get("model_type") == model_type]

    # Filter by template_type
    if template_type:
        items = [i for i in items if i.get("template_type") == template_type]

    # Filter by price range
    if min_price is not None:
        items = [i for i in items if (i.get("price") or 0) >= min_price]
    
    if max_price is not None:
        items = [i for i in items if (i.get("price") or 0) <= max_price]

    # Get favorited agent IDs for is_favorited flag
    favorited_agent_ids = {f.get("agent_id") for f in store["favorites"].values()}

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Transform to marketplace response format
    marketplace_items = []
    for item in paginated:
        marketplace_items.append({
            "id": item["id"],
            "name": item.get("name"),
            "description": item.get("description"),
            "icon_url": item.get("icon_url"),
            "template_type": item.get("template_type"),
            "model_type": item.get("model_type"),
            "price": item.get("price"),
            "rating": item.get("rating"),
            "is_favorited": item["id"] in favorited_agent_ids,
            "created_at": item.get("created_at"),
        })

    return {
        "items": marketplace_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_marketplace_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get marketplace agent details."""
    agent = store["agents"].get(agent_id)
    if not agent or agent.get("status") != "published":
        return None
    
    favorited_agent_ids = {f.get("agent_id") for f in store["favorites"].values()}
    
    return {
        "id": agent["id"],
        "name": agent.get("name"),
        "description": agent.get("description"),
        "icon_url": agent.get("icon_url"),
        "template_type": agent.get("template_type"),
        "model_type": agent.get("model_type"),
        "price": agent.get("price"),
        "rating": agent.get("rating"),
        "is_favorited": agent["id"] in favorited_agent_ids,
        "created_at": agent.get("created_at"),
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    agents = list(store["agents"].values())
    worklist_items = list(store["worklist_items"].values())
    
    total_agents = len(agents)
    published_agents = sum(1 for a in agents if a.get("status") == "published")
    draft_agents = sum(1 for a in agents if a.get("status") == "draft")
    total_projects = len(store["projects"])
    pending_tasks = sum(1 for i in worklist_items if i.get("status") == "pending")
    completed_tasks = sum(1 for i in worklist_items if i.get("status") == "completed")
    total_favorites = len(store["favorites"])
    
    return {
        "total_agents": total_agents,
        "published_agents": published_agents,
        "draft_agents": draft_agents,
        "total_projects": total_projects,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "total_favorites": total_favorites,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["agents"]:
        return  # Already seeded
    
    from datetime import timedelta
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Customer Support Automation",
        "description": "AI agents for automating customer support workflows",
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Data Analytics Suite",
        "description": "Collection of data analysis and reporting agents",
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create agents
    agent1_id = str(uuid.uuid4())
    agent2_id = str(uuid.uuid4())
    agent3_id = str(uuid.uuid4())
    agent4_id = str(uuid.uuid4())
    agent5_id = str(uuid.uuid4())
    
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Support Ticket Classifier",
        "description": "Automatically classifies and routes support tickets to the appropriate team",
        "icon_url": "https://example.com/icons/classifier.png",
        "instructions": "You are a support ticket classifier. Analyze incoming tickets and categorize them based on urgency and department.",
        "template_type": "support_agent",
        "model_type": "gpt-5.4",
        "status": "published",
        "current_step": 6,
        "price": 29.99,
        "rating": 4.5,
        "project_id": project1_id,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=3),
    }
    
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Daily News Summarizer",
        "description": "Curates and summarizes daily news from multiple sources",
        "icon_url": "https://example.com/icons/news.png",
        "instructions": "You are a news digest agent. Collect news from various sources and create concise summaries.",
        "template_type": "news_digest",
        "model_type": "gpt-5.3",
        "status": "published",
        "current_step": 6,
        "price": 19.99,
        "rating": 4.2,
        "project_id": None,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "Sales Data Analyst",
        "description": "Analyzes sales data and generates insights and forecasts",
        "icon_url": "https://example.com/icons/analyst.png",
        "instructions": "You are a data analyst specializing in sales metrics. Analyze data and provide actionable insights.",
        "template_type": "data_analyst",
        "model_type": "claude-sonnet",
        "status": "published",
        "current_step": 6,
        "price": 49.99,
        "rating": 4.8,
        "project_id": project2_id,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    
    store["agents"][agent4_id] = {
        "id": agent4_id,
        "name": "Research Assistant",
        "description": "Helps with academic and market research tasks",
        "icon_url": "https://example.com/icons/research.png",
        "instructions": "You are a research assistant. Help users find, summarize, and analyze research papers and market reports.",
        "template_type": "researcher",
        "model_type": "gpt-40",
        "status": "draft",
        "current_step": 4,
        "price": 39.99,
        "rating": 0.0,
        "project_id": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=12),
    }
    
    store["agents"][agent5_id] = {
        "id": agent5_id,
        "name": "Custom Workflow Bot",
        "description": "A customizable agent for various automation tasks",
        "icon_url": None,
        "instructions": None,
        "template_type": "custom",
        "model_type": None,
        "status": "draft",
        "current_step": 2,
        "price": 0.0,
        "rating": 0.0,
        "project_id": project1_id,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=6),
    }
    
    # Create knowledge files
    kf1_id = str(uuid.uuid4())
    kf2_id = str(uuid.uuid4())
    
    store["knowledge_files"][kf1_id] = {
        "id": kf1_id,
        "agent_id": agent1_id,
        "file_name": "support_guidelines.pdf",
        "file_type": "pdf",
        "file_url": "https://storage.example.com/files/support_guidelines.pdf",
        "file_size": 2048576,
        "processing_status": "completed",
        "created_at": now - timedelta(days=20),
    }
    
    store["knowledge_files"][kf2_id] = {
        "id": kf2_id,
        "agent_id": agent3_id,
        "file_name": "sales_data_2024.csv",
        "file_type": "csv",
        "file_url": "https://storage.example.com/files/sales_data_2024.csv",
        "file_size": 512000,
        "processing_status": "completed",
        "created_at": now - timedelta(days=8),
    }
    
    # Create favorites
    fav1_id = str(uuid.uuid4())
    fav2_id = str(uuid.uuid4())
    
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "agent_id": agent1_id,
        "created_at": now - timedelta(days=10),
    }
    
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "agent_id": agent3_id,
        "created_at": now - timedelta(days=5),
    }
    
    # Create worklist items
    wl1_id = str(uuid.uuid4())
    wl2_id = str(uuid.uuid4())
    wl3_id = str(uuid.uuid4())
    wl4_id = str(uuid.uuid4())
    
    store["worklist_items"][wl1_id] = {
        "id": wl1_id,
        "title": "Review classifier accuracy",
        "description": "Analyze the accuracy of ticket classification over the past month",
        "agent_id": agent1_id,
        "status": "pending",
        "priority": "high",
        "due_date": now + timedelta(days=3),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    
    store["worklist_items"][wl2_id] = {
        "id": wl2_id,
        "title": "Update news sources",
        "description": "Add new RSS feeds for technology news",
        "agent_id": agent2_id,
        "status": "in_progress",
        "priority": "medium",
        "due_date": now + timedelta(days=7),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=4),
    }
    
    store["worklist_items"][wl3_id] = {
        "id": wl3_id,
        "title": "Generate Q4 sales report",
        "description": "Create comprehensive sales analysis for Q4 2024",
        "agent_id": agent3_id,
        "status": "completed",
        "priority": "high",
        "due_date": now - timedelta(days=2),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    
    store["worklist_items"][wl4_id] = {
        "id": wl4_id,
        "title": "Configure research parameters",
        "description": "Set up research agent with academic database credentials",
        "agent_id": agent4_id,
        "status": "pending",
        "priority": "low",
        "due_date": now - timedelta(days=1),  # Overdue
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=3),
    }