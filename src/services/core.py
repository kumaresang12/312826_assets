import uuid
import hashlib
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import (
    UserCreate, UserUpdate,
    RequestCreate, RequestUpdate, BulkUpdateRequest,
    CommentCreate,
    CategoryCreate, CategoryUpdate,
    SettingsUpdate,
)
from src.database import get_store

# Ticket counter for generating ticket IDs
_ticket_counter = {"value": 0}


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_ticket_id(store: dict[str, Any]) -> str:
    year = datetime.utcnow().year
    _ticket_counter["value"] += 1
    return f"REQ-{year}-{_ticket_counter['value']:03d}"


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> Optional[str]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    return user["full_name"] if user else None


def _calculate_sla_status(request: dict, settings: dict) -> tuple[str, int]:
    if not request.get("due_date"):
        return "on_track", 0
    
    due_date = request["due_date"]
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
    
    created_at = request["created_at"]
    if isinstance(created_at, str):
        created_at = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
    
    now = datetime.utcnow()
    if due_date.tzinfo:
        now = now.replace(tzinfo=due_date.tzinfo)
    
    total_duration = (due_date - created_at).total_seconds()
    elapsed = (now - created_at).total_seconds()
    
    if total_duration <= 0:
        return "breached", 100
    
    progress_percent = min(100, max(0, int((elapsed / total_duration) * 100)))
    
    if now > due_date:
        return "breached", 100
    
    remaining_percent = 100 - progress_percent
    if remaining_percent > 50:
        return "on_track", progress_percent
    elif remaining_percent > 20:
        return "at_risk", progress_percent
    else:
        return "breached", progress_percent


def _get_date_range(date_range: str, date_from: Optional[date], date_to: Optional[date]) -> tuple[datetime, datetime]:
    now = datetime.utcnow()
    if date_range == "custom" and date_from and date_to:
        return datetime.combine(date_from, datetime.min.time()), datetime.combine(date_to, datetime.max.time())
    
    days_map = {"7d": 7, "30d": 30, "90d": 90}
    days = days_map.get(date_range, 30)
    start = now - timedelta(days=days)
    return start, now


# User Functions
def login(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    password_hash = _hash_password(password)
    for user in store["users"].values():
        if user["email"] == email and user["password_hash"] == password_hash:
            token = str(uuid.uuid4())
            expires_at = datetime.utcnow() + timedelta(hours=24)
            user_response = {k: v for k, v in user.items() if k != "password_hash"}
            return {
                "user": user_response,
                "token": token,
                "expires_at": expires_at
            }
    return None


def create_user(store: dict[str, Any], data: UserCreate) -> Optional[dict]:
    for user in store["users"].values():
        if user["email"] == data.email:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "full_name": data.full_name,
        "role": data.role,
        "status": data.status,
        "avatar_url": data.avatar_url,
        "department": data.department,
        "password_hash": _hash_password(data.password),
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return {k: v for k, v in record.items() if k != "password_hash"}


def get_users(store: dict[str, Any], role: str = None, status: str = None, 
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if role:
        items = [u for u in items if u.get("role") == role]
    if status:
        items = [u for u in items if u.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u.get("full_name", "").lower() or search_lower in u.get("email", "").lower()]
    
    items = [{k: v for k, v in u.items() if k != "password_hash"} for u in items]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return {k: v for k, v in user.items() if k != "password_hash"}


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    
    return {k: v for k, v in user.items() if k != "password_hash"}


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    
    for request in store["requests"].values():
        if request.get("assignee_id") == user_id:
            request["assignee_id"] = None
    
    del store["users"][user_id]
    return True


# Request Functions
def create_request(store: dict[str, Any], data: RequestCreate) -> Any:
    if data.requester_id not in store["users"]:
        return "Requester not found"
    
    if data.assignee_id:
        assignee = store["users"].get(data.assignee_id)
        if not assignee:
            return "Assignee not found"
        if assignee["role"] not in ["agent", "admin"]:
            return "Assignee must be an agent or admin"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    ticket_id = _generate_ticket_id(store)
    
    settings = get_settings(store)
    priority_hours = {
        "high": settings.get("sla_high_resolution_hours", 4),
        "medium": settings.get("sla_medium_resolution_hours", 24),
        "low": settings.get("sla_low_resolution_hours", 72),
    }
    
    due_date = data.due_date
    if not due_date:
        hours = priority_hours.get(data.priority, 24)
        due_date = now + timedelta(hours=hours)
    
    record = {
        "id": record_id,
        "ticket_id": ticket_id,
        "title": data.title,
        "description": data.description,
        "category": data.category,
        "sub_category": data.sub_category,
        "priority": data.priority,
        "status": "open",
        "requester_id": data.requester_id,
        "assignee_id": data.assignee_id,
        "due_date": due_date,
        "created_at": now,
        "updated_at": now,
    }
    
    sla_status, _ = _calculate_sla_status(record, settings)
    record["sla_status"] = sla_status
    
    store["requests"][record_id] = record
    
    _create_activity_log(store, record_id, data.requester_id, "created", None, "Request created")
    
    result = dict(record)
    result["requester_name"] = _get_user_name(store, data.requester_id)
    result["assignee_name"] = _get_user_name(store, data.assignee_id)
    return result


def get_requests(store: dict[str, Any], search: str = None, status: str = None,
                 priority: str = None, category: str = None, assignee_id: str = None,
                 requester_id: str = None, date_from: date = None, date_to: date = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["requests"].values())
    settings = get_settings(store)
    
    if search:
        search_lower = search.lower()
        items = [r for r in items if search_lower in r.get("title", "").lower() or search_lower in r.get("ticket_id", "").lower()]
    
    if status:
        items = [r for r in items if r.get("status") == status]
    if priority:
        items = [r for r in items if r.get("priority") == priority]
    if category:
        items = [r for r in items if r.get("category") == category]
    if assignee_id:
        items = [r for r in items if r.get("assignee_id") == assignee_id]
    if requester_id:
        items = [r for r in items if r.get("requester_id") == requester_id]
    
    if date_from:
        date_from_dt = datetime.combine(date_from, datetime.min.time())
        items = [r for r in items if r.get("created_at") and r["created_at"] >= date_from_dt]
    if date_to:
        date_to_dt = datetime.combine(date_to, datetime.max.time())
        items = [r for r in items if r.get("created_at") and r["created_at"] <= date_to_dt]
    
    priority_order = {"high": 0, "medium": 1, "low": 2}
    status_order = {"open": 0, "in_progress": 1, "pending": 2, "resolved": 3, "closed": 4}
    
    reverse = (order == "desc")
    if sort_by == "priority":
        items.sort(key=lambda r: priority_order.get(r.get("priority", "low"), 2), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda r: status_order.get(r.get("status", "open"), 0), reverse=reverse)
    else:
        items.sort(key=lambda r: r.get(sort_by) or datetime.min, reverse=reverse)
    
    for item in items:
        item["sla_status"], _ = _calculate_sla_status(item, settings)
        item["requester_name"] = _get_user_name(store, item.get("requester_id"))
        item["assignee_name"] = _get_user_name(store, item.get("assignee_id"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_request_detail(store: dict[str, Any], request_id: str) -> Optional[dict]:
    request = store["requests"].get(request_id)
    if not request:
        return None
    
    settings = get_settings(store)
    sla_status, sla_progress = _calculate_sla_status(request, settings)
    
    requester = store["users"].get(request.get("requester_id"))
    assignee = store["users"].get(request.get("assignee_id")) if request.get("assignee_id") else None
    
    if requester:
        requester = {k: v for k, v in requester.items() if k != "password_hash"}
    if assignee:
        assignee = {k: v for k, v in assignee.items() if k != "password_hash"}
    
    attachments = [a for a in store["attachments"].values() if a.get("request_id") == request_id]
    for att in attachments:
        att["uploaded_by_name"] = _get_user_name(store, att.get("uploaded_by_id"))
    
    result = dict(request)
    result["requester"] = requester
    result["assignee"] = assignee
    result["sla_status"] = sla_status
    result["sla_progress_percent"] = sla_progress
    result["attachments"] = attachments
    
    return result


def update_request(store: dict[str, Any], request_id: str, data: RequestUpdate, user_id: str = None) -> Any:
    request = store["requests"].get(request_id)
    if not request:
        return None
    
    if data.assignee_id:
        assignee = store["users"].get(data.assignee_id)
        if not assignee:
            return "Assignee not found"
        if assignee["role"] not in ["agent", "admin"]:
            return "Assignee must be an agent or admin"
    
    changes = []
    for field, value in data.model_dump(exclude_unset=True).items():
        old_value = request.get(field)
        if old_value != value:
            changes.append((field, str(old_value), str(value)))
            request[field] = value
    
    request["updated_at"] = datetime.utcnow()
    
    settings = get_settings(store)
    request["sla_status"], _ = _calculate_sla_status(request, settings)
    
    actor_id = user_id or request.get("requester_id")
    for field, old_val, new_val in changes:
        _create_activity_log(store, request_id, actor_id, f"updated {field}", old_val, new_val)
    
    result = dict(request)
    result["requester_name"] = _get_user_name(store, request.get("requester_id"))
    result["assignee_name"] = _get_user_name(store, request.get("assignee_id"))
    return result


def delete_request(store: dict[str, Any], request_id: str) -> bool:
    if request_id not in store["requests"]:
        return False
    
    store["comments"] = {k: v for k, v in store["comments"].items() if v.get("request_id") != request_id}
    store["activity_logs"] = {k: v for k, v in store["activity_logs"].items() if v.get("request_id") != request_id}
    store["attachments"] = {k: v for k, v in store["attachments"].items() if v.get("request_id") != request_id}
    
    del store["requests"][request_id]
    return True


def bulk_update_requests(store: dict[str, Any], data: BulkUpdateRequest) -> int:
    count = 0
    for request_id in data.request_ids:
        request = store["requests"].get(request_id)
        if not request:
            continue
        
        updated = False
        if data.status is not None:
            request["status"] = data.status
            updated = True
        if data.priority is not None:
            request["priority"] = data.priority
            updated = True
        if data.assignee_id is not None:
            assignee = store["users"].get(data.assignee_id)
            if assignee and assignee["role"] in ["agent", "admin"]:
                request["assignee_id"] = data.assignee_id
                updated = True
        
        if updated:
            request["updated_at"] = datetime.utcnow()
            count += 1
    
    return count


def export_requests(store: dict[str, Any], status: str = None, priority: str = None,
                    category: str = None, date_from: date = None, date_to: date = None) -> str:
    items = list(store["requests"].values())
    
    if status:
        items = [r for r in items if r.get("status") == status]
    if priority:
        items = [r for r in items if r.get("priority") == priority]
    if category:
        items = [r for r in items if r.get("category") == category]
    if date_from:
        date_from_dt = datetime.combine(date_from, datetime.min.time())
        items = [r for r in items if r.get("created_at") and r["created_at"] >= date_from_dt]
    if date_to:
        date_to_dt = datetime.combine(date_to, datetime.max.time())
        items = [r for r in items if r.get("created_at") and r["created_at"] <= date_to_dt]
    
    headers = ["ticket_id", "title", "category", "priority", "status", "requester_id", "assignee_id", "created_at", "due_date"]
    lines = [",".join(headers)]
    
    for item in items:
        row = [str(item.get(h, "")) for h in headers]
        lines.append(",".join(row))
    
    return "\n".join(lines)


# Comment Functions
def get_request_comments(store: dict[str, Any], request_id: str, comment_type: str = None) -> Optional[dict]:
    if request_id not in store["requests"]:
        return None
    
    comments = [c for c in store["comments"].values() if c.get("request_id") == request_id]
    
    if comment_type:
        comments = [c for c in comments if c.get("type") == comment_type]
    
    for comment in comments:
        comment["author_name"] = _get_user_name(store, comment.get("author_id"))
    
    comments.sort(key=lambda c: c.get("created_at", datetime.min), reverse=True)
    
    return {"items": comments}


def create_comment(store: dict[str, Any], request_id: str, data: CommentCreate) -> Any:
    if request_id not in store["requests"]:
        return "Request not found"
    if data.author_id not in store["users"]:
        return "Author not found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "request_id": request_id,
        "author_id": data.author_id,
        "content": data.content,
        "type": data.type,
        "created_at": now,
    }
    
    store["comments"][record_id] = record
    
    _create_activity_log(store, request_id, data.author_id, "added comment", None, data.content[:50])
    
    result = dict(record)
    result["author_name"] = _get_user_name(store, data.author_id)
    return result


# Activity Log Functions
def _create_activity_log(store: dict[str, Any], request_id: str, user_id: str, action: str, old_value: str = None, new_value: str = None):
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "request_id": request_id,
        "user_id": user_id,
        "action": action,
        "old_value": old_value,
        "new_value": new_value,
        "created_at": datetime.utcnow(),
    }
    store["activity_logs"][record_id] = record


def get_request_activity(store: dict[str, Any], request_id: str) -> Optional[dict]:
    if request_id not in store["requests"]:
        return None
    
    logs = [a for a in store["activity_logs"].values() if a.get("request_id") == request_id]
    
    for log in logs:
        log["user_name"] = _get_user_name(store, log.get("user_id"))
    
    logs.sort(key=lambda l: l.get("created_at", datetime.min), reverse=True)
    
    return {"items": logs}


# Category Functions
def get_categories(store: dict[str, Any]) -> dict:
    items = list(store["categories"].values())
    return {"items": items}


def create_category(store: dict[str, Any], data: CategoryCreate) -> Optional[dict]:
    for cat in store["categories"].values():
        if cat["slug"] == data.slug:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "slug": data.slug,
        "sub_categories": data.sub_categories,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    
    store["categories"][record_id] = record
    return record


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    category = store["categories"].get(category_id)
    if not category:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "slug":
            category[field] = value
    category["updated_at"] = datetime.utcnow()
    
    return category


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store["categories"]:
        return False
    
    del store["categories"][category_id]
    return True


# Dashboard Functions
def get_dashboard_metrics(store: dict[str, Any], user_id: str = None, role: str = None) -> dict:
    requests = list(store["requests"].values())
    
    if user_id and role == "employee":
        requests = [r for r in requests if r.get("requester_id") == user_id]
    elif user_id and role == "agent":
        requests = [r for r in requests if r.get("assignee_id") == user_id or r.get("assignee_id") is None]
    
    total = len(requests)
    open_count = sum(1 for r in requests if r.get("status") in ["open", "in_progress", "pending"])
    resolved_count = sum(1 for r in requests if r.get("status") in ["resolved", "closed"])
    
    resolution_times = []
    for r in requests:
        if r.get("status") in ["resolved", "closed"] and r.get("created_at") and r.get("updated_at"):
            diff = (r["updated_at"] - r["created_at"]).total_seconds() / 3600
            resolution_times.append(diff)
    
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    status_counts = {}
    for r in requests:
        status = r.get("status", "open")
        status_counts[status] = status_counts.get(status, 0) + 1
    
    status_distribution = [{"status": k, "count": v} for k, v in status_counts.items()]
    
    now = datetime.utcnow()
    trend_data = {}
    for i in range(7):
        d = (now - timedelta(days=i)).date()
        trend_data[d.isoformat()] = 0
    
    for r in requests:
        if r.get("created_at"):
            d = r["created_at"].date().isoformat()
            if d in trend_data:
                trend_data[d] += 1
    
    requests_trend = [{"date": k, "count": v} for k, v in sorted(trend_data.items())]
    
    return {
        "total_requests": total,
        "open_requests": open_count,
        "resolved_requests": resolved_count,
        "avg_resolution_time_hours": round(avg_resolution, 2),
        "status_distribution": status_distribution,
        "requests_trend": requests_trend,
    }


def get_recent_requests(store: dict[str, Any], user_id: str = None, limit: int = 5) -> dict:
    requests = list(store["requests"].values())
    
    if user_id:
        requests = [r for r in requests if r.get("requester_id") == user_id or r.get("assignee_id") == user_id]
    
    requests.sort(key=lambda r: r.get("created_at", datetime.min), reverse=True)
    requests = requests[:limit]
    
    items = []
    for r in requests:
        items.append({
            "id": r["id"],
            "ticket_id": r["ticket_id"],
            "title": r["title"],
            "status": r["status"],
            "priority": r["priority"],
            "created_at": r["created_at"],
        })
    
    return {"items": items}


# Reports Functions
def get_reports_summary(store: dict[str, Any], date_range: str = "30d", date_from: date = None, date_to: date = None, agent_id: str = None) -> dict:
    start_dt, end_dt = _get_date_range(date_range, date_from, date_to)
    requests = list(store["requests"].values())
    
    requests = [r for r in requests if r.get("created_at") and start_dt <= r["created_at"] <= end_dt]
    
    if agent_id:
        requests = [r for r in requests if r.get("assignee_id") == agent_id]
    
    total = len(requests)
    resolved = [r for r in requests if r.get("status") in ["resolved", "closed"]]
    resolved_count = len(resolved)
    
    resolution_times = []
    sla_compliant = 0
    settings = get_settings(store)
    
    for r in resolved:
        if r.get("created_at") and r.get("updated_at"):
            diff = (r["updated_at"] - r["created_at"]).total_seconds() / 3600
            resolution_times.append(diff)
            
            sla_status, _ = _calculate_sla_status(r, settings)
            if sla_status != "breached":
                sla_compliant += 1
    
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    sla_rate = (sla_compliant / resolved_count * 100) if resolved_count > 0 else 100
    
    weeks = {}
    for r in requests:
        if r.get("created_at"):
            week = r["created_at"].isocalendar()[1]
            week_str = f"Week {week}"
            weeks[week_str] = weeks.get(week_str, 0) + 1
    
    volume_by_week = [{"week": k, "count": v} for k, v in sorted(weeks.items())]
    
    categories = {}
    for r in requests:
        cat = r.get("category", "unknown")
        categories[cat] = categories.get(cat, 0) + 1
    
    category_breakdown = [{"category": k, "count": v} for k, v in categories.items()]
    
    return {
        "total_requests": total,
        "resolved_requests": resolved_count,
        "avg_resolution_time_hours": round(avg_resolution, 2),
        "sla_compliance_rate": round(sla_rate, 2),
        "volume_by_week": volume_by_week,
        "category_breakdown": category_breakdown,
    }


def get_agent_performance(store: dict[str, Any], date_range: str = "30d", date_from: date = None, date_to: date = None) -> dict:
    start_dt, end_dt = _get_date_range(date_range, date_from, date_to)
    requests = list(store["requests"].values())
    
    requests = [r for r in requests if r.get("created_at") and start_dt <= r["created_at"] <= end_dt]
    
    agents = [u for u in store["users"].values() if u.get("role") in ["agent", "admin"]]
    settings = get_settings(store)
    
    items = []
    for agent in agents:
        agent_requests = [r for r in requests if r.get("assignee_id") == agent["id"]]
        assigned = len(agent_requests)
        resolved = [r for r in agent_requests if r.get("status") in ["resolved", "closed"]]
        resolved_count = len(resolved)
        
        resolution_times = []
        sla_compliant = 0
        
        for r in resolved:
            if r.get("created_at") and r.get("updated_at"):
                diff = (r["updated_at"] - r["created_at"]).total_seconds() / 3600
                resolution_times.append(diff)
                
                sla_status, _ = _calculate_sla_status(r, settings)
                if sla_status != "breached":
                    sla_compliant += 1
        
        avg_time = sum(resolution_times) / len(resolution_times) if resolution_times else 0
        sla_rate = (sla_compliant / resolved_count * 100) if resolved_count > 0 else 100
        
        items.append({
            "agent_id": agent["id"],
            "agent_name": agent["full_name"],
            "assigned_count": assigned,
            "resolved_count": resolved_count,
            "avg_resolution_time_hours": round(avg_time, 2),
            "sla_compliance_rate": round(sla_rate, 2),
            "customer_rating": None,
        })
    
    return {"items": items}


def export_reports(store: dict[str, Any], date_range: str = "30d", date_from: date = None, date_to: date = None) -> str:
    summary = get_reports_summary(store, date_range, date_from, date_to)
    agents = get_agent_performance(store, date_range, date_from, date_to)
    
    lines = ["Report Summary"]
    lines.append(f"Total Requests,{summary['total_requests']}")
    lines.append(f"Resolved Requests,{summary['resolved_requests']}")
    lines.append(f"Avg Resolution Time (hrs),{summary['avg_resolution_time_hours']}")
    lines.append(f"SLA Compliance Rate,{summary['sla_compliance_rate']}%")
    lines.append("")
    lines.append("Agent Performance")
    lines.append("Agent Name,Assigned,Resolved,Avg Resolution Time (hrs),SLA Compliance")
    
    for agent in agents["items"]:
        lines.append(f"{agent['agent_name']},{agent['assigned_count']},{agent['resolved_count']},{agent['avg_resolution_time_hours']},{agent['sla_compliance_rate']}%")
    
    return "\n".join(lines)


# Settings Functions
def get_settings(store: dict[str, Any]) -> dict:
    if not store["settings"]:
        _init_settings(store)
    return list(store["settings"].values())[0]


def _init_settings(store: dict[str, Any]):
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "company_name": "Service Request Tracker",
        "support_email": "support@example.com",
        "company_logo_url": None,
        "timezone": "UTC",
        "business_hours_start": "09:00",
        "business_hours_end": "17:00",
        "sla_high_response_hours": 1,
        "sla_high_resolution_hours": 4,
        "sla_medium_response_hours": 4,
        "sla_medium_resolution_hours": 24,
        "sla_low_response_hours": 24,
        "sla_low_resolution_hours": 72,
        "updated_at": now,
    }
    
    store["settings"][record_id] = record


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    settings = get_settings(store)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    
    return settings


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    if store["users"]:
        return
    
    _init_settings(store)
    
    admin = create_user(store, UserCreate(
        email="admin@company.com",
        full_name="Sarah Admin",
        role="admin",
        status="active",
        department="IT",
        password="admin123"
    ))
    
    agent1 = create_user(store, UserCreate(
        email="john.agent@company.com",
        full_name="John Support",
        role="agent",
        status="active",
        department="IT Support",
        password="agent123"
    ))
    
    agent2 = create_user(store, UserCreate(
        email="mary.agent@company.com",
        full_name="Mary Helper",
        role="agent",
        status="active",
        department="HR Support",
        password="agent123"
    ))
    
    emp1 = create_user(store, UserCreate(
        email="bob.employee@company.com",
        full_name="Bob Smith",
        role="employee",
        status="active",
        department="Sales",
        password="emp123"
    ))
    
    emp2 = create_user(store, UserCreate(
        email="alice.employee@company.com",
        full_name="Alice Johnson",
        role="employee",
        status="active",
        department="Marketing",
        password="emp123"
    ))
    
    create_category(store, CategoryCreate(
        name="IT Support",
        slug="it_support",
        sub_categories=["Network", "Email", "Software Installation"],
        is_active=True
    ))
    
    create_category(store, CategoryCreate(
        name="Hardware",
        slug="hardware",
        sub_categories=["Laptop", "Monitor", "Keyboard", "Mouse"],
        is_active=True
    ))
    
    create_category(store, CategoryCreate(
        name="Software",
        slug="software",
        sub_categories=["Installation", "License", "Bug Report"],
        is_active=True
    ))
    
    create_category(store, CategoryCreate(
        name="Human Resources",
        slug="hr",
        sub_categories=["Leave Request", "Benefits", "Onboarding"],
        is_active=True
    ))
    
    req1 = create_request(store, RequestCreate(
        title="Cannot connect to VPN from home",
        description="I've been trying to connect to the company VPN since yesterday but keep getting a timeout error. I've tried restarting my router and computer but the issue persists.",
        category="it_support",
        sub_category="Network",
        priority="high",
        requester_id=emp1["id"],
        assignee_id=agent1["id"]
    ))
    
    req2 = create_request(store, RequestCreate(
        title="Request for new laptop",
        description="My current laptop is over 4 years old and has become very slow. It takes several minutes to boot up and applications frequently freeze. I need a replacement to maintain productivity.",
        category="hardware",
        sub_category="Laptop",
        priority="medium",
        requester_id=emp2["id"],
        assignee_id=agent1["id"]
    ))
    
    req3 = create_request(store, RequestCreate(
        title="Microsoft Office license expired",
        description="My Microsoft Office license has expired and I cannot open Word or Excel documents. I need this urgently for preparing the quarterly report that is due next week.",
        category="software",
        sub_category="License",
        priority="high",
        requester_id=emp1["id"]
    ))
    
    req4 = create_request(store, RequestCreate(
        title="Leave request for vacation",
        description="I would like to request annual leave from December 20th to January 3rd for my winter vacation. I have already coordinated with my team for coverage during my absence.",
        category="hr",
        sub_category="Leave Request",
        priority="low",
        requester_id=emp2["id"],
        assignee_id=agent2["id"]
    ))
    
    if isinstance(req1, dict):
        create_comment(store, req1["id"], CommentCreate(
            content="I've checked your VPN account and everything looks fine on our end. Can you please share a screenshot of the error message?",
            author_id=agent1["id"],
            type="public"
        ))
        
        create_comment(store, req1["id"], CommentCreate(
            content="User has been having issues since the last VPN update. Might need to reinstall the client.",
            author_id=agent1["id"],
            type="internal"
        ))
    
    if isinstance(req2, dict):
        create_comment(store, req2["id"], CommentCreate(
            content="Your laptop replacement request has been approved. We have ordered a new ThinkPad T14 which should arrive within 5 business days.",
            author_id=agent1["id"],
            type="public"
        ))