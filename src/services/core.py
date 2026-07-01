import uuid
import hashlib
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    SettingsUpdateRequest, NotificationPreferencesUpdateRequest
)

# Collection keys
USERS = "users"
ACTIVITIES = "activities"
SETTINGS = "settings"
NOTIFICATION_PREFERENCES = "notification_preferences"
SESSIONS = "sessions"

# Current user tracking (simplified - in production use proper auth)
_current_user_id: Optional[str] = None


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_token() -> str:
    return str(uuid.uuid4()) + str(uuid.uuid4()).replace("-", "")


# Auth functions
def login(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    global _current_user_id
    users = store[USERS]
    
    # Find user by email (case-insensitive)
    user = None
    for u in users.values():
        if u["email"].lower() == email.lower():
            user = u
            break
    
    if not user:
        return None
    
    # Verify password
    if user.get("password_hash") != _hash_password(password):
        return None
    
    # Update last login
    now = datetime.utcnow()
    user["last_login_at"] = now
    user["updated_at"] = now
    
    # Create session
    session_id = str(uuid.uuid4())
    expires_at = now + timedelta(hours=24)
    store[SESSIONS][session_id] = {
        "id": session_id,
        "user_id": user["id"],
        "created_at": now,
        "expires_at": expires_at
    }
    
    _current_user_id = user["id"]
    
    # Create activity
    create_activity(store, "user_login", f"{user['name']} logged in", user["id"], user["name"])
    
    # Return response without password_hash
    user_response = {k: v for k, v in user.items() if k != "password_hash"}
    
    return {
        "user": user_response,
        "token": _generate_token(),
        "expires_at": expires_at
    }


def logout(store: dict[str, Any]) -> None:
    global _current_user_id
    _current_user_id = None
    # In production, would invalidate session token


def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    global _current_user_id
    if not _current_user_id:
        # Return first admin user for demo purposes
        for user in store[USERS].values():
            if user.get("role") == "admin" and user.get("status") == "active":
                user_response = {k: v for k, v in user.items() if k != "password_hash"}
                return user_response
        return None
    
    user = store[USERS].get(_current_user_id)
    if user:
        return {k: v for k, v in user.items() if k != "password_hash"}
    return None


# User functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    users = store[USERS]
    
    # Check email uniqueness (case-insensitive)
    for user in users.values():
        if user["email"].lower() == data.email.lower():
            return None
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "name": data.name,
        "role": data.role,
        "status": "pending",
        "department": data.department,
        "phone": data.phone,
        "avatar_url": data.avatar_url,
        "password_hash": _hash_password("defaultpass123"),
        "last_login_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    users[user_id] = user
    
    # Create activity
    create_activity(store, "user_created", f"User {data.name} was created", user_id, data.name)
    
    return {k: v for k, v in user.items() if k != "password_hash"}


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[USERS].values())
    
    # Remove password_hash from results
    items = [{k: v for k, v in item.items() if k != "password_hash"} for item in items]
    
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
    
    # Sort
    valid_sort_fields = ["name", "email", "role", "status", "created_at"]
    if sort_by not in valid_sort_fields:
        sort_by = "created_at"
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS].get(user_id)
    if user:
        return {k: v for k, v in user.items() if k != "password_hash"}
    return None


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store[USERS].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field != "email":  # Email is immutable
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    # Create activity
    create_activity(store, "user_updated", f"User {user['name']} was updated", user_id, user["name"])
    
    return {k: v for k, v in user.items() if k != "password_hash"}


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS]:
        return False
    
    user = store[USERS][user_id]
    user_name = user.get("name", "Unknown")
    
    # Delete user
    del store[USERS][user_id]
    
    # Cascade delete settings
    settings_to_delete = [
        sid for sid, s in store[SETTINGS].items()
        if s.get("user_id") == user_id
    ]
    for sid in settings_to_delete:
        del store[SETTINGS][sid]
    
    # Cascade delete notification preferences
    prefs_to_delete = [
        pid for pid, p in store[NOTIFICATION_PREFERENCES].items()
        if p.get("user_id") == user_id
    ]
    for pid in prefs_to_delete:
        del store[NOTIFICATION_PREFERENCES][pid]
    
    # Create activity
    create_activity(store, "user_deleted", f"User {user_name} was deleted", None, None)
    
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    users = list(store[USERS].values())
    
    total_users = len(users)
    active_users = sum(1 for u in users if u.get("status") == "active")
    pending_users = sum(1 for u in users if u.get("status") == "pending")
    
    # Users by role
    users_by_role = {
        "admin": sum(1 for u in users if u.get("role") == "admin"),
        "manager": sum(1 for u in users if u.get("role") == "manager"),
        "user": sum(1 for u in users if u.get("role") == "user")
    }
    
    # New users this month
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    new_users_this_month = sum(
        1 for u in users
        if u.get("created_at") and u["created_at"] >= first_of_month
    )
    
    # Active sessions
    active_sessions = len(store[SESSIONS])
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "pending_users": pending_users,
        "users_by_role": users_by_role,
        "new_users_this_month": new_users_this_month,
        "active_sessions": active_sessions
    }


def get_recent_activities(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store[ACTIVITIES].values())
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def create_activity(
    store: dict[str, Any],
    action: str,
    description: str,
    user_id: Optional[str] = None,
    user_name: Optional[str] = None,
    metadata: Optional[dict] = None
) -> dict:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    activity = {
        "id": activity_id,
        "action": action,
        "description": description,
        "user_id": user_id,
        "user_name": user_name,
        "metadata": metadata,
        "created_at": now
    }
    
    store[ACTIVITIES][activity_id] = activity
    return activity


# Settings functions
def get_settings(store: dict[str, Any], user_id: str = "default") -> dict:
    # Find existing settings for user
    for settings in store[SETTINGS].values():
        if settings.get("user_id") == user_id:
            return settings
    
    # Create default settings
    settings_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    settings = {
        "id": settings_id,
        "user_id": user_id,
        "theme": "system",
        "language": "en",
        "timezone": "UTC",
        "date_format": "MM/DD/YYYY",
        "sidebar_collapsed": False,
        "updated_at": now
    }
    
    store[SETTINGS][settings_id] = settings
    return settings


def update_settings(store: dict[str, Any], data: SettingsUpdateRequest, user_id: str = "default") -> dict:
    settings = get_settings(store, user_id)
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        settings[field] = value
    
    settings["updated_at"] = datetime.utcnow()
    
    # Create activity
    create_activity(store, "settings_changed", "Application settings were updated", None, None)
    
    return settings


def get_notification_preferences(store: dict[str, Any], user_id: str = "default") -> dict:
    # Find existing preferences for user
    for prefs in store[NOTIFICATION_PREFERENCES].values():
        if prefs.get("user_id") == user_id:
            return prefs
    
    # Create default preferences
    prefs_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    prefs = {
        "id": prefs_id,
        "user_id": user_id,
        "email_notifications": True,
        "push_notifications": True,
        "user_activity_alerts": True,
        "security_alerts": True,
        "weekly_digest": False,
        "updated_at": now
    }
    
    store[NOTIFICATION_PREFERENCES][prefs_id] = prefs
    return prefs


def update_notification_preferences(
    store: dict[str, Any],
    data: NotificationPreferencesUpdateRequest,
    user_id: str = "default"
) -> dict:
    prefs = get_notification_preferences(store, user_id)
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        prefs[field] = value
    
    prefs["updated_at"] = datetime.utcnow()
    
    return prefs


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create admin user
    admin_id = str(uuid.uuid4())
    store[USERS][admin_id] = {
        "id": admin_id,
        "email": "admin@apexcorp.com",
        "name": "Sarah Chen",
        "role": "admin",
        "status": "active",
        "department": "Executive",
        "phone": "+1-555-0100",
        "avatar_url": None,
        "password_hash": _hash_password("admin123456"),
        "last_login_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(hours=2)
    }
    
    # Create manager user
    manager_id = str(uuid.uuid4())
    store[USERS][manager_id] = {
        "id": manager_id,
        "email": "j.martinez@apexcorp.com",
        "name": "James Martinez",
        "role": "manager",
        "status": "active",
        "department": "Engineering",
        "phone": "+1-555-0101",
        "avatar_url": None,
        "password_hash": _hash_password("manager12345"),
        "last_login_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(hours=5)
    }
    
    # Create regular users
    user1_id = str(uuid.uuid4())
    store[USERS][user1_id] = {
        "id": user1_id,
        "email": "e.johnson@apexcorp.com",
        "name": "Emily Johnson",
        "role": "user",
        "status": "active",
        "department": "Marketing",
        "phone": "+1-555-0102",
        "avatar_url": None,
        "password_hash": _hash_password("user12345678"),
        "last_login_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1)
    }
    
    user2_id = str(uuid.uuid4())
    store[USERS][user2_id] = {
        "id": user2_id,
        "email": "m.williams@apexcorp.com",
        "name": "Michael Williams",
        "role": "user",
        "status": "pending",
        "department": "Sales",
        "phone": "+1-555-0103",
        "avatar_url": None,
        "password_hash": _hash_password("user12345678"),
        "last_login_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2)
    }
    
    user3_id = str(uuid.uuid4())
    store[USERS][user3_id] = {
        "id": user3_id,
        "email": "l.davis@apexcorp.com",
        "name": "Lisa Davis",
        "role": "manager",
        "status": "inactive",
        "department": "Finance",
        "phone": "+1-555-0104",
        "avatar_url": None,
        "password_hash": _hash_password("manager12345"),
        "last_login_at": now - timedelta(days=30),
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=15)
    }
    
    # Create sample activities
    create_activity(store, "user_created", "User Michael Williams was created", user2_id, "Michael Williams")
    create_activity(store, "user_login", "Sarah Chen logged in", admin_id, "Sarah Chen")
    create_activity(store, "user_updated", "User Lisa Davis was deactivated", user3_id, "Lisa Davis")
    create_activity(store, "settings_changed", "System theme was changed to dark mode", None, None)
    create_activity(store, "user_login", "James Martinez logged in", manager_id, "James Martinez")
    
    # Create default settings
    settings_id = str(uuid.uuid4())
    store[SETTINGS][settings_id] = {
        "id": settings_id,
        "user_id": "default",
        "theme": "system",
        "language": "en",
        "timezone": "America/New_York",
        "date_format": "MM/DD/YYYY",
        "sidebar_collapsed": False,
        "updated_at": now
    }
    
    # Create default notification preferences
    prefs_id = str(uuid.uuid4())
    store[NOTIFICATION_PREFERENCES][prefs_id] = {
        "id": prefs_id,
        "user_id": "default",
        "email_notifications": True,
        "push_notifications": True,
        "user_activity_alerts": True,
        "security_alerts": True,
        "weekly_digest": False,
        "updated_at": now
    }
    
    # Create a sample session for active sessions count
    session_id = str(uuid.uuid4())
    store[SESSIONS][session_id] = {
        "id": session_id,
        "user_id": admin_id,
        "created_at": now - timedelta(hours=2),
        "expires_at": now + timedelta(hours=22)
    }