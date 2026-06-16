import uuid
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    RegisterRequest, CreateUserRequest, UpdateUserRequest,
    CreateRoleRequest, UpdateRoleRequest
)
from src.database import get_store

ACCESS_TOKEN_EXPIRE_MINUTES = 15
REFRESH_TOKEN_EXPIRE_DAYS = 7
REFRESH_TOKEN_EXPIRE_DAYS_REMEMBER = 30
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


# Auth functions
def login(store: dict[str, Any], email: str, password: str, ip_address: str, user_agent: str, remember_me: bool) -> Optional[dict]:
    user = None
    for u in store["users"].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    
    if not user:
        create_audit_log(store, None, "login", "failure", ip_address, user_agent, {"reason": "user_not_found"})
        return None
    
    if not _verify_password(password, user["password_hash"]):
        create_audit_log(store, user["id"], "login", "failure", ip_address, user_agent, {"reason": "invalid_password"})
        return None
    
    if user["status"] != "active":
        create_audit_log(store, user["id"], "login", "failure", ip_address, user_agent, {"reason": "account_not_active"})
        return None
    
    if not user["email_verified"]:
        create_audit_log(store, user["id"], "login", "failure", ip_address, user_agent, {"reason": "email_not_verified"})
        return None
    
    access_token = _generate_token()
    refresh_token = _generate_token()
    
    expire_days = REFRESH_TOKEN_EXPIRE_DAYS_REMEMBER if remember_me else REFRESH_TOKEN_EXPIRE_DAYS
    
    session_id = str(uuid.uuid4())
    now = datetime.utcnow()
    session = {
        "id": session_id,
        "user_id": user["id"],
        "refresh_token_hash": _hash_token(refresh_token),
        "access_token_hash": _hash_token(access_token),
        "ip_address": ip_address,
        "user_agent": user_agent,
        "is_active": True,
        "last_activity_at": now,
        "created_at": now,
        "expires_at": now + timedelta(days=expire_days)
    }
    store["sessions"][session_id] = session
    
    user["last_login_at"] = now
    user["updated_at"] = now
    
    create_audit_log(store, user["id"], "login", "success", ip_address, user_agent, None)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }


def register(store: dict[str, Any], data: RegisterRequest, ip_address: str, user_agent: str) -> Optional[dict]:
    for u in store["users"].values():
        if u["email"].lower() == data.email.lower():
            return None
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    verification_token = _generate_token()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "status": "pending",
        "email_verified": False,
        "email_verification_token": verification_token,
        "email_verification_expires_at": now + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS),
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": None,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["users"][user_id] = user
    
    create_audit_log(store, user_id, "register", "success", ip_address, user_agent, None)
    
    return _format_user_response(store, user)


def verify_email(store: dict[str, Any], token: str, ip_address: str, user_agent: str) -> str:
    user = None
    for u in store["users"].values():
        if u.get("email_verification_token") == token:
            user = u
            break
    
    if not user:
        return "not_found"
    
    if user["email_verification_expires_at"] and datetime.utcnow() > user["email_verification_expires_at"]:
        return "expired"
    
    user["email_verified"] = True
    user["email_verification_token"] = None
    user["email_verification_expires_at"] = None
    user["status"] = "active"
    user["updated_at"] = datetime.utcnow()
    
    create_audit_log(store, user["id"], "email_verify", "success", ip_address, user_agent, None)
    
    return "success"


def resend_verification(store: dict[str, Any], email: str) -> bool:
    user = None
    for u in store["users"].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    
    if not user:
        return False
    
    if user["email_verified"]:
        return True
    
    now = datetime.utcnow()
    user["email_verification_token"] = _generate_token()
    user["email_verification_expires_at"] = now + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS)
    user["updated_at"] = now
    
    return True


def forgot_password(store: dict[str, Any], email: str, ip_address: str, user_agent: str) -> None:
    user = None
    for u in store["users"].values():
        if u["email"].lower() == email.lower():
            user = u
            break
    
    if user:
        now = datetime.utcnow()
        user["password_reset_token"] = _generate_token()
        user["password_reset_expires_at"] = now + timedelta(hours=PASSWORD_RESET_EXPIRE_HOURS)
        user["updated_at"] = now
        create_audit_log(store, user["id"], "password_reset", "success", ip_address, user_agent, {"action": "requested"})


def reset_password(store: dict[str, Any], token: str, new_password: str, ip_address: str, user_agent: str) -> str:
    user = None
    for u in store["users"].values():
        if u.get("password_reset_token") == token:
            user = u
            break
    
    if not user:
        return "not_found"
    
    if user["password_reset_expires_at"] and datetime.utcnow() > user["password_reset_expires_at"]:
        return "expired"
    
    now = datetime.utcnow()
    user["password_hash"] = _hash_password(new_password)
    user["password_reset_token"] = None
    user["password_reset_expires_at"] = None
    user["updated_at"] = now
    
    for session in list(store["sessions"].values()):
        if session["user_id"] == user["id"]:
            session["is_active"] = False
    
    create_audit_log(store, user["id"], "password_reset", "success", ip_address, user_agent, {"action": "completed"})
    
    return "success"


def change_password(store: dict[str, Any], user_id: str, current_password: str, new_password: str, ip_address: str, user_agent: str) -> bool:
    user = store["users"].get(user_id)
    if not user:
        return False
    
    if not _verify_password(current_password, user["password_hash"]):
        create_audit_log(store, user_id, "password_change", "failure", ip_address, user_agent, {"reason": "wrong_current_password"})
        return False
    
    now = datetime.utcnow()
    user["password_hash"] = _hash_password(new_password)
    user["updated_at"] = now
    
    create_audit_log(store, user_id, "password_change", "success", ip_address, user_agent, None)
    
    return True


def refresh_token(store: dict[str, Any], refresh_token_str: str, ip_address: str, user_agent: str) -> Optional[dict]:
    token_hash = _hash_token(refresh_token_str)
    
    session = None
    for s in store["sessions"].values():
        if s["refresh_token_hash"] == token_hash and s["is_active"]:
            session = s
            break
    
    if not session:
        return None
    
    if datetime.utcnow() > session["expires_at"]:
        session["is_active"] = False
        return None
    
    new_access_token = _generate_token()
    now = datetime.utcnow()
    
    session["access_token_hash"] = _hash_token(new_access_token)
    session["last_activity_at"] = now
    
    create_audit_log(store, session["user_id"], "login", "success", ip_address, user_agent, {"action": "token_refresh"})
    
    return {
        "access_token": new_access_token,
        "refresh_token": refresh_token_str,
        "token_type": "Bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }


def logout(store: dict[str, Any], refresh_token_str: str, ip_address: str, user_agent: str) -> None:
    token_hash = _hash_token(refresh_token_str)
    
    for session in store["sessions"].values():
        if session["refresh_token_hash"] == token_hash:
            session["is_active"] = False
            create_audit_log(store, session["user_id"], "logout", "success", ip_address, user_agent, None)
            break


def get_user_id_from_token(store: dict[str, Any], token: str) -> Optional[str]:
    token_hash = _hash_token(token)
    
    for session in store["sessions"].values():
        if session.get("access_token_hash") == token_hash and session["is_active"]:
            if datetime.utcnow() <= session["expires_at"]:
                return session["user_id"]
    
    return None


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    
    return _format_user_detail_response(store, user)


# User functions
def _format_user_response(store: dict[str, Any], user: dict) -> dict:
    role_name = None
    if user.get("role_id"):
        role = store["roles"].get(user["role_id"])
        if role:
            role_name = role["name"]
    
    return {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "status": user["status"],
        "email_verified": user["email_verified"],
        "role_id": user.get("role_id"),
        "role_name": role_name,
        "last_login_at": user.get("last_login_at"),
        "created_at": user["created_at"],
        "updated_at": user["updated_at"]
    }


def _format_user_detail_response(store: dict[str, Any], user: dict) -> dict:
    role = None
    permissions = []
    
    if user.get("role_id"):
        role_data = store["roles"].get(user["role_id"])
        if role_data:
            user_count = sum(1 for u in store["users"].values() if u.get("role_id") == role_data["id"])
            role = {
                "id": role_data["id"],
                "name": role_data["name"],
                "description": role_data.get("description"),
                "is_active": role_data["is_active"],
                "user_count": user_count,
                "created_at": role_data["created_at"],
                "updated_at": role_data["updated_at"]
            }
            
            for rp in store["role_permissions"].values():
                if rp["role_id"] == role_data["id"]:
                    perm = store["permissions"].get(rp["permission_id"])
                    if perm:
                        permissions.append(perm["name"])
    
    return {
        "id": user["id"],
        "email": user["email"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "status": user["status"],
        "email_verified": user["email_verified"],
        "role": role,
        "permissions": permissions,
        "last_login_at": user.get("last_login_at"),
        "created_at": user["created_at"],
        "updated_at": user["updated_at"]
    }


def create_user(store: dict[str, Any], data: CreateUserRequest) -> Any:
    for u in store["users"].values():
        if u["email"].lower() == data.email.lower():
            return "email_exists"
    
    if not store["roles"].get(data.role_id):
        return "role_not_found"
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "status": data.status,
        "email_verified": False,
        "email_verification_token": _generate_token(),
        "email_verification_expires_at": now + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS),
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": data.role_id,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["users"][user_id] = user
    
    return _format_user_response(store, user)


def get_users(store: dict[str, Any], search: str = None, status: str = None, role_id: str = None,
              email_verified: bool = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if (
            search_lower in u["email"].lower() or
            search_lower in u["first_name"].lower() or
            search_lower in u["last_name"].lower()
        )]
    
    if status:
        items = [u for u in items if u["status"] == status]
    
    if role_id:
        items = [u for u in items if u.get("role_id") == role_id]
    
    if email_verified is not None:
        items = [u for u in items if u["email_verified"] == email_verified]
    
    reverse = (order == "desc")
    items.sort(key=lambda u: u.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    formatted = [_format_user_response(store, u) for u in paginated]
    
    return {
        "items": formatted,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return _format_user_detail_response(store, user)


def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest, ip_address: str, user_agent: str) -> Any:
    user = store["users"].get(user_id)
    if not user:
        return "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"]:
        for u in store["users"].values():
            if u["id"] != user_id and u["email"].lower() == update_data["email"].lower():
                return "email_exists"
    
    if "role_id" in update_data and update_data["role_id"]:
        if not store["roles"].get(update_data["role_id"]):
            return "role_not_found"
        
        if user.get("role_id") != update_data["role_id"]:
            create_audit_log(store, user_id, "role_change", "success", ip_address, user_agent,
                           {"old_role_id": user.get("role_id"), "new_role_id": update_data["role_id"]})
    
    for field, value in update_data.items():
        if value is not None:
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    return _format_user_response(store, user)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    user = store["users"].get(user_id)
    if not user:
        return False
    
    user["status"] = "inactive"
    user["updated_at"] = datetime.utcnow()
    
    for session in store["sessions"].values():
        if session["user_id"] == user_id:
            session["is_active"] = False
    
    return True


def get_user_sessions(store: dict[str, Any], user_id: str) -> Optional[dict]:
    if user_id not in store["users"]:
        return None
    
    sessions = [s for s in store["sessions"].values() if s["user_id"] == user_id and s["is_active"]]
    sessions.sort(key=lambda s: s["created_at"], reverse=True)
    
    items = []
    for s in sessions:
        items.append({
            "id": s["id"],
            "user_id": s["user_id"],
            "ip_address": s["ip_address"],
            "user_agent": s.get("user_agent"),
            "is_active": s["is_active"],
            "last_activity_at": s.get("last_activity_at"),
            "created_at": s["created_at"],
            "expires_at": s["expires_at"]
        })
    
    return {"items": items}


def revoke_session(store: dict[str, Any], user_id: str, session_id: str, ip_address: str, user_agent: str) -> bool:
    session = store["sessions"].get(session_id)
    if not session or session["user_id"] != user_id:
        return False
    
    session["is_active"] = False
    create_audit_log(store, user_id, "session_revoke", "success", ip_address, user_agent, {"session_id": session_id})
    
    return True


# Role functions
def _format_role_response(store: dict[str, Any], role: dict) -> dict:
    user_count = sum(1 for u in store["users"].values() if u.get("role_id") == role["id"])
    
    return {
        "id": role["id"],
        "name": role["name"],
        "description": role.get("description"),
        "is_active": role["is_active"],
        "user_count": user_count,
        "created_at": role["created_at"],
        "updated_at": role["updated_at"]
    }


def _format_role_detail_response(store: dict[str, Any], role: dict) -> dict:
    user_count = sum(1 for u in store["users"].values() if u.get("role_id") == role["id"])
    
    permissions = []
    for rp in store["role_permissions"].values():
        if rp["role_id"] == role["id"]:
            perm = store["permissions"].get(rp["permission_id"])
            if perm:
                permissions.append({
                    "id": perm["id"],
                    "name": perm["name"],
                    "description": perm.get("description"),
                    "resource": perm["resource"],
                    "action": perm["action"]
                })
    
    return {
        "id": role["id"],
        "name": role["name"],
        "description": role.get("description"),
        "is_active": role["is_active"],
        "permissions": permissions,
        "user_count": user_count,
        "created_at": role["created_at"],
        "updated_at": role["updated_at"]
    }


def create_role(store: dict[str, Any], data: CreateRoleRequest) -> Any:
    for r in store["roles"].values():
        if r["name"].lower() == data.name.lower():
            return "name_exists"
    
    for perm_id in data.permission_ids:
        if perm_id not in store["permissions"]:
            return "permission_not_found"
    
    role_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    role = {
        "id": role_id,
        "name": data.name,
        "description": data.description,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now
    }
    store["roles"][role_id] = role
    
    for perm_id in data.permission_ids:
        rp_id = str(uuid.uuid4())
        store["role_permissions"][rp_id] = {
            "id": rp_id,
            "role_id": role_id,
            "permission_id": perm_id
        }
    
    return _format_role_response(store, role)


def get_roles(store: dict[str, Any], search: str = None, is_active: bool = None,
              sort_by: str = "name", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["roles"].values())
    
    if search:
        search_lower = search.lower()
        items = [r for r in items if search_lower in r["name"].lower()]
    
    if is_active is not None:
        items = [r for r in items if r["is_active"] == is_active]
    
    reverse = (order == "desc")
    items.sort(key=lambda r: r.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    formatted = [_format_role_response(store, r) for r in paginated]
    
    return {
        "items": formatted,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_role(store: dict[str, Any], role_id: str) -> Optional[dict]:
    role = store["roles"].get(role_id)
    if not role:
        return None
    return _format_role_detail_response(store, role)


def update_role(store: dict[str, Any], role_id: str, data: UpdateRoleRequest) -> Any:
    role = store["roles"].get(role_id)
    if not role:
        return "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"]:
        for r in store["roles"].values():
            if r["id"] != role_id and r["name"].lower() == update_data["name"].lower():
                return "name_exists"
    
    if "permission_ids" in update_data and update_data["permission_ids"] is not None:
        for perm_id in update_data["permission_ids"]:
            if perm_id not in store["permissions"]:
                return "permission_not_found"
        
        to_delete = [rp_id for rp_id, rp in store["role_permissions"].items() if rp["role_id"] == role_id]
        for rp_id in to_delete:
            del store["role_permissions"][rp_id]
        
        for perm_id in update_data["permission_ids"]:
            rp_id = str(uuid.uuid4())
            store["role_permissions"][rp_id] = {
                "id": rp_id,
                "role_id": role_id,
                "permission_id": perm_id
            }
        
        del update_data["permission_ids"]
    
    for field, value in update_data.items():
        if value is not None:
            role[field] = value
    
    role["updated_at"] = datetime.utcnow()
    
    return _format_role_response(store, role)


def delete_role(store: dict[str, Any], role_id: str) -> str:
    role = store["roles"].get(role_id)
    if not role:
        return "not_found"
    
    for u in store["users"].values():
        if u.get("role_id") == role_id:
            return "has_users"
    
    to_delete = [rp_id for rp_id, rp in store["role_permissions"].items() if rp["role_id"] == role_id]
    for rp_id in to_delete:
        del store["role_permissions"][rp_id]
    
    del store["roles"][role_id]
    return "success"


# Permission functions
def get_permissions(store: dict[str, Any], resource: str = None,
                    page: int = 1, page_size: int = 50) -> dict:
    items = list(store["permissions"].values())
    
    if resource:
        items = [p for p in items if p["resource"] == resource]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    formatted = [{
        "id": p["id"],
        "name": p["name"],
        "description": p.get("description"),
        "resource": p["resource"],
        "action": p["action"]
    } for p in paginated]
    
    return {
        "items": formatted,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Audit log functions
def create_audit_log(store: dict[str, Any], user_id: Optional[str], action: str, status: str,
                     ip_address: str, user_agent: str, details: Optional[dict]) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    user_email = None
    if user_id and user_id in store["users"]:
        user_email = store["users"][user_id]["email"]
    
    log = {
        "id": log_id,
        "user_id": user_id,
        "user_email": user_email,
        "action": action,
        "status": status,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "details": details,
        "created_at": now
    }
    store["audit_logs"][log_id] = log
    
    return log


def get_audit_logs(store: dict[str, Any], user_id: str = None, action: str = None,
                   status: str = None, from_date: datetime = None, to_date: datetime = None,
                   sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if user_id:
        items = [log for log in items if log.get("user_id") == user_id]
    
    if action:
        items = [log for log in items if log["action"] == action]
    
    if status:
        items = [log for log in items if log["status"] == status]
    
    if from_date:
        items = [log for log in items if log["created_at"] >= from_date]
    
    if to_date:
        items = [log for log in items if log["created_at"] <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda log: log.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    formatted = [{
        "id": log["id"],
        "user_id": log.get("user_id"),
        "user_email": log.get("user_email"),
        "action": log["action"],
        "status": log["status"],
        "ip_address": log["ip_address"],
        "user_agent": log.get("user_agent"),
        "details": log.get("details"),
        "created_at": log["created_at"]
    } for log in paginated]
    
    return {
        "items": formatted,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["permissions"]:
        return
    
    now = datetime.utcnow()
    
    # Create permissions
    resources = ["users", "roles", "permissions", "audit_logs"]
    actions = ["create", "read", "update", "delete", "manage"]
    
    perm_ids = {}
    for resource in resources:
        for action in actions:
            perm_id = str(uuid.uuid4())
            perm_name = f"{resource}:{action}"
            store["permissions"][perm_id] = {
                "id": perm_id,
                "name": perm_name,
                "description": f"Can {action} {resource}",
                "resource": resource,
                "action": action
            }
            perm_ids[perm_name] = perm_id
    
    # Create Admin role
    admin_role_id = str(uuid.uuid4())
    store["roles"][admin_role_id] = {
        "id": admin_role_id,
        "name": "Administrator",
        "description": "Full system access",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    for perm_id in perm_ids.values():
        rp_id = str(uuid.uuid4())
        store["role_permissions"][rp_id] = {
            "id": rp_id,
            "role_id": admin_role_id,
            "permission_id": perm_id
        }
    
    # Create User role
    user_role_id = str(uuid.uuid4())
    store["roles"][user_role_id] = {
        "id": user_role_id,
        "name": "User",
        "description": "Standard user access",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    user_perms = ["users:read", "roles:read", "permissions:read"]
    for perm_name in user_perms:
        rp_id = str(uuid.uuid4())
        store["role_permissions"][rp_id] = {
            "id": rp_id,
            "role_id": user_role_id,
            "permission_id": perm_ids[perm_name]
        }
    
    # Create Manager role
    manager_role_id = str(uuid.uuid4())
    store["roles"][manager_role_id] = {
        "id": manager_role_id,
        "name": "Manager",
        "description": "User management access",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    manager_perms = ["users:read", "users:create", "users:update", "roles:read", "permissions:read", "audit_logs:read"]
    for perm_name in manager_perms:
        rp_id = str(uuid.uuid4())
        store["role_permissions"][rp_id] = {
            "id": rp_id,
            "role_id": manager_role_id,
            "permission_id": perm_ids[perm_name]
        }
    
    # Create Admin user
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@example.com",
        "password_hash": _hash_password("admin123"),
        "first_name": "System",
        "last_name": "Administrator",
        "status": "active",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": admin_role_id,
        "last_login_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1)
    }
    
    # Create Manager user
    manager_id = str(uuid.uuid4())
    store["users"][manager_id] = {
        "id": manager_id,
        "email": "manager@example.com",
        "password_hash": _hash_password("manager123"),
        "first_name": "Jane",
        "last_name": "Manager",
        "status": "active",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": manager_role_id,
        "last_login_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=5)
    }
    
    # Create Regular user
    user_id = str(uuid.uuid4())
    store["users"][user_id] = {
        "id": user_id,
        "email": "john.doe@example.com",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Doe",
        "status": "active",
        "email_verified": True,
        "email_verification_token": None,
        "email_verification_expires_at": None,
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": user_role_id,
        "last_login_at": now - timedelta(hours=6),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=3)
    }
    
    # Create Pending user
    pending_id = str(uuid.uuid4())
    store["users"][pending_id] = {
        "id": pending_id,
        "email": "pending@example.com",
        "password_hash": _hash_password("pending123"),
        "first_name": "Sarah",
        "last_name": "Pending",
        "status": "pending",
        "email_verified": False,
        "email_verification_token": _generate_token(),
        "email_verification_expires_at": now + timedelta(hours=23),
        "password_reset_token": None,
        "password_reset_expires_at": None,
        "role_id": user_role_id,
        "last_login_at": None,
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(hours=1)
    }
    
    # Create sample sessions
    session1_id = str(uuid.uuid4())
    store["sessions"][session1_id] = {
        "id": session1_id,
        "user_id": admin_id,
        "refresh_token_hash": _hash_token("admin_refresh_token"),
        "access_token_hash": _hash_token("admin_access_token"),
        "ip_address": "192.168.1.100",
        "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "is_active": True,
        "last_activity_at": now - timedelta(minutes=30),
        "created_at": now - timedelta(hours=2),
        "expires_at": now + timedelta(days=6)
    }
    
    session2_id = str(uuid.uuid4())
    store["sessions"][session2_id] = {
        "id": session2_id,
        "user_id": user_id,
        "refresh_token_hash": _hash_token("user_refresh_token"),
        "access_token_hash": _hash_token("user_access_token"),
        "ip_address": "10.0.0.50",
        "user_agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        "is_active": True,
        "last_activity_at": now - timedelta(hours=1),
        "created_at": now - timedelta(hours=6),
        "expires_at": now + timedelta(days=5)
    }
    
    # Create sample audit logs
    create_audit_log(store, admin_id, "login", "success", "192.168.1.100",
                     "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", None)
    create_audit_log(store, user_id, "login", "success", "10.0.0.50",
                     "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", None)
    create_audit_log(store, pending_id, "register", "success", "172.16.0.25",
                     "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0)", None)
    create_audit_log(store, None, "login", "failure", "192.168.1.200",
                     "curl/7.68.0", {"reason": "invalid_password"})