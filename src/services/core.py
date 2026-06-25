"""Core business logic and data operations."""
import uuid
import hashlib
import time
from datetime import datetime, timedelta, date
from typing import Any, Optional, Tuple
from fastapi import UploadFile

from src.database import get_store
from src.schemas import (
    UserRegisterRequest, UserUpdateRequest, LoginRequest,
    CategoryCreateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    AgentIdentityRequest, AgentInstructionsRequest,
    GenerateInstructionsRequest, AgentIntelligenceRequest,
    PublishAgentRequest,
    PreviewChatRequest, ChatRequest, MessageRequest,
    OrderCreateRequest,
    ReviewCreateRequest, ReviewUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    FavoriteCreateRequest,
    WorklistItemUpdateRequest,
    AgentConnectorCreateRequest,
)

# ============== HELPER FUNCTIONS ==============

def _now() -> datetime:
    return datetime.utcnow()


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_token() -> str:
    return str(uuid.uuid4()) + str(uuid.uuid4())


def _next_order_number(store: dict[str, Any]) -> str:
    count = len(store["orders"])
    return f"ORD-{count + 1:06d}"


def _calculate_completion_percentage(agent: dict) -> int:
    """Calculate agent completion percentage based on filled fields."""
    score = 0
    if agent.get("name"):
        score += 10
    if agent.get("description"):
        score += 10
    if agent.get("instructions"):
        score += 25
    if agent.get("model_id"):
        score += 20
    if agent.get("prompt_examples") and len(agent.get("prompt_examples", [])) > 0:
        score += 15
    # Check if agent has documents
    store = get_store()
    docs = [d for d in store["documents"].values() if d.get("agent_id") == agent.get("id")]
    if docs:
        score += 20
    return min(score, 100)


def _update_agent_rating(store: dict[str, Any], agent_id: str) -> None:
    """Recalculate agent average rating and review count."""
    reviews = [r for r in store["reviews"].values() if r.get("agent_id") == agent_id]
    agent = store["agents"].get(agent_id)
    if agent:
        if reviews:
            agent["average_rating"] = sum(r["rating"] for r in reviews) / len(reviews)
            agent["review_count"] = len(reviews)
        else:
            agent["average_rating"] = 0
            agent["review_count"] = 0


def _get_agent_response(store: dict[str, Any], agent: dict) -> dict:
    """Enrich agent with related data for response."""
    result = dict(agent)
    
    # Add category name
    if agent.get("category_id"):
        category = store["categories"].get(agent["category_id"])
        result["category_name"] = category["name"] if category else None
    
    # Add model name
    if agent.get("model_id"):
        model = store["ai_models"].get(agent["model_id"])
        result["model_name"] = model["name"] if model else None
    
    # Add seller name
    if agent.get("seller_id"):
        seller = store["users"].get(agent["seller_id"])
        result["seller_name"] = seller["name"] if seller else None
    
    # Add template name
    if agent.get("template_id"):
        template = store["instruction_templates"].get(agent["template_id"])
        result["template_name"] = template["name"] if template else None
    
    return result


def _get_conversation_response(store: dict[str, Any], conversation: dict) -> dict:
    """Enrich conversation with message count and agent name."""
    result = dict(conversation)
    messages = [m for m in store["messages"].values() if m.get("conversation_id") == conversation["id"]]
    result["message_count"] = len(messages)
    
    purchased_agent = store["purchased_agents"].get(conversation.get("purchased_agent_id"))
    if purchased_agent:
        agent = store["agents"].get(purchased_agent.get("agent_id"))
        result["agent_name"] = agent["name"] if agent else None
    
    return result


# ============== USER SERVICES ==============

def register_user(store: dict[str, Any], data: UserRegisterRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Register a new user."""
    # Check for existing email
    for user in store["users"].values():
        if user.get("email") == data.email:
            return None, "email_exists"
    
    user_id = str(uuid.uuid4())
    now = _now()
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "name": data.name,
        "role": data.role or "both",
        "job_title": data.job_title,
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user
    return user, None


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get current user profile."""
    return store["users"].get(user_id)


def update_current_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    """Update current user profile."""
    user = store["users"].get(user_id)
    if not user:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = _now()
    return user


def login(store: dict[str, Any], data: LoginRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Authenticate user and create session."""
    password_hash = _hash_password(data.password)
    user = None
    for u in store["users"].values():
        if u.get("email") == data.email and u.get("password_hash") == password_hash:
            user = u
            break
    
    if not user:
        return None, "invalid_credentials"
    
    # Create session
    session_id = str(uuid.uuid4())
    token = _generate_token()
    now = _now()
    session = {
        "id": session_id,
        "user_id": user["id"],
        "token": token,
        "expires_at": now + timedelta(days=7),
        "created_at": now,
    }
    store["sessions"][session_id] = session
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": 7 * 24 * 60 * 60,
        "user": user,
    }, None


def logout(store: dict[str, Any], user_id: str) -> None:
    """Invalidate user sessions."""
    sessions_to_delete = [s_id for s_id, s in store["sessions"].items() if s.get("user_id") == user_id]
    for s_id in sessions_to_delete:
        del store["sessions"][s_id]


# ============== CATEGORY SERVICES ==============

def list_categories(store: dict[str, Any]) -> dict:
    """List all categories with agent counts."""
    categories = []
    for cat in store["categories"].values():
        cat_copy = dict(cat)
        # Count published agents in this category
        cat_copy["agent_count"] = sum(
            1 for a in store["agents"].values()
            if a.get("category_id") == cat["id"] and a.get("status") == "published"
        )
        categories.append(cat_copy)
    return {"items": categories}


def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    """Create a new category."""
    cat_id = str(uuid.uuid4())
    now = _now()
    category = {
        "id": cat_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "created_at": now,
    }
    store["categories"][cat_id] = category
    category["agent_count"] = 0
    return category


# ============== AI MODEL SERVICES ==============

def list_ai_models(store: dict[str, Any]) -> dict:
    """List all available AI models."""
    models = list(store["ai_models"].values())
    models.sort(key=lambda m: (not m.get("is_recommended", False), m.get("name", "")))
    return {"items": models}


# ============== INSTRUCTION TEMPLATE SERVICES ==============

def list_instruction_templates(store: dict[str, Any]) -> dict:
    """List all instruction templates."""
    return {"items": list(store["instruction_templates"].values())}


def get_instruction_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    """Get a specific instruction template."""
    return store["instruction_templates"].get(template_id)


# ============== AGENT SERVICES ==============

def get_agents(
    store: dict[str, Any],
    search: str = None,
    category_id: str = None,
    status: str = None,
    min_price: float = None,
    max_price: float = None,
    model_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List agents with filtering, sorting, and pagination."""
    items = list(store["agents"].values())
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    # Filter by category
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by price range
    if min_price is not None:
        items = [i for i in items if (i.get("price") or 0) >= min_price]
    if max_price is not None:
        items = [i for i in items if (i.get("price") or 0) <= max_price]
    
    # Filter by model
    if model_id:
        items = [i for i in items if i.get("model_id") == model_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with related data
    enriched = [_get_agent_response(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def create_agent(store: dict[str, Any], data: AgentCreateRequest, seller_id: str) -> dict:
    """Create a new agent draft."""
    agent_id = str(uuid.uuid4())
    now = _now()
    agent = {
        "id": agent_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "status": "draft",
        "instructions": None,
        "template_id": None,
        "model_id": None,
        "prompt_examples": [],
        "temperature": 0.7,
        "max_tokens": 4096,
        "price": 0,
        "pricing_type": "free",
        "category_id": data.category_id,
        "seller_id": seller_id,
        "completion_percentage": 5,
        "average_rating": 0,
        "review_count": 0,
        "sales_count": 0,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    agent["completion_percentage"] = _calculate_completion_percentage(agent)
    store["agents"][agent_id] = agent
    return _get_agent_response(store, agent)


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get agent by ID with enriched data."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    return _get_agent_response(store, agent)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    """Update an existing agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = _now()
    agent["completion_percentage"] = _calculate_completion_percentage(agent)
    return _get_agent_response(store, agent)


def delete_agent(store: dict[str, Any], agent_id: str) -> Tuple[bool, Optional[str]]:
    """Delete an agent (only drafts)."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return False, "not_found"
    if agent.get("status") != "draft":
        return False, "not_draft"
    
    # Delete related documents
    docs_to_delete = [d_id for d_id, d in store["documents"].items() if d.get("agent_id") == agent_id]
    for d_id in docs_to_delete:
        del store["documents"][d_id]
    
    del store["agents"][agent_id]
    return True, None


def update_agent_identity(store: dict[str, Any], agent_id: str, data: AgentIdentityRequest) -> Optional[dict]:
    """Update agent identity information."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    agent["name"] = data.name
    if data.description is not None:
        agent["description"] = data.description
    if data.icon is not None:
        agent["icon"] = data.icon
    agent["updated_at"] = _now()
    agent["completion_percentage"] = _calculate_completion_percentage(agent)
    return _get_agent_response(store, agent)


def update_agent_instructions(store: dict[str, Any], agent_id: str, data: AgentInstructionsRequest) -> Optional[dict]:
    """Update agent instructions."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    agent["instructions"] = data.instructions
    if data.template_id:
        agent["template_id"] = data.template_id
    agent["updated_at"] = _now()
    agent["completion_percentage"] = _calculate_completion_percentage(agent)
    return _get_agent_response(store, agent)


def generate_agent_instructions(store: dict[str, Any], agent_id: str, data: GenerateInstructionsRequest) -> Optional[dict]:
    """Generate or improve agent instructions."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    template_name = None
    base_instructions = ""
    
    if data.template_id:
        template = store["instruction_templates"].get(data.template_id)
        if template:
            template_name = template["name"]
            base_instructions = template["content"]
    
    if data.action == "improve" and data.current_instructions:
        # Simulate AI improvement
        generated = f"Improved instructions based on your input:\n\n{data.current_instructions}\n\nEnhancements:\n- Added clear structure\n- Improved clarity\n- Added error handling guidelines"
    else:
        # Generate new instructions
        if base_instructions:
            generated = base_instructions
        else:
            generated = f"""You are an AI assistant named {agent.get('name', 'Agent')}.

Your primary role is to assist users with their questions and tasks.

## Capabilities
- Answer questions accurately and helpfully
- Provide clear and concise explanations
- Follow user instructions carefully

## Guidelines
1. Be professional and courteous
2. Acknowledge when you don't know something
3. Ask clarifying questions when needed
4. Provide structured responses when appropriate"""
    
    return {
        "instructions": generated,
        "template_name": template_name,
    }


def update_agent_intelligence(store: dict[str, Any], agent_id: str, data: AgentIntelligenceRequest) -> Optional[dict]:
    """Update agent intelligence configuration."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    agent["model_id"] = data.model_id
    if data.prompt_examples is not None:
        agent["prompt_examples"] = data.prompt_examples
    if data.temperature is not None:
        agent["temperature"] = data.temperature
    if data.max_tokens is not None:
        agent["max_tokens"] = data.max_tokens
    agent["updated_at"] = _now()
    agent["completion_percentage"] = _calculate_completion_percentage(agent)
    return _get_agent_response(store, agent)


def get_model_recommendation(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Get AI model recommendation for an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Simple recommendation logic based on instructions length
    instructions = agent.get("instructions", "") or ""
    
    if len(instructions) > 5000:
        model_id = "gpt-4"
        reason = "Your agent has complex instructions that would benefit from GPT-4's advanced reasoning capabilities."
    elif len(instructions) > 1000:
        model_id = "gpt-3.5-turbo"
        reason = "GPT-3.5 Turbo offers a good balance of capability and cost for your agent's needs."
    else:
        model_id = "gpt-3.5-turbo"
        reason = "GPT-3.5 Turbo is recommended as a cost-effective starting point for your agent."
    
    model = store["ai_models"].get(model_id)
    return {
        "recommended_model_id": model_id,
        "model_name": model["name"] if model else model_id,
        "reason": reason,
    }


def publish_agent(store: dict[str, Any], agent_id: str, data: PublishAgentRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Publish an agent to the marketplace."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None, "not_found"
    
    # Update fields from request
    if data.price is not None:
        agent["price"] = data.price
    if data.pricing_type:
        agent["pricing_type"] = data.pricing_type
    if data.category_id:
        agent["category_id"] = data.category_id
    
    # Recalculate completion
    agent["completion_percentage"] = _calculate_completion_percentage(agent)
    
    # Check minimum completion
    if agent["completion_percentage"] < 80:
        return None, "incomplete"
    
    agent["status"] = "published"
    agent["published_at"] = _now()
    agent["updated_at"] = _now()
    return _get_agent_response(store, agent), None


def unpublish_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """Unpublish an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    agent["status"] = "draft"
    agent["published_at"] = None
    agent["updated_at"] = _now()
    return _get_agent_response(store, agent)


def clone_agent(store: dict[str, Any], agent_id: str, seller_id: str) -> Optional[dict]:
    """Clone an agent as a new draft."""
    original = store["agents"].get(agent_id)
    if not original:
        return None
    
    new_id = str(uuid.uuid4())
    now = _now()
    cloned = {
        "id": new_id,
        "name": f"{original['name']} (Copy)",
        "description": original.get("description"),
        "icon": original.get("icon"),
        "status": "draft",
        "instructions": original.get("instructions"),
        "template_id": original.get("template_id"),
        "model_id": original.get("model_id"),
        "prompt_examples": list(original.get("prompt_examples") or []),
        "temperature": original.get("temperature", 0.7),
        "max_tokens": original.get("max_tokens", 4096),
        "price": 0,
        "pricing_type": "free",
        "category_id": original.get("category_id"),
        "seller_id": seller_id,
        "completion_percentage": 0,
        "average_rating": 0,
        "review_count": 0,
        "sales_count": 0,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    cloned["completion_percentage"] = _calculate_completion_percentage(cloned)
    store["agents"][new_id] = cloned
    return _get_agent_response(store, cloned)


# ============== DOCUMENT SERVICES ==============

def list_agent_documents(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """List documents for an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    docs = [d for d in store["documents"].values() if d.get("agent_id") == agent_id]
    return {"items": docs}


def upload_agent_document(store: dict[str, Any], agent_id: str, file: UploadFile, name: str = None) -> Tuple[Optional[dict], Optional[str]]:
    """Upload a document to an agent's knowledge base."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None, "not_found"
    
    # Validate file type
    allowed_types = [".pdf", ".docx", ".csv", ".txt"]
    filename = file.filename or "unnamed"
    ext = "." + filename.split(".")[-1].lower() if "." in filename else ""
    if ext not in allowed_types:
        return None, "invalid_type"
    
    doc_id = str(uuid.uuid4())
    now = _now()
    document = {
        "id": doc_id,
        "agent_id": agent_id,
        "name": name or filename,
        "file_type": ext.lstrip("."),
        "file_size": 0,  # In real implementation, would read file size
        "file_path": f"/uploads/{doc_id}{ext}",
        "status": "ready",  # Simulating immediate processing
        "created_at": now,
    }
    store["documents"][doc_id] = document
    
    # Update agent completion
    agent["completion_percentage"] = _calculate_completion_percentage(agent)
    agent["updated_at"] = now
    
    return document, None


def delete_agent_document(store: dict[str, Any], agent_id: str, document_id: str) -> bool:
    """Delete a document from an agent's knowledge base."""
    doc = store["documents"].get(document_id)
    if not doc or doc.get("agent_id") != agent_id:
        return False
    
    del store["documents"][document_id]
    
    # Update agent completion
    agent = store["agents"].get(agent_id)
    if agent:
        agent["completion_percentage"] = _calculate_completion_percentage(agent)
        agent["updated_at"] = _now()
    
    return True


# ============== PREVIEW CHAT SERVICES ==============

def preview_agent_chat(store: dict[str, Any], agent_id: str, data: PreviewChatRequest) -> Optional[dict]:
    """Preview chat with an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Get or create preview conversation
    conv_id = data.conversation_id
    if not conv_id:
        conv_id = str(uuid.uuid4())
        store["preview_conversations"][conv_id] = {
            "id": conv_id,
            "agent_id": agent_id,
            "messages": [],
            "created_at": _now(),
        }
    
    # Simulate response time
    start_time = time.time()
    
    # Generate mock response based on agent configuration
    instructions = agent.get("instructions") or "I am an AI assistant."
    response = f"Based on my instructions, I would respond to '{data.message}' with helpful information. My configured model is {agent.get('model_id', 'default')}."
    
    response_time_ms = int((time.time() - start_time) * 1000) + 150  # Add simulated latency
    
    return {
        "conversation_id": conv_id,
        "user_message": data.message,
        "agent_response": response,
        "response_time_ms": response_time_ms,
    }


def clear_preview_chat(store: dict[str, Any], agent_id: str) -> bool:
    """Clear preview chat history for an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return False
    
    # Remove all preview conversations for this agent
    convs_to_delete = [c_id for c_id, c in store["preview_conversations"].items() if c.get("agent_id") == agent_id]
    for c_id in convs_to_delete:
        del store["preview_conversations"][c_id]
    
    return True


# ============== ORDER SERVICES ==============

def list_orders(store: dict[str, Any], user_id: str, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List orders for a user."""
    items = [o for o in store["orders"].values() if o.get("buyer_id") == user_id]
    
    if status:
        items = [o for o in items if o.get("status") == status]
    
    items.sort(key=lambda o: o.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with agent name
    for order in paginated:
        agent = store["agents"].get(order.get("agent_id"))
        order["agent_name"] = agent["name"] if agent else None
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def create_order(store: dict[str, Any], buyer_id: str, data: OrderCreateRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Create a new order."""
    agent = store["agents"].get(data.agent_id)
    if not agent:
        return None, "not_found"
    if agent.get("status") != "published":
        return None, "not_published"
    
    order_id = str(uuid.uuid4())
    now = _now()
    order = {
        "id": order_id,
        "order_number": _next_order_number(store),
        "agent_id": data.agent_id,
        "buyer_id": buyer_id,
        "seller_id": agent.get("seller_id"),
        "amount": agent.get("price", 0),
        "status": "completed",  # Auto-complete for simplicity
        "pricing_type": agent.get("pricing_type", "free"),
        "completed_at": now,
        "created_at": now,
    }
    store["orders"][order_id] = order
    
    # Create purchased agent record
    purchased_id = str(uuid.uuid4())
    purchased = {
        "id": purchased_id,
        "agent_id": data.agent_id,
        "order_id": order_id,
        "buyer_id": buyer_id,
        "access_status": "active",
        "usage_count": 0,
        "last_used_at": None,
        "expires_at": None,
        "purchased_at": now,
    }
    store["purchased_agents"][purchased_id] = purchased
    
    # Update agent sales count
    agent["sales_count"] = agent.get("sales_count", 0) + 1
    
    order["agent_name"] = agent["name"]
    return order, None


def get_order(store: dict[str, Any], order_id: str) -> Optional[dict]:
    """Get order by ID."""
    order = store["orders"].get(order_id)
    if not order:
        return None
    
    order_copy = dict(order)
    agent = store["agents"].get(order.get("agent_id"))
    order_copy["agent_name"] = agent["name"] if agent else None
    return order_copy


def cancel_order(store: dict[str, Any], order_id: str) -> Tuple[Optional[dict], Optional[str]]:
    """Cancel an order."""
    order = store["orders"].get(order_id)
    if not order:
        return None, "not_found"
    if order.get("status") != "pending":
        return None, "not_pending"
    
    order["status"] = "cancelled"
    return order, None


# ============== PURCHASED AGENT SERVICES ==============

def list_purchased_agents(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    """List purchased agents for a user."""
    items = [p for p in store["purchased_agents"].values() if p.get("buyer_id") == user_id]
    items.sort(key=lambda p: p.get("purchased_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with agent details
    for purchased in paginated:
        agent = store["agents"].get(purchased.get("agent_id"))
        if agent:
            purchased["agent_name"] = agent["name"]
            purchased["agent_description"] = agent.get("description")
            purchased["agent_icon"] = agent.get("icon")
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_purchased_agent(store: dict[str, Any], purchased_agent_id: str) -> Optional[dict]:
    """Get purchased agent by ID."""
    purchased = store["purchased_agents"].get(purchased_agent_id)
    if not purchased:
        return None
    
    purchased_copy = dict(purchased)
    agent = store["agents"].get(purchased.get("agent_id"))
    if agent:
        purchased_copy["agent_name"] = agent["name"]
        purchased_copy["agent_description"] = agent.get("description")
        purchased_copy["agent_icon"] = agent.get("icon")
    
    return purchased_copy


def chat_with_purchased_agent(store: dict[str, Any], purchased_agent_id: str, data: ChatRequest, user_id: str) -> Optional[dict]:
    """Chat with a purchased agent."""
    purchased = store["purchased_agents"].get(purchased_agent_id)
    if not purchased:
        return None
    
    agent = store["agents"].get(purchased.get("agent_id"))
    if not agent:
        return None
    
    # Get or create conversation
    conv_id = data.conversation_id
    if not conv_id:
        conv_id = str(uuid.uuid4())
        now = _now()
        conversation = {
            "id": conv_id,
            "purchased_agent_id": purchased_agent_id,
            "user_id": user_id,
            "title": data.message[:50] + "..." if len(data.message) > 50 else data.message,
            "is_archived": False,
            "project_id": None,
            "last_message_at": now,
            "created_at": now,
        }
        store["conversations"][conv_id] = conversation
    
    now = _now()
    start_time = time.time()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "conversation_id": conv_id,
        "role": "user",
        "content": data.message,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_message
    
    # Generate response
    response_content = f"Thank you for your message. As {agent['name']}, I'm here to help you. Based on my configuration and training, I can assist with various tasks."
    
    # Create assistant message
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "conversation_id": conv_id,
        "role": "assistant",
        "content": response_content,
        "created_at": now,
    }
    store["messages"][assistant_msg_id] = assistant_message
    
    response_time_ms = int((time.time() - start_time) * 1000) + 200
    
    # Update purchased agent usage
    purchased["usage_count"] = purchased.get("usage_count", 0) + 1
    purchased["last_used_at"] = now
    
    # Update conversation
    conv = store["conversations"].get(conv_id)
    if conv:
        conv["last_message_at"] = now
    
    return {
        "conversation_id": conv_id,
        "message_id": assistant_msg_id,
        "user_message": data.message,
        "agent_response": response_content,
        "response_time_ms": response_time_ms,
        "created_at": now,
    }


# ============== CONVERSATION SERVICES ==============

def list_conversations(store: dict[str, Any], purchased_agent_id: str, page: int = 1, page_size: int = 20) -> Optional[dict]:
    """List conversations for a purchased agent."""
    purchased = store["purchased_agents"].get(purchased_agent_id)
    if not purchased:
        return None
    
    items = [c for c in store["conversations"].values() if c.get("purchased_agent_id") == purchased_agent_id]
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_get_conversation_response(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def create_conversation(store: dict[str, Any], purchased_agent_id: str, user_id: str) -> Optional[dict]:
    """Create a new conversation."""
    purchased = store["purchased_agents"].get(purchased_agent_id)
    if not purchased:
        return None
    
    conv_id = str(uuid.uuid4())
    now = _now()
    conversation = {
        "id": conv_id,
        "purchased_agent_id": purchased_agent_id,
        "user_id": user_id,
        "title": None,
        "is_archived": False,
        "project_id": None,
        "last_message_at": None,
        "created_at": now,
    }
    store["conversations"][conv_id] = conversation
    return _get_conversation_response(store, conversation)


def get_conversation(store: dict[str, Any], conversation_id: str) -> Optional[dict]:
    """Get conversation with messages."""
    conv = store["conversations"].get(conversation_id)
    if not conv:
        return None
    
    messages = [m for m in store["messages"].values() if m.get("conversation_id") == conversation_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    
    result = _get_conversation_response(store, conv)
    result["messages"] = messages
    return result


def delete_conversation(store: dict[str, Any], conversation_id: str) -> bool:
    """Delete a conversation and its messages."""
    conv = store["conversations"].get(conversation_id)
    if not conv:
        return False
    
    # Delete messages
    msgs_to_delete = [m_id for m_id, m in store["messages"].items() if m.get("conversation_id") == conversation_id]
    for m_id in msgs_to_delete:
        del store["messages"][m_id]
    
    del store["conversations"][conversation_id]
    return True


def send_message(store: dict[str, Any], conversation_id: str, data: MessageRequest) -> Optional[dict]:
    """Send a message in a conversation."""
    conv = store["conversations"].get(conversation_id)
    if not conv:
        return None
    
    now = _now()
    start_time = time.time()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "conversation_id": conversation_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_message
    
    # Get agent for response generation
    purchased = store["purchased_agents"].get(conv.get("purchased_agent_id"))
    agent = store["agents"].get(purchased.get("agent_id")) if purchased else None
    agent_name = agent["name"] if agent else "Assistant"
    
    # Generate response
    response_content = f"As {agent_name}, I've received your message and I'm ready to assist you further."
    
    # Create assistant message
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "conversation_id": conversation_id,
        "role": "assistant",
        "content": response_content,
        "created_at": now,
    }
    store["messages"][assistant_msg_id] = assistant_message
    
    response_time_ms = int((time.time() - start_time) * 1000) + 150
    
    # Update conversation
    conv["last_message_at"] = now
    if not conv.get("title"):
        conv["title"] = data.content[:50] + "..." if len(data.content) > 50 else data.content
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
        "response_time_ms": response_time_ms,
    }


def archive_conversation(store: dict[str, Any], conversation_id: str) -> Optional[dict]:
    """Archive a conversation."""
    conv = store["conversations"].get(conversation_id)
    if not conv:
        return None
    
    conv["is_archived"] = True
    return _get_conversation_response(store, conv)


# ============== REVIEW SERVICES ==============

def list_reviews(
    store: dict[str, Any],
    agent_id: str = None,
    rating: int = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List reviews with filtering."""
    items = list(store["reviews"].values())
    
    if agent_id:
        items = [r for r in items if r.get("agent_id") == agent_id]
    
    if rating:
        items = [r for r in items if r.get("rating") == rating]
    
    reverse = (order == "desc")
    items.sort(key=lambda r: r.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with names
    for review in paginated:
        agent = store["agents"].get(review.get("agent_id"))
        user = store["users"].get(review.get("user_id"))
        review["agent_name"] = agent["name"] if agent else None
        review["user_name"] = user["name"] if user else None
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def create_review(store: dict[str, Any], user_id: str, data: ReviewCreateRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Create a new review."""
    # Check if user has purchased the agent
    purchased = [p for p in store["purchased_agents"].values() 
                 if p.get("buyer_id") == user_id and p.get("agent_id") == data.agent_id]
    if not purchased:
        return None, "not_purchased"
    
    review_id = str(uuid.uuid4())
    now = _now()
    review = {
        "id": review_id,
        "agent_id": data.agent_id,
        "user_id": user_id,
        "rating": data.rating,
        "title": data.title,
        "content": data.content,
        "created_at": now,
        "updated_at": now,
    }
    store["reviews"][review_id] = review
    
    # Update agent rating
    _update_agent_rating(store, data.agent_id)
    
    # Enrich response
    agent = store["agents"].get(data.agent_id)
    user = store["users"].get(user_id)
    review["agent_name"] = agent["name"] if agent else None
    review["user_name"] = user["name"] if user else None
    
    return review, None


def update_review(store: dict[str, Any], review_id: str, user_id: str, data: ReviewUpdateRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Update a review."""
    review = store["reviews"].get(review_id)
    if not review:
        return None, "not_found"
    if review.get("user_id") != user_id:
        return None, "not_owner"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        review[field] = value
    review["updated_at"] = _now()
    
    # Update agent rating
    _update_agent_rating(store, review.get("agent_id"))
    
    # Enrich response
    agent = store["agents"].get(review.get("agent_id"))
    user = store["users"].get(user_id)
    review["agent_name"] = agent["name"] if agent else None
    review["user_name"] = user["name"] if user else None
    
    return review, None


def delete_review(store: dict[str, Any], review_id: str, user_id: str) -> Tuple[bool, Optional[str]]:
    """Delete a review."""
    review = store["reviews"].get(review_id)
    if not review:
        return False, "not_found"
    if review.get("user_id") != user_id:
        return False, "not_owner"
    
    agent_id = review.get("agent_id")
    del store["reviews"][review_id]
    
    # Update agent rating
    _update_agent_rating(store, agent_id)
    
    return True, None


# ============== SELLER SERVICES ==============

def get_seller_dashboard(store: dict[str, Any], seller_id: str) -> dict:
    """Get seller dashboard data."""
    agents = [a for a in store["agents"].values() if a.get("seller_id") == seller_id]
    orders = [o for o in store["orders"].values() 
              if o.get("seller_id") == seller_id and o.get("status") == "completed"]
    reviews = []
    for agent in agents:
        agent_reviews = [r for r in store["reviews"].values() if r.get("agent_id") == agent["id"]]
        reviews.extend(agent_reviews)
    
    total_revenue = sum(o.get("amount", 0) for o in orders)
    avg_rating = sum(r.get("rating", 0) for r in reviews) / len(reviews) if reviews else 0
    
    # Recent sales (last 5)
    recent_sales = sorted(orders, key=lambda o: o.get("created_at") or "", reverse=True)[:5]
    for order in recent_sales:
        agent = store["agents"].get(order.get("agent_id"))
        order["agent_name"] = agent["name"] if agent else None
    
    # Top agents by sales
    top_agents = sorted(agents, key=lambda a: a.get("sales_count", 0), reverse=True)[:5]
    top_agents_enriched = [_get_agent_response(store, a) for a in top_agents]
    
    return {
        "total_agents": len(agents),
        "published_agents": sum(1 for a in agents if a.get("status") == "published"),
        "draft_agents": sum(1 for a in agents if a.get("status") == "draft"),
        "total_sales": len(orders),
        "total_revenue": total_revenue,
        "average_rating": round(avg_rating, 2),
        "total_reviews": len(reviews),
        "recent_sales": recent_sales,
        "top_agents": top_agents_enriched,
    }


def list_seller_agents(store: dict[str, Any], seller_id: str, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List seller's agents."""
    items = [a for a in store["agents"].values() if a.get("seller_id") == seller_id]
    
    if status:
        items = [a for a in items if a.get("status") == status]
    
    items.sort(key=lambda a: a.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_get_agent_response(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def list_seller_sales(
    store: dict[str, Any],
    seller_id: str,
    agent_id: str = None,
    date_from: str = None,
    date_to: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List seller's sales."""
    items = [o for o in store["orders"].values() 
             if o.get("seller_id") == seller_id and o.get("status") == "completed"]
    
    if agent_id:
        items = [o for o in items if o.get("agent_id") == agent_id]
    
    # Date filtering would require parsing date strings
    
    items.sort(key=lambda o: o.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for order in paginated:
        agent = store["agents"].get(order.get("agent_id"))
        order["agent_name"] = agent["name"] if agent else None
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_seller_analytics(store: dict[str, Any], seller_id: str, period: str = "30d") -> dict:
    """Get seller analytics."""
    agents = [a for a in store["agents"].values() if a.get("seller_id") == seller_id]
    orders = [o for o in store["orders"].values() 
              if o.get("seller_id") == seller_id and o.get("status") == "completed"]
    
    # Calculate period days
    period_days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365}.get(period, 30)
    
    # Generate revenue data (simplified - would need real date grouping)
    revenue_data = []
    today = date.today()
    for i in range(min(period_days, 7)):
        day = today - timedelta(days=i)
        day_orders = [o for o in orders if o.get("created_at") and 
                      o["created_at"].date() == day]
        revenue_data.append({
            "date": day,
            "revenue": sum(o.get("amount", 0) for o in day_orders),
            "sales_count": len(day_orders),
        })
    
    # Agent performance
    agent_performance = []
    for agent in agents:
        agent_orders = [o for o in orders if o.get("agent_id") == agent["id"]]
        agent_performance.append({
            "agent_id": agent["id"],
            "agent_name": agent["name"],
            "sales_count": len(agent_orders),
            "revenue": sum(o.get("amount", 0) for o in agent_orders),
            "average_rating": agent.get("average_rating", 0),
        })
    
    agent_performance.sort(key=lambda a: a["sales_count"], reverse=True)
    
    return {
        "period": period,
        "revenue_data": revenue_data,
        "agent_performance": agent_performance[:10],
    }


# ============== PROJECT SERVICES ==============

def list_projects(store: dict[str, Any], user_id: str, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List user's projects."""
    items = [p for p in store["projects"].values() if p.get("user_id") == user_id]
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in str(p.get("name", "")).lower()]
    
    items.sort(key=lambda p: p.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add conversation count
    for project in paginated:
        project["conversation_count"] = sum(
            1 for c in store["conversations"].values() if c.get("project_id") == project["id"]
        )
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def create_project(store: dict[str, Any], user_id: str, data: ProjectCreateRequest) -> dict:
    """Create a new project."""
    project_id = str(uuid.uuid4())
    now = _now()
    project = {
        "id": project_id,
        "user_id": user_id,
        "name": data.name,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    project["conversation_count"] = 0
    return project


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get project by ID."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    project_copy = dict(project)
    project_copy["conversation_count"] = sum(
        1 for c in store["conversations"].values() if c.get("project_id") == project_id
    )
    return project_copy


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    """Update a project."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    
    project["conversation_count"] = sum(
        1 for c in store["conversations"].values() if c.get("project_id") == project_id
    )
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project."""
    project = store["projects"].get(project_id)
    if not project:
        return False
    
    # Clear project_id on related conversations
    for conv in store["conversations"].values():
        if conv.get("project_id") == project_id:
            conv["project_id"] = None
    
    del store["projects"][project_id]
    return True


# ============== FAVORITE SERVICES ==============

def list_favorites(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    """List user's favorites."""
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    items.sort(key=lambda f: f.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with agent data
    for fav in paginated:
        agent = store["agents"].get(fav.get("agent_id"))
        if agent:
            fav["agent"] = _get_agent_response(store, agent)
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Add an agent to favorites."""
    agent = store["agents"].get(data.agent_id)
    if not agent:
        return None, "not_found"
    
    # Check for duplicate (upsert behavior)
    existing = [f for f in store["favorites"].values() 
                if f.get("user_id") == user_id and f.get("agent_id") == data.agent_id]
    if existing:
        fav = existing[0]
        fav["agent"] = _get_agent_response(store, agent)
        return fav, None
    
    fav_id = str(uuid.uuid4())
    now = _now()
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "agent_id": data.agent_id,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite
    favorite["agent"] = _get_agent_response(store, agent)
    return favorite, None


def remove_favorite(store: dict[str, Any], user_id: str, agent_id: str) -> bool:
    """Remove an agent from favorites."""
    fav_to_delete = None
    for f_id, f in store["favorites"].items():
        if f.get("user_id") == user_id and f.get("agent_id") == agent_id:
            fav_to_delete = f_id
            break
    
    if not fav_to_delete:
        return False
    
    del store["favorites"][fav_to_delete]
    return True


# ============== NOTIFICATION SERVICES ==============

def list_notifications(store: dict[str, Any], user_id: str, unread_only: bool = False, page: int = 1, page_size: int = 20) -> dict:
    """List user's notifications."""
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if unread_only:
        items = [n for n in items if not n.get("is_read")]
    
    items.sort(key=lambda n: n.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_notification_count(store: dict[str, Any], user_id: str) -> dict:
    """Get unread notification count."""
    count = sum(1 for n in store["notifications"].values() 
                if n.get("user_id") == user_id and not n.get("is_read"))
    return {"unread_count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Mark a notification as read."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    """Mark all notifications as read."""
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return count


# ============== CHAT SERVICES ==============

def list_recent_chats(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    """List recent non-archived chats."""
    items = [c for c in store["conversations"].values() 
             if c.get("user_id") == user_id and not c.get("is_archived")]
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    
    limited = items[:limit]
    enriched = [_get_conversation_response(store, c) for c in limited]
    
    return {"items": enriched}


def list_archived_chats(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    """List archived chats."""
    items = [c for c in store["conversations"].values() 
             if c.get("user_id") == user_id and c.get("is_archived")]
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_get_conversation_response(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# ============== WORKLIST SERVICES ==============

def get_worklist(store: dict[str, Any], user_id: str, status: str = None, priority: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get user's worklist."""
    items = [w for w in store["worklist_items"].values() if w.get("user_id") == user_id]
    
    if status:
        items = [w for w in items if w.get("status") == status]
    
    if priority:
        items = [w for w in items if w.get("priority") == priority]
    
    items.sort(key=lambda w: w.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def update_worklist_item(store: dict[str, Any], item_id: str, data: WorklistItemUpdateRequest) -> Optional[dict]:
    """Update a worklist item."""
    item = store["worklist_items"].get(item_id)
    if not item:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        item[field] = value
    
    return item


# ============== CONNECTOR SERVICES ==============

def list_connectors(store: dict[str, Any]) -> dict:
    """List all available connectors."""
    return {"items": list(store["connectors"].values())}


def list_agent_connectors(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    """List connectors for an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    items = [ac for ac in store["agent_connectors"].values() if ac.get("agent_id") == agent_id]
    
    # Enrich with connector details
    for ac in items:
        connector = store["connectors"].get(ac.get("connector_id"))
        if connector:
            ac["connector_name"] = connector["name"]
            ac["connector_type"] = connector["type"]
    
    return {"items": items}


def add_agent_connector(store: dict[str, Any], agent_id: str, data: AgentConnectorCreateRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Add a connector to an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        return None, "agent_not_found"
    
    connector = store["connectors"].get(data.connector_id)
    if not connector:
        return None, "connector_not_found"
    
    ac_id = str(uuid.uuid4())
    now = _now()
    agent_connector = {
        "id": ac_id,
        "agent_id": agent_id,
        "connector_id": data.connector_id,
        "config": data.config or {},
        "status": "active",
        "created_at": now,
    }
    store["agent_connectors"][ac_id] = agent_connector
    
    agent_connector["connector_name"] = connector["name"]
    agent_connector["connector_type"] = connector["type"]
    
    return agent_connector, None


def remove_agent_connector(store: dict[str, Any], agent_id: str, connector_id: str) -> bool:
    """Remove a connector from an agent."""
    ac_to_delete = None
    for ac_id, ac in store["agent_connectors"].items():
        if ac.get("agent_id") == agent_id and ac.get("connector_id") == connector_id:
            ac_to_delete = ac_id
            break
    
    if not ac_to_delete:
        return False
    
    del store["agent_connectors"][ac_to_delete]
    return True


# ============== SEED DATA ==============

def seed_data() -> None:
    """Populate the store with sample data."""
    store = get_store()
    
    # Check if already seeded
    if store["users"]:
        return
    
    now = _now()
    
    # Create default user
    default_user_id = "default-user-id"
    store["users"][default_user_id] = {
        "id": default_user_id,
        "email": "demo@example.com",
        "password_hash": _hash_password("password123"),
        "name": "Demo User",
        "role": "both",
        "job_title": "AI Developer",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create AI models
    ai_models = [
        {
            "id": "gpt-4",
            "name": "GPT-4",
            "description": "Most capable GPT-4 model for complex tasks",
            "provider": "OpenAI",
            "capabilities": ["text-generation", "reasoning", "code", "analysis"],
            "is_recommended": True,
            "max_tokens": 8192,
            "cost_tier": "high",
        },
        {
            "id": "gpt-3.5-turbo",
            "name": "GPT-3.5 Turbo",
            "description": "Fast and efficient for most tasks",
            "provider": "OpenAI",
            "capabilities": ["text-generation", "chat", "code"],
            "is_recommended": True,
            "max_tokens": 4096,
            "cost_tier": "low",
        },
        {
            "id": "claude-3-opus",
            "name": "Claude 3 Opus",
            "description": "Anthropic's most powerful model",
            "provider": "Anthropic",
            "capabilities": ["text-generation", "reasoning", "analysis", "code"],
            "is_recommended": False,
            "max_tokens": 4096,
            "cost_tier": "high",
        },
        {
            "id": "claude-3-sonnet",
            "name": "Claude 3 Sonnet",
            "description": "Balanced performance and speed",
            "provider": "Anthropic",
            "capabilities": ["text-generation", "chat", "code"],
            "is_recommended": False,
            "max_tokens": 4096,
            "cost_tier": "medium",
        },
    ]
    for model in ai_models:
        store["ai_models"][model["id"]] = model
    
    # Create categories
    categories = [
        {"id": str(uuid.uuid4()), "name": "Customer Support", "description": "Agents for customer service automation", "icon": "headset", "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Data Analysis", "description": "Agents for data processing and insights", "icon": "chart", "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Content Creation", "description": "Agents for writing and creative tasks", "icon": "pencil", "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Code Assistant", "description": "Agents for programming help", "icon": "code", "created_at": now},
    ]
    for cat in categories:
        store["categories"][cat["id"]] = cat
    
    # Create instruction templates
    templates = [
        {
            "id": str(uuid.uuid4()),
            "name": "News Digest",
            "description": "Template for creating news summarization agents",
            "content": """You are a News Digest Agent. Your role is to:

1. Summarize news articles concisely
2. Highlight key facts and developments
3. Provide balanced perspectives
4. Include relevant context

## Guidelines
- Keep summaries under 200 words
- Use bullet points for key takeaways
- Cite sources when possible
- Avoid sensationalism""",
            "category": "Content Creation",
            "created_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Data Analyst",
            "description": "Template for data analysis agents",
            "content": """You are a Data Analysis Agent. Your responsibilities include:

1. Analyzing datasets and identifying patterns
2. Creating clear visualizations descriptions
3. Providing actionable insights
4. Explaining statistical concepts simply

## Guidelines
- Always explain your methodology
- Highlight significant findings
- Note any data limitations
- Suggest next steps for analysis""",
            "category": "Data Analysis",
            "created_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Customer Support",
            "description": "Template for customer service agents",
            "content": """You are a Customer Support Agent. Your role is to:

1. Assist customers with inquiries and issues
2. Provide accurate product/service information
3. Escalate complex issues appropriately
4. Maintain a friendly, professional tone

## Guidelines
- Acknowledge the customer's concern first
- Provide clear, step-by-step solutions
- Offer alternatives when primary solution isn't available
- End with confirmation of resolution""",
            "category": "Customer Support",
            "created_at": now,
        },
    ]
    for template in templates:
        store["instruction_templates"][template["id"]] = template
    
    # Create connectors
    connectors = [
        {
            "id": str(uuid.uuid4()),
            "name": "PostgreSQL",
            "type": "database",
            "description": "Connect to PostgreSQL databases",
            "icon": "database",
            "config_schema": {"host": "string", "port": "integer", "database": "string"},
        },
        {
            "id": str(uuid.uuid4()),
            "name": "REST API",
            "type": "api",
            "description": "Connect to external REST APIs",
            "icon": "api",
            "config_schema": {"base_url": "string", "auth_type": "string"},
        },
        {
            "id": str(uuid.uuid4()),
            "name": "AWS S3",
            "type": "file_storage",
            "description": "Access files from AWS S3 buckets",
            "icon": "cloud",
            "config_schema": {"bucket": "string", "region": "string"},
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Webhook",
            "type": "webhook",
            "description": "Receive data via webhooks",
            "icon": "webhook",
            "config_schema": {"url": "string", "secret": "string"},
        },
    ]
    for connector in connectors:
        store["connectors"][connector["id"]] = connector
    
    # Create sample agents
    cat_ids = list(store["categories"].keys())
    agents = [
        {
            "id": str(uuid.uuid4()),
            "name": "Customer Support Pro",
            "description": "An advanced customer support agent that handles inquiries, complaints, and provides product information with empathy and accuracy.",
            "icon": "headset",
            "status": "published",
            "instructions": templates[2]["content"],
            "template_id": templates[2]["id"],
            "model_id": "gpt-4",
            "prompt_examples": ["How can I return my order?", "What are your business hours?", "I have a complaint about my service"],
            "temperature": 0.7,
            "max_tokens": 4096,
            "price": 29.99,
            "pricing_type": "one_time",
            "category_id": cat_ids[0],
            "seller_id": default_user_id,
            "completion_percentage": 100,
            "average_rating": 4.5,
            "review_count": 12,
            "sales_count": 45,
            "published_at": now - timedelta(days=30),
            "created_at": now - timedelta(days=45),
            "updated_at": now - timedelta(days=5),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Data Insights Assistant",
            "description": "Helps analyze datasets, generate reports, and provide actionable business insights from your data.",
            "icon": "chart",
            "status": "published",
            "instructions": templates[1]["content"],
            "template_id": templates[1]["id"],
            "model_id": "gpt-4",
            "prompt_examples": ["Analyze this sales data", "What trends do you see?", "Create a summary report"],
            "temperature": 0.5,
            "max_tokens": 8192,
            "price": 49.99,
            "pricing_type": "subscription",
            "category_id": cat_ids[1],
            "seller_id": default_user_id,
            "completion_percentage": 100,
            "average_rating": 4.8,
            "review_count": 8,
            "sales_count": 23,
            "published_at": now - timedelta(days=20),
            "created_at": now - timedelta(days=35),
            "updated_at": now - timedelta(days=2),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Blog Writer",
            "description": "Creates engaging blog posts, articles, and marketing content tailored to your brand voice.",
            "icon": "pencil",
            "status": "published",
            "instructions": templates[0]["content"],
            "template_id": templates[0]["id"],
            "model_id": "gpt-3.5-turbo",
            "prompt_examples": ["Write a blog post about AI", "Create social media content", "Draft a newsletter"],
            "temperature": 0.8,
            "max_tokens": 4096,
            "price": 0,
            "pricing_type": "free",
            "category_id": cat_ids[2],
            "seller_id": default_user_id,
            "completion_percentage": 100,
            "average_rating": 4.2,
            "review_count": 25,
            "sales_count": 156,
            "published_at": now - timedelta(days=60),
            "created_at": now - timedelta(days=75),
            "updated_at": now - timedelta(days=10),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Code Review Helper",
            "description": "Reviews code, suggests improvements, and helps with debugging across multiple programming languages.",
            "icon": "code",
            "status": "draft",
            "instructions": "You are a code review assistant. Review code for bugs, performance issues, and best practices.",
            "template_id": None,
            "model_id": "gpt-4",
            "prompt_examples": ["Review this Python code", "Find bugs in this function"],
            "temperature": 0.3,
            "max_tokens": 8192,
            "price": 19.99,
            "pricing_type": "one_time",
            "category_id": cat_ids[3],
            "seller_id": default_user_id,
            "completion_percentage": 65,
            "average_rating": 0,
            "review_count": 0,
            "sales_count": 0,
            "published_at": None,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
        },
    ]
    for agent in agents:
        store["agents"][agent["id"]] = agent
    
    # Create sample orders and purchased agents
    published_agents = [a for a in agents if a["status"] == "published"]
    for i, agent in enumerate(published_agents[:2]):
        order_id = str(uuid.uuid4())
        order = {
            "id": order_id,
            "order_number": f"ORD-{i+1:06d}",
            "agent_id": agent["id"],
            "buyer_id": default_user_id,
            "seller_id": default_user_id,
            "amount": agent["price"],
            "status": "completed",
            "pricing_type": agent["pricing_type"],
            "completed_at": now - timedelta(days=10-i),
            "created_at": now - timedelta(days=10-i),
        }
        store["orders"][order_id] = order
        
        purchased_id = str(uuid.uuid4())
        purchased = {
            "id": purchased_id,
            "agent_id": agent["id"],
            "order_id": order_id,
            "buyer_id": default_user_id,
            "access_status": "active",
            "usage_count": 5 + i * 3,
            "last_used_at": now - timedelta(hours=i+1),
            "expires_at": None,
            "purchased_at": now - timedelta(days=10-i),
        }
        store["purchased_agents"][purchased_id] = purchased
    
    # Create sample reviews
    for agent in published_agents:
        review_id = str(uuid.uuid4())
        review = {
            "id": review_id,
            "agent_id": agent["id"],
            "user_id": default_user_id,
            "rating": 5,
            "title": "Excellent agent!",
            "content": "This agent has been incredibly helpful for my workflow. Highly recommended!",
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=5),
        }
        store["reviews"][review_id] = review
    
    # Create sample notifications
    notifications = [
        {
            "id": str(uuid.uuid4()),
            "user_id": default_user_id,
            "type": "sale",
            "title": "New Sale!",
            "message": "Your agent 'Customer Support Pro' was purchased.",
            "is_read": False,
            "data": {"agent_id": agents[0]["id"]},
            "created_at": now - timedelta(hours=2),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": default_user_id,
            "type": "review",
            "title": "New Review",
            "message": "Your agent received a 5-star review!",
            "is_read": True,
            "data": {"agent_id": agents[1]["id"]},
            "created_at": now - timedelta(days=1),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": default_user_id,
            "type": "system",
            "title": "Welcome to AI Marketplace",
            "message": "Get started by creating your first AI agent!",
            "is_read": True,
            "data": None,
            "created_at": now - timedelta(days=7),
        },
    ]
    for notif in notifications:
        store["notifications"][notif["id"]] = notif
    
    # Create sample project
    project_id = str(uuid.uuid4())
    store["projects"][project_id] = {
        "id": project_id,
        "user_id": default_user_id,
        "name": "Customer Service Automation",
        "description": "Project for automating customer support workflows",
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create sample worklist items
    worklist_items = [
        {
            "id": str(uuid.uuid4()),
            "user_id": default_user_id,
            "title": "Review new agent submission",
            "description": "Review the Code Review Helper agent before publishing",
            "type": "agent_review",
            "status": "pending",
            "priority": "high",
            "related_entity_id": agents[3]["id"],
            "related_entity_type": "agent",
            "due_date": now + timedelta(days=2),
            "created_at": now - timedelta(hours=5),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": default_user_id,
            "title": "Process pending order",
            "description": "Complete the order fulfillment process",
            "type": "order_pending",
            "status": "in_progress",
            "priority": "medium",
            "related_entity_id": None,
            "related_entity_type": "order",
            "due_date": now + timedelta(days=1),
            "created_at": now - timedelta(days=1),
        },
    ]
    for item in worklist_items:
        store["worklist_items"][item["id"]] = item