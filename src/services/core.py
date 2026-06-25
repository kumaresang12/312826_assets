import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    UserCreateRequest,
    UserUpdateRequest,
    ConfigurationCreateRequest,
    ConfigurationUpdateRequest,
)

USERS_COLLECTION = "users"
CONFIGURATIONS_COLLECTION = "configurations"
AUDIT_LOGS_COLLECTION = "audit_logs"


# User Functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"].lower() == data.email.lower():
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "status": "active",
        "department": data.department,
        "phone": data.phone,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record

    # Create audit log
    create_audit_log(
        store,
        user_id=None,
        user_name="System",
        action="create",
        entity_type="user",
        entity_id=record_id,
        description=f"User '{data.name}' created",
        changes={"after": {"name": data.name, "email": data.email, "role": data.role}},
    )

    return record


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[USERS_COLLECTION].values())

    # Search filter (name or email)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    # Role filter
    if role:
        items = [i for i in items if i.get("role") == role]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None

    old_values = {}
    new_values = {}

    for field, value in data.model_dump(exclude_unset=True).items():
        if field in record and record[field] != value:
            old_values[field] = record[field]
            new_values[field] = value
            record[field] = value

    record["updated_at"] = datetime.utcnow()

    # Create audit log if changes were made
    if new_values:
        create_audit_log(
            store,
            user_id=None,
            user_name="System",
            action="update",
            entity_type="user",
            entity_id=user_id,
            description=f"User '{record['name']}' updated",
            changes={"before": old_values, "after": new_values},
        )

    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False

    user = store[USERS_COLLECTION][user_id]
    user_name = user.get("name", "Unknown")

    del store[USERS_COLLECTION][user_id]

    # Set NULL on audit logs for this user
    for log in store[AUDIT_LOGS_COLLECTION].values():
        if log.get("user_id") == user_id:
            log["user_id"] = None

    # Create audit log for deletion
    create_audit_log(
        store,
        user_id=None,
        user_name="System",
        action="delete",
        entity_type="user",
        entity_id=user_id,
        description=f"User '{user_name}' deleted",
    )

    return True


# Configuration Functions
def create_configuration(store: dict[str, Any], data: ConfigurationCreateRequest) -> Optional[dict]:
    # Check key uniqueness
    for config in store[CONFIGURATIONS_COLLECTION].values():
        if config["key"].lower() == data.key.lower():
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "key": data.key,
        "value": data.value,
        "category": data.category,
        "description": data.description,
        "is_sensitive": data.is_sensitive,
        "created_at": now,
        "updated_at": now,
    }
    store[CONFIGURATIONS_COLLECTION][record_id] = record

    # Mask sensitive values in audit log
    log_value = "***" if data.is_sensitive else data.value

    create_audit_log(
        store,
        user_id=None,
        user_name="System",
        action="create",
        entity_type="configuration",
        entity_id=record_id,
        description=f"Configuration '{data.key}' created",
        changes={"after": {"key": data.key, "value": log_value, "category": data.category}},
    )

    return record


def get_configurations(
    store: dict[str, Any],
    category: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[CONFIGURATIONS_COLLECTION].values())

    # Category filter
    if category:
        items = [i for i in items if i.get("category") == category]

    # Search filter (key or description)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("key", "").lower()
            or search_lower in (i.get("description") or "").lower()
        ]

    # Sort by key ascending by default
    items.sort(key=lambda i: i.get("key", "").lower())

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_configuration(store: dict[str, Any], config_id: str) -> Optional[dict]:
    return store[CONFIGURATIONS_COLLECTION].get(config_id)


def update_configuration(store: dict[str, Any], config_id: str, data: ConfigurationUpdateRequest) -> Optional[dict]:
    record = store[CONFIGURATIONS_COLLECTION].get(config_id)
    if not record:
        return None

    old_values = {}
    new_values = {}

    for field, value in data.model_dump(exclude_unset=True).items():
        if field in record and record[field] != value:
            old_values[field] = record[field]
            new_values[field] = value
            record[field] = value

    record["updated_at"] = datetime.utcnow()

    # Mask sensitive values in audit log
    if new_values:
        log_old = old_values.copy()
        log_new = new_values.copy()
        if record.get("is_sensitive"):
            if "value" in log_old:
                log_old["value"] = "***"
            if "value" in log_new:
                log_new["value"] = "***"

        create_audit_log(
            store,
            user_id=None,
            user_name="System",
            action="update",
            entity_type="configuration",
            entity_id=config_id,
            description=f"Configuration '{record['key']}' updated",
            changes={"before": log_old, "after": log_new},
        )

    return record


def delete_configuration(store: dict[str, Any], config_id: str) -> bool:
    if config_id not in store[CONFIGURATIONS_COLLECTION]:
        return False

    config = store[CONFIGURATIONS_COLLECTION][config_id]
    config_key = config.get("key", "Unknown")

    del store[CONFIGURATIONS_COLLECTION][config_id]

    create_audit_log(
        store,
        user_id=None,
        user_name="System",
        action="delete",
        entity_type="configuration",
        entity_id=config_id,
        description=f"Configuration '{config_key}' deleted",
    )

    return True


# Audit Log Functions
def create_audit_log(
    store: dict[str, Any],
    user_id: Optional[str],
    user_name: Optional[str],
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    description: str = "",
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    changes: Optional[dict] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "user_name": user_name,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "description": description,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "changes": changes,
        "created_at": now,
    }
    store[AUDIT_LOGS_COLLECTION][record_id] = record
    return record


def get_audit_logs(
    store: dict[str, Any],
    user_id: Optional[str] = None,
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[AUDIT_LOGS_COLLECTION].values())

    # User ID filter
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]

    # Action filter
    if action:
        items = [i for i in items if i.get("action") == action]

    # Entity type filter
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    # Date range filter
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

    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    return store[AUDIT_LOGS_COLLECTION].get(log_id)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    users = list(store[USERS_COLLECTION].values())
    configurations = list(store[CONFIGURATIONS_COLLECTION].values())
    audit_logs = list(store[AUDIT_LOGS_COLLECTION].values())

    total_users = len(users)
    active_users = sum(1 for u in users if u.get("status") == "active")
    inactive_users = sum(1 for u in users if u.get("status") == "inactive")
    suspended_users = sum(1 for u in users if u.get("status") == "suspended")

    total_configurations = len(configurations)

    today = date.today()

    recent_logins_today = sum(
        1 for log in audit_logs
        if log.get("action") == "login"
        and log.get("created_at")
        and log["created_at"].date() == today
    )

    audit_logs_today = sum(
        1 for log in audit_logs
        if log.get("created_at")
        and log["created_at"].date() == today
    )

    return {
        "total_users": total_users,
        "active_users": active_users,
        "inactive_users": inactive_users,
        "suspended_users": suspended_users,
        "total_configurations": total_configurations,
        "recent_logins_today": recent_logins_today,
        "audit_logs_today": audit_logs_today,
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store[USERS_COLLECTION]:
        return  # Already seeded

    # Create sample users
    from src.schemas import UserCreateRequest

    users_data = [
        UserCreateRequest(
            name="John Administrator",
            email="john.admin@company.com",
            role="admin",
            department="IT",
            phone="+1-555-0101",
        ),
        UserCreateRequest(
            name="Sarah Manager",
            email="sarah.manager@company.com",
            role="manager",
            department="Operations",
            phone="+1-555-0102",
        ),
        UserCreateRequest(
            name="Mike Developer",
            email="mike.dev@company.com",
            role="user",
            department="Engineering",
            phone="+1-555-0103",
        ),
        UserCreateRequest(
            name="Emily Analyst",
            email="emily.analyst@company.com",
            role="viewer",
            department="Finance",
            phone="+1-555-0104",
        ),
        UserCreateRequest(
            name="David Support",
            email="david.support@company.com",
            role="user",
            department="Customer Support",
            phone="+1-555-0105",
        ),
    ]

    created_users = []
    for user_data in users_data:
        user = create_user(store, user_data)
        if user:
            created_users.append(user)

    # Update one user to inactive status
    if len(created_users) >= 4:
        from src.schemas import UserUpdateRequest
        update_user(store, created_users[3]["id"], UserUpdateRequest(status="inactive"))

    # Simulate a login for the admin user
    if created_users:
        admin_user = created_users[0]
        admin_user["last_login_at"] = datetime.utcnow()
        create_audit_log(
            store,
            user_id=admin_user["id"],
            user_name=admin_user["name"],
            action="login",
            entity_type="system",
            description=f"User '{admin_user['name']}' logged in",
            ip_address="192.168.1.100",
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
        )

    # Create sample configurations
    from src.schemas import ConfigurationCreateRequest

    configs_data = [
        ConfigurationCreateRequest(
            key="app.name",
            value="Admin Dashboard",
            category="general",
            description="Application display name",
            is_sensitive=False,
        ),
        ConfigurationCreateRequest(
            key="app.version",
            value="1.0.0",
            category="general",
            description="Current application version",
            is_sensitive=False,
        ),
        ConfigurationCreateRequest(
            key="security.session_timeout",
            value="3600",
            category="security",
            description="Session timeout in seconds",
            is_sensitive=False,
        ),
        ConfigurationCreateRequest(
            key="security.api_key",
            value="sk-prod-xxxxxxxxxxxx",
            category="security",
            description="Production API key",
            is_sensitive=True,
        ),
        ConfigurationCreateRequest(
            key="notification.email_enabled",
            value="true",
            category="notification",
            description="Enable email notifications",
            is_sensitive=False,
        ),
        ConfigurationCreateRequest(
            key="integration.webhook_url",
            value="https://hooks.example.com/webhook",
            category="integration",
            description="External webhook endpoint",
            is_sensitive=False,
        ),
    ]

    for config_data in configs_data:
        create_configuration(store, config_data)