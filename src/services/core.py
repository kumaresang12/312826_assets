import uuid
import json
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    SettingUpdateRequest
)

USERS_COLLECTION = "users"
ACTIVITY_LOGS_COLLECTION = "activity_logs"
SETTINGS_COLLECTION = "settings"


# User functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "name": data.name,
        "role": data.role,
        "status": "pending",
        "department": data.department,
        "phone": data.phone,
        "avatar_url": data.avatar_url,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    
    # Log activity
    create_activity_log(store, {
        "user_id": record_id,
        "action_type": "create",
        "entity_type": "user",
        "entity_id": record_id,
        "description": f"User {data.name} was created",
        "ip_address": None
    })
    
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)


def list_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    department: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Log activity
    create_activity_log(store, {
        "user_id": user_id,
        "action_type": "update",
        "entity_type": "user",
        "entity_id": user_id,
        "description": f"User {record['name']} was updated",
        "ip_address": None
    })
    
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Cascade delete activity logs for this user
    logs_to_delete = [
        log_id for log_id, log in store[ACTIVITY_LOGS_COLLECTION].items()
        if log.get("user_id") == user_id
    ]
    for log_id in logs_to_delete:
        del store[ACTIVITY_LOGS_COLLECTION][log_id]
    
    del store[USERS_COLLECTION][user_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    users = list(store[USERS_COLLECTION].values())
    total_users = len(users)
    active_users = sum(1 for u in users if u.get("status") == "active")
    pending_users = sum(1 for u in users if u.get("status") == "pending")
    
    users_by_role = {"admin": 0, "manager": 0, "user": 0, "viewer": 0}
    for u in users:
        role = u.get("role")
        if role in users_by_role:
            users_by_role[role] += 1
    
    # Recent logins in last 24 hours
    now = datetime.utcnow()
    day_ago = now - timedelta(hours=24)
    activity_logs = list(store[ACTIVITY_LOGS_COLLECTION].values())
    recent_logins_count = sum(
        1 for log in activity_logs
        if log.get("action_type") == "login" and log.get("created_at") >= day_ago
    )
    
    # New users this week
    week_ago = now - timedelta(days=7)
    new_users_this_week = sum(
        1 for u in users
        if u.get("created_at") and u.get("created_at") >= week_ago
    )
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "pending_users": pending_users,
        "users_by_role": users_by_role,
        "recent_logins_count": recent_logins_count,
        "new_users_this_week": new_users_this_week
    }


def list_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    logs = list(store[ACTIVITY_LOGS_COLLECTION].values())
    logs.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Add user_name from users
    result_items = []
    for log in logs[:limit]:
        user = store[USERS_COLLECTION].get(log.get("user_id"))
        item = {**log}
        item["user_name"] = user.get("name", "Unknown") if user else "Unknown"
        result_items.append(item)
    
    return {"items": result_items}


# Activity Log functions
def create_activity_log(store: dict[str, Any], data: dict) -> Optional[dict]:
    user_id = data.get("user_id")
    if user_id and user_id not in store[USERS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": data.get("user_id"),
        "action_type": data.get("action_type"),
        "entity_type": data.get("entity_type"),
        "entity_id": data.get("entity_id"),
        "description": data.get("description", ""),
        "ip_address": data.get("ip_address"),
        "created_at": now,
    }
    store[ACTIVITY_LOGS_COLLECTION][record_id] = record
    return record


def list_activity_logs(
    store: dict[str, Any],
    user_id: Optional[str] = None,
    action_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ACTIVITY_LOGS_COLLECTION].values())
    
    # Filter by user_id
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    # Filter by action_type
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    
    # Filter by entity_type
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    # Filter by date range
    if date_from:
        items = [
            i for i in items
            if i.get("created_at") and i["created_at"].date() >= date_from
        ]
    
    if date_to:
        items = [
            i for i in items
            if i.get("created_at") and i["created_at"].date() <= date_to
        ]
    
    # Sort by created_at descending
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add user_name
    result_items = []
    for log in paginated:
        user = store[USERS_COLLECTION].get(log.get("user_id"))
        item = {**log}
        item["user_name"] = user.get("name", "Unknown") if user else "Unknown"
        result_items.append(item)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Setting functions
def list_settings(store: dict[str, Any], category: Optional[str] = None) -> dict:
    items = list(store[SETTINGS_COLLECTION].values())
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Mask sensitive values
    result_items = []
    for setting in items:
        item = {**setting}
        if item.get("is_sensitive"):
            item["value"] = "********"
        result_items.append(item)
    
    return {"items": result_items}


def get_setting(store: dict[str, Any], setting_id: str) -> Optional[dict]:
    setting = store[SETTINGS_COLLECTION].get(setting_id)
    if not setting:
        return None
    
    result = {**setting}
    if result.get("is_sensitive"):
        result["value"] = "********"
    
    return result


def update_setting(store: dict[str, Any], setting_id: str, data: SettingUpdateRequest) -> Optional[dict]:
    setting = store[SETTINGS_COLLECTION].get(setting_id)
    if not setting:
        return None
    
    value = data.value
    value_type = setting.get("value_type")
    
    # Validate value based on value_type
    if value_type == "boolean":
        if value.lower() not in ("true", "false"):
            return {"error": "Value must be 'true' or 'false' for boolean type"}
    elif value_type == "number":
        try:
            float(value)
        except ValueError:
            return {"error": "Value must be a valid number for number type"}
    elif value_type == "json":
        try:
            json.loads(value)
        except json.JSONDecodeError:
            return {"error": "Value must be valid JSON for json type"}
    
    setting["value"] = value
    setting["updated_at"] = datetime.utcnow()
    
    # Log activity - use first admin user for the log
    admin_user = None
    for user in store[USERS_COLLECTION].values():
        if user.get("role") == "admin":
            admin_user = user
            break
    
    if admin_user:
        create_activity_log(store, {
            "user_id": admin_user["id"],
            "action_type": "update",
            "entity_type": "setting",
            "entity_id": setting_id,
            "description": f"Setting {setting['key']} was updated",
            "ip_address": None
        })
    
    # Return with masked value if sensitive
    result = {**setting}
    if result.get("is_sensitive"):
        result["value"] = "********"
    
    return result


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return
    
    now = datetime.utcnow()
    
    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())
    user5_id = str(uuid.uuid4())
    
    store[USERS_COLLECTION][user1_id] = {
        "id": user1_id,
        "email": "john.admin@company.com",
        "name": "John Anderson",
        "role": "admin",
        "status": "active",
        "department": "IT",
        "phone": "+1-555-0101",
        "avatar_url": None,
        "last_login_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    
    store[USERS_COLLECTION][user2_id] = {
        "id": user2_id,
        "email": "sarah.manager@company.com",
        "name": "Sarah Mitchell",
        "role": "manager",
        "status": "active",
        "department": "Sales",
        "phone": "+1-555-0102",
        "avatar_url": None,
        "last_login_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    
    store[USERS_COLLECTION][user3_id] = {
        "id": user3_id,
        "email": "michael.user@company.com",
        "name": "Michael Chen",
        "role": "user",
        "status": "active",
        "department": "Engineering",
        "phone": "+1-555-0103",
        "avatar_url": None,
        "last_login_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=15),
    }
    
    store[USERS_COLLECTION][user4_id] = {
        "id": user4_id,
        "email": "emily.viewer@company.com",
        "name": "Emily Rodriguez",
        "role": "viewer",
        "status": "pending",
        "department": "Marketing",
        "phone": "+1-555-0104",
        "avatar_url": None,
        "last_login_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    store[USERS_COLLECTION][user5_id] = {
        "id": user5_id,
        "email": "david.inactive@company.com",
        "name": "David Thompson",
        "role": "user",
        "status": "inactive",
        "department": "Finance",
        "phone": "+1-555-0105",
        "avatar_url": None,
        "last_login_at": now - timedelta(days=45),
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=30),
    }
    
    # Create activity logs
    activity1_id = str(uuid.uuid4())
    activity2_id = str(uuid.uuid4())
    activity3_id = str(uuid.uuid4())
    activity4_id = str(uuid.uuid4())
    activity5_id = str(uuid.uuid4())
    
    store[ACTIVITY_LOGS_COLLECTION][activity1_id] = {
        "id": activity1_id,
        "user_id": user1_id,
        "action_type": "login",
        "entity_type": "user",
        "entity_id": user1_id,
        "description": "John Anderson logged in",
        "ip_address": "192.168.1.100",
        "created_at": now - timedelta(hours=2),
    }
    
    store[ACTIVITY_LOGS_COLLECTION][activity2_id] = {
        "id": activity2_id,
        "user_id": user2_id,
        "action_type": "login",
        "entity_type": "user",
        "entity_id": user2_id,
        "description": "Sarah Mitchell logged in",
        "ip_address": "192.168.1.101",
        "created_at": now - timedelta(hours=5),
    }
    
    store[ACTIVITY_LOGS_COLLECTION][activity3_id] = {
        "id": activity3_id,
        "user_id": user1_id,
        "action_type": "create",
        "entity_type": "user",
        "entity_id": user4_id,
        "description": "Created user Emily Rodriguez",
        "ip_address": "192.168.1.100",
        "created_at": now - timedelta(days=3),
    }
    
    store[ACTIVITY_LOGS_COLLECTION][activity4_id] = {
        "id": activity4_id,
        "user_id": user1_id,
        "action_type": "update",
        "entity_type": "setting",
        "entity_id": None,
        "description": "Updated session timeout setting",
        "ip_address": "192.168.1.100",
        "created_at": now - timedelta(days=5),
    }
    
    store[ACTIVITY_LOGS_COLLECTION][activity5_id] = {
        "id": activity5_id,
        "user_id": user2_id,
        "action_type": "export",
        "entity_type": "report",
        "entity_id": None,
        "description": "Exported sales report",
        "ip_address": "192.168.1.101",
        "created_at": now - timedelta(days=1),
    }
    
    # Create settings
    setting1_id = str(uuid.uuid4())
    setting2_id = str(uuid.uuid4())
    setting3_id = str(uuid.uuid4())
    setting4_id = str(uuid.uuid4())
    setting5_id = str(uuid.uuid4())
    
    store[SETTINGS_COLLECTION][setting1_id] = {
        "id": setting1_id,
        "key": "app_name",
        "value": "Enterprise Dashboard",
        "category": "general",
        "label": "Application Name",
        "description": "The name displayed in the application header",
        "value_type": "string",
        "is_sensitive": False,
        "updated_at": now - timedelta(days=30),
    }
    
    store[SETTINGS_COLLECTION][setting2_id] = {
        "id": setting2_id,
        "key": "session_timeout",
        "value": "3600",
        "category": "security",
        "label": "Session Timeout",
        "description": "Session timeout in seconds",
        "value_type": "number",
        "is_sensitive": False,
        "updated_at": now - timedelta(days=5),
    }
    
    store[SETTINGS_COLLECTION][setting3_id] = {
        "id": setting3_id,
        "key": "api_secret",
        "value": "sk_live_abc123xyz789",
        "category": "security",
        "label": "API Secret Key",
        "description": "Secret key for API authentication",
        "value_type": "string",
        "is_sensitive": True,
        "updated_at": now - timedelta(days=60),
    }
    
    store[SETTINGS_COLLECTION][setting4_id] = {
        "id": setting4_id,
        "key": "email_notifications",
        "value": "true",
        "category": "notifications",
        "label": "Email Notifications",
        "description": "Enable or disable email notifications",
        "value_type": "boolean",
        "is_sensitive": False,
        "updated_at": now - timedelta(days=15),
    }
    
    store[SETTINGS_COLLECTION][setting5_id] = {
        "id": setting5_id,
        "key": "theme_config",
        "value": '{"primaryColor": "#3b82f6", "darkMode": false}',
        "category": "appearance",
        "label": "Theme Configuration",
        "description": "JSON configuration for application theme",
        "value_type": "json",
        "is_sensitive": False,
        "updated_at": now - timedelta(days=20),
    }