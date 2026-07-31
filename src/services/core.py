import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    CreateUserRequest, UpdateUserRequest,
    CreateDriverRequest, UpdateDriverRequest,
    CreateTransportRequest, UpdateTransportRequest
)
from src.database import get_store


# Role to permissions mapping
ROLE_PERMISSIONS = {
    "admin": [
        "users.create", "users.read", "users.update", "users.delete",
        "drivers.create", "drivers.read", "drivers.update", "drivers.delete",
        "transports.create", "transports.read", "transports.update", "transports.delete",
        "dispatch.assign", "dispatch.reassign_own", "dispatch.reassign_any", "dispatch.force_assign", "dispatch.cancel",
        "audit.read"
    ],
    "manager": [
        "users.read", "users.update",
        "drivers.create", "drivers.read", "drivers.update", "drivers.delete",
        "transports.create", "transports.read", "transports.update", "transports.delete",
        "dispatch.assign", "dispatch.reassign_own", "dispatch.reassign_any", "dispatch.force_assign", "dispatch.cancel",
        "audit.read"
    ],
    "senior_dispatcher": [
        "drivers.read", "drivers.update",
        "transports.create", "transports.read", "transports.update",
        "dispatch.assign", "dispatch.reassign_own", "dispatch.reassign_any", "dispatch.cancel",
        "audit.read"
    ],
    "dispatcher": [
        "drivers.read",
        "transports.create", "transports.read", "transports.update",
        "dispatch.assign", "dispatch.reassign_own"
    ],
    "driver": [
        "transports.read"
    ],
    "viewer": [
        "drivers.read", "transports.read"
    ]
}


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _get_permissions(role: str) -> list[str]:
    return ROLE_PERMISSIONS.get(role, [])


def _next_transport_number(store: dict[str, Any]) -> str:
    count = len(store["transports"])
    return f"TRN-{count + 1:05d}"


def _get_driver_name(store: dict[str, Any], driver_id: Optional[str]) -> Optional[str]:
    if not driver_id:
        return None
    driver = store["drivers"].get(driver_id)
    if driver:
        return f"{driver['first_name']} {driver['last_name']}"
    return None


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> str:
    if not user_id:
        return "System"
    user = store["users"].get(user_id)
    if user:
        return f"{user['first_name']} {user['last_name']}"
    return "Unknown"


# Default system user for operations
_SYSTEM_USER_ID = None


def _get_system_user_id(store: dict[str, Any]) -> str:
    global _SYSTEM_USER_ID
    if _SYSTEM_USER_ID:
        return _SYSTEM_USER_ID
    for user_id, user in store["users"].items():
        if user.get("role") == "admin":
            _SYSTEM_USER_ID = user_id
            return user_id
    return list(store["users"].keys())[0] if store["users"] else "system"


# Auth functions
def login(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    password_hash = _hash_password(password)
    for user_id, user in store["users"].items():
        if user["email"] == email and user["password_hash"] == password_hash:
            if user["status"] != "active":
                return None
            token = str(uuid.uuid4())
            session_id = str(uuid.uuid4())
            now = datetime.utcnow()
            store["sessions"][session_id] = {
                "id": session_id,
                "user_id": user_id,
                "token_hash": _hash_password(token),
                "expires_at": now + timedelta(hours=1),
                "created_at": now
            }
            return {
                "access_token": token,
                "token_type": "bearer",
                "expires_in": 3600,
                "user": {
                    "id": user_id,
                    "email": user["email"],
                    "first_name": user["first_name"],
                    "last_name": user["last_name"],
                    "role": user["role"],
                    "permissions": _get_permissions(user["role"]),
                    "status": user["status"],
                    "created_at": user["created_at"]
                }
            }
    return None


def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    for user_id, user in store["users"].items():
        if user.get("role") == "admin" and user.get("status") == "active":
            return {
                "id": user_id,
                "email": user["email"],
                "first_name": user["first_name"],
                "last_name": user["last_name"],
                "role": user["role"],
                "permissions": _get_permissions(user["role"]),
                "status": user["status"],
                "created_at": user["created_at"]
            }
    return None


# User functions
def create_user(store: dict[str, Any], data: CreateUserRequest) -> Optional[dict]:
    for existing_user in store["users"].values():
        if existing_user["email"] == data.email:
            return None
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "status": data.status,
        "created_at": now,
        "updated_at": now
    }
    store["users"][user_id] = user
    return user


def get_users(store: dict[str, Any], search: str = None, role: str = None, 
              status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        del update_data["email"]
    
    for field, value in update_data.items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return user


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    
    sessions_to_delete = [sid for sid, s in store["sessions"].items() if s.get("user_id") == user_id]
    for sid in sessions_to_delete:
        del store["sessions"][sid]
    
    del store["users"][user_id]
    return True


# Driver functions
def create_driver(store: dict[str, Any], data: CreateDriverRequest) -> Optional[dict]:
    if data.user_id not in store["users"]:
        return None
    
    for existing_driver in store["drivers"].values():
        if existing_driver["vehicle_plate"] == data.vehicle_plate:
            return None
        if existing_driver["user_id"] == data.user_id:
            return None
    
    driver_id = str(uuid.uuid4())
    now = datetime.utcnow()
    driver = {
        "id": driver_id,
        "user_id": data.user_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "status": "offline",
        "vehicle_type": data.vehicle_type,
        "vehicle_plate": data.vehicle_plate,
        "current_location": data.current_location,
        "active_transport_id": None,
        "created_at": now,
        "updated_at": now
    }
    store["drivers"][driver_id] = driver
    return driver


def get_drivers(store: dict[str, Any], search: str = None, status: str = None,
                vehicle_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["drivers"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("vehicle_plate", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if vehicle_type:
        items = [i for i in items if i.get("vehicle_type") == vehicle_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def get_driver(store: dict[str, Any], driver_id: str) -> Optional[dict]:
    return store["drivers"].get(driver_id)


def update_driver(store: dict[str, Any], driver_id: str, data: UpdateDriverRequest) -> Optional[dict]:
    driver = store["drivers"].get(driver_id)
    if not driver:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        driver[field] = value
    
    driver["updated_at"] = datetime.utcnow()
    return driver


def delete_driver(store: dict[str, Any], driver_id: str) -> bool:
    if driver_id not in store["drivers"]:
        return False
    
    driver = store["drivers"][driver_id]
    if driver.get("active_transport_id"):
        transport = store["transports"].get(driver["active_transport_id"])
        if transport:
            transport["assigned_driver_id"] = None
            transport["status"] = "pending"
    
    del store["drivers"][driver_id]
    return True


def update_driver_status(store: dict[str, Any], driver_id: str, status: str) -> Optional[dict]:
    driver = store["drivers"].get(driver_id)
    if not driver:
        return None
    
    driver["status"] = status
    driver["updated_at"] = datetime.utcnow()
    return driver


# Transport functions
def create_transport(store: dict[str, Any], data: CreateTransportRequest) -> dict:
    transport_id = str(uuid.uuid4())
    now = datetime.utcnow()
    transport = {
        "id": transport_id,
        "transport_number": _next_transport_number(store),
        "customer_name": data.customer_name,
        "customer_phone": data.customer_phone,
        "pickup_address": data.pickup_address,
        "dropoff_address": data.dropoff_address,
        "scheduled_time": data.scheduled_time,
        "status": "pending",
        "priority": data.priority,
        "notes": data.notes,
        "assigned_driver_id": None,
        "assigned_driver_name": None,
        "assigned_by_id": None,
        "assigned_at": None,
        "cancelled_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store["transports"][transport_id] = transport
    return transport


def get_transports(store: dict[str, Any], search: str = None, status: str = None,
                   priority: str = None, date_from: date = None, date_to: date = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["transports"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("transport_number", "").lower() or
                 search_lower in i.get("customer_name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_time") and i["scheduled_time"].date() <= date_to]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        item["assigned_driver_name"] = _get_driver_name(store, item.get("assigned_driver_id"))
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_transport_detail(store: dict[str, Any], transport_id: str) -> Optional[dict]:
    transport = store["transports"].get(transport_id)
    if not transport:
        return None
    
    result = dict(transport)
    
    if transport.get("assigned_driver_id"):
        result["assigned_driver"] = store["drivers"].get(transport["assigned_driver_id"])
    else:
        result["assigned_driver"] = None
    
    assignment_history = []
    for assignment in store["transport_assignments"].values():
        if assignment.get("transport_id") == transport_id:
            history_item = {
                "id": assignment["id"],
                "action": assignment["action"],
                "previous_driver_id": assignment.get("previous_driver_id"),
                "previous_driver_name": _get_driver_name(store, assignment.get("previous_driver_id")),
                "new_driver_id": assignment.get("new_driver_id"),
                "new_driver_name": _get_driver_name(store, assignment.get("new_driver_id")),
                "performed_by_id": assignment["performed_by_id"],
                "performed_by_name": _get_user_name(store, assignment["performed_by_id"]),
                "reason": assignment.get("reason"),
                "created_at": assignment["created_at"]
            }
            assignment_history.append(history_item)
    
    assignment_history.sort(key=lambda x: x["created_at"], reverse=True)
    result["assignment_history"] = assignment_history
    
    return result


def update_transport(store: dict[str, Any], transport_id: str, data: UpdateTransportRequest) -> Optional[Any]:
    transport = store["transports"].get(transport_id)
    if not transport:
        return None
    
    if transport["status"] in ["completed", "cancelled"]:
        return "invalid_status"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        transport[field] = value
    
    transport["updated_at"] = datetime.utcnow()
    return transport


def delete_transport(store: dict[str, Any], transport_id: str) -> Optional[Any]:
    transport = store["transports"].get(transport_id)
    if not transport:
        return None
    
    if transport["status"] != "pending":
        return "invalid_status"
    
    del store["transports"][transport_id]
    return True


def _create_audit_log(store: dict[str, Any], action_type: str, transport_id: str,
                      previous_driver_id: str = None, new_driver_id: str = None,
                      performed_by_id: str = None, reason: str = None) -> dict:
    transport = store["transports"].get(transport_id)
    audit_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    audit_log = {
        "id": audit_id,
        "action_type": action_type,
        "transport_id": transport_id,
        "transport_number": transport["transport_number"] if transport else "Unknown",
        "previous_driver_id": previous_driver_id,
        "previous_driver_name": _get_driver_name(store, previous_driver_id),
        "new_driver_id": new_driver_id,
        "new_driver_name": _get_driver_name(store, new_driver_id),
        "performed_by_id": performed_by_id or _get_system_user_id(store),
        "performed_by_name": _get_user_name(store, performed_by_id or _get_system_user_id(store)),
        "reason": reason,
        "created_at": now
    }
    store["audit_logs"][audit_id] = audit_log
    return audit_log


def _create_assignment_record(store: dict[str, Any], transport_id: str, action: str,
                               previous_driver_id: str = None, new_driver_id: str = None,
                               performed_by_id: str = None, reason: str = None) -> dict:
    assignment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    assignment = {
        "id": assignment_id,
        "transport_id": transport_id,
        "action": action,
        "previous_driver_id": previous_driver_id,
        "new_driver_id": new_driver_id,
        "performed_by_id": performed_by_id or _get_system_user_id(store),
        "reason": reason,
        "created_at": now
    }
    store["transport_assignments"][assignment_id] = assignment
    return assignment


def assign_driver(store: dict[str, Any], transport_id: str, driver_id: str, 
                  force_assign: bool = False, performed_by_id: str = None) -> Optional[Any]:
    transport = store["transports"].get(transport_id)
    driver = store["drivers"].get(driver_id)
    
    if not transport or not driver:
        return None
    
    if transport["status"] != "pending":
        return "not_pending"
    
    if driver["status"] == "busy" and not force_assign:
        return "driver_busy"
    
    now = datetime.utcnow()
    performer_id = performed_by_id or _get_system_user_id(store)
    
    transport["assigned_driver_id"] = driver_id
    transport["assigned_driver_name"] = f"{driver['first_name']} {driver['last_name']}"
    transport["assigned_by_id"] = performer_id
    transport["assigned_at"] = now
    transport["status"] = "assigned"
    transport["updated_at"] = now
    
    driver["status"] = "busy"
    driver["active_transport_id"] = transport_id
    driver["updated_at"] = now
    
    action_type = "force_assign" if force_assign and driver["status"] == "busy" else "assign"
    
    _create_assignment_record(
        store, transport_id, action_type, None, driver_id, performer_id, None
    )
    
    _create_audit_log(
        store, action_type, transport_id, None, driver_id, performer_id, None
    )
    
    return transport


def reassign_transport(store: dict[str, Any], transport_id: str, driver_id: str,
                       reason: str = None, force_assign: bool = False,
                       performed_by_id: str = None) -> Optional[Any]:
    transport = store["transports"].get(transport_id)
    new_driver = store["drivers"].get(driver_id)
    
    if not transport or not new_driver:
        return None
    
    if transport["status"] not in ["assigned", "in_progress"]:
        return "not_assigned"
    
    if new_driver["status"] == "busy" and not force_assign:
        return "driver_busy"
    
    now = datetime.utcnow()
    performer_id = performed_by_id or _get_system_user_id(store)
    previous_driver_id = transport.get("assigned_driver_id")
    
    if previous_driver_id:
        previous_driver = store["drivers"].get(previous_driver_id)
        if previous_driver:
            previous_driver["status"] = "available"
            previous_driver["active_transport_id"] = None
            previous_driver["updated_at"] = now
    
    transport["assigned_driver_id"] = driver_id
    transport["assigned_driver_name"] = f"{new_driver['first_name']} {new_driver['last_name']}"
    transport["assigned_by_id"] = performer_id
    transport["assigned_at"] = now
    transport["updated_at"] = now
    
    new_driver["status"] = "busy"
    new_driver["active_transport_id"] = transport_id
    new_driver["updated_at"] = now
    
    action_type = "force_assign" if force_assign else "reassign"
    
    _create_assignment_record(
        store, transport_id, action_type, previous_driver_id, driver_id, performer_id, reason
    )
    
    _create_audit_log(
        store, action_type, transport_id, previous_driver_id, driver_id, performer_id, reason
    )
    
    return transport


def cancel_transport(store: dict[str, Any], transport_id: str, reason: str,
                     performed_by_id: str = None) -> Optional[Any]:
    transport = store["transports"].get(transport_id)
    
    if not transport:
        return None
    
    if transport["status"] in ["completed", "cancelled"]:
        return "already_completed"
    
    now = datetime.utcnow()
    performer_id = performed_by_id or _get_system_user_id(store)
    previous_driver_id = transport.get("assigned_driver_id")
    
    if previous_driver_id:
        previous_driver = store["drivers"].get(previous_driver_id)
        if previous_driver:
            previous_driver["status"] = "available"
            previous_driver["active_transport_id"] = None
            previous_driver["updated_at"] = now
    
    transport["status"] = "cancelled"
    transport["cancelled_reason"] = reason
    transport["updated_at"] = now
    
    _create_assignment_record(
        store, transport_id, "cancel", previous_driver_id, None, performer_id, reason
    )
    
    _create_audit_log(
        store, "cancel", transport_id, previous_driver_id, None, performer_id, reason
    )
    
    return transport


# Audit Log functions
def get_audit_logs(store: dict[str, Any], action_type: str = None, user_id: str = None,
                   transport_id: str = None, date_from: date = None, date_to: date = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    
    if user_id:
        items = [i for i in items if i.get("performed_by_id") == user_id]
    
    if transport_id:
        items = [i for i in items if i.get("transport_id") == transport_id]
    
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    transports = list(store["transports"].values())
    drivers = list(store["drivers"].values())
    today = date.today()
    
    pending_transports = sum(1 for t in transports if t.get("status") == "pending")
    assigned_transports = sum(1 for t in transports if t.get("status") == "assigned")
    in_progress_transports = sum(1 for t in transports if t.get("status") == "in_progress")
    completed_today = sum(1 for t in transports 
                         if t.get("status") == "completed" and 
                         t.get("updated_at") and t["updated_at"].date() == today)
    
    available_drivers = sum(1 for d in drivers if d.get("status") == "available")
    busy_drivers = sum(1 for d in drivers if d.get("status") == "busy")
    offline_drivers = sum(1 for d in drivers if d.get("status") in ["offline", "on_break"])
    
    urgent_pending = sum(1 for t in transports 
                        if t.get("status") == "pending" and t.get("priority") == "urgent")
    
    return {
        "pending_transports": pending_transports,
        "assigned_transports": assigned_transports,
        "in_progress_transports": in_progress_transports,
        "completed_today": completed_today,
        "available_drivers": available_drivers,
        "busy_drivers": busy_drivers,
        "offline_drivers": offline_drivers,
        "urgent_pending": urgent_pending
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    # Create admin user
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@dispatch.com",
        "password_hash": _hash_password("admin123"),
        "first_name": "System",
        "last_name": "Administrator",
        "role": "admin",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    # Create manager user
    manager_id = str(uuid.uuid4())
    store["users"][manager_id] = {
        "id": manager_id,
        "email": "manager@dispatch.com",
        "password_hash": _hash_password("manager123"),
        "first_name": "John",
        "last_name": "Manager",
        "role": "manager",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    # Create dispatcher user
    dispatcher_id = str(uuid.uuid4())
    store["users"][dispatcher_id] = {
        "id": dispatcher_id,
        "email": "dispatcher@dispatch.com",
        "password_hash": _hash_password("dispatch123"),
        "first_name": "Sarah",
        "last_name": "Dispatcher",
        "role": "dispatcher",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    # Create driver users
    driver_user_1_id = str(uuid.uuid4())
    store["users"][driver_user_1_id] = {
        "id": driver_user_1_id,
        "email": "mike.driver@dispatch.com",
        "password_hash": _hash_password("driver123"),
        "first_name": "Mike",
        "last_name": "Johnson",
        "role": "driver",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    driver_user_2_id = str(uuid.uuid4())
    store["users"][driver_user_2_id] = {
        "id": driver_user_2_id,
        "email": "emily.driver@dispatch.com",
        "password_hash": _hash_password("driver123"),
        "first_name": "Emily",
        "last_name": "Davis",
        "role": "driver",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    driver_user_3_id = str(uuid.uuid4())
    store["users"][driver_user_3_id] = {
        "id": driver_user_3_id,
        "email": "robert.driver@dispatch.com",
        "password_hash": _hash_password("driver123"),
        "first_name": "Robert",
        "last_name": "Wilson",
        "role": "driver",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    # Create drivers
    driver_1_id = str(uuid.uuid4())
    store["drivers"][driver_1_id] = {
        "id": driver_1_id,
        "user_id": driver_user_1_id,
        "first_name": "Mike",
        "last_name": "Johnson",
        "phone": "+1-555-0101",
        "status": "available",
        "vehicle_type": "sedan",
        "vehicle_plate": "ABC-1234",
        "current_location": "Downtown Station",
        "active_transport_id": None,
        "created_at": now,
        "updated_at": now
    }
    
    driver_2_id = str(uuid.uuid4())
    store["drivers"][driver_2_id] = {
        "id": driver_2_id,
        "user_id": driver_user_2_id,
        "first_name": "Emily",
        "last_name": "Davis",
        "phone": "+1-555-0102",
        "status": "available",
        "vehicle_type": "suv",
        "vehicle_plate": "XYZ-5678",
        "current_location": "Airport Terminal",
        "active_transport_id": None,
        "created_at": now,
        "updated_at": now
    }
    
    driver_3_id = str(uuid.uuid4())
    store["drivers"][driver_3_id] = {
        "id": driver_3_id,
        "user_id": driver_user_3_id,
        "first_name": "Robert",
        "last_name": "Wilson",
        "phone": "+1-555-0103",
        "status": "offline",
        "vehicle_type": "van",
        "vehicle_plate": "VAN-9012",
        "current_location": "North Hub",
        "active_transport_id": None,
        "created_at": now,
        "updated_at": now
    }
    
    # Create transports
    transport_1_id = str(uuid.uuid4())
    store["transports"][transport_1_id] = {
        "id": transport_1_id,
        "transport_number": "TRN-00001",
        "customer_name": "Alice Thompson",
        "customer_phone": "+1-555-1001",
        "pickup_address": "123 Main Street, Downtown",
        "dropoff_address": "456 Oak Avenue, Suburbs",
        "scheduled_time": now + timedelta(hours=2),
        "status": "pending",
        "priority": "high",
        "notes": "Customer requires wheelchair accessible vehicle",
        "assigned_driver_id": None,
        "assigned_driver_name": None,
        "assigned_by_id": None,
        "assigned_at": None,
        "cancelled_reason": None,
        "created_at": now,
        "updated_at": now
    }
    
    transport_2_id = str(uuid.uuid4())
    store["transports"][transport_2_id] = {
        "id": transport_2_id,
        "transport_number": "TRN-00002",
        "customer_name": "Bob Martinez",
        "customer_phone": "+1-555-1002",
        "pickup_address": "789 Pine Road, Business District",
        "dropoff_address": "321 Elm Street, Residential",
        "scheduled_time": now + timedelta(hours=1),
        "status": "pending",
        "priority": "urgent",
        "notes": "VIP customer - executive pickup",
        "assigned_driver_id": None,
        "assigned_driver_name": None,
        "assigned_by_id": None,
        "assigned_at": None,
        "cancelled_reason": None,
        "created_at": now,
        "updated_at": now
    }
    
    transport_3_id = str(uuid.uuid4())
    store["transports"][transport_3_id] = {
        "id": transport_3_id,
        "transport_number": "TRN-00003",
        "customer_name": "Carol White",
        "customer_phone": "+1-555-1003",
        "pickup_address": "555 Maple Lane, Hospital",
        "dropoff_address": "777 Cherry Way, Senior Center",
        "scheduled_time": now + timedelta(hours=3),
        "status": "pending",
        "priority": "medium",
        "notes": "Medical appointment transport",
        "assigned_driver_id": None,
        "assigned_driver_name": None,
        "assigned_by_id": None,
        "assigned_at": None,
        "cancelled_reason": None,
        "created_at": now,
        "updated_at": now
    }
    
    transport_4_id = str(uuid.uuid4())
    store["transports"][transport_4_id] = {
        "id": transport_4_id,
        "transport_number": "TRN-00004",
        "customer_name": "David Brown",
        "customer_phone": "+1-555-1004",
        "pickup_address": "999 Airport Road, Terminal B",
        "dropoff_address": "111 Hotel Boulevard, Grand Hotel",
        "scheduled_time": now + timedelta(hours=4),
        "status": "pending",
        "priority": "low",
        "notes": "Airport pickup with luggage",
        "assigned_driver_id": None,
        "assigned_driver_name": None,
        "assigned_by_id": None,
        "assigned_at": None,
        "cancelled_reason": None,
        "created_at": now,
        "updated_at": now
    }