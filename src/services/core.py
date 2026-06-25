"""Core business logic for the AI Marketplace API."""
import uuid
import hashlib
import random
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    UserCreate, UserUpdate,
    LoginRequest,
    CategoryCreate, CategoryUpdate,
    AgentCreate, AgentUpdate, AgentIdentityUpdate, AgentInstructionsUpdate, AgentIntelligenceUpdate,
    AgentPublishRequest,
    PreviewChatRequest,
    GenerateInstructionsRequest, ImproveInstructionsRequest,
    ReviewCreate,
    OrderCreate,
    ProjectCreate, ProjectUpdate,
    ChatCreate, ChatMessageCreate,
    FavoriteCreate,
    WorklistItemCreate, WorklistItemUpdate,
)
from src.database import get_store

# Current user simulation (in a real app, this would come from auth middleware)
_current_user_id: Optional[str] = None


def _hash_password(password: str) -> str:
    """Simple password hashing."""
    return hashlib.sha256(password.encode()).hexdigest()


def _get_current_user_id() -> str:
    """Get current user ID for operations."""
    global _current_user_id
    store = get_store()
    if _current_user_id and _current_user_id in store["users"]:
        return _current_user_id
    # Return first seller user as default
    for user_id, user in store["users"].items():
        if user["role"] == "seller":
            _current_user_id = user_id
            return user_id
    # Fallback to any user
    if store["users"]:
        return list(store["users"].keys())[0]
    return ""


# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> Optional[dict]:
    """Create a new user."""
    # Check email uniqueness
    for user in store["users"].values():
        if user["email"] == data.email:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "full_name": data.full_name,
        "password_hash": _hash_password(data.password),
        "avatar_url": None,
        "role": data.role,
        "job_title": data.job_title,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def list_users(store: dict[str, Any], search: str = None, role: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    """List users with filters."""
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u["full_name"].lower() or search_lower in u["email"].lower()]
    
    if role:
        items = [u for u in items if u["role"] == role]
    
    items.sort(key=lambda u: u["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    """Update user."""
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    """Soft delete user."""
    record = store["users"].get(user_id)
    if not record:
        return False
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return True


# Auth functions
def login(store: dict[str, Any], data: LoginRequest) -> Optional[dict]:
    """Login user."""
    global _current_user_id
    for user in store["users"].values():
        if user["email"] == data.email and user["password_hash"] == _hash_password(data.password):
            session_id = str(uuid.uuid4())
            now = datetime.utcnow()
            session = {
                "id": session_id,
                "user_id": user["id"],
                "access_token": str(uuid.uuid4()),
                "expires_at": now + timedelta(hours=24),
                "created_at": now,
            }
            store["sessions"][session_id] = session
            _current_user_id = user["id"]
            return {
                "access_token": session["access_token"],
                "token_type": "bearer",
                "expires_at": session["expires_at"],
                "user": user
            }
    return None


def logout(store: dict[str, Any]) -> None:
    """Logout user."""
    global _current_user_id
    _current_user_id = None


def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    """Get current authenticated user."""
    user_id = _get_current_user_id()
    return store["users"].get(user_id)


# Category functions
def list_categories(store: dict[str, Any]) -> list:
    """List all categories."""
    categories = list(store["categories"].values())
    # Update agent counts
    for cat in categories:
        count = sum(1 for listing in store["agent_listings"].values() if listing["category_id"] == cat["id"])
        cat["agent_count"] = count
    return categories


def create_category(store: dict[str, Any], data: CategoryCreate) -> Optional[dict]:
    """Create category."""
    for cat in store["categories"].values():
        if cat["name"] == data.name or cat["slug"] == data.slug:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "slug": data.slug,
        "description": data.description,
        "icon": data.icon,
        "agent_count": 0,
        "created_at": now,
    }
    store["categories"][record_id] = record
    return record


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    """Get category by ID."""
    cat = store["categories"].get(category_id)
    if cat:
        count = sum(1 for listing in store["agent_listings"].values() if listing["category_id"] == cat["id"])
        cat["agent_count"] = count
    return cat


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    """Update category."""
    record = store["categories"].get(category_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    return record


def delete_category(store: dict[str, Any], category_id: str) -> str:
    """Delete category."""
    if category_id not in store["categories"]:
        return "not_found"
    # Check if in use
    for listing in store["agent_listings"].values():
        if listing["category_id"] == category_id:
            return "in_use"
    del store["categories"][category_id]
    return "ok"


# LLM Model functions
def list_llm_models(store: dict[str, Any]) -> list:
    """List all LLM models."""
    return list(store["llm_models"].values())


def get_llm_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    """Get LLM model by ID."""
    return store["llm_models"].get(model_id)


# Agent functions
def _calculate_completion(agent: dict, store: dict[str, Any]) -> int:
    """Calculate agent completion percentage."""
    completion = 0
    # Identity (10%)
    if agent.get("name") and agent.get("description"):
        completion += 10
    # Instructions (10%)
    if agent.get("instructions"):
        completion += 10
    # Intelligence (10%)
    if agent.get("llm_model_id"):
        completion += 10
    # Knowledge (35%) - at least one file
    files = [f for f in store["knowledge_files"].values() if f["agent_id"] == agent["id"]]
    if files:
        completion += 35
    # Preview tested (35%) - has preview chat history
    if agent["id"] in store.get("preview_chats", {}):
        completion += 35
    return min(completion, 100)


def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    """Create a new agent."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    seller_id = _get_current_user_id()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "seller_id": seller_id,
        "status": "draft",
        "instructions": None,
        "instruction_template": None,
        "llm_model_id": None,
        "prompt_examples": [],
        "completion_percentage": 5,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def list_agents(store: dict[str, Any], search: str = None, category_id: str = None,
                status: str = None, seller_id: str = None, min_price: float = None,
                max_price: float = None, min_rating: float = None, sort_by: str = None,
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    """List agents with filters."""
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [a for a in items if search_lower in a["name"].lower() or search_lower in (a.get("description") or "").lower()]
    
    if status:
        items = [a for a in items if a["status"] == status]
    
    if seller_id:
        items = [a for a in items if a["seller_id"] == seller_id]
    
    if category_id:
        listing_agent_ids = {l["agent_id"] for l in store["agent_listings"].values() if l["category_id"] == category_id}
        items = [a for a in items if a["id"] in listing_agent_ids]
    
    if min_price is not None or max_price is not None:
        filtered = []
        for agent in items:
            listing = next((l for l in store["agent_listings"].values() if l["agent_id"] == agent["id"]), None)
            if listing:
                if min_price is not None and listing["price"] < min_price:
                    continue
                if max_price is not None and listing["price"] > max_price:
                    continue
                filtered.append(agent)
            elif min_price is None or min_price == 0:
                filtered.append(agent)
        items = filtered
    
    if min_rating is not None:
        filtered = []
        for agent in items:
            reviews = [r for r in store["reviews"].values() if r["agent_id"] == agent["id"]]
            avg = sum(r["rating"] for r in reviews) / len(reviews) if reviews else 0
            if avg >= min_rating:
                filtered.append(agent)
        items = filtered
    
    # Update completion
    for agent in items:
        agent["completion_percentage"] = _calculate_completion(agent, store)
    
    # Sort
    sort_field = sort_by or "created_at"
    if sort_field == "rating":
        def get_rating(a):
            reviews = [r for r in store["reviews"].values() if r["agent_id"] == a["id"]]
            return sum(r["rating"] for r in reviews) / len(reviews) if reviews else 0
        items.sort(key=get_rating, reverse=(order == "desc"))
    elif sort_field == "price":
        def get_price(a):
            listing = next((l for l in store["agent_listings"].values() if l["agent_id"] == a["id"]), None)
            return listing["price"] if listing else 0
        items.sort(key=get_price, reverse=(order == "desc"))
    elif sort_field == "sales_count":
        def get_sales(a):
            listing = next((l for l in store["agent_listings"].values() if l["agent_id"] == a["id"]), None)
            if not listing:
                return 0
            return sum(1 for o in store["orders"].values() if o["listing_id"] == listing["id"] and o["status"] == "completed")
        items.sort(key=get_sales, reverse=(order == "desc"))
    else:
        items.sort(key=lambda a: a.get(sort_field) or "", reverse=(order == "desc"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get agent by ID."""
    return store["agents"].get(agent_id)


def get_agent_detail(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get agent with all relationships."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    seller = store["users"].get(agent["seller_id"])
    llm_model = store["llm_models"].get(agent.get("llm_model_id")) if agent.get("llm_model_id") else None
    knowledge_files = [f for f in store["knowledge_files"].values() if f["agent_id"] == agent_id]
    listing = next((l for l in store["agent_listings"].values() if l["agent_id"] == agent_id), None)
    reviews = [r for r in store["reviews"].values() if r["agent_id"] == agent_id]
    avg_rating = sum(r["rating"] for r in reviews) / len(reviews) if reviews else None
    
    sales_count = 0
    if listing:
        sales_count = sum(1 for o in store["orders"].values() if o["listing_id"] == listing["id"] and o["status"] == "completed")
    
    return {
        **agent,
        "seller": seller,
        "llm_model": llm_model,
        "knowledge_files": knowledge_files,
        "listing": listing,
        "average_rating": avg_rating,
        "review_count": len(reviews),
        "sales_count": sales_count,
        "completion_percentage": _calculate_completion(agent, store),
    }


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    """Update agent."""
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["completion_percentage"] = _calculate_completion(record, store)
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> str:
    """Delete agent."""
    if agent_id not in store["agents"]:
        return "not_found"
    
    listing = next((l for l in store["agent_listings"].values() if l["agent_id"] == agent_id), None)
    if listing:
        active_orders = [o for o in store["orders"].values() if o["listing_id"] == listing["id"] and o["status"] in ("pending",)]
        if active_orders:
            return "has_orders"
    
    # Cascade delete knowledge files
    files_to_delete = [f_id for f_id, f in store["knowledge_files"].items() if f["agent_id"] == agent_id]
    for f_id in files_to_delete:
        del store["knowledge_files"][f_id]
    
    # Delete listing if exists
    if listing:
        del store["agent_listings"][listing["id"]]
    
    del store["agents"][agent_id]
    return "ok"


def update_agent_identity(store: dict[str, Any], agent_id: str, data: AgentIdentityUpdate) -> Optional[dict]:
    """Update agent identity."""
    record = store["agents"].get(agent_id)
    if not record:
        return None
    record["name"] = data.name
    record["description"] = data.description
    record["icon"] = data.icon
    record["updated_at"] = datetime.utcnow()
    record["completion_percentage"] = _calculate_completion(record, store)
    return record


def update_agent_instructions(store: dict[str, Any], agent_id: str, data: AgentInstructionsUpdate) -> Optional[dict]:
    """Update agent instructions."""
    record = store["agents"].get(agent_id)
    if not record:
        return None
    record["instructions"] = data.instructions
    record["instruction_template"] = data.instruction_template
    record["updated_at"] = datetime.utcnow()
    record["completion_percentage"] = _calculate_completion(record, store)
    return record


def update_agent_intelligence(store: dict[str, Any], agent_id: str, data: AgentIntelligenceUpdate):
    """Update agent intelligence."""
    record = store["agents"].get(agent_id)
    if not record:
        return None
    
    if data.llm_model_id not in store["llm_models"]:
        return "invalid_model"
    
    record["llm_model_id"] = data.llm_model_id
    if data.prompt_examples is not None:
        record["prompt_examples"] = data.prompt_examples
    record["updated_at"] = datetime.utcnow()
    record["completion_percentage"] = _calculate_completion(record, store)
    return record


def clone_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Clone an existing agent."""
    original = store["agents"].get(agent_id)
    if not original:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    seller_id = _get_current_user_id()
    
    record = {
        "id": record_id,
        "name": f"{original['name']} (Copy)",
        "description": original.get("description"),
        "icon": original.get("icon"),
        "seller_id": seller_id,
        "status": "draft",
        "instructions": original.get("instructions"),
        "instruction_template": original.get("instruction_template"),
        "llm_model_id": original.get("llm_model_id"),
        "prompt_examples": original.get("prompt_examples", []).copy(),
        "completion_percentage": 5,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    record["completion_percentage"] = _calculate_completion(record, store)
    return record


# Knowledge File functions
def list_agent_knowledge_files(store: dict[str, Any], agent_id: str) -> Optional[list]:
    """List knowledge files for agent."""
    if agent_id not in store["agents"]:
        return None
    return [f for f in store["knowledge_files"].values() if f["agent_id"] == agent_id]


def upload_knowledge_file(store: dict[str, Any], agent_id: str, file) -> Optional[dict]:
    """Upload knowledge file."""
    if agent_id not in store["agents"]:
        return None
    
    filename = file.filename or "unknown"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    allowed_types = {"pdf", "docx", "csv", "txt"}
    
    if ext not in allowed_types:
        return "invalid_type"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": ext,
        "file_size": 1024,  # Simulated size
        "file_path": f"/uploads/{record_id}/{filename}",
        "status": "ready",
        "created_at": now,
    }
    store["knowledge_files"][record_id] = record
    
    # Update agent completion
    agent = store["agents"].get(agent_id)
    if agent:
        agent["completion_percentage"] = _calculate_completion(agent, store)
        agent["updated_at"] = now
    
    return record


def delete_knowledge_file(store: dict[str, Any], agent_id: str, file_id: str) -> str:
    """Delete knowledge file."""
    if agent_id not in store["agents"]:
        return "agent_not_found"
    
    file_record = store["knowledge_files"].get(file_id)
    if not file_record or file_record["agent_id"] != agent_id:
        return "file_not_found"
    
    del store["knowledge_files"][file_id]
    
    # Update agent completion
    agent = store["agents"].get(agent_id)
    if agent:
        agent["completion_percentage"] = _calculate_completion(agent, store)
        agent["updated_at"] = datetime.utcnow()
    
    return "ok"


# Preview functions
def preview_agent_chat(store: dict[str, Any], agent_id: str, data: PreviewChatRequest):
    """Preview agent chat."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if not agent.get("llm_model_id"):
        return "no_model"
    
    # Simulate AI response
    start_time = datetime.utcnow()
    response_text = f"Hello! I'm {agent['name']}. "
    if agent.get("instructions"):
        response_text += "Based on my instructions, I can help you with various tasks. "
    response_text += f"You asked: '{data.message}'. How can I assist you today?"
    
    end_time = datetime.utcnow()
    response_time_ms = int((end_time - start_time).total_seconds() * 1000) + random.randint(50, 200)
    
    # Store preview chat for completion tracking
    if "preview_chats" not in store:
        store["preview_chats"] = {}
    store["preview_chats"][agent_id] = True
    
    # Update agent completion
    agent["completion_percentage"] = _calculate_completion(agent, store)
    agent["updated_at"] = datetime.utcnow()
    
    return {
        "response": response_text,
        "response_time_ms": response_time_ms
    }


def clear_preview_chat(store: dict[str, Any], agent_id: str) -> bool:
    """Clear preview chat history."""
    if agent_id not in store["agents"]:
        return False
    
    if "preview_chats" in store and agent_id in store["preview_chats"]:
        del store["preview_chats"][agent_id]
    
    return True


# Publishing functions
def publish_agent(store: dict[str, Any], agent_id: str, data: AgentPublishRequest):
    """Publish agent to marketplace."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if agent["status"] == "published":
        return "already_published"
    
    # Update completion before checking
    agent["completion_percentage"] = _calculate_completion(agent, store)
    
    if agent["completion_percentage"] < 80:
        return "incomplete"
    
    listing_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    listing = {
        "id": listing_id,
        "agent_id": agent_id,
        "pricing_type": data.pricing_type,
        "price": data.price or 0,
        "subscription_period": data.subscription_period,
        "category_id": data.category_id,
        "tags": data.tags or [],
        "is_featured": False,
        "published_at": now,
    }
    store["agent_listings"][listing_id] = listing
    
    agent["status"] = "published"
    agent["updated_at"] = now
    
    return listing


# Marketplace functions
def browse_marketplace(store: dict[str, Any], search: str = None, category_id: str = None,
                       min_price: float = None, max_price: float = None, min_rating: float = None,
                       sort_by: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Browse marketplace listings."""
    listings = list(store["agent_listings"].values())
    
    # Filter only published agents
    published_agent_ids = {a["id"] for a in store["agents"].values() if a["status"] == "published"}
    listings = [l for l in listings if l["agent_id"] in published_agent_ids]
    
    if search:
        search_lower = search.lower()
        filtered = []
        for listing in listings:
            agent = store["agents"].get(listing["agent_id"])
            if agent and (search_lower in agent["name"].lower() or search_lower in (agent.get("description") or "").lower()):
                filtered.append(listing)
        listings = filtered
    
    if category_id:
        listings = [l for l in listings if l["category_id"] == category_id]
    
    if min_price is not None:
        listings = [l for l in listings if l["price"] >= min_price]
    
    if max_price is not None:
        listings = [l for l in listings if l["price"] <= max_price]
    
    if min_rating is not None:
        filtered = []
        for listing in listings:
            reviews = [r for r in store["reviews"].values() if r["agent_id"] == listing["agent_id"]]
            avg = sum(r["rating"] for r in reviews) / len(reviews) if reviews else 0
            if avg >= min_rating:
                filtered.append(listing)
        listings = filtered
    
    # Sort
    if sort_by == "price_low":
        listings.sort(key=lambda l: l["price"])
    elif sort_by == "price_high":
        listings.sort(key=lambda l: l["price"], reverse=True)
    elif sort_by == "rating":
        def get_rating(l):
            reviews = [r for r in store["reviews"].values() if r["agent_id"] == l["agent_id"]]
            return sum(r["rating"] for r in reviews) / len(reviews) if reviews else 0
        listings.sort(key=get_rating, reverse=True)
    elif sort_by == "newest":
        listings.sort(key=lambda l: l["published_at"], reverse=True)
    elif sort_by == "popular":
        def get_sales(l):
            return sum(1 for o in store["orders"].values() if o["listing_id"] == l["id"] and o["status"] == "completed")
        listings.sort(key=get_sales, reverse=True)
    else:
        listings.sort(key=lambda l: l["published_at"], reverse=True)
    
    total = len(listings)
    start = (page - 1) * page_size
    paginated = listings[start:start + page_size]
    
    # Build detail response
    items = []
    for listing in paginated:
        agent_detail = get_agent_detail(store, listing["agent_id"])
        category = store["categories"].get(listing["category_id"]) if listing["category_id"] else None
        items.append({
            **listing,
            "agent": agent_detail,
            "category": category,
        })
    
    return {
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_marketplace_listing(store: dict[str, Any], listing_id: str) -> Optional[dict]:
    """Get marketplace listing details."""
    listing = store["agent_listings"].get(listing_id)
    if not listing:
        return None
    
    agent_detail = get_agent_detail(store, listing["agent_id"])
    category = store["categories"].get(listing["category_id"]) if listing["category_id"] else None
    
    return {
        **listing,
        "agent": agent_detail,
        "category": category,
    }


# Instruction Template functions
def list_instruction_templates(store: dict[str, Any]) -> list:
    """List instruction templates."""
    return [
        {
            "id": "news_digest",
            "name": "News Digest",
            "description": "Create a news aggregation and summarization agent",
            "template_text": "You are a news digest assistant. Your role is to gather, summarize, and present news from various sources. Focus on clarity, accuracy, and relevance."
        },
        {
            "id": "data_analyst",
            "name": "Data Analyst",
            "description": "Create a data analysis and visualization agent",
            "template_text": "You are a data analyst assistant. Your role is to help users understand their data through analysis, insights, and visualizations. Be precise and data-driven."
        },
        {
            "id": "support_agent",
            "name": "Support Agent",
            "description": "Create a customer support agent",
            "template_text": "You are a customer support assistant. Your role is to help users resolve issues, answer questions, and provide helpful guidance. Be patient, empathetic, and solution-oriented."
        },
        {
            "id": "researcher",
            "name": "Researcher",
            "description": "Create a research and information gathering agent",
            "template_text": "You are a research assistant. Your role is to help users find, synthesize, and understand information on various topics. Prioritize accuracy and cite sources when possible."
        },
        {
            "id": "custom",
            "name": "Custom",
            "description": "Create a fully custom agent with your own instructions",
            "template_text": ""
        }
    ]


def generate_instructions(store: dict[str, Any], data: GenerateInstructionsRequest) -> dict:
    """Generate instructions with AI."""
    template_instructions = ""
    if data.template:
        templates = list_instruction_templates(store)
        template = next((t for t in templates if t["id"] == data.template), None)
        if template:
            template_instructions = template["template_text"]
    
    instructions = f"""You are {data.agent_name}.

{template_instructions}

Description: {data.agent_description}

Your primary responsibilities include:
1. Understanding user requests and providing helpful responses
2. Maintaining context throughout conversations
3. Being accurate, helpful, and professional
4. Asking clarifying questions when needed

Always respond in a clear and organized manner."""
    
    return {"instructions": instructions}


def improve_instructions(store: dict[str, Any], data: ImproveInstructionsRequest) -> dict:
    """Improve existing instructions."""
    focus = data.improvement_focus or "clarity and effectiveness"
    
    improved = f"""{data.current_instructions}

Enhanced Guidelines:
- Focus on {focus}
- Maintain clear and structured responses
- Provide examples when helpful
- Be proactive in offering assistance
- Handle edge cases gracefully"""
    
    return {"instructions": improved}


# Review functions
def list_agent_reviews(store: dict[str, Any], agent_id: str, page: int = 1, page_size: int = 10) -> Optional[dict]:
    """List reviews for an agent."""
    if agent_id not in store["agents"]:
        return None
    
    reviews = [r for r in store["reviews"].values() if r["agent_id"] == agent_id]
    reviews.sort(key=lambda r: r["created_at"], reverse=True)
    
    # Add user info
    for review in reviews:
        review["user"] = store["users"].get(review["user_id"])
    
    total = len(reviews)
    start = (page - 1) * page_size
    paginated = reviews[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_review(store: dict[str, Any], agent_id: str, data: ReviewCreate):
    """Create a review."""
    if agent_id not in store["agents"]:
        return None
    
    user_id = _get_current_user_id()
    
    # Check if user purchased the agent
    purchased = any(
        p for p in store["purchased_agents"].values()
        if p["agent_id"] == agent_id and p["user_id"] == user_id
    )
    if not purchased:
        return "not_purchased"
    
    # Check for duplicate review
    existing = any(
        r for r in store["reviews"].values()
        if r["agent_id"] == agent_id and r["user_id"] == user_id
    )
    if existing:
        return "already_reviewed"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "user_id": user_id,
        "rating": data.rating,
        "comment": data.comment,
        "created_at": now,
    }
    store["reviews"][record_id] = record
    record["user"] = store["users"].get(user_id)
    
    return record


# Order functions
def _next_order_number(store: dict[str, Any]) -> str:
    """Generate next order number."""
    count = len(store["orders"])
    return f"ORD-{count + 1:06d}"


def list_orders(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List orders."""
    user_id = _get_current_user_id()
    orders = [o for o in store["orders"].values() if o["buyer_id"] == user_id]
    
    if status:
        orders = [o for o in orders if o["status"] == status]
    
    orders.sort(key=lambda o: o["created_at"], reverse=True)
    
    total = len(orders)
    start = (page - 1) * page_size
    paginated = orders[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_order(store: dict[str, Any], data: OrderCreate):
    """Create an order."""
    listing = store["agent_listings"].get(data.listing_id)
    if not listing:
        return None
    
    user_id = _get_current_user_id()
    agent = store["agents"].get(listing["agent_id"])
    
    # Check if already purchased
    existing = any(
        p for p in store["purchased_agents"].values()
        if p["agent_id"] == listing["agent_id"] and p["user_id"] == user_id and p["is_active"]
    )
    if existing:
        return "already_purchased"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    order = {
        "id": record_id,
        "order_number": _next_order_number(store),
        "buyer_id": user_id,
        "listing_id": listing["id"],
        "agent_name": agent["name"] if agent else "Unknown Agent",
        "status": "completed",  # Auto-complete for demo
        "amount": listing["price"],
        "payment_method": data.payment_method,
        "created_at": now,
        "completed_at": now,
    }
    store["orders"][record_id] = order
    
    # Create purchased agent record
    pa_id = str(uuid.uuid4())
    access_type = "subscription" if listing["pricing_type"] == "subscription" else "permanent"
    expires_at = None
    if access_type == "subscription":
        if listing["subscription_period"] == "yearly":
            expires_at = now + timedelta(days=365)
        else:
            expires_at = now + timedelta(days=30)
    
    purchased = {
        "id": pa_id,
        "user_id": user_id,
        "agent_id": listing["agent_id"],
        "order_id": record_id,
        "access_type": access_type,
        "expires_at": expires_at,
        "is_active": True,
        "purchased_at": now,
    }
    store["purchased_agents"][pa_id] = purchased
    
    # Create earning record
    earning_id = str(uuid.uuid4())
    fee = listing["price"] * 0.1  # 10% fee
    earning = {
        "id": earning_id,
        "order_id": record_id,
        "agent_name": agent["name"] if agent else "Unknown",
        "amount": listing["price"],
        "fee": fee,
        "net_amount": listing["price"] - fee,
        "status": "pending",
        "earned_at": now,
        "seller_id": agent["seller_id"] if agent else None,
    }
    store["earnings"][earning_id] = earning
    
    # Create notifications
    _create_notification(store, user_id, "purchase", "Purchase Complete",
                        f"You have purchased {agent['name'] if agent else 'an agent'}", f"/library/{pa_id}")
    
    if agent:
        _create_notification(store, agent["seller_id"], "sale", "New Sale!",
                            f"Your agent {agent['name']} was purchased", f"/seller/earnings")
    
    return order


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get order by ID."""
    return store["orders"].get(order_id)


def cancel_order(store: dict[str, Any], order_id: str):
    """Cancel an order."""
    order = store["orders"].get(order_id)
    if not order:
        return None
    
    if order["status"] != "pending":
        return "not_pending"
    
    order["status"] = "cancelled"
    return order


# Purchased Agent functions
def list_purchased_agents(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List purchased agents."""
    user_id = _get_current_user_id()
    items = [p for p in store["purchased_agents"].values() if p["user_id"] == user_id]
    
    if search:
        search_lower = search.lower()
        filtered = []
        for pa in items:
            agent = store["agents"].get(pa["agent_id"])
            if agent and search_lower in agent["name"].lower():
                filtered.append(pa)
        items = filtered
    
    items.sort(key=lambda p: p["purchased_at"], reverse=True)
    
    # Add agent details
    for pa in items:
        pa["agent"] = get_agent_detail(store, pa["agent_id"])
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_purchased_agent(store: dict[str, Any], access_id: str) -> Optional[dict]:
    """Get purchased agent access details."""
    pa = store["purchased_agents"].get(access_id)
    if not pa:
        return None
    pa["agent"] = get_agent_detail(store, pa["agent_id"])
    return pa


# Seller Dashboard functions
def get_seller_dashboard(store: dict[str, Any], date_from: str = None, date_to: str = None) -> dict:
    """Get seller dashboard analytics."""
    seller_id = _get_current_user_id()
    
    seller_agents = [a for a in store["agents"].values() if a["seller_id"] == seller_id]
    published_agents = [a for a in seller_agents if a["status"] == "published"]
    
    # Get listings for seller's agents
    agent_ids = {a["id"] for a in seller_agents}
    listing_ids = {l["id"] for l in store["agent_listings"].values() if l["agent_id"] in agent_ids}
    
    # Get orders for those listings
    orders = [o for o in store["orders"].values() if o["listing_id"] in listing_ids]
    completed_orders = [o for o in orders if o["status"] == "completed"]
    
    total_revenue = sum(o["amount"] for o in completed_orders)
    
    # Get ratings
    reviews = [r for r in store["reviews"].values() if r["agent_id"] in agent_ids]
    avg_rating = sum(r["rating"] for r in reviews) / len(reviews) if reviews else None
    
    # Recent sales (last 5)
    recent_sales = sorted(completed_orders, key=lambda o: o["created_at"], reverse=True)[:5]
    
    # Top agents by sales
    agent_sales = {}
    for order in completed_orders:
        listing = store["agent_listings"].get(order["listing_id"])
        if listing:
            agent_id = listing["agent_id"]
            agent_sales[agent_id] = agent_sales.get(agent_id, 0) + 1
    
    top_agent_ids = sorted(agent_sales.keys(), key=lambda a: agent_sales[a], reverse=True)[:5]
    top_agents = [store["agents"][a] for a in top_agent_ids if a in store["agents"]]
    
    # Revenue by period (simplified - by month)
    revenue_by_period = []
    months = {}
    for order in completed_orders:
        month_key = order["created_at"].strftime("%Y-%m")
        months[month_key] = months.get(month_key, 0) + order["amount"]
    
    for period, amount in sorted(months.items()):
        revenue_by_period.append({"period": period, "amount": amount})
    
    return {
        "total_agents": len(seller_agents),
        "published_agents": len(published_agents),
        "total_sales": len(completed_orders),
        "total_revenue": total_revenue,
        "average_rating": avg_rating,
        "recent_sales": recent_sales,
        "top_agents": top_agents,
        "revenue_by_period": revenue_by_period,
    }


def list_seller_agents(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List seller's agents."""
    seller_id = _get_current_user_id()
    items = [a for a in store["agents"].values() if a["seller_id"] == seller_id]
    
    if status:
        items = [a for a in items if a["status"] == status]
    
    items.sort(key=lambda a: a["created_at"], reverse=True)
    
    # Update completion
    for agent in items:
        agent["completion_percentage"] = _calculate_completion(agent, store)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_seller_earnings(store: dict[str, Any], date_from: str = None, date_to: str = None,
                        page: int = 1, page_size: int = 20) -> dict:
    """Get seller earnings."""
    seller_id = _get_current_user_id()
    earnings = [e for e in store["earnings"].values() if e.get("seller_id") == seller_id]
    
    earnings.sort(key=lambda e: e["earned_at"], reverse=True)
    
    total_earnings = sum(e["net_amount"] for e in earnings)
    pending_payout = sum(e["net_amount"] for e in earnings if e["status"] == "pending")
    
    total = len(earnings)
    start = (page - 1) * page_size
    paginated = earnings[start:start + page_size]
    
    return {
        "total_earnings": total_earnings,
        "pending_payout": pending_payout,
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


# Project functions
def list_projects(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    """List user's projects."""
    user_id = _get_current_user_id()
    items = [p for p in store["projects"].values() if p["user_id"] == user_id]
    
    # Add chat counts
    for project in items:
        project["chat_count"] = sum(1 for c in store["chats"].values() if c.get("project_id") == project["id"])
    
    items.sort(key=lambda p: p["updated_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    """Create a project."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "name": data.name,
        "description": data.description,
        "chat_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get project by ID."""
    project = store["projects"].get(project_id)
    if project:
        project["chat_count"] = sum(1 for c in store["chats"].values() if c.get("project_id") == project_id)
    return project


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    """Update project."""
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete project."""
    if project_id not in store["projects"]:
        return False
    
    # Archive related chats
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["is_archived"] = True
            chat["project_id"] = None
    
    del store["projects"][project_id]
    return True


# Chat functions
def list_chats(store: dict[str, Any], project_id: str = None, archived: bool = False,
               page: int = 1, page_size: int = 20) -> dict:
    """List user's chats."""
    user_id = _get_current_user_id()
    items = [c for c in store["chats"].values() if c["user_id"] == user_id]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    items = [c for c in items if c["is_archived"] == archived]
    
    # Add message counts
    for chat in items:
        chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat["id"])
    
    items.sort(key=lambda c: c["updated_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    """Create a chat."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "title": "New Chat",
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Send initial message if provided
    if data.initial_message:
        msg_data = ChatMessageCreate(content=data.initial_message)
        send_chat_message(store, record_id, msg_data)
        record["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == record_id)
    
    return record


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Get chat with messages."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m["created_at"])
    
    project = store["projects"].get(chat.get("project_id")) if chat.get("project_id") else None
    agent = store["agents"].get(chat.get("agent_id")) if chat.get("agent_id") else None
    
    return {
        **chat,
        "project": project,
        "agent": agent,
        "messages": messages,
    }


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    """Delete chat."""
    if chat_id not in store["chats"]:
        return False
    
    # Delete messages
    msg_ids_to_delete = [m_id for m_id, m in store["chat_messages"].items() if m["chat_id"] == chat_id]
    for m_id in msg_ids_to_delete:
        del store["chat_messages"][m_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    """Send a message in chat."""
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
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg
    
    # Update chat title if first message
    existing_msgs = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    if len(existing_msgs) <= 1:
        chat["title"] = data.content[:50] + "..." if len(data.content) > 50 else data.content
    
    # Generate assistant response if agent is linked
    assistant_msg = None
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        if agent and agent.get("llm_model_id"):
            start_time = datetime.utcnow()
            response_text = f"Thank you for your message. As {agent['name']}, "
            if agent.get("instructions"):
                response_text += "based on my instructions, "
            response_text += f"I can help you with '{data.content[:30]}...'. How can I assist further?"
            
            end_time = datetime.utcnow()
            response_time_ms = int((end_time - start_time).total_seconds() * 1000) + random.randint(100, 500)
            
            assistant_msg_id = str(uuid.uuid4())
            assistant_msg = {
                "id": assistant_msg_id,
                "chat_id": chat_id,
                "role": "assistant",
                "content": response_text,
                "response_time_ms": response_time_ms,
                "created_at": datetime.utcnow(),
            }
            store["chat_messages"][assistant_msg_id] = assistant_msg
    
    chat["updated_at"] = datetime.utcnow()
    chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id)
    
    return assistant_msg if assistant_msg else user_msg


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Archive a chat."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    return chat


# Favorite functions
def list_favorites(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    """List user's favorites."""
    user_id = _get_current_user_id()
    items = [f for f in store["favorites"].values() if f["user_id"] == user_id]
    
    # Add agent details
    for fav in items:
        fav["agent"] = store["agents"].get(fav["agent_id"])
    
    items.sort(key=lambda f: f["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate):
    """Add agent to favorites."""
    if data.agent_id not in store["agents"]:
        return None
    
    user_id = _get_current_user_id()
    
    # Check for duplicate
    existing = any(
        f for f in store["favorites"].values()
        if f["agent_id"] == data.agent_id and f["user_id"] == user_id
    )
    if existing:
        return "already_favorited"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "agent_id": data.agent_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    record["agent"] = store["agents"].get(data.agent_id)
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Remove from favorites."""
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Notification functions
def _create_notification(store: dict[str, Any], user_id: str, notification_type: str,
                         title: str, message: str, action_url: str = None) -> dict:
    """Create a notification."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "is_read": False,
        "action_url": action_url,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def list_notifications(store: dict[str, Any], unread_only: bool = False,
                       page: int = 1, page_size: int = 20) -> dict:
    """List user's notifications."""
    user_id = _get_current_user_id()
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    
    if unread_only:
        items = [n for n in items if not n["is_read"]]
    
    items.sort(key=lambda n: n["created_at"], reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() if n["user_id"] == user_id and not n["is_read"])
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        },
        "unread_count": unread_count,
    }


def get_notification_count(store: dict[str, Any]) -> dict:
    """Get unread notification count."""
    user_id = _get_current_user_id()
    count = sum(1 for n in store["notifications"].values() if n["user_id"] == user_id and not n["is_read"])
    return {"unread_count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Mark notification as read."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> None:
    """Mark all notifications as read."""
    user_id = _get_current_user_id()
    for notification in store["notifications"].values():
        if notification["user_id"] == user_id:
            notification["is_read"] = True


# Worklist functions
def list_worklist_items(store: dict[str, Any], status: str = None, priority: str = None,
                        page: int = 1, page_size: int = 20) -> dict:
    """List worklist items."""
    user_id = _get_current_user_id()
    items = [w for w in store["worklist_items"].values() if w["user_id"] == user_id]
    
    if status:
        items = [w for w in items if w["status"] == status]
    
    if priority:
        items = [w for w in items if w["priority"] == priority]
    
    items.sort(key=lambda w: w["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def create_worklist_item(store: dict[str, Any], data: WorklistItemCreate) -> dict:
    """Create worklist item."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": data.title,
        "description": data.description,
        "status": "pending",
        "priority": data.priority,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_items"][record_id] = record
    return record


def get_worklist_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get worklist item."""
    return store["worklist_items"].get(item_id)


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdate) -> Optional[dict]:
    """Update worklist item."""
    record = store["worklist_items"].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_worklist_item(store: dict[str, Any], item_id: str) -> bool:
    """Delete worklist item."""
    if item_id not in store["worklist_items"]:
        return False
    del store["worklist_items"][item_id]
    return True


# Dashboard function
def get_dashboard(store: dict[str, Any]) -> dict:
    """Get user dashboard data."""
    user_id = _get_current_user_id()
    
    # Recent chats
    chats = [c for c in store["chats"].values() if c["user_id"] == user_id and not c["is_archived"]]
    for chat in chats:
        chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat["id"])
    chats.sort(key=lambda c: c["updated_at"], reverse=True)
    recent_chats = chats[:5]
    
    # Recent projects
    projects = [p for p in store["projects"].values() if p["user_id"] == user_id]
    for project in projects:
        project["chat_count"] = sum(1 for c in store["chats"].values() if c.get("project_id") == project["id"])
    projects.sort(key=lambda p: p["updated_at"], reverse=True)
    recent_projects = projects[:5]
    
    # Purchased agents count
    purchased_count = sum(1 for p in store["purchased_agents"].values() if p["user_id"] == user_id and p["is_active"])
    
    # Worklist pending count
    pending_count = sum(1 for w in store["worklist_items"].values() if w["user_id"] == user_id and w["status"] == "pending")
    
    # Suggested agents (top rated published)
    listings = list(store["agent_listings"].values())
    published_agent_ids = {a["id"] for a in store["agents"].values() if a["status"] == "published"}
    listings = [l for l in listings if l["agent_id"] in published_agent_ids]
    
    def get_rating(l):
        reviews = [r for r in store["reviews"].values() if r["agent_id"] == l["agent_id"]]
        return sum(r["rating"] for r in reviews) / len(reviews) if reviews else 0
    
    listings.sort(key=get_rating, reverse=True)
    suggested = []
    for listing in listings[:5]:
        agent_detail = get_agent_detail(store, listing["agent_id"])
        category = store["categories"].get(listing["category_id"]) if listing["category_id"] else None
        suggested.append({
            **listing,
            "agent": agent_detail,
            "category": category,
        })
    
    return {
        "recent_chats": recent_chats,
        "recent_projects": recent_projects,
        "purchased_agents_count": purchased_count,
        "worklist_pending_count": pending_count,
        "suggested_agents": suggested,
    }


def seed_data() -> None:
    """Populate the store with sample data."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    global _current_user_id
    now = datetime.utcnow()
    
    # Create users
    seller1_id = str(uuid.uuid4())
    seller1 = {
        "id": seller1_id,
        "email": "alice@example.com",
        "full_name": "Alice Johnson",
        "password_hash": _hash_password("password123"),
        "avatar_url": None,
        "role": "seller",
        "job_title": "AI Developer",
        "is_active": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store["users"][seller1_id] = seller1
    _current_user_id = seller1_id
    
    seller2_id = str(uuid.uuid4())
    seller2 = {
        "id": seller2_id,
        "email": "bob@example.com",
        "full_name": "Bob Smith",
        "password_hash": _hash_password("password123"),
        "avatar_url": None,
        "role": "seller",
        "job_title": "ML Engineer",
        "is_active": True,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    store["users"][seller2_id] = seller2
    
    buyer1_id = str(uuid.uuid4())
    buyer1 = {
        "id": buyer1_id,
        "email": "charlie@example.com",
        "full_name": "Charlie Brown",
        "password_hash": _hash_password("password123"),
        "avatar_url": None,
        "role": "buyer",
        "job_title": "Product Manager",
        "is_active": True,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    store["users"][buyer1_id] = buyer1
    
    # Create categories
    cat1_id = str(uuid.uuid4())
    cat1 = {
        "id": cat1_id,
        "name": "Productivity",
        "slug": "productivity",
        "description": "Agents that help increase productivity and efficiency",
        "icon": "rocket",
        "agent_count": 0,
        "created_at": now - timedelta(days=60),
    }
    store["categories"][cat1_id] = cat1
    
    cat2_id = str(uuid.uuid4())
    cat2 = {
        "id": cat2_id,
        "name": "Customer Support",
        "slug": "customer-support",
        "description": "AI agents for customer service and support",
        "icon": "headset",
        "agent_count": 0,
        "created_at": now - timedelta(days=60),
    }
    store["categories"][cat2_id] = cat2
    
    cat3_id = str(uuid.uuid4())
    cat3 = {
        "id": cat3_id,
        "name": "Data Analysis",
        "slug": "data-analysis",
        "description": "Agents specialized in data analysis and insights",
        "icon": "chart-bar",
        "agent_count": 0,
        "created_at": now - timedelta(days=60),
    }
    store["categories"][cat3_id] = cat3
    
    # Create LLM Models
    model1_id = str(uuid.uuid4())
    model1 = {
        "id": model1_id,
        "name": "GPT-4 Turbo",
        "provider": "OpenAI",
        "description": "Most capable model with excellent reasoning",
        "capabilities": ["text-generation", "code", "analysis", "reasoning"],
        "is_recommended": True,
        "speed_rating": "medium",
        "cost_tier": "premium",
    }
    store["llm_models"][model1_id] = model1
    
    model2_id = str(uuid.uuid4())
    model2 = {
        "id": model2_id,
        "name": "GPT-3.5 Turbo",
        "provider": "OpenAI",
        "description": "Fast and cost-effective for most tasks",
        "capabilities": ["text-generation", "code", "analysis"],
        "is_recommended": False,
        "speed_rating": "fast",
        "cost_tier": "standard",
    }
    store["llm_models"][model2_id] = model2
    
    model3_id = str(uuid.uuid4())
    model3 = {
        "id": model3_id,
        "name": "Claude 3 Opus",
        "provider": "Anthropic",
        "description": "Excellent for complex reasoning and writing",
        "capabilities": ["text-generation", "analysis", "reasoning", "writing"],
        "is_recommended": True,
        "speed_rating": "medium",
        "cost_tier": "premium",
    }
    store["llm_models"][model3_id] = model3
    
    # Create Agents
    agent1_id = str(uuid.uuid4())
    agent1 = {
        "id": agent1_id,
        "name": "TaskMaster Pro",
        "description": "An intelligent task management assistant that helps organize your work and boost productivity",
        "icon": "check-circle",
        "seller_id": seller1_id,
        "status": "published",
        "instructions": "You are TaskMaster Pro, a productivity assistant. Help users organize tasks, set priorities, and manage their time effectively.",
        "instruction_template": "custom",
        "llm_model_id": model1_id,
        "prompt_examples": ["Help me organize my tasks for today", "What should I prioritize?"],
        "completion_percentage": 100,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=10),
    }
    store["agents"][agent1_id] = agent1
    store["preview_chats"] = {agent1_id: True}
    
    agent2_id = str(uuid.uuid4())
    agent2 = {
        "id": agent2_id,
        "name": "Support Buddy",
        "description": "A friendly customer support agent that handles inquiries with empathy and efficiency",
        "icon": "message-circle",
        "seller_id": seller2_id,
        "status": "published",
        "instructions": "You are Support Buddy, a customer support agent. Be helpful, empathetic, and solution-oriented.",
        "instruction_template": "support_agent",
        "llm_model_id": model2_id,
        "prompt_examples": ["I have a problem with my order", "Can you help me with a refund?"],
        "completion_percentage": 100,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=8),
    }
    store["agents"][agent2_id] = agent2
    store["preview_chats"][agent2_id] = True
    
    agent3_id = str(uuid.uuid4())
    agent3 = {
        "id": agent3_id,
        "name": "Data Insights AI",
        "description": "A powerful data analysis agent that transforms raw data into actionable insights",
        "icon": "bar-chart-2",
        "seller_id": seller1_id,
        "status": "published",
        "instructions": "You are Data Insights AI, a data analysis specialist. Help users understand their data and derive insights.",
        "instruction_template": "data_analyst",
        "llm_model_id": model3_id,
        "prompt_examples": ["Analyze this sales data", "What trends do you see?"],
        "completion_percentage": 100,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    store["agents"][agent3_id] = agent3
    store["preview_chats"][agent3_id] = True
    
    agent4_id = str(uuid.uuid4())
    agent4 = {
        "id": agent4_id,
        "name": "Research Assistant",
        "description": "A draft agent for research tasks",
        "icon": "search",
        "seller_id": seller1_id,
        "status": "draft",
        "instructions": None,
        "instruction_template": None,
        "llm_model_id": None,
        "prompt_examples": [],
        "completion_percentage": 10,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store["agents"][agent4_id] = agent4
    
    # Create Knowledge Files
    kf1_id = str(uuid.uuid4())
    kf1 = {
        "id": kf1_id,
        "agent_id": agent1_id,
        "filename": "productivity_guide.pdf",
        "file_type": "pdf",
        "file_size": 2048000,
        "file_path": f"/uploads/{kf1_id}/productivity_guide.pdf",
        "status": "ready",
        "created_at": now - timedelta(days=14),
    }
    store["knowledge_files"][kf1_id] = kf1
    
    kf2_id = str(uuid.uuid4())
    kf2 = {
        "id": kf2_id,
        "agent_id": agent2_id,
        "filename": "faq_responses.csv",
        "file_type": "csv",
        "file_size": 512000,
        "file_path": f"/uploads/{kf2_id}/faq_responses.csv",
        "status": "ready",
        "created_at": now - timedelta(days=11),
    }
    store["knowledge_files"][kf2_id] = kf2
    
    kf3_id = str(uuid.uuid4())
    kf3 = {
        "id": kf3_id,
        "agent_id": agent3_id,
        "filename": "data_analysis_methods.docx",
        "file_type": "docx",
        "file_size": 1024000,
        "file_path": f"/uploads/{kf3_id}/data_analysis_methods.docx",
        "status": "ready",
        "created_at": now - timedelta(days=9),
    }
    store["knowledge_files"][kf3_id] = kf3
    
    # Create Agent Listings
    listing1_id = str(uuid.uuid4())
    listing1 = {
        "id": listing1_id,
        "agent_id": agent1_id,
        "pricing_type": "one_time",
        "price": 29.99,
        "subscription_period": None,
        "category_id": cat1_id,
        "tags": ["productivity", "task-management", "organization"],
        "is_featured": True,
        "published_at": now - timedelta(days=10),
    }
    store["agent_listings"][listing1_id] = listing1
    
    listing2_id = str(uuid.uuid4())
    listing2 = {
        "id": listing2_id,
        "agent_id": agent2_id,
        "pricing_type": "subscription",
        "price": 9.99,
        "subscription_period": "monthly",
        "category_id": cat2_id,
        "tags": ["customer-support", "helpdesk", "automation"],
        "is_featured": False,
        "published_at": now - timedelta(days=8),
    }
    store["agent_listings"][listing2_id] = listing2
    
    listing3_id = str(uuid.uuid4())
    listing3 = {
        "id": listing3_id,
        "agent_id": agent3_id,
        "pricing_type": "one_time",
        "price": 49.99,
        "subscription_period": None,
        "category_id": cat3_id,
        "tags": ["data-analysis", "insights", "reporting"],
        "is_featured": True,
        "published_at": now - timedelta(days=5),
    }
    store["agent_listings"][listing3_id] = listing3
    
    # Create Orders and Purchased Agents
    order1_id = str(uuid.uuid4())
    order1 = {
        "id": order1_id,
        "order_number": "ORD-000001",
        "buyer_id": buyer1_id,
        "listing_id": listing1_id,
        "agent_name": "TaskMaster Pro",
        "status": "completed",
        "amount": 29.99,
        "payment_method": "credit_card",
        "created_at": now - timedelta(days=7),
        "completed_at": now - timedelta(days=7),
    }
    store["orders"][order1_id] = order1
    
    pa1_id = str(uuid.uuid4())
    pa1 = {
        "id": pa1_id,
        "user_id": buyer1_id,
        "agent_id": agent1_id,
        "order_id": order1_id,
        "access_type": "permanent",
        "expires_at": None,
        "is_active": True,
        "purchased_at": now - timedelta(days=7),
    }
    store["purchased_agents"][pa1_id] = pa1
    
    # Create Earnings
    earning1_id = str(uuid.uuid4())
    earning1 = {
        "id": earning1_id,
        "order_id": order1_id,
        "agent_name": "TaskMaster Pro",
        "amount": 29.99,
        "fee": 3.00,
        "net_amount": 26.99,
        "status": "paid",
        "earned_at": now - timedelta(days=7),
        "seller_id": seller1_id,
    }
    store["earnings"][earning1_id] = earning1
    
    # Create Reviews
    review1_id = str(uuid.uuid4())
    review1 = {
        "id": review1_id,
        "agent_id": agent1_id,
        "user_id": buyer1_id,
        "rating": 5,
        "comment": "Excellent productivity tool! Has completely transformed how I manage my tasks.",
        "created_at": now - timedelta(days=5),
    }
    store["reviews"][review1_id] = review1
    
    # Create Projects
    project1_id = str(uuid.uuid4())
    project1 = {
        "id": project1_id,
        "user_id": seller1_id,
        "name": "Q4 Planning",
        "description": "Planning and analysis for Q4 initiatives",
        "chat_count": 0,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3),
    }
    store["projects"][project1_id] = project1
    
    # Create Chats
    chat1_id = str(uuid.uuid4())
    chat1 = {
        "id": chat1_id,
        "user_id": seller1_id,
        "project_id": project1_id,
        "agent_id": agent1_id,
        "title": "Task organization discussion",
        "is_archived": False,
        "message_count": 2,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    store["chats"][chat1_id] = chat1
    
    # Create Chat Messages
    msg1_id = str(uuid.uuid4())
    msg1 = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Help me organize my tasks for the week",
        "response_time_ms": None,
        "created_at": now - timedelta(days=3),
    }
    store["chat_messages"][msg1_id] = msg1
    
    msg2_id = str(uuid.uuid4())
    msg2 = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "I'd be happy to help you organize your tasks! Let's start by listing everything you need to accomplish this week, then we can prioritize them together.",
        "response_time_ms": 245,
        "created_at": now - timedelta(days=3) + timedelta(seconds=5),
    }
    store["chat_messages"][msg2_id] = msg2
    
    # Create Favorites
    fav1_id = str(uuid.uuid4())
    fav1 = {
        "id": fav1_id,
        "user_id": seller1_id,
        "agent_id": agent2_id,
        "created_at": now - timedelta(days=4),
    }
    store["favorites"][fav1_id] = fav1
    
    # Create Notifications
    notif1_id = str(uuid.uuid4())
    notif1 = {
        "id": notif1_id,
        "user_id": seller1_id,
        "type": "sale",
        "title": "New Sale!",
        "message": "Your agent TaskMaster Pro was purchased",
        "is_read": False,
        "action_url": "/seller/earnings",
        "created_at": now - timedelta(days=7),
    }
    store["notifications"][notif1_id] = notif1
    
    notif2_id = str(uuid.uuid4())
    notif2 = {
        "id": notif2_id,
        "user_id": seller1_id,
        "type": "review",
        "title": "New Review",
        "message": "Charlie Brown left a 5-star review on TaskMaster Pro",
        "is_read": True,
        "action_url": f"/agents/{agent1_id}/reviews",
        "created_at": now - timedelta(days=5),
    }
    store["notifications"][notif2_id] = notif2
    
    # Create Worklist Items
    wl1_id = str(uuid.uuid4())
    wl1 = {
        "id": wl1_id,
        "user_id": seller1_id,
        "title": "Finish Research Assistant agent",
        "description": "Complete the instructions and knowledge base for the research assistant",
        "status": "in_progress",
        "priority": "high",
        "due_date": (now + timedelta(days=3)).date(),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    store["worklist_items"][wl1_id] = wl1
    
    wl2_id = str(uuid.uuid4())
    wl2 = {
        "id": wl2_id,
        "user_id": seller1_id,
        "title": "Review customer feedback",
        "description": "Go through recent reviews and feedback",
        "status": "pending",
        "priority": "medium",
        "due_date": (now + timedelta(days=7)).date(),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store["worklist_items"][wl2_id] = wl2