import uuid
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    RegisterRequest, UpdateProfileRequest, CreateUserRequest, UpdateUserRequest,
    CreateRoleRequest, UpdateRoleRequest
)

USERS = "users"
ROLES = "roles"
PERMISSIONS = "permissions"
ROLE_PERMISSIONS = "role_permissions"
SESSIONS = "sessions"

ACCESS_TOKEN_EXPIRE_MINUTES = 15
REFRESH_TOKEN_EXPIRE_DAYS = 7
EMAIL_VERIFICATION_EXPIRE_HOURS = 24
PASSWORD_RESET_EXPIRE_HOURS = 1


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, hashed: str) -> bool:
    return _hash_password(password) == hashed


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _create_access_token(user_id: str, session_id: str) -> str:
    return f"{user_id}:{session_id}:{secrets.token_urlsafe(16)}"


def validate_access_token(store: dict[str, Any], token: str) -> Optional[str]:
    try:
        parts = token.split(":")
        if len(parts) < 2:
            return None
        user_id = parts[0]
        session_id = parts[1]
        session = store[SESSIONS].get(session_id)
        if not session:
            return None
        if session["user_id"] != user_id:
            return None
        if datetime.fromisoformat(session["expires_at"].replace("Z", "")) < datetime.utcnow():
            return None
        return user_id
    except Exception:
        return None


def get_session_id_from_token(store: dict[str, Any], token: str) -> Optional[str]:
    try:
        parts = token.split(":")
        if len(parts) < 2:
            return None
        return parts[1]
    except Exception:
        return None


def login(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    user = None
    for u in store[USERS].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    if not user:
        return None
    if not _verify_password(password, user["password_hash"]):
        return None
    if user["status"] != "active":
        return None
    if not user["email_verified"]:
        return None
    
    session_id = str(uuid.uuid4())
    refresh_token = _generate_token()
    now = datetime.utcnow()
    session = {
        "id": session_id,
        "user_id": user["id"],
        "refresh_token_hash": _hash_token(refresh_token),
        "device_info": None,
        "ip_address": None,
        "user_agent": None,
        "last_activity_at": now.isoformat() + "Z",
        "expires_at": (now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)).isoformat() + "Z",
        "created_at": now.isoformat() + "Z",
    }
    store[SESSIONS][session_id] = session
    
    user["last_login_at"] = now.isoformat() + "Z"
    user["updated_at"] = now.isoformat() + "Z"
    
    access_token = _create_access_token(user["id"], session_id)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    }


def register(store: dict[str, Any], data: RegisterRequest) -> Optional[dict]:
    for u in store[USERS].values():
        if u["email"].lower() == data.email.lower():
            return None
    
    default_role = None
    for r in store[ROLES].values():
        if r["name"] == "User":
            default_role = r
            break
    if not default_role:
        for r in store[ROLES].values():
            if not r["is_system"]:
                default_role = r
                break
    if not default_role:
        default_role = list(store[ROLES].values())[0] if store[ROLES] else None
    
    now = datetime.utcnow()
    user_id = str(uuid.uuid4())
    verification_token = _generate_token()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "avatar_url": None,
        "status": "pending",
        "email_verified": False,
        "email_verification_token": verification_token,
        "email_verification_expires_at": (now + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS)).isoformat() + "Z",
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": default_role["id"] if default_role else None,
        "last_login_at": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    store[USERS][user_id] = user
    return user


def verify_email(store: dict[str, Any], token: str) -> str:
    user = None
    for u in store[USERS].values():
        if u.get("email_verification_token") == token:
            user = u
            break
    if not user:
        return "not_found"
    
    expires_at = user.get("email_verification_expires_at")
    if expires_at:
        if datetime.fromisoformat(expires_at.replace("Z", "")) < datetime.utcnow():
            return "expired"
    
    now = datetime.utcnow()
    user["email_verified"] = True
    user["email_verification_token"] = None
    user["email_verification_expires_at"] = None
    if user["status"] == "pending":
        user["status"] = "active"
    user["updated_at"] = now.isoformat() + "Z"
    return "success"


def resend_verification(store: dict[str, Any], email: str) -> bool:
    user = None
    for u in store[USERS].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    if not user:
        return False
    
    now = datetime.utcnow()
    user["email_verification_token"] = _generate_token()
    user["email_verification_expires_at"] = (now + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS)).isoformat() + "Z"
    user["updated_at"] = now.isoformat() + "Z"
    return True


def forgot_password(store: dict[str, Any], email: str) -> None:
    user = None
    for u in store[USERS].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    if not user:
        return
    
    now = datetime.utcnow()
    user["password_reset_token"] = _generate_token()
    user["password_reset_expires_at"] = (now + timedelta(hours=PASSWORD_RESET_EXPIRE_HOURS)).isoformat() + "Z"
    user["updated_at"] = now.isoformat() + "Z"


def reset_password(store: dict[str, Any], token: str, new_password: str) -> str:
    user = None
    for u in store[USERS].values():
        if u.get("password_reset_token") == token:
            user = u
            break
    if not user:
        return "not_found"
    
    expires_at = user.get("password_reset_expires_at")
    if expires_at:
        if datetime.fromisoformat(expires_at.replace("Z", "")) < datetime.utcnow():
            return "expired"
    
    now = datetime.utcnow()
    user["password_hash"] = _hash_password(new_password)
    user["password_reset_token"] = None
    user["password_reset_expires_at"] = None
    user["updated_at"] = now.isoformat() + "Z"
    
    sessions_to_delete = [s["id"] for s in store[SESSIONS].values() if s["user_id"] == user["id"]]
    for sid in sessions_to_delete:
        del store[SESSIONS][sid]
    
    return "success"


def refresh_token(store: dict[str, Any], refresh_token_value: str) -> Optional[dict]:
    token_hash = _hash_token(refresh_token_value)
    session = None
    for s in store[SESSIONS].values():
        if s["refresh_token_hash"] == token_hash:
            session = s
            break
    if not session:
        return None
    
    if datetime.fromisoformat(session["expires_at"].replace("Z", "")) < datetime.utcnow():
        del store[SESSIONS][session["id"]]
        return None
    
    user = store[USERS].get(session["user_id"])
    if not user:
        return None
    
    now = datetime.utcnow()
    new_refresh_token = _generate_token()
    session["refresh_token_hash"] = _hash_token(new_refresh_token)
    session["last_activity_at"] = now.isoformat() + "Z"
    session["expires_at"] = (now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)).isoformat() + "Z"
    
    access_token = _create_access_token(user["id"], session["id"])
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "Bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    }


def logout(store: dict[str, Any], refresh_token_value: str) -> bool:
    token_hash = _hash_token(refresh_token_value)
    session = None
    for s in store[SESSIONS].values():
        if s["refresh_token_hash"] == token_hash:
            session = s
            break
    if not session:
        return False
    del store[SESSIONS][session["id"]]
    return True


def change_password(store: dict[str, Any], user_id: str, current_password: str, new_password: str) -> Optional[str]:
    user = store[USERS].get(user_id)
    if not user:
        return None
    if not _verify_password(current_password, user["password_hash"]):
        return "wrong_password"
    
    now = datetime.utcnow()
    user["password_hash"] = _hash_password(new_password)
    user["updated_at"] = now.isoformat() + "Z"
    return "success"


def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS].get(user_id)
    if not user:
        return None
    
    role = store[ROLES].get(user["role_id"]) if user.get("role_id") else None
    role_response = None
    permissions = []
    
    if role:
        role_permissions = [
            store[PERMISSIONS][rp["permission_id"]]
            for rp in store[ROLE_PERMISSIONS].values()
            if rp["role_id"] == role["id"] and rp["permission_id"] in store[PERMISSIONS]
        ]
        permissions = [p["code"] for p in role_permissions]
        user_count = sum(1 for u in store[USERS].values() if u.get("role_id") == role["id"])
        role_response = {
            **role,
            "permissions": role_permissions,
            "user_count": user_count,
        }
    
    return {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "avatar_url": user.get("avatar_url"),
        "status": user["status"],
        "email_verified": user["email_verified"],
        "role": role_response,
        "permissions": permissions,
        "last_login_at": user.get("last_login_at"),
        "created_at": user["created_at"],
        "updated_at": user["updated_at"],
    }


def update_user_profile(store: dict[str, Any], user_id: str, data: UpdateProfileRequest) -> Optional[dict]:
    user = store[USERS].get(user_id)
    if not user:
        return None
    
    now = datetime.utcnow()
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["first_name", "last_name", "avatar_url"]:
            user[field] = value
    user["updated_at"] = now.isoformat() + "Z"
    
    return get_user_profile(store, user_id)


def is_admin(store: dict[str, Any], user_id: str) -> bool:
    user = store[USERS].get(user_id)
    if not user:
        return False
    role = store[ROLES].get(user.get("role_id"))
    if not role:
        return False
    if role["name"] == "Admin":
        return True
    
    role_permissions = [
        store[PERMISSIONS][rp["permission_id"]]
        for rp in store[ROLE_PERMISSIONS].values()
        if rp["role_id"] == role["id"] and rp["permission_id"] in store[PERMISSIONS]
    ]
    for p in role_permissions:
        if p["action"] == "manage" or (p["resource"] == "users" and p["action"] in ["create", "update", "delete"]):
            return True
    return False


def get_users(store: dict[str, Any], search: Optional[str], status: Optional[str],
              role_id: Optional[str], sort_by: str, order: str, page: int, page_size: int) -> dict:
    items = list(store[USERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("email", "").lower()
            or search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if role_id:
        items = [i for i in items if i.get("role_id") == role_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def create_user(store: dict[str, Any], data: CreateUserRequest):
    for u in store[USERS].values():
        if u["email"].lower() == data.email.lower():
            return "email_exists"
    
    if data.role_id not in store[ROLES]:
        return "role_not_found"
    
    now = datetime.utcnow()
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "avatar_url": None,
        "status": data.status or "pending",
        "email_verified": False,
        "email_verification_token": _generate_token(),
        "email_verification_expires_at": (now + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS)).isoformat() + "Z",
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": data.role_id,
        "last_login_at": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    store[USERS][user_id] = user
    return user


def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest):
    user = store[USERS].get(user_id)
    if not user:
        return "not_found"
    
    if data.role_id and data.role_id not in store[ROLES]:
        return "role_not_found"
    
    now = datetime.utcnow()
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["first_name", "last_name", "role_id", "status"]:
            user[field] = value
    user["updated_at"] = now.isoformat() + "Z"
    return user


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS]:
        return False
    
    sessions_to_delete = [s["id"] for s in store[SESSIONS].values() if s["user_id"] == user_id]
    for sid in sessions_to_delete:
        del store[SESSIONS][sid]
    
    del store[USERS][user_id]
    return True


def get_roles(store: dict[str, Any], search: Optional[str], page: int, page_size: int) -> dict:
    items = list(store[ROLES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for role in paginated:
        role_permissions = [
            store[PERMISSIONS][rp["permission_id"]]
            for rp in store[ROLE_PERMISSIONS].values()
            if rp["role_id"] == role["id"] and rp["permission_id"] in store[PERMISSIONS]
        ]
        user_count = sum(1 for u in store[USERS].values() if u.get("role_id") == role["id"])
        result_items.append({
            **role,
            "permissions": role_permissions,
            "user_count": user_count,
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_role(store: dict[str, Any], role_id: str) -> Optional[dict]:
    role = store[ROLES].get(role_id)
    if not role:
        return None
    
    role_permissions = [
        store[PERMISSIONS][rp["permission_id"]]
        for rp in store[ROLE_PERMISSIONS].values()
        if rp["role_id"] == role["id"] and rp["permission_id"] in store[PERMISSIONS]
    ]
    user_count = sum(1 for u in store[USERS].values() if u.get("role_id") == role["id"])
    
    return {
        **role,
        "permissions": role_permissions,
        "user_count": user_count,
    }


def create_role(store: dict[str, Any], data: CreateRoleRequest):
    for r in store[ROLES].values():
        if r["name"].lower() == data.name.lower():
            return "name_exists"
    
    for pid in data.permission_ids:
        if pid not in store[PERMISSIONS]:
            return "permission_not_found"
    
    now = datetime.utcnow()
    role_id = str(uuid.uuid4())
    role = {
        "id": role_id,
        "name": data.name,
        "description": data.description,
        "is_system": False,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    store[ROLES][role_id] = role
    
    for pid in data.permission_ids:
        rp_id = str(uuid.uuid4())
        store[ROLE_PERMISSIONS][rp_id] = {
            "id": rp_id,
            "role_id": role_id,
            "permission_id": pid,
        }
    
    return get_role(store, role_id)


def update_role(store: dict[str, Any], role_id: str, data: UpdateRoleRequest):
    role = store[ROLES].get(role_id)
    if not role:
        return "not_found"
    
    if data.name and role["is_system"] and data.name != role["name"]:
        return "system_role"
    
    if data.permission_ids is not None:
        for pid in data.permission_ids:
            if pid not in store[PERMISSIONS]:
                return "permission_not_found"
    
    now = datetime.utcnow()
    if data.name:
        role["name"] = data.name
    if data.description is not None:
        role["description"] = data.description
    role["updated_at"] = now.isoformat() + "Z"
    
    if data.permission_ids is not None:
        rps_to_delete = [rp["id"] for rp in store[ROLE_PERMISSIONS].values() if rp["role_id"] == role_id]
        for rp_id in rps_to_delete:
            del store[ROLE_PERMISSIONS][rp_id]
        
        for pid in data.permission_ids:
            rp_id = str(uuid.uuid4())
            store[ROLE_PERMISSIONS][rp_id] = {
                "id": rp_id,
                "role_id": role_id,
                "permission_id": pid,
            }
    
    return get_role(store, role_id)


def delete_role(store: dict[str, Any], role_id: str):
    role = store[ROLES].get(role_id)
    if not role:
        return "not_found"
    
    if role["is_system"]:
        return "system_role"
    
    for u in store[USERS].values():
        if u.get("role_id") == role_id:
            return "has_users"
    
    rps_to_delete = [rp["id"] for rp in store[ROLE_PERMISSIONS].values() if rp["role_id"] == role_id]
    for rp_id in rps_to_delete:
        del store[ROLE_PERMISSIONS][rp_id]
    
    del store[ROLES][role_id]
    return True


def get_permissions(store: dict[str, Any], resource: Optional[str]) -> dict:
    items = list(store[PERMISSIONS].values())
    
    if resource:
        items = [i for i in items if i.get("resource") == resource]
    
    return {"items": items}


def get_sessions(store: dict[str, Any], user_id: str, current_session_id: Optional[str]) -> dict:
    now = datetime.utcnow()
    items = []
    
    for session in store[SESSIONS].values():
        if session["user_id"] != user_id:
            continue
        expires_at = datetime.fromisoformat(session["expires_at"].replace("Z", ""))
        if expires_at < now:
            continue
        items.append({
            **session,
            "is_current": session["id"] == current_session_id,
        })
    
    items.sort(key=lambda s: s.get("last_activity_at") or "", reverse=True)
    return {"items": items}


def revoke_session(store: dict[str, Any], user_id: str, session_id: str) -> bool:
    session = store[SESSIONS].get(session_id)
    if not session:
        return False
    if session["user_id"] != user_id:
        return False
    del store[SESSIONS][session_id]
    return True


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[PERMISSIONS]:
        return
    
    now = datetime.utcnow()
    
    resources = ["users", "roles", "permissions", "sessions"]
    actions = ["create", "read", "update", "delete", "manage"]
    
    for resource in resources:
        for action in actions:
            perm_id = str(uuid.uuid4())
            store[PERMISSIONS][perm_id] = {
                "id": perm_id,
                "code": f"{resource}:{action}",
                "name": f"{action.capitalize()} {resource.capitalize()}",
                "description": f"Permission to {action} {resource}",
                "resource": resource,
                "action": action,
            }
    
    admin_role_id = str(uuid.uuid4())
    store[ROLES][admin_role_id] = {
        "id": admin_role_id,
        "name": "Admin",
        "description": "Administrator with full access",
        "is_system": True,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    for perm in store[PERMISSIONS].values():
        rp_id = str(uuid.uuid4())
        store[ROLE_PERMISSIONS][rp_id] = {
            "id": rp_id,
            "role_id": admin_role_id,
            "permission_id": perm["id"],
        }
    
    user_role_id = str(uuid.uuid4())
    store[ROLES][user_role_id] = {
        "id": user_role_id,
        "name": "User",
        "description": "Standard user with limited access",
        "is_system": True,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    user_permissions = ["users:read", "sessions:read", "sessions:delete"]
    for perm in store[PERMISSIONS].values():
        if perm["code"] in user_permissions:
            rp_id = str(uuid.uuid4())
            store[ROLE_PERMISSIONS][rp_id] = {
                "id": rp_id,
                "role_id": user_role_id,
                "permission_id": perm["id"],
            }
    
    manager_role_id = str(uuid.uuid4())
    store[ROLES][manager_role_id] = {
        "id": manager_role_id,
        "name": "Manager",
        "description": "Manager with user management access",
        "is_system": False,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    manager_permissions = ["users:read", "users:create", "users:update", "roles:read", "permissions:read", "sessions:read", "sessions:delete"]
    for perm in store[PERMISSIONS].values():
        if perm["code"] in manager_permissions:
            rp_id = str(uuid.uuid4())
            store[ROLE_PERMISSIONS][rp_id] = {
                "id": rp_id,
                "role_id": manager_role_id,
                "permission_id": perm["id"],
            }
    
    admin_user_id = str(uuid.uuid4())
    store[USERS][admin_user_id] = {
        "id": admin_user_id,
        "email": "admin@example.com",
        "password_hash": _hash_password("admin123"),
        "first_name": "System",
        "last_name": "Administrator",
        "avatar_url": None,
        "status": "active",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": admin_role_id,
        "last_login_at": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    user1_id = str(uuid.uuid4())
    store[USERS][user1_id] = {
        "id": user1_id,
        "email": "john.doe@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Doe",
        "avatar_url": None,
        "status": "active",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": user_role_id,
        "last_login_at": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    user2_id = str(uuid.uuid4())
    store[USERS][user2_id] = {
        "id": user2_id,
        "email": "jane.smith@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Jane",
        "last_name": "Smith",
        "avatar_url": None,
        "status": "active",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": manager_role_id,
        "last_login_at": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    user3_id = str(uuid.uuid4())
    store[USERS][user3_id] = {
        "id": user3_id,
        "email": "pending.user@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "Pending",
        "last_name": "User",
        "avatar_url": None,
        "status": "pending",
        "email_verified": False,
        "email_verification_token": _generate_token(),
        "email_verification_expires_at": (now + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS)).isoformat() + "Z",
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": user_role_id,
        "last_login_at": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }