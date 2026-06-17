import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    ProfileUpdateRequest, SettingsUpdateRequest,
    LoginRequest, UsersByRole
)

_USERS_COLLECTION = "users"
_SETTINGS_COLLECTION = "settings"

# Store the current logged-in user ID (simulated session)
_current_user_id: Optional[str] = None


def _compute_full_name(first_name: str, last_name: str) -> str:
    return f"{first_name} {last_name}"


def _to_user_response(record: dict) -> dict:
    return {
        **record,
        "full_name": _compute_full_name(record["first_name"], record["last_name"])
    }


def _to_profile_response(record: dict) -> dict:
    return {
        "id": record["id"],
        "email": record["email"],
        "first_name": record["first_name"],
        "last_name": record["last_name"],
        "full_name": _compute_full_name(record["first_name"], record["last_name"]),
        "avatar_url": record.get("avatar_url"),
        "role": record["role"],
        "department": record.get("department"),
        "phone": record.get("phone"),
        "bio": record.get("bio"),
        "timezone": record.get("timezone", "UTC"),
        "created_at": record["created_at"],
        "updated_at": record["updated_at"]
    }


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    users = list(store[_USERS_COLLECTION].values())
    total = len(users)
    
    active = sum(1 for u in users if u.get("status") == "active")
    inactive = sum(1 for u in users if u.get("status") == "inactive")
    pending = sum(1 for u in users if u.get("status") == "pending")
    
    by_role = {"admin": 0, "manager": 0, "user": 0}
    for u in users:
        role = u.get("role")
        if role in by_role:
            by_role[role] += 1
    
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent = sum(1 for u in users if u.get("created_at") and u["created_at"] >= seven_days_ago)
    
    return {
        "total_users": total,
        "active_users": active,
        "inactive_users": inactive,
        "pending_users": pending,
        "users_by_role": UsersByRole(**by_role),
        "recent_signups": recent,
        "last_updated": datetime.utcnow()
    }


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_USERS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        if sort_by == "name":
            return (item.get("last_name", "") + item.get("first_name", "")).lower()
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = [_to_user_response(i) for i in paginated]
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    record = store[_USERS_COLLECTION].get(user_id)
    if record:
        return _to_user_response(record)
    return None


def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    email_lower = data.email.lower()
    for existing in store[_USERS_COLLECTION].values():
        if existing.get("email", "").lower() == email_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "avatar_url": data.avatar_url,
        "role": data.role,
        "status": data.status,
        "department": data.department,
        "phone": data.phone,
        "bio": None,
        "timezone": "UTC",
        "last_login": None,
        "created_at": now,
        "updated_at": now
    }
    store[_USERS_COLLECTION][record_id] = record
    
    _create_settings_for_user(store, record_id)
    
    return _to_user_response(record)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store[_USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field != "email":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return _to_user_response(record)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[_USERS_COLLECTION]:
        return False
    
    del store[_USERS_COLLECTION][user_id]
    
    settings_to_delete = None
    for sid, settings in store[_SETTINGS_COLLECTION].items():
        if settings.get("user_id") == user_id:
            settings_to_delete = sid
            break
    
    if settings_to_delete:
        del store[_SETTINGS_COLLECTION][settings_to_delete]
    
    return True


def get_profile(store: dict[str, Any]) -> Optional[dict]:
    global _current_user_id
    
    if _current_user_id and _current_user_id in store[_USERS_COLLECTION]:
        record = store[_USERS_COLLECTION][_current_user_id]
        return _to_profile_response(record)
    
    users = list(store[_USERS_COLLECTION].values())
    if users:
        _current_user_id = users[0]["id"]
        return _to_profile_response(users[0])
    
    return None


def update_profile(store: dict[str, Any], data: ProfileUpdateRequest) -> Optional[dict]:
    global _current_user_id
    
    if not _current_user_id or _current_user_id not in store[_USERS_COLLECTION]:
        users = list(store[_USERS_COLLECTION].values())
        if not users:
            return None
        _current_user_id = users[0]["id"]
    
    record = store[_USERS_COLLECTION][_current_user_id]
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return _to_profile_response(record)


def _create_settings_for_user(store: dict[str, Any], user_id: str) -> dict:
    settings_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    settings = {
        "id": settings_id,
        "user_id": user_id,
        "theme": "system",
        "language": "en",
        "notifications_enabled": True,
        "email_notifications": True,
        "desktop_notifications": False,
        "items_per_page": 20,
        "date_format": "MM/DD/YYYY",
        "created_at": now,
        "updated_at": now
    }
    store[_SETTINGS_COLLECTION][settings_id] = settings
    return settings


def get_settings(store: dict[str, Any]) -> dict:
    global _current_user_id
    
    if not _current_user_id:
        users = list(store[_USERS_COLLECTION].values())
        if users:
            _current_user_id = users[0]["id"]
    
    if _current_user_id:
        for settings in store[_SETTINGS_COLLECTION].values():
            if settings.get("user_id") == _current_user_id:
                return settings
        
        return _create_settings_for_user(store, _current_user_id)
    
    dummy_id = str(uuid.uuid4())
    now = datetime.utcnow()
    return {
        "id": dummy_id,
        "user_id": dummy_id,
        "theme": "system",
        "language": "en",
        "notifications_enabled": True,
        "email_notifications": True,
        "desktop_notifications": False,
        "items_per_page": 20,
        "date_format": "MM/DD/YYYY",
        "created_at": now,
        "updated_at": now
    }


def update_settings(store: dict[str, Any], data: SettingsUpdateRequest) -> dict:
    global _current_user_id
    
    if not _current_user_id:
        users = list(store[_USERS_COLLECTION].values())
        if users:
            _current_user_id = users[0]["id"]
    
    settings_record = None
    settings_id = None
    
    if _current_user_id:
        for sid, settings in store[_SETTINGS_COLLECTION].items():
            if settings.get("user_id") == _current_user_id:
                settings_record = settings
                settings_id = sid
                break
    
    if not settings_record and _current_user_id:
        settings_record = _create_settings_for_user(store, _current_user_id)
        settings_id = settings_record["id"]
    
    if settings_record:
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            settings_record[field] = value
        settings_record["updated_at"] = datetime.utcnow()
        return settings_record
    
    return get_settings(store)


def login(store: dict[str, Any], data: LoginRequest) -> Optional[dict]:
    global _current_user_id
    
    email_lower = data.email.lower()
    
    for user in store[_USERS_COLLECTION].values():
        if user.get("email", "").lower() == email_lower:
            user["last_login"] = datetime.utcnow()
            user["updated_at"] = datetime.utcnow()
            _current_user_id = user["id"]
            
            return {
                "user": _to_profile_response(user),
                "message": "Login successful"
            }
    
    if len(data.password) >= 8:
        users = list(store[_USERS_COLLECTION].values())
        if users:
            user = users[0]
            user["last_login"] = datetime.utcnow()
            user["updated_at"] = datetime.utcnow()
            _current_user_id = user["id"]
            
            return {
                "user": _to_profile_response(user),
                "message": "Login successful"
            }
    
    return None


def logout(store: dict[str, Any]) -> dict:
    global _current_user_id
    _current_user_id = None
    return {"message": "Logged out successfully"}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_USERS_COLLECTION]:
        return
    
    global _current_user_id
    
    now = datetime.utcnow()
    
    admin_id = str(uuid.uuid4())
    admin_user = {
        "id": admin_id,
        "email": "admin@company.com",
        "first_name": "Alice",
        "last_name": "Anderson",
        "avatar_url": None,
        "role": "admin",
        "status": "active",
        "department": "IT",
        "phone": "+1-555-0101",
        "bio": "System administrator with 10 years of experience",
        "timezone": "America/New_York",
        "last_login": now - timedelta(hours=2),
        "created_at": now - timedelta(days=365),
        "updated_at": now - timedelta(hours=2)
    }
    store[_USERS_COLLECTION][admin_id] = admin_user
    _create_settings_for_user(store, admin_id)
    
    manager_id = str(uuid.uuid4())
    manager_user = {
        "id": manager_id,
        "email": "bob.brown@company.com",
        "first_name": "Bob",
        "last_name": "Brown",
        "avatar_url": None,
        "role": "manager",
        "status": "active",
        "department": "Sales",
        "phone": "+1-555-0102",
        "bio": "Regional sales manager",
        "timezone": "America/Chicago",
        "last_login": now - timedelta(days=1),
        "created_at": now - timedelta(days=180),
        "updated_at": now - timedelta(days=1)
    }
    store[_USERS_COLLECTION][manager_id] = manager_user
    _create_settings_for_user(store, manager_id)
    
    user1_id = str(uuid.uuid4())
    user1 = {
        "id": user1_id,
        "email": "carol.chen@company.com",
        "first_name": "Carol",
        "last_name": "Chen",
        "avatar_url": None,
        "role": "user",
        "status": "active",
        "department": "Engineering",
        "phone": "+1-555-0103",
        "bio": "Software developer",
        "timezone": "America/Los_Angeles",
        "last_login": now - timedelta(hours=5),
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(hours=5)
    }
    store[_USERS_COLLECTION][user1_id] = user1
    _create_settings_for_user(store, user1_id)
    
    user2_id = str(uuid.uuid4())
    user2 = {
        "id": user2_id,
        "email": "david.davis@company.com",
        "first_name": "David",
        "last_name": "Davis",
        "avatar_url": None,
        "role": "user",
        "status": "inactive",
        "department": "Marketing",
        "phone": "+1-555-0104",
        "bio": None,
        "timezone": "UTC",
        "last_login": now - timedelta(days=30),
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=30)
    }
    store[_USERS_COLLECTION][user2_id] = user2
    _create_settings_for_user(store, user2_id)
    
    user3_id = str(uuid.uuid4())
    user3 = {
        "id": user3_id,
        "email": "emma.edwards@company.com",
        "first_name": "Emma",
        "last_name": "Edwards",
        "avatar_url": None,
        "role": "user",
        "status": "pending",
        "department": "HR",
        "phone": None,
        "bio": None,
        "timezone": "UTC",
        "last_login": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2)
    }
    store[_USERS_COLLECTION][user3_id] = user3
    _create_settings_for_user(store, user3_id)
    
    _current_user_id = admin_id