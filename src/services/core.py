import uuid
import hashlib
from datetime import datetime, timedelta, date
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    RequestCreate,
    RequestUpdate,
    BulkUpdateRequest,
    CommentCreate,
    CommentUpdate,
    CategoryCreate,
    CategoryUpdate,
    UserCreate,
    UserUpdate,
    SlaRuleCreate,
    SlaRuleUpdate,
    SettingsUpdate,
)


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_ticket_id(store: dict[str, Any]) -> str:
    year = datetime.utcnow().year
    requests = store["requests"].values()
    year_requests = [r for r in requests if r.get("ticket_id", "").startswith(f"REQ-{year}-")]
    count = len(year_requests) + 1
    return f"REQ-{year}-{count:04d}"


def _compute_sla_status(store: dict[str, Any], request_data: dict) -> str:
    priority = request_data.get("priority")
    created_at = request_data.get("created_at")
    status = request_data.get("status")
    
    if status in ["resolved", "closed"]:
        return "on_track"
    
    sla_rule = None
    for rule in store["sla_rules"].values():
        if rule.get("priority") == priority:
            sla_rule = rule
            break
    
    if not sla_rule:
        return "on_track"
    
    resolution_hours = sla_rule.get("resolution_hours", 24)
    
    if isinstance(created_at, str):
        created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00").replace("+00:00", ""))
    
    elapsed_hours = (datetime.utcnow() - created_at).total_seconds() / 3600
    threshold_80 = resolution_hours * 0.8
    
    if elapsed_hours > resolution_hours:
        return "breached"
    elif elapsed_hours > threshold_80:
        return "at_risk"
    return "on_track"


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> Optional[str]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    return user.get("name") if user else None


def _get_category_name(store: dict[str, Any], category_id: str) -> str:
    category = store["categories"].get(category_id)
    return category.get("name") if category else ""


def _enrich_request(store: dict[str, Any], request_data: dict) -> dict:
    return {
        **request_data,
        "category_name": _get_category_name(store, request_data.get("category_id", "")),
        "requester_name": _get_user_name(store, request_data.get("requester_id")) or "",
        "assignee_name": _get_user_name(store, request_data.get("assignee_id")),
        "sla_status": _compute_sla_status(store, request_data),
    }


def _create_activity_log(
    store: dict[str, Any],
    request_id: str,
    user_id: str,
    action: str,
    field_changed: Optional[str] = None,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log_entry = {
        "id": log_id,
        "request_id": request_id,
        "user_id": user_id,
        "action": action,
        "field_changed": field_changed,
        "old_value": old_value,
        "new_value": new_value,
        "created_at": now,
    }
    store["activity_logs"][log_id] = log_entry
    return log_entry


def _can_edit_comment(comment: dict) -> bool:
    created_at = comment.get("created_at")
    if isinstance(created_at, str):
        created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00").replace("+00:00", ""))
    return datetime.utcnow() < created_at + timedelta(minutes=15)


def _enrich_comment(store: dict[str, Any], comment: dict) -> dict:
    return {
        **comment,
        "author_name": _get_user_name(store, comment.get("author_id")) or "",
        "can_edit": _can_edit_comment(comment),
    }


def _enrich_activity_log(store: dict[str, Any], log: dict) -> dict:
    return {
        **log,
        "user_name": _get_user_name(store, log.get("user_id")) or "",
    }


# Authentication
def login(store: dict[str, Any], email: str, password: str, role: str) -> Optional[dict]:
    password_hash = _hash_password(password)
    for user in store["users"].values():
        if (
            user.get("email") == email
            and user.get("password_hash") == password_hash
            and user.get("role") == role
            and user.get("is_active", True)
        ):
            token = str(uuid.uuid4())
            return {
                "user": user,
                "token": token,
            }
    return None


# Dashboard
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    requests = list(store["requests"].values())
    total = len(requests)
    open_statuses = ["new", "in_progress", "pending"]
    open_requests = [r for r in requests if r.get("status") in open_statuses]
    resolved_requests = [r for r in requests if r.get("status") == "resolved"]
    
    # Calculate avg resolution time
    resolution_times = []
    for r in requests:
        if r.get("status") in ["resolved", "closed"]:
            created = r.get("created_at")
            updated = r.get("updated_at")
            if created and updated:
                if isinstance(created, str):
                    created = datetime.fromisoformat(created.replace("Z", "+00:00").replace("+00:00", ""))
                if isinstance(updated, str):
                    updated = datetime.fromisoformat(updated.replace("Z", "+00:00").replace("+00:00", ""))
                hours = (updated - created).total_seconds() / 3600
                resolution_times.append(hours)
    
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0.0
    
    # Status distribution
    status_counts = {}
    for r in requests:
        status = r.get("status", "unknown")
        status_counts[status] = status_counts.get(status, 0) + 1
    
    status_distribution = [{"status": k, "count": v} for k, v in status_counts.items()]
    
    # Weekly trends (last 12 weeks)
    now = datetime.utcnow()
    weekly_trends = []
    for i in range(11, -1, -1):
        week_start = now - timedelta(weeks=i+1)
        week_end = now - timedelta(weeks=i)
        week_label = week_start.strftime("%Y-W%W")
        
        created_count = 0
        resolved_count = 0
        for r in requests:
            created_at = r.get("created_at")
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00").replace("+00:00", ""))
            if created_at and week_start <= created_at < week_end:
                created_count += 1
            if r.get("status") in ["resolved", "closed"]:
                updated_at = r.get("updated_at")
                if isinstance(updated_at, str):
                    updated_at = datetime.fromisoformat(updated_at.replace("Z", "+00:00").replace("+00:00", ""))
                if updated_at and week_start <= updated_at < week_end:
                    resolved_count += 1
        
        weekly_trends.append({
            "week": week_label,
            "created": created_count,
            "resolved": resolved_count,
        })
    
    # Recent requests (5 most recent)
    sorted_requests = sorted(requests, key=lambda x: x.get("created_at", ""), reverse=True)[:5]
    recent = [_enrich_request(store, r) for r in sorted_requests]
    
    return {
        "total_requests": total,
        "open_requests": len(open_requests),
        "resolved_requests": len(resolved_requests),
        "avg_resolution_hours": round(avg_resolution, 2),
        "total_trend": 0.0,
        "open_trend": 0.0,
        "resolved_trend": 0.0,
        "avg_resolution_trend": 0.0,
        "status_distribution": status_distribution,
        "weekly_trends": weekly_trends,
        "recent_requests": recent,
    }


# Request Management
def create_request(store: dict[str, Any], data: RequestCreate) -> dict:
    # Verify category exists
    if data.category_id not in store["categories"]:
        return {"error": "Category not found", "status_code": 404}
    
    # Verify requester exists
    if data.requester_id not in store["users"]:
        return {"error": "Requester not found", "status_code": 404}
    
    # Verify assignee if provided
    if data.assignee_id:
        assignee = store["users"].get(data.assignee_id)
        if not assignee:
            return {"error": "Assignee not found", "status_code": 404}
        if assignee.get("role") not in ["agent", "admin"]:
            return {"error": "Assignee must be agent or admin", "status_code": 422}
    
    request_id = str(uuid.uuid4())
    now = datetime.utcnow()
    ticket_id = _generate_ticket_id(store)
    
    record = {
        "id": request_id,
        "ticket_id": ticket_id,
        "title": data.title,
        "description": data.description,
        "category_id": data.category_id,
        "sub_category": data.sub_category,
        "priority": data.priority,
        "status": "new",
        "due_date": data.due_date,
        "requester_id": data.requester_id,
        "assignee_id": data.assignee_id,
        "created_at": now,
        "updated_at": now,
    }
    store["requests"][request_id] = record
    
    # Create activity log
    _create_activity_log(store, request_id, data.requester_id, "created")
    
    return _enrich_request(store, record)


def get_requests(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    created_from: Optional[date] = None,
    created_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["requests"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("ticket_id", "")).lower()
            or search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Date range filter
    if created_from:
        items = [
            i for i in items
            if i.get("created_at") and (
                i["created_at"].date() if isinstance(i["created_at"], datetime) 
                else datetime.fromisoformat(str(i["created_at"]).replace("Z", "")).date()
            ) >= created_from
        ]
    if created_to:
        items = [
            i for i in items
            if i.get("created_at") and (
                i["created_at"].date() if isinstance(i["created_at"], datetime)
                else datetime.fromisoformat(str(i["created_at"]).replace("Z", "")).date()
            ) <= created_to
        ]
    
    # Sort
    priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"new": 0, "in_progress": 1, "pending": 2, "resolved": 3, "closed": 4}
    
    reverse = order == "desc"
    if sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority", ""), 99), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: status_order.get(i.get("status", ""), 99), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_request(store, r) for r in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store["requests"].get(request_id)
    if not record:
        return None
    
    # Get comments
    comments = [
        c for c in store["comments"].values()
        if c.get("request_id") == request_id
    ]
    comments.sort(key=lambda x: x.get("created_at", ""))
    enriched_comments = [_enrich_comment(store, c) for c in comments]
    
    # Get activity logs
    logs = [
        l for l in store["activity_logs"].values()
        if l.get("request_id") == request_id
    ]
    logs.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    enriched_logs = [_enrich_activity_log(store, l) for l in logs]
    
    enriched = _enrich_request(store, record)
    enriched["comments"] = enriched_comments
    enriched["activity_log"] = enriched_logs
    
    return enriched


def update_request(store: dict[str, Any], request_id: str, data: RequestUpdate) -> Optional[dict]:
    record = store["requests"].get(request_id)
    if not record:
        return None
    
    # Status workflow validation
    valid_transitions = {
        "new": ["in_progress"],
        "in_progress": ["pending", "resolved"],
        "pending": ["in_progress", "resolved"],
        "resolved": ["closed"],
        "closed": [],
    }
    
    current_status = record.get("status")
    if data.status and data.status != current_status:
        if data.status not in valid_transitions.get(current_status, []):
            return {"error": f"Cannot transition from {current_status} to {data.status}", "status_code": 422}
    
    # Verify category if changed
    if data.category_id and data.category_id not in store["categories"]:
        return {"error": "Category not found", "status_code": 404}
    
    # Verify assignee if changed
    if data.assignee_id:
        assignee = store["users"].get(data.assignee_id)
        if not assignee:
            return {"error": "Assignee not found", "status_code": 404}
        if assignee.get("role") not in ["agent", "admin"]:
            return {"error": "Assignee must be agent or admin", "status_code": 422}
    
    # Update fields and log changes
    update_data = data.model_dump(exclude_unset=True)
    user_id = record.get("assignee_id") or record.get("requester_id")
    
    for field, new_value in update_data.items():
        old_value = record.get(field)
        if old_value != new_value:
            _create_activity_log(
                store,
                request_id,
                user_id,
                "updated",
                field_changed=field,
                old_value=str(old_value) if old_value is not None else None,
                new_value=str(new_value) if new_value is not None else None,
            )
            record[field] = new_value
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_request(store, record)


def delete_request(store: dict[str, Any], request_id: str) -> bool:
    if request_id not in store["requests"]:
        return False
    
    # Delete cascading comments
    comments_to_delete = [
        cid for cid, c in store["comments"].items()
        if c.get("request_id") == request_id
    ]
    for cid in comments_to_delete:
        del store["comments"][cid]
    
    # Delete cascading activity logs
    logs_to_delete = [
        lid for lid, l in store["activity_logs"].items()
        if l.get("request_id") == request_id
    ]
    for lid in logs_to_delete:
        del store["activity_logs"][lid]
    
    del store["requests"][request_id]
    return True


def bulk_update_requests(store: dict[str, Any], data: BulkUpdateRequest) -> dict:
    updated_count = 0
    
    # Verify assignee if provided
    if data.assignee_id:
        assignee = store["users"].get(data.assignee_id)
        if not assignee:
            return {"error": "Assignee not found", "status_code": 404}
        if assignee.get("role") not in ["agent", "admin"]:
            return {"error": "Assignee must be agent or admin", "status_code": 422}
    
    for request_id in data.request_ids:
        record = store["requests"].get(request_id)
        if not record:
            continue
        
        user_id = record.get("assignee_id") or record.get("requester_id")
        
        if data.status:
            old_status = record.get("status")
            if old_status != data.status:
                _create_activity_log(
                    store,
                    request_id,
                    user_id,
                    "bulk_updated",
                    field_changed="status",
                    old_value=old_status,
                    new_value=data.status,
                )
                record["status"] = data.status
        
        if data.assignee_id:
            old_assignee = record.get("assignee_id")
            if old_assignee != data.assignee_id:
                _create_activity_log(
                    store,
                    request_id,
                    user_id,
                    "bulk_updated",
                    field_changed="assignee_id",
                    old_value=old_assignee,
                    new_value=data.assignee_id,
                )
                record["assignee_id"] = data.assignee_id
        
        record["updated_at"] = datetime.utcnow()
        updated_count += 1
    
    return {"updated_count": updated_count}


# Comments
def get_request_comments(store: dict[str, Any], request_id: str) -> Optional[List[dict]]:
    if request_id not in store["requests"]:
        return None
    
    comments = [
        c for c in store["comments"].values()
        if c.get("request_id") == request_id
    ]
    comments.sort(key=lambda x: x.get("created_at", ""))
    
    return [_enrich_comment(store, c) for c in comments]


def create_comment(store: dict[str, Any], request_id: str, data: CommentCreate) -> dict:
    if request_id not in store["requests"]:
        return {"error": "Request not found", "status_code": 404}
    
    if data.author_id not in store["users"]:
        return {"error": "Author not found", "status_code": 404}
    
    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": comment_id,
        "request_id": request_id,
        "author_id": data.author_id,
        "content": data.content,
        "is_internal": data.is_internal,
        "created_at": now,
        "updated_at": now,
    }
    store["comments"][comment_id] = record
    
    # Create activity log
    _create_activity_log(store, request_id, data.author_id, "comment_added")
    
    return _enrich_comment(store, record)


def update_comment(store: dict[str, Any], comment_id: str, data: CommentUpdate) -> Optional[dict]:
    record = store["comments"].get(comment_id)
    if not record:
        return None
    
    if not _can_edit_comment(record):
        return {"error": "Comment edit window expired (15 minutes)", "status_code": 422}
    
    record["content"] = data.content
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_comment(store, record)


def delete_comment(store: dict[str, Any], comment_id: str) -> Optional[Any]:
    record = store["comments"].get(comment_id)
    if not record:
        return None
    
    if not _can_edit_comment(record):
        return {"error": "Comment delete window expired (15 minutes)", "status_code": 422}
    
    del store["comments"][comment_id]
    return True


# Categories
def get_categories(store: dict[str, Any]) -> List[dict]:
    categories = list(store["categories"].values())
    categories.sort(key=lambda x: x.get("sort_order", 0))
    return categories


def create_category(store: dict[str, Any], data: CategoryCreate) -> dict:
    # Check unique name
    for cat in store["categories"].values():
        if cat.get("name") == data.name:
            return {"error": "Category name already exists", "status_code": 422}
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate sort_order if not provided
    sort_order = data.sort_order
    if sort_order is None:
        max_order = max([c.get("sort_order", 0) for c in store["categories"].values()], default=-1)
        sort_order = max_order + 1
    
    record = {
        "id": category_id,
        "name": data.name,
        "sub_categories": data.sub_categories or [],
        "sort_order": sort_order,
        "created_at": now,
        "updated_at": now,
    }
    store["categories"][category_id] = record
    
    return record


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    record = store["categories"].get(category_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name if changed
    if "name" in update_data and update_data["name"] != record.get("name"):
        for cat in store["categories"].values():
            if cat.get("id") != category_id and cat.get("name") == update_data["name"]:
                return {"error": "Category name already exists", "status_code": 422}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_category(store: dict[str, Any], category_id: str) -> Optional[Any]:
    if category_id not in store["categories"]:
        return None
    
    # Check if any requests reference this category
    for req in store["requests"].values():
        if req.get("category_id") == category_id:
            return {"error": "Cannot delete category with existing requests", "status_code": 422}
    
    del store["categories"][category_id]
    return True


def reorder_categories(store: dict[str, Any], category_ids: List[str]) -> dict:
    # Verify all category IDs exist
    for cid in category_ids:
        if cid not in store["categories"]:
            return {"error": f"Category {cid} not found", "status_code": 422}
    
    # Update sort_order based on position
    for index, cid in enumerate(category_ids):
        store["categories"][cid]["sort_order"] = index
        store["categories"][cid]["updated_at"] = datetime.utcnow()
    
    return {"success": True}


# Users
def get_users(
    store: dict[str, Any],
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 25,
) -> dict:
    items = list(store["users"].values())
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", "").lower())
    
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


def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check unique email
    for user in store["users"].values():
        if user.get("email") == data.email:
            return {"error": "Email already exists", "status_code": 422}
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    password = data.password or "defaultpassword123"
    
    record = {
        "id": user_id,
        "email": data.email,
        "name": data.name,
        "password_hash": _hash_password(password),
        "role": data.role,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = record
    
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return record


# SLA Rules
def get_sla_rules(store: dict[str, Any]) -> List[dict]:
    return list(store["sla_rules"].values())


def create_sla_rule(store: dict[str, Any], data: SlaRuleCreate) -> dict:
    # Check unique priority
    for rule in store["sla_rules"].values():
        if rule.get("priority") == data.priority:
            return {"error": "SLA rule for this priority already exists", "status_code": 422}
    
    rule_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": rule_id,
        "priority": data.priority,
        "first_response_hours": data.first_response_hours,
        "resolution_hours": data.resolution_hours,
        "created_at": now,
        "updated_at": now,
    }
    store["sla_rules"][rule_id] = record
    
    return record


def update_sla_rule(store: dict[str, Any], rule_id: str, data: SlaRuleUpdate) -> Optional[dict]:
    record = store["sla_rules"].get(rule_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_sla_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store["sla_rules"]:
        return False
    del store["sla_rules"][rule_id]
    return True


# Settings
def get_settings(store: dict[str, Any]) -> dict:
    settings_list = list(store["settings"].values())
    if settings_list:
        return settings_list[0]
    
    # Create default settings
    settings_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    default_settings = {
        "id": settings_id,
        "company_name": "My Company",
        "timezone": "UTC",
        "business_hours_start": "09:00",
        "business_hours_end": "17:00",
        "email_notifications_enabled": True,
        "in_app_notifications_enabled": True,
        "notification_frequency": "immediate",
        "quiet_hours_start": None,
        "quiet_hours_end": None,
        "updated_at": now,
    }
    store["settings"][settings_id] = default_settings
    
    return default_settings


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    settings = get_settings(store)
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        settings[field] = value
    
    settings["updated_at"] = datetime.utcnow()
    
    return settings


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    # Create users
    admin_id = str(uuid.uuid4())
    agent1_id = str(uuid.uuid4())
    agent2_id = str(uuid.uuid4())
    employee1_id = str(uuid.uuid4())
    employee2_id = str(uuid.uuid4())
    
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@company.com",
        "name": "Sarah Administrator",
        "password_hash": _hash_password("admin123"),
        "role": "admin",
        "is_active": True,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store["users"][agent1_id] = {
        "id": agent1_id,
        "email": "john.agent@company.com",
        "name": "John Support",
        "password_hash": _hash_password("agent123"),
        "role": "agent",
        "is_active": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=60),
    }
    
    store["users"][agent2_id] = {
        "id": agent2_id,
        "email": "mary.agent@company.com",
        "name": "Mary Helper",
        "password_hash": _hash_password("agent123"),
        "role": "agent",
        "is_active": True,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=45),
    }
    
    store["users"][employee1_id] = {
        "id": employee1_id,
        "email": "bob.employee@company.com",
        "name": "Bob Worker",
        "password_hash": _hash_password("employee123"),
        "role": "employee",
        "is_active": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    store["users"][employee2_id] = {
        "id": employee2_id,
        "email": "alice.employee@company.com",
        "name": "Alice Johnson",
        "password_hash": _hash_password("employee123"),
        "role": "employee",
        "is_active": True,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    
    # Create categories
    cat_it_id = str(uuid.uuid4())
    cat_hr_id = str(uuid.uuid4())
    cat_facilities_id = str(uuid.uuid4())
    cat_finance_id = str(uuid.uuid4())
    
    store["categories"][cat_it_id] = {
        "id": cat_it_id,
        "name": "IT Support",
        "sub_categories": ["Hardware", "Software", "Network", "Email"],
        "sort_order": 0,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store["categories"][cat_hr_id] = {
        "id": cat_hr_id,
        "name": "Human Resources",
        "sub_categories": ["Benefits", "Payroll", "Training", "Leave"],
        "sort_order": 1,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store["categories"][cat_facilities_id] = {
        "id": cat_facilities_id,
        "name": "Facilities",
        "sub_categories": ["Maintenance", "Cleaning", "Security", "Parking"],
        "sort_order": 2,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store["categories"][cat_finance_id] = {
        "id": cat_finance_id,
        "name": "Finance",
        "sub_categories": ["Expenses", "Invoices", "Budget", "Reimbursement"],
        "sort_order": 3,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    # Create SLA rules
    sla_critical_id = str(uuid.uuid4())
    sla_high_id = str(uuid.uuid4())
    sla_medium_id = str(uuid.uuid4())
    sla_low_id = str(uuid.uuid4())
    
    store["sla_rules"][sla_critical_id] = {
        "id": sla_critical_id,
        "priority": "critical",
        "first_response_hours": 1,
        "resolution_hours": 4,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store["sla_rules"][sla_high_id] = {
        "id": sla_high_id,
        "priority": "high",
        "first_response_hours": 4,
        "resolution_hours": 24,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store["sla_rules"][sla_medium_id] = {
        "id": sla_medium_id,
        "priority": "medium",
        "first_response_hours": 8,
        "resolution_hours": 48,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    store["sla_rules"][sla_low_id] = {
        "id": sla_low_id,
        "priority": "low",
        "first_response_hours": 24,
        "resolution_hours": 120,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    
    # Create requests
    req1_id = str(uuid.uuid4())
    req2_id = str(uuid.uuid4())
    req3_id = str(uuid.uuid4())
    req4_id = str(uuid.uuid4())
    req5_id = str(uuid.uuid4())
    
    store["requests"][req1_id] = {
        "id": req1_id,
        "ticket_id": f"REQ-{now.year}-0001",
        "title": "Laptop not turning on",
        "description": "My laptop stopped working this morning. The power button does nothing when pressed, and no lights appear.",
        "category_id": cat_it_id,
        "sub_category": "Hardware",
        "priority": "high",
        "status": "in_progress",
        "due_date": (now + timedelta(days=1)).date(),
        "requester_id": employee1_id,
        "assignee_id": agent1_id,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=5),
    }
    
    store["requests"][req2_id] = {
        "id": req2_id,
        "ticket_id": f"REQ-{now.year}-0002",
        "title": "Request for standing desk",
        "description": "I would like to request a standing desk for ergonomic purposes. My doctor recommended it for my back issues.",
        "category_id": cat_facilities_id,
        "sub_category": "Maintenance",
        "priority": "low",
        "status": "new",
        "due_date": (now + timedelta(days=14)).date(),
        "requester_id": employee2_id,
        "assignee_id": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    store["requests"][req3_id] = {
        "id": req3_id,
        "ticket_id": f"REQ-{now.year}-0003",
        "title": "Payroll discrepancy",
        "description": "My last paycheck was missing the overtime hours I worked. I have attached my timesheet for reference.",
        "category_id": cat_hr_id,
        "sub_category": "Payroll",
        "priority": "critical",
        "status": "pending",
        "due_date": now.date(),
        "requester_id": employee1_id,
        "assignee_id": agent2_id,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=12),
    }
    
    store["requests"][req4_id] = {
        "id": req4_id,
        "ticket_id": f"REQ-{now.year}-0004",
        "title": "VPN connection issues",
        "description": "Unable to connect to the corporate VPN from home. Getting timeout errors consistently.",
        "category_id": cat_it_id,
        "sub_category": "Network",
        "priority": "medium",
        "status": "resolved",
        "due_date": (now - timedelta(days=1)).date(),
        "requester_id": employee2_id,
        "assignee_id": agent1_id,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    
    store["requests"][req5_id] = {
        "id": req5_id,
        "ticket_id": f"REQ-{now.year}-0005",
        "title": "Expense reimbursement pending",
        "description": "Submitted my travel expenses two weeks ago but haven't received reimbursement yet. Receipts attached.",
        "category_id": cat_finance_id,
        "sub_category": "Reimbursement",
        "priority": "medium",
        "status": "new",
        "due_date": (now + timedelta(days=7)).date(),
        "requester_id": employee1_id,
        "assignee_id": None,
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=6),
    }
    
    # Create comments
    comment1_id = str(uuid.uuid4())
    comment2_id = str(uuid.uuid4())
    comment3_id = str(uuid.uuid4())
    
    store["comments"][comment1_id] = {
        "id": comment1_id,
        "request_id": req1_id,
        "author_id": agent1_id,
        "content": "Have you tried charging the laptop for at least 30 minutes? Sometimes the battery completely drains.",
        "is_internal": False,
        "created_at": now - timedelta(days=1, hours=20),
        "updated_at": now - timedelta(days=1, hours=20),
    }
    
    store["comments"][comment2_id] = {
        "id": comment2_id,
        "request_id": req1_id,
        "author_id": employee1_id,
        "content": "Yes, I've left it charging overnight. Still no response from the power button.",
        "is_internal": False,
        "created_at": now - timedelta(days=1, hours=18),
        "updated_at": now - timedelta(days=1, hours=18),
    }
    
    store["comments"][comment3_id] = {
        "id": comment3_id,
        "request_id": req3_id,
        "author_id": agent2_id,
        "content": "Internal note: Verified with payroll team - need manager approval to process.",
        "is_internal": True,
        "created_at": now - timedelta(hours=10),
        "updated_at": now - timedelta(hours=10),
    }
    
    # Create activity logs
    log1_id = str(uuid.uuid4())
    log2_id = str(uuid.uuid4())
    log3_id = str(uuid.uuid4())
    log4_id = str(uuid.uuid4())
    
    store["activity_logs"][log1_id] = {
        "id": log1_id,
        "request_id": req1_id,
        "user_id": employee1_id,
        "action": "created",
        "field_changed": None,
        "old_value": None,
        "new_value": None,
        "created_at": now - timedelta(days=2),
    }
    
    store["activity_logs"][log2_id] = {
        "id": log2_id,
        "request_id": req1_id,
        "user_id": agent1_id,
        "action": "updated",
        "field_changed": "status",
        "old_value": "new",
        "new_value": "in_progress",
        "created_at": now - timedelta(days=1, hours=22),
    }
    
    store["activity_logs"][log3_id] = {
        "id": log3_id,
        "request_id": req4_id,
        "user_id": agent1_id,
        "action": "updated",
        "field_changed": "status",
        "old_value": "in_progress",
        "new_value": "resolved",
        "created_at": now - timedelta(days=2),
    }
    
    store["activity_logs"][log4_id] = {
        "id": log4_id,
        "request_id": req3_id,
        "user_id": agent2_id,
        "action": "updated",
        "field_changed": "status",
        "old_value": "in_progress",
        "new_value": "pending",
        "created_at": now - timedelta(hours=12),
    }
    
    # Create default settings
    settings_id = str(uuid.uuid4())
    store["settings"][settings_id] = {
        "id": settings_id,
        "company_name": "Acme Corporation",
        "timezone": "America/New_York",
        "business_hours_start": "09:00",
        "business_hours_end": "17:00",
        "email_notifications_enabled": True,
        "in_app_notifications_enabled": True,
        "notification_frequency": "immediate",
        "quiet_hours_start": "22:00",
        "quiet_hours_end": "07:00",
        "updated_at": now - timedelta(days=90),
    }