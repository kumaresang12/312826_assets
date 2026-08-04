import uuid
import hashlib
import secrets
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from fastapi.responses import StreamingResponse
import io
from src.schemas import *
from src.database import get_store

# Collection names
REQUESTS_COLLECTION = "requests"
COMMENTS_COLLECTION = "comments"
ATTACHMENTS_COLLECTION = "attachments"
CATEGORIES_COLLECTION = "categories"
USERS_COLLECTION = "users"
SLA_POLICIES_COLLECTION = "sla_policies"

def _hash_password(password: str) -> str:
    """Hash a password with salt."""
    salt = secrets.token_hex(16)
    pwd_hash = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 100000)
    return f"{salt}:{pwd_hash.hex()}"

def _verify_password(password: str, password_hash: str) -> bool:
    """Verify a password against its hash."""
    try:
        salt, stored_hash = password_hash.split(':')
        pwd_hash = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 100000)
        return pwd_hash.hex() == stored_hash
    except ValueError:
        return False

def _next_request_number(store: dict[str, Any]) -> str:
    """Generate next sequential request number."""
    count = len(store[REQUESTS_COLLECTION])
    return f"REQ-{count + 1:04d}"

def _get_sla_status(due_date: Optional[datetime]) -> str:
    """Calculate SLA status based on due date."""
    if not due_date:
        return "on_time"
    
    now = datetime.utcnow()
    hours_until_due = (due_date - now).total_seconds() / 3600
    
    if hours_until_due > 4:
        return "on_time"
    elif hours_until_due > 0:
        return "at_risk"
    else:
        return "overdue"

def _calculate_due_date(store: dict[str, Any], category_id: str, priority: str, created_at: datetime) -> Optional[datetime]:
    """Calculate due date based on SLA policy."""
    sla_policies = list(store[SLA_POLICIES_COLLECTION].values())
    matching_policy = None
    
    for policy in sla_policies:
        if (policy["category_id"] == category_id and 
            policy["priority"] == priority and 
            policy["is_active"]):
            matching_policy = policy
            break
    
    if matching_policy:
        return created_at + timedelta(hours=matching_policy["resolution_time_hours"])
    return None

def _enrich_user(user_data: dict) -> dict:
    """Add computed fields to user data."""
    enriched = user_data.copy()
    enriched["full_name"] = f"{user_data['first_name']} {user_data['last_name']}"
    return enriched

def _enrich_category(store: dict[str, Any], category_data: dict) -> dict:
    """Add computed fields to category data."""
    enriched = category_data.copy()
    requests = list(store[REQUESTS_COLLECTION].values())
    enriched["request_count"] = sum(1 for req in requests 
                                   if req["category_id"] == category_data["id"] 
                                   and req["status"] != "closed")
    return enriched

def _enrich_request(store: dict[str, Any], request_data: dict) -> dict:
    """Add computed fields and relationships to request data."""
    enriched = request_data.copy()
    
    # Get category
    category = store[CATEGORIES_COLLECTION].get(request_data["category_id"])
    if category:
        enriched["category"] = _enrich_category(store, category)
    
    # Get requester
    requester = store[USERS_COLLECTION].get(request_data["requester_id"])
    if requester:
        enriched["requester"] = _enrich_user(requester)
    
    # Get assigned user
    if request_data.get("assigned_to"):
        assigned_user = store[USERS_COLLECTION].get(request_data["assigned_to"])
        if assigned_user:
            enriched["assigned_to"] = _enrich_user(assigned_user)
        else:
            enriched["assigned_to"] = None
    else:
        enriched["assigned_to"] = None
    
    # Calculate SLA status
    enriched["sla_status"] = _get_sla_status(request_data.get("due_date"))
    
    # Get attachments
    attachments = []
    for attachment in store[ATTACHMENTS_COLLECTION].values():
        if attachment["request_id"] == request_data["id"]:
            att_enriched = attachment.copy()
            att_enriched["download_url"] = f"/api/v1/attachments/{attachment['id']}/download"
            
            # Get uploaded_by user
            uploader = store[USERS_COLLECTION].get(attachment["uploaded_by"])
            if uploader:
                att_enriched["uploaded_by"] = _enrich_user(uploader)
            
            attachments.append(att_enriched)
    
    enriched["attachments"] = attachments
    
    return enriched

def _enrich_comment(store: dict[str, Any], comment_data: dict) -> dict:
    """Add relationships to comment data."""
    enriched = comment_data.copy()
    
    # Get author
    author = store[USERS_COLLECTION].get(comment_data["author_id"])
    if author:
        enriched["author"] = _enrich_user(author)
    
    return enriched

def _enrich_sla_policy(store: dict[str, Any], sla_policy_data: dict) -> dict:
    """Add relationships to SLA policy data."""
    enriched = sla_policy_data.copy()
    
    # Get category
    category = store[CATEGORIES_COLLECTION].get(sla_policy_data["category_id"])
    if category:
        enriched["category"] = _enrich_category(store, category)
    
    return enriched

# Auth functions
def authenticate_user(store: dict[str, Any], data: LoginRequest) -> dict:
    """Authenticate user login."""
    users = list(store[USERS_COLLECTION].values())
    user = None
    
    for u in users:
        if u["email"] == data.email and u["is_active"]:
            if _verify_password(data.password, u["password_hash"]):
                user = u
                break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Update last login
    user["last_login"] = datetime.utcnow()
    
    # Generate token (simple implementation)
    token = secrets.token_urlsafe(32)
    
    return {
        "user": _enrich_user(user),
        "token": token
    }

# User functions
def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    """Create a new user."""
    # Check email uniqueness
    existing_users = list(store[USERS_COLLECTION].values())
    if any(u["email"] == data.email for u in existing_users):
        raise HTTPException(status_code=422, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "is_active": data.is_active,
        "last_login": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    return _enrich_user(user)

def get_users(store: dict[str, Any], role: Optional[str] = None, search: Optional[str] = None) -> List[dict]:
    """Get filtered list of users."""
    users = list(store[USERS_COLLECTION].values())
    
    # Filter by role
    if role:
        users = [u for u in users if u["role"] == role]
    
    # Search filter
    if search:
        search_lower = search.lower()
        users = [u for u in users if (
            search_lower in u["first_name"].lower() or
            search_lower in u["last_name"].lower() or
            search_lower in u["email"].lower()
        )]
    
    # Sort by name
    users.sort(key=lambda u: f"{u['first_name']} {u['last_name']}")
    
    return [_enrich_user(u) for u in users]

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    user = store[USERS_COLLECTION].get(user_id)
    return _enrich_user(user) if user else None

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    """Update user."""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Check email uniqueness if changing email
    if data.email and data.email != user["email"]:
        existing_users = list(store[USERS_COLLECTION].values())
        if any(u["email"] == data.email and u["id"] != user_id for u in existing_users):
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return _enrich_user(user)

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    """Delete user."""
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Check if user has assigned requests
    requests = list(store[REQUESTS_COLLECTION].values())
    if any(req.get("assigned_to") == user_id for req in requests):
        raise HTTPException(status_code=422, detail="Cannot delete user with assigned requests")
    
    del store[USERS_COLLECTION][user_id]
    return True

# Category functions
def create_category(store: dict[str, Any], data: CreateCategoryRequest) -> dict:
    """Create a new category."""
    # Check name uniqueness
    existing_categories = list(store[CATEGORIES_COLLECTION].values())
    if any(c["name"] == data.name for c in existing_categories):
        raise HTTPException(status_code=422, detail="Category name already exists")
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    category = {
        "id": category_id,
        "name": data.name,
        "description": data.description,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now
    }
    
    store[CATEGORIES_COLLECTION][category_id] = category
    return _enrich_category(store, category)

def get_categories(store: dict[str, Any]) -> List[dict]:
    """Get all active categories."""
    categories = [c for c in store[CATEGORIES_COLLECTION].values() if c["is_active"]]
    categories.sort(key=lambda c: c["name"])
    return [_enrich_category(store, c) for c in categories]

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    """Get category by ID."""
    category = store[CATEGORIES_COLLECTION].get(category_id)
    return _enrich_category(store, category) if category else None

def update_category(store: dict[str, Any], category_id: str, data: UpdateCategoryRequest) -> Optional[dict]:
    """Update category."""
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    # Check name uniqueness if changing name
    if data.name and data.name != category["name"]:
        existing_categories = list(store[CATEGORIES_COLLECTION].values())
        if any(c["name"] == data.name and c["id"] != category_id for c in existing_categories):
            raise HTTPException(status_code=422, detail="Category name already exists")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        category[field] = value
    
    category["updated_at"] = datetime.utcnow()
    return _enrich_category(store, category)

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    """Delete category."""
    if category_id not in store[CATEGORIES_COLLECTION]:
        return False
    
    # Check if category has active requests
    requests = list(store[REQUESTS_COLLECTION].values())
    active_requests = [req for req in requests if req["category_id"] == category_id and req["status"] != "closed"]
    if active_requests:
        raise HTTPException(status_code=422, detail="Cannot delete category with active requests")
    
    del store[CATEGORIES_COLLECTION][category_id]
    return True

# Request functions
def create_request(store: dict[str, Any], data: CreateRequestRequest) -> dict:
    """Create a new service request."""
    # Validate category exists
    if data.category_id not in store[CATEGORIES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Category not found")
    
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate due date from SLA policy if not provided
    due_date = data.due_date
    if not due_date:
        due_date = _calculate_due_date(store, data.category_id, data.priority, now)
    
    # For demo purposes, use first admin/agent as requester
    users = list(store[USERS_COLLECTION].values())
    requester = next((u for u in users if u["role"] in ["admin", "agent"]), None)
    if not requester:
        raise HTTPException(status_code=422, detail="No valid requester found")
    
    request = {
        "id": request_id,
        "request_number": _next_request_number(store),
        "title": data.title,
        "description": data.description,
        "status": "open",
        "priority": data.priority,
        "category_id": data.category_id,
        "requester_id": requester["id"],
        "assigned_to": None,
        "due_date": due_date,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[REQUESTS_COLLECTION][request_id] = request
    return _enrich_request(store, request)

def get_requests(store: dict[str, Any], status: Optional[str] = None, priority: Optional[str] = None,
                category_id: Optional[str] = None, assigned_to: Optional[str] = None,
                search: Optional[str] = None, page: int = 1, page_size: int = 20,
                sort_by: Optional[str] = None, order: str = "desc") -> dict:
    """Get paginated and filtered list of requests."""
    requests = list(store[REQUESTS_COLLECTION].values())
    
    # Apply filters
    if status:
        requests = [r for r in requests if r["status"] == status]
    
    if priority:
        requests = [r for r in requests if r["priority"] == priority]
    
    if category_id:
        requests = [r for r in requests if r["category_id"] == category_id]
    
    if assigned_to:
        requests = [r for r in requests if r.get("assigned_to") == assigned_to]
    
    # Search filter
    if search:
        search_lower = search.lower()
        requests = [r for r in requests if (
            search_lower in r["title"].lower() or
            search_lower in r["description"].lower()
        )]
    
    # Sort
    if not sort_by:
        sort_by = "created_at"
    
    reverse = (order == "desc")
    requests.sort(key=lambda r: r.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(requests)
    start = (page - 1) * page_size
    paginated = requests[start:start + page_size]
    
    return {
        "items": [_enrich_request(store, r) for r in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    """Get request by ID."""
    request = store[REQUESTS_COLLECTION].get(request_id)
    return _enrich_request(store, request) if request else None

def update_request(store: dict[str, Any], request_id: str, data: UpdateRequestRequest) -> Optional[dict]:
    """Update service request."""
    request = store[REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    # Validate assigned_to user exists and has correct role
    if data.assigned_to:
        assigned_user = store[USERS_COLLECTION].get(data.assigned_to)
        if not assigned_user:
            raise HTTPException(status_code=404, detail="Assigned user not found")
        if assigned_user["role"] not in ["admin", "agent"]:
            raise HTTPException(status_code=422, detail="Only admin/agent users can be assigned")
    
    # Track status change for resolved_at
    old_status = request["status"]
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        request[field] = value
    
    # Set resolved_at when status changes to resolved
    if data.status == "resolved" and old_status != "resolved":
        request["resolved_at"] = datetime.utcnow()
    elif data.status and data.status != "resolved":
        request["resolved_at"] = None
    
    request["updated_at"] = datetime.utcnow()
    return _enrich_request(store, request)

def delete_request(store: dict[str, Any], request_id: str) -> bool:
    """Delete service request."""
    if request_id not in store[REQUESTS_COLLECTION]:
        return False
    
    # Delete associated comments and attachments
    comments_to_delete = [c_id for c_id, c in store[COMMENTS_COLLECTION].items() 
                         if c["request_id"] == request_id]
    for c_id in comments_to_delete:
        del store[COMMENTS_COLLECTION][c_id]
    
    attachments_to_delete = [a_id for a_id, a in store[ATTACHMENTS_COLLECTION].items() 
                           if a["request_id"] == request_id]
    for a_id in attachments_to_delete:
        del store[ATTACHMENTS_COLLECTION][a_id]
    
    del store[REQUESTS_COLLECTION][request_id]
    return True

def bulk_update_requests(store: dict[str, Any], request_ids: List[str], 
                        status: str, assigned_to: Optional[str] = None) -> dict:
    """Bulk update request status and assignment."""
    # Validate all request IDs exist
    for request_id in request_ids:
        if request_id not in store[REQUESTS_COLLECTION]:
            raise HTTPException(status_code=404, detail=f"Request {request_id} not found")
    
    # Validate assigned user if provided
    if assigned_to and assigned_to not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Assigned user not found")
    
    # Limit bulk operations
    if len(request_ids) > 100:
        raise HTTPException(status_code=422, detail="Bulk operations limited to 100 requests")
    
    updated_count = 0
    now = datetime.utcnow()
    
    for request_id in request_ids:
        request = store[REQUESTS_COLLECTION][request_id]
        old_status = request["status"]
        
        request["status"] = status
        if assigned_to:
            request["assigned_to"] = assigned_to
        
        # Set resolved_at when status changes to resolved
        if status == "resolved" and old_status != "resolved":
            request["resolved_at"] = now
        elif status != "resolved":
            request["resolved_at"] = None
            
        request["updated_at"] = now
        updated_count += 1
    
    return {"updated_count": updated_count}

# Comment functions
def create_comment(store: dict[str, Any], request_id: str, data: CreateCommentRequest) -> dict:
    """Add comment to request."""
    # Validate request exists
    if request_id not in store[REQUESTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Request not found")
    
    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # For demo purposes, use first admin as author
    users = list(store[USERS_COLLECTION].values())
    author = next((u for u in users if u["role"] == "admin"), None)
    if not author:
        raise HTTPException(status_code=422, detail="No valid author found")
    
    comment = {
        "id": comment_id,
        "request_id": request_id,
        "author_id": author["id"],
        "content": data.content,
        "visibility": data.visibility,
        "created_at": now
    }
    
    store[COMMENTS_COLLECTION][comment_id] = comment
    return _enrich_comment(store, comment)

def get_request_comments(store: dict[str, Any], request_id: str) -> List[dict]:
    """Get all comments for a request."""
    comments = [c for c in store[COMMENTS_COLLECTION].values() 
               if c["request_id"] == request_id]
    comments.sort(key=lambda c: c["created_at"])
    return [_enrich_comment(store, c) for c in comments]

# Attachment functions
async def upload_attachment(store: dict[str, Any], request_id: str, file: UploadFile) -> dict:
    """Upload attachment to request."""
    # Validate request exists
    if request_id not in store[REQUESTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Validate file size (5MB limit)
    max_size = 5 * 1024 * 1024
    content = await file.read()
    if len(content) > max_size:
        raise HTTPException(status_code=422, detail="File size exceeds 5MB limit")
    
    # Check attachment limit per request
    existing_attachments = [a for a in store[ATTACHMENTS_COLLECTION].values() 
                          if a["request_id"] == request_id]
    if len(existing_attachments) >= 3:
        raise HTTPException(status_code=422, detail="Maximum 3 attachments per request")
    
    attachment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # For demo purposes, use first admin as uploader
    users = list(store[USERS_COLLECTION].values())
    uploader = next((u for u in users if u["role"] == "admin"), None)
    if not uploader:
        raise HTTPException(status_code=422, detail="No valid uploader found")
    
    attachment = {
        "id": attachment_id,
        "request_id": request_id,
        "filename": file.filename or "unknown",
        "file_size": len(content),
        "content_type": file.content_type or "application/octet-stream",
        "file_path": f"/uploads/{attachment_id}",
        "uploaded_by": uploader["id"],
        "created_at": now
    }
    
    store[ATTACHMENTS_COLLECTION][attachment_id] = attachment
    
    # Return enriched attachment
    enriched = attachment.copy()
    enriched["download_url"] = f"/api/v1/attachments/{attachment_id}/download"
    enriched["uploaded_by"] = _enrich_user(uploader)
    
    return enriched

# SLA Policy functions
def create_sla_policy(store: dict[str, Any], data: CreateSLAPolicyRequest) -> dict:
    """Create SLA policy."""
    # Validate category exists
    if data.category_id not in store[CATEGORIES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check for existing policy with same category+priority
    existing_policies = list(store[SLA_POLICIES_COLLECTION].values())
    if any(p["category_id"] == data.category_id and p["priority"] == data.priority 
           and p["is_active"] for p in existing_policies):
        raise HTTPException(status_code=422, detail="SLA policy already exists for this category and priority")
    
    policy_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    policy = {
        "id": policy_id,
        "name": data.name,
        "category_id": data.category_id,
        "priority": data.priority,
        "response_time_hours": data.response_time_hours,
        "resolution_time_hours": data.resolution_time_hours,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now
    }
    
    store[SLA_POLICIES_COLLECTION][policy_id] = policy
    return _enrich_sla_policy(store, policy)

def get_sla_policies(store: dict[str, Any]) -> List[dict]:
    """Get all SLA policies."""
    policies = list(store[SLA_POLICIES_COLLECTION].values())
    policies.sort(key=lambda p: p["name"])
    return [_enrich_sla_policy(store, p) for p in policies]

def update_sla_policy(store: dict[str, Any], policy_id: str, data: UpdateSLAPolicyRequest) -> Optional[dict]:
    """Update SLA policy."""
    policy = store[SLA_POLICIES_COLLECTION].get(policy_id)
    if not policy:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        policy[field] = value
    
    policy["updated_at"] = datetime.utcnow()
    return _enrich_sla_policy(store, policy)

def delete_sla_policy(store: dict[str, Any], policy_id: str) -> bool:
    """Delete SLA policy."""
    if policy_id not in store[SLA_POLICIES_COLLECTION]:
        return False
    
    del store[SLA_POLICIES_COLLECTION][policy_id]
    return True

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    requests = list(store[REQUESTS_COLLECTION].values())
    
    total_requests = len(requests)
    open_requests = sum(1 for r in requests if r["status"] == "open")
    
    # Calculate overdue requests
    now = datetime.utcnow()
    overdue_requests = sum(1 for r in requests 
                          if r.get("due_date") and r["due_date"] < now and r["status"] != "closed")
    
    # Calculate resolved today
    today = date.today()
    resolved_today = sum(1 for r in requests 
                        if (r.get("resolved_at") and 
                            r["resolved_at"].date() == today))
    
    # Calculate average resolution time
    resolved_requests = [r for r in requests if r.get("resolved_at")]
    avg_resolution_time = None
    if resolved_requests:
        total_time = sum((r["resolved_at"] - r["created_at"]).total_seconds() / 3600 
                        for r in resolved_requests)
        avg_resolution_time = total_time / len(resolved_requests)
    
    # Calculate SLA compliance
    sla_compliance = None
    if requests:
        on_time_count = sum(1 for r in requests if _get_sla_status(r.get("due_date")) == "on_time")
        sla_compliance = (on_time_count / total_requests) * 100
    
    return {
        "total_requests": total_requests,
        "open_requests": open_requests,
        "overdue_requests": overdue_requests,
        "resolved_today": resolved_today,
        "avg_resolution_time": avg_resolution_time,
        "sla_compliance": sla_compliance
    }

# Report functions
def get_request_reports(store: dict[str, Any], start_date: Optional[str] = None,
                       end_date: Optional[str] = None, group_by: Optional[str] = None,
                       category_id: Optional[str] = None) -> dict:
    """Get request analytics data."""
    requests = list(store[REQUESTS_COLLECTION].values())
    
    # Filter by date range if provided
    if start_date or end_date:
        if start_date:
            start = datetime.fromisoformat(start_date)
            requests = [r for r in requests if r["created_at"] >= start]
        if end_date:
            end = datetime.fromisoformat(end_date)
            requests = [r for r in requests if r["created_at"] <= end]
    
    # Filter by category
    if category_id:
        requests = [r for r in requests if r["category_id"] == category_id]
    
    # Calculate summary stats
    total_requests = len(requests)
    resolved_requests = sum(1 for r in requests if r.get("resolved_at"))
    
    avg_resolution_time = None
    if resolved_requests > 0:
        resolved_reqs = [r for r in requests if r.get("resolved_at")]
        total_time = sum((r["resolved_at"] - r["created_at"]).total_seconds() / 3600 
                        for r in resolved_reqs)
        avg_resolution_time = total_time / len(resolved_reqs)
    
    sla_compliance = None
    if total_requests > 0:
        on_time_count = sum(1 for r in requests if _get_sla_status(r.get("due_date")) == "on_time")
        sla_compliance = (on_time_count / total_requests) * 100
    
    # Generate trends (simplified - daily for last 7 days)
    trends = []
    if group_by in [None, "day"]:
        today = date.today()
        for i in range(7):
            trend_date = today - timedelta(days=i)
            created_count = sum(1 for r in requests if r["created_at"].date() == trend_date)
            resolved_count = sum(1 for r in requests 
                               if r.get("resolved_at") and r["resolved_at"].date() == trend_date)
            trends.append({
                "date": trend_date.isoformat(),
                "requests_created": created_count,
                "requests_resolved": resolved_count
            })
    
    # Category breakdown
    categories = {}
    for request in requests:
        cat_id = request["category_id"]
        category = store[CATEGORIES_COLLECTION].get(cat_id)
        if category:
            cat_name = category["name"]
            categories[cat_name] = categories.get(cat_name, 0) + 1
    
    by_category = [{"category_name": name, "request_count": count} 
                   for name, count in categories.items()]
    
    return {
        "summary": {
            "total_requests": total_requests,
            "resolved_requests": resolved_requests,
            "avg_resolution_time": avg_resolution_time,
            "sla_compliance": sla_compliance
        },
        "trends": trends,
        "by_category": by_category
    }

def export_reports(store: dict[str, Any], format: Optional[str] = None,
                  start_date: Optional[str] = None, end_date: Optional[str] = None):
    """Export report data."""
    # Get report data
    report_data = get_request_reports(store, start_date, end_date)
    
    # Generate CSV content
    csv_content = "Date,Requests Created,Requests Resolved\n"
    for trend in report_data["trends"]:
        csv_content += f"{trend['date']},{trend['requests_created']},{trend['requests_resolved']}\n"
    
    # Return as streaming response
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=report.csv"}
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        admin_user = create_user(store, CreateUserRequest(
            email="admin@company.com",
            password="admin123",
            first_name="System",
            last_name="Administrator",
            role="admin"
        ))
        
        agent_user = create_user(store, CreateUserRequest(
            email="agent@company.com", 
            password="agent123",
            first_name="Support",
            last_name="Agent",
            role="agent"
        ))
        
        employee_user = create_user(store, CreateUserRequest(
            email="employee@company.com",
            password="employee123", 
            first_name="John",
            last_name="Employee",
            role="employee"
        ))
    
    # Seed categories
    if not store[CATEGORIES_COLLECTION]:
        it_category = create_category(store, CreateCategoryRequest(
            name="IT Support",
            description="Information technology support requests"
        ))
        
        hr_category = create_category(store, CreateCategoryRequest(
            name="Human Resources",
            description="HR related requests and inquiries"
        ))
        
        facilities_category = create_category(store, CreateCategoryRequest(
            name="Facilities",
            description="Building and facilities management requests"
        ))
    
    # Seed SLA policies
    if not store[SLA_POLICIES_COLLECTION]:
        categories = list(store[CATEGORIES_COLLECTION].values())
        if categories:
            create_sla_policy(store, CreateSLAPolicyRequest(
                name="IT Critical Response",
                category_id=categories[0]["id"],
                priority="critical",
                response_time_hours=1,
                resolution_time_hours=4
            ))
            
            create_sla_policy(store, CreateSLAPolicyRequest(
                name="HR Standard Response", 
                category_id=categories[1]["id"] if len(categories) > 1 else categories[0]["id"],
                priority="medium",
                response_time_hours=24,
                resolution_time_hours=72
            ))
    
    # Seed requests
    if not store[REQUESTS_COLLECTION]:
        categories = list(store[CATEGORIES_COLLECTION].values())
        if categories:
            create_request(store, CreateRequestRequest(
                title="Laptop Performance Issues",
                description="My laptop has been running very slowly lately. Applications take forever to load.",
                category_id=categories[0]["id"],
                priority="high"
            ))
            
            create_request(store, CreateRequestRequest(
                title="Password Reset Request",
                description="I forgot my domain password and need it reset to access company systems.",
                category_id=categories[0]["id"], 
                priority="medium"
            ))
            
            if len(categories) > 1:
                create_request(store, CreateRequestRequest(
                    title="New Employee Onboarding",
                    description="Need to setup workspace and accounts for new hire starting Monday.",
                    category_id=categories[1]["id"],
                    priority="medium" 
                ))
            
            if len(categories) > 2:
                create_request(store, CreateRequestRequest(
                    title="Office Temperature Control",
                    description="The AC in conference room B is not working properly, room is too warm.",
                    category_id=categories[2]["id"],
                    priority="low"
                ))