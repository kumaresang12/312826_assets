import uuid
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    RegisterRequest, UpdateProfileRequest, CreateUserRequest,
    UpdateUserRequest, CreateRoleRequest, UpdateRoleRequest
)


# Token storage for simplified auth (maps token -> user_id, session_id)
_tokens: dict[str, dict[str, str]] = {}


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, hashed: str) -> bool:
    return _hash_password(password) == hashed


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def get_user_id_from_token(token: str) -> Optional[str]:
    if not token:
        return None
    token_data = _tokens.get(token)
    return token_data.get("user_id") if token_data else None


def get_session_id_from_token(token: str) -> Optional[str]:
    if not token:
        return None
    token_data = _tokens.get(token)
    return token_data.get("session_id") if token_data else None


def _get_user_with_role(store: dict[str, Any], user: dict) -> dict:
    role = store["roles"].get(user.get("role_id"))
    result = {**user}
    result["full_name"] = f"{user['first_name']} {user['last_name']}"
    if role:
        result["role"] = {"id": role["id"], "name": role["name"]}
    else:
        result["role"] = None
    return result


def _count_users_with_role(store: dict[str, Any], role_id: str) -> int:
    return sum(1 for u in store["users"].values() if u.get("role_id") == role_id and not u.get("deleted_at"))


def _get_role_permissions(store: dict[str, Any], role_id: str) -> list:
    permission_ids = [rp["permission_id"] for rp in store["role_permissions"].values() if rp["role_id"] == role_id]
    return [store["permissions"][pid] for pid in permission_ids if pid in store["permissions"]]


def login(store: dict[str, Any], email: str, password: str, remember_me: bool = False) -> dict:
    user = None
    for u in store["users"].values():
        if u["email"].lower() == email.lower() and not u.get("deleted_at"):
            user = u
            break
    
    if not user:
        return {"error": "Invalid email or password", "status_code": 401}
    
    if user["status"] == "locked":
        if user.get("locked_until") and datetime.fromisoformat(user["locked_until"].replace("Z", "")) > datetime.utcnow():
            return {"error": "Account is locked. Please try again later.", "status_code": 401}
        else:
            user["status"] = "active"
            user["failed_login_attempts"] = 0
            user["locked_until"] = None
    
    if not _verify_password(password, user["password_hash"]):
        user["failed_login_attempts"] = user.get("failed_login_attempts", 0) + 1
        if user["failed_login_attempts"] >= 5:
            user["status"] = "locked"
            user["locked_until"] = (datetime.utcnow() + timedelta(minutes=30)).isoformat() + "Z"
        return {"error": "Invalid email or password", "status_code": 401}
    
    if user["status"] == "inactive":
        return {"error": "Account is inactive", "status_code": 401}
    
    user["failed_login_attempts"] = 0
    user["last_login_at"] = datetime.utcnow().isoformat() + "Z"
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    access_token = _generate_token()
    refresh_token = _generate_token()
    
    expires_in = 3600 if not remember_me else 900
    session_expires = timedelta(days=30) if remember_me else timedelta(days=7)
    
    session_id = str(uuid.uuid4())
    session = {
        "id": session_id,
        "user_id": user["id"],
        "refresh_token_hash": _hash_token(refresh_token),
        "device_info": "Web Browser",
        "ip_address": "127.0.0.1",
        "location": None,
        "created_at": datetime.utcnow().isoformat() + "Z",
        "last_active_at": datetime.utcnow().isoformat() + "Z",
        "expires_at": (datetime.utcnow() + session_expires).isoformat() + "Z",
        "revoked_at": None
    }
    store["sessions"][session_id] = session
    
    _tokens[access_token] = {"user_id": user["id"], "session_id": session_id}
    _tokens[refresh_token] = {"user_id": user["id"], "session_id": session_id, "is_refresh": True}
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": expires_in
    }


def register(store: dict[str, Any], data: RegisterRequest) -> dict:
    for u in store["users"].values():
        if u["email"].lower() == data.email.lower() and not u.get("deleted_at"):
            return {"error": "Email already registered", "status_code": 409}
    
    default_role = None
    for r in store["roles"].values():
        if r["name"] == "User":
            default_role = r
            break
    
    user_id = str(uuid.uuid4())
    verification_token = _generate_token()
    now = datetime.utcnow()
    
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
        "email_verification_expires_at": (now + timedelta(hours=24)).isoformat() + "Z",
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": default_role["id"] if default_role else None,
        "last_login_at": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
        "deleted_at": None
    }
    store["users"][user_id] = user
    
    return {
        "message": "Registration successful. Please verify your email.",
        "user_id": user_id
    }


def verify_email(store: dict[str, Any], token: str) -> dict:
    user = None
    for u in store["users"].values():
        if u.get("email_verification_token") == token:
            user = u
            break
    
    if not user:
        return {"error": "Invalid verification token", "status_code": 404}
    
    if user.get("email_verification_expires_at"):
        expires = datetime.fromisoformat(user["email_verification_expires_at"].replace("Z", ""))
        if expires < datetime.utcnow():
            return {"error": "Verification token has expired", "status_code": 400}
    
    user["email_verified"] = True
    user["email_verification_token"] = None
    user["email_verification_expires_at"] = None
    if user["status"] == "pending":
        user["status"] = "active"
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {"message": "Email verified successfully"}


def resend_verification(store: dict[str, Any], email: str) -> dict:
    user = None
    for u in store["users"].values():
        if u["email"].lower() == email.lower() and not u.get("deleted_at"):
            user = u
            break
    
    if not user:
        return {"error": "User not found", "status_code": 404}
    
    if user["email_verified"]:
        return {"error": "Email already verified", "status_code": 400}
    
    user["email_verification_token"] = _generate_token()
    user["email_verification_expires_at"] = (datetime.utcnow() + timedelta(hours=24)).isoformat() + "Z"
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {"message": "Verification email sent"}


def forgot_password(store: dict[str, Any], email: str) -> dict:
    user = None
    for u in store["users"].values():
        if u["email"].lower() == email.lower() and not u.get("deleted_at"):
            user = u
            break
    
    if not user:
        return {"error": "User not found", "status_code": 404}
    
    user["password_reset_token"] = _generate_token()
    user["password_reset_expires_at"] = (datetime.utcnow() + timedelta(hours=1)).isoformat() + "Z"
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {"message": "Password reset email sent"}


def reset_password(store: dict[str, Any], token: str, password: str) -> dict:
    user = None
    for u in store["users"].values():
        if u.get("password_reset_token") == token:
            user = u
            break
    
    if not user:
        return {"error": "Invalid reset token", "status_code": 404}
    
    if user.get("password_reset_expires_at"):
        expires = datetime.fromisoformat(user["password_reset_expires_at"].replace("Z", ""))
        if expires < datetime.utcnow():
            return {"error": "Reset token has expired", "status_code": 400}
    
    user["password_hash"] = _hash_password(password)
    user["password_reset_token"] = None
    user["password_reset_expires_at"] = None
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    for session in store["sessions"].values():
        if session["user_id"] == user["id"] and not session.get("revoked_at"):
            session["revoked_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {"message": "Password reset successful"}


def change_password(store: dict[str, Any], user_id: str, current_password: str, new_password: str) -> dict:
    user = store["users"].get(user_id)
    if not user:
        return {"error": "User not found", "status_code": 401}
    
    if not _verify_password(current_password, user["password_hash"]):
        return {"error": "Current password is incorrect", "status_code": 400}
    
    user["password_hash"] = _hash_password(new_password)
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {"message": "Password changed successfully"}


def refresh_token(store: dict[str, Any], refresh_token: str) -> dict:
    token_data = _tokens.get(refresh_token)
    if not token_data or not token_data.get("is_refresh"):
        return {"error": "Invalid refresh token", "status_code": 401}
    
    session = store["sessions"].get(token_data["session_id"])
    if not session or session.get("revoked_at"):
        return {"error": "Session has been revoked", "status_code": 401}
    
    expires = datetime.fromisoformat(session["expires_at"].replace("Z", ""))
    if expires < datetime.utcnow():
        return {"error": "Session has expired", "status_code": 401}
    
    user = store["users"].get(token_data["user_id"])
    if not user or user.get("deleted_at"):
        return {"error": "User not found", "status_code": 401}
    
    new_access_token = _generate_token()
    new_refresh_token = _generate_token()
    
    del _tokens[refresh_token]
    _tokens[new_access_token] = {"user_id": user["id"], "session_id": session["id"]}
    _tokens[new_refresh_token] = {"user_id": user["id"], "session_id": session["id"], "is_refresh": True}
    
    session["refresh_token_hash"] = _hash_token(new_refresh_token)
    session["last_active_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "Bearer",
        "expires_in": 3600
    }


def logout(store: dict[str, Any], user_id: str, refresh_token: Optional[str]) -> dict:
    if refresh_token:
        token_data = _tokens.get(refresh_token)
        if token_data and token_data.get("session_id"):
            session = store["sessions"].get(token_data["session_id"])
            if session:
                session["revoked_at"] = datetime.utcnow().isoformat() + "Z"
            del _tokens[refresh_token]
    
    return {"message": "Logged out successfully"}


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user or user.get("deleted_at"):
        return None
    return _get_user_with_role(store, user)


def update_current_user(store: dict[str, Any], user_id: str, data: UpdateProfileRequest) -> dict:
    user = store["users"].get(user_id)
    if not user:
        return {"error": "User not found", "status_code": 401}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ["first_name", "last_name", "avatar_url"]:
            user[field] = value
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return _get_user_with_role(store, user)


def get_users(store: dict[str, Any], search: str = None, status: str = None,
              role_id: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = [u for u in store["users"].values() if not u.get("deleted_at")]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("email", "").lower() or
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if role_id:
        items = [i for i in items if i.get("role_id") == role_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = [_get_user_with_role(store, u) for u in paginated]
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    for u in store["users"].values():
        if u["email"].lower() == data.email.lower() and not u.get("deleted_at"):
            return {"error": "Email already registered", "status_code": 409}
    
    if data.role_id and data.role_id not in store["roles"]:
        return {"error": "Role not found", "status_code": 404}
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "avatar_url": None,
        "status": data.status,
        "email_verified": False,
        "email_verification_token": _generate_token(),
        "email_verification_expires_at": (now + timedelta(hours=24)).isoformat() + "Z",
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": data.role_id,
        "last_login_at": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
        "deleted_at": None
    }
    store["users"][user_id] = user
    
    return _get_user_with_role(store, user)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user or user.get("deleted_at"):
        return None
    return _get_user_with_role(store, user)


def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> dict:
    user = store["users"].get(user_id)
    if not user or user.get("deleted_at"):
        return {"error": "User not found", "status_code": 404}
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "role_id" in update_data and update_data["role_id"]:
        if update_data["role_id"] not in store["roles"]:
            return {"error": "Role not found", "status_code": 404}
    
    for field, value in update_data.items():
        if field in ["first_name", "last_name", "role_id", "avatar_url"]:
            user[field] = value
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return _get_user_with_role(store, user)


def delete_user(store: dict[str, Any], user_id: str, current_user_id: str) -> dict:
    user = store["users"].get(user_id)
    if not user or user.get("deleted_at"):
        return {"error": "User not found", "status_code": 404}
    
    if user_id == current_user_id:
        return {"error": "Cannot delete yourself", "status_code": 400}
    
    admin_role = None
    for r in store["roles"].values():
        if r["name"] == "Admin":
            admin_role = r
            break
    
    if admin_role and user.get("role_id") == admin_role["id"]:
        admin_count = sum(1 for u in store["users"].values() 
                        if u.get("role_id") == admin_role["id"] and not u.get("deleted_at"))
        if admin_count <= 1:
            return {"error": "Cannot delete the last admin", "status_code": 400}
    
    user["deleted_at"] = datetime.utcnow().isoformat() + "Z"
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {"success": True}


def update_user_status(store: dict[str, Any], user_id: str, status: str) -> dict:
    user = store["users"].get(user_id)
    if not user or user.get("deleted_at"):
        return {"error": "User not found", "status_code": 404}
    
    user["status"] = status
    if status == "locked":
        user["locked_until"] = (datetime.utcnow() + timedelta(minutes=30)).isoformat() + "Z"
    elif status == "active":
        user["failed_login_attempts"] = 0
        user["locked_until"] = None
    user["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return _get_user_with_role(store, user)


def get_roles(store: dict[str, Any], search: str = None, sort_by: str = "name",
              order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["roles"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = []
    for role in paginated:
        permissions = _get_role_permissions(store, role["id"])
        response_items.append({
            **role,
            "permissions": permissions,
            "user_count": _count_users_with_role(store, role["id"])
        })
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def create_role(store: dict[str, Any], data: CreateRoleRequest) -> dict:
    for r in store["roles"].values():
        if r["name"].lower() == data.name.lower():
            return {"error": "Role name already exists", "status_code": 409}
    
    for pid in data.permission_ids:
        if pid not in store["permissions"]:
            return {"error": f"Permission {pid} not found", "status_code": 404}
    
    role_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    role = {
        "id": role_id,
        "name": data.name,
        "description": data.description,
        "is_system": False,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z"
    }
    store["roles"][role_id] = role
    
    for pid in data.permission_ids:
        rp_id = str(uuid.uuid4())
        store["role_permissions"][rp_id] = {
            "id": rp_id,
            "role_id": role_id,
            "permission_id": pid
        }
    
    permissions = _get_role_permissions(store, role_id)
    return {
        **role,
        "permissions": permissions,
        "user_count": 0
    }


def get_role(store: dict[str, Any], role_id: str) -> Optional[dict]:
    role = store["roles"].get(role_id)
    if not role:
        return None
    
    permissions = _get_role_permissions(store, role_id)
    return {
        **role,
        "permissions": permissions,
        "user_count": _count_users_with_role(store, role_id)
    }


def update_role(store: dict[str, Any], role_id: str, data: UpdateRoleRequest) -> dict:
    role = store["roles"].get(role_id)
    if not role:
        return {"error": "Role not found", "status_code": 404}
    
    if role.get("is_system"):
        return {"error": "Cannot modify system role", "status_code": 400}
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        for r in store["roles"].values():
            if r["id"] != role_id and r["name"].lower() == update_data["name"].lower():
                return {"error": "Role name already exists", "status_code": 409}
        role["name"] = update_data["name"]
    
    if "description" in update_data:
        role["description"] = update_data["description"]
    
    if "permission_ids" in update_data and update_data["permission_ids"] is not None:
        for pid in update_data["permission_ids"]:
            if pid not in store["permissions"]:
                return {"error": f"Permission {pid} not found", "status_code": 404}
        
        to_delete = [rp_id for rp_id, rp in store["role_permissions"].items() if rp["role_id"] == role_id]
        for rp_id in to_delete:
            del store["role_permissions"][rp_id]
        
        for pid in update_data["permission_ids"]:
            rp_id = str(uuid.uuid4())
            store["role_permissions"][rp_id] = {
                "id": rp_id,
                "role_id": role_id,
                "permission_id": pid
            }
    
    role["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    permissions = _get_role_permissions(store, role_id)
    return {
        **role,
        "permissions": permissions,
        "user_count": _count_users_with_role(store, role_id)
    }


def delete_role(store: dict[str, Any], role_id: str) -> dict:
    role = store["roles"].get(role_id)
    if not role:
        return {"error": "Role not found", "status_code": 404}
    
    if role.get("is_system"):
        return {"error": "Cannot delete system role", "status_code": 400}
    
    user_count = _count_users_with_role(store, role_id)
    if user_count > 0:
        return {"error": "Cannot delete role with assigned users", "status_code": 409}
    
    to_delete = [rp_id for rp_id, rp in store["role_permissions"].items() if rp["role_id"] == role_id]
    for rp_id in to_delete:
        del store["role_permissions"][rp_id]
    
    del store["roles"][role_id]
    
    return {"success": True}


def get_permissions(store: dict[str, Any], resource: str = None) -> dict:
    items = list(store["permissions"].values())
    
    if resource:
        items = [p for p in items if p.get("resource") == resource]
    
    return {"items": items}


def get_sessions(store: dict[str, Any], user_id: str, current_session_id: str = None) -> dict:
    sessions = []
    for s in store["sessions"].values():
        if s["user_id"] == user_id and not s.get("revoked_at"):
            expires = datetime.fromisoformat(s["expires_at"].replace("Z", ""))
            if expires > datetime.utcnow():
                session_data = {**s}
                session_data["is_current"] = (s["id"] == current_session_id)
                sessions.append(session_data)
    
    return {"items": sessions}


def revoke_session(store: dict[str, Any], user_id: str, session_id: str) -> dict:
    session = store["sessions"].get(session_id)
    if not session:
        return {"error": "Session not found", "status_code": 404}
    
    if session["user_id"] != user_id:
        return {"error": "Session not found", "status_code": 404}
    
    session["revoked_at"] = datetime.utcnow().isoformat() + "Z"
    
    return {"success": True}


def revoke_all_sessions(store: dict[str, Any], user_id: str, current_session_id: str = None) -> dict:
    count = 0
    for session in store["sessions"].values():
        if session["user_id"] == user_id and session["id"] != current_session_id and not session.get("revoked_at"):
            session["revoked_at"] = datetime.utcnow().isoformat() + "Z"
            count += 1
    
    return {"message": f"Revoked {count} sessions"}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["permissions"]:
        return
    
    now = datetime.utcnow()
    
    resources = ["users", "roles", "permissions", "sessions"]
    actions = ["create", "read", "update", "delete", "manage"]
    
    for resource in resources:
        for action in actions:
            perm_id = str(uuid.uuid4())
            store["permissions"][perm_id] = {
                "id": perm_id,
                "resource": resource,
                "action": action,
                "name": f"{resource}:{action}",
                "description": f"Can {action} {resource}"
            }
    
    admin_role_id = str(uuid.uuid4())
    user_role_id = str(uuid.uuid4())
    manager_role_id = str(uuid.uuid4())
    
    store["roles"][admin_role_id] = {
        "id": admin_role_id,
        "name": "Admin",
        "description": "Full system access",
        "is_system": True,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z"
    }
    
    store["roles"][user_role_id] = {
        "id": user_role_id,
        "name": "User",
        "description": "Standard user access",
        "is_system": True,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z"
    }
    
    store["roles"][manager_role_id] = {
        "id": manager_role_id,
        "name": "Manager",
        "description": "User management access",
        "is_system": False,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z"
    }
    
    for perm_id in store["permissions"].keys():
        rp_id = str(uuid.uuid4())
        store["role_permissions"][rp_id] = {
            "id": rp_id,
            "role_id": admin_role_id,
            "permission_id": perm_id
        }
    
    for perm_id, perm in store["permissions"].items():
        if perm["action"] == "read" or (perm["resource"] == "sessions" and perm["action"] in ["read", "delete"]):
            rp_id = str(uuid.uuid4())
            store["role_permissions"][rp_id] = {
                "id": rp_id,
                "role_id": user_role_id,
                "permission_id": perm_id
            }
    
    for perm_id, perm in store["permissions"].items():
        if perm["resource"] in ["users", "sessions"]:
            rp_id = str(uuid.uuid4())
            store["role_permissions"][rp_id] = {
                "id": rp_id,
                "role_id": manager_role_id,
                "permission_id": perm_id
            }
    
    admin_user_id = str(uuid.uuid4())
    store["users"][admin_user_id] = {
        "id": admin_user_id,
        "email": "admin@example.com",
        "password_hash": _hash_password("Admin123!"),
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
        "last_login_at": now.isoformat() + "Z",
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
        "deleted_at": None
    }
    
    manager_user_id = str(uuid.uuid4())
    store["users"][manager_user_id] = {
        "id": manager_user_id,
        "email": "manager@example.com",
        "password_hash": _hash_password("Manager123!"),
        "first_name": "Jane",
        "last_name": "Manager",
        "avatar_url": None,
        "status": "active",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": manager_role_id,
        "last_login_at": (now - timedelta(days=1)).isoformat() + "Z",
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": (now - timedelta(days=30)).isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
        "deleted_at": None
    }
    
    regular_user_id = str(uuid.uuid4())
    store["users"][regular_user_id] = {
        "id": regular_user_id,
        "email": "john.doe@example.com",
        "password_hash": _hash_password("User1234!"),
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
        "last_login_at": (now - timedelta(hours=2)).isoformat() + "Z",
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": (now - timedelta(days=60)).isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
        "deleted_at": None
    }
    
    pending_user_id = str(uuid.uuid4())
    store["users"][pending_user_id] = {
        "id": pending_user_id,
        "email": "pending@example.com",
        "password_hash": _hash_password("Pending123!"),
        "first_name": "Pending",
        "last_name": "User",
        "avatar_url": None,
        "status": "pending",
        "email_verified": False,
        "email_verification_token": _generate_token(),
        "email_verification_expires_at": (now + timedelta(hours=24)).isoformat() + "Z",
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": user_role_id,
        "last_login_at": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": (now - timedelta(hours=12)).isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
        "deleted_at": None
    }
    
    inactive_user_id = str(uuid.uuid4())
    store["users"][inactive_user_id] = {
        "id": inactive_user_id,
        "email": "inactive@example.com",
        "password_hash": _hash_password("Inactive123!"),
        "first_name": "Inactive",
        "last_name": "Account",
        "avatar_url": None,
        "status": "inactive",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": user_role_id,
        "last_login_at": (now - timedelta(days=90)).isoformat() + "Z",
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": (now - timedelta(days=180)).isoformat() + "Z",
        "updated_at": (now - timedelta(days=30)).isoformat() + "Z",
        "deleted_at": None
    }