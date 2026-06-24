import uuid
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    UserRegisterRequest, UpdateProfileRequest
)

USERS = "users"
EMAIL_TOKENS = "email_verification_tokens"
PASSWORD_TOKENS = "password_reset_tokens"
SESSIONS = "sessions"
ONBOARDING_TASKS = "onboarding_tasks"
USER_ONBOARDING_TASKS = "user_onboarding_tasks"
NOTIFICATIONS = "notifications"
AUDIT_LOGS = "audit_logs"
RATE_LIMITS = "rate_limits"


def _hash_password(password: str) -> str:
    """Simple password hashing using SHA-256 with salt."""
    salt = secrets.token_hex(16)
    hashed = hashlib.sha256((password + salt).encode()).hexdigest()
    return f"{salt}:{hashed}"


def _verify_password(password: str, stored_hash: str) -> bool:
    """Verify password against stored hash."""
    try:
        salt, hashed = stored_hash.split(":")
        return hashlib.sha256((password + salt).encode()).hexdigest() == hashed
    except ValueError:
        return False


def _generate_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(48)


def _hash_token(token: str) -> str:
    """Hash a token for storage."""
    return hashlib.sha256(token.encode()).hexdigest()


def _check_rate_limit(store: dict[str, Any], ip: str, action: str, max_attempts: int, window_hours: int) -> bool:
    """Check if rate limit is exceeded. Returns True if allowed, False if blocked."""
    now = datetime.utcnow()
    window_start = now - timedelta(hours=window_hours)
    
    key = f"{ip}:{action}"
    rate_data = store[RATE_LIMITS].get(key, {"attempts": [], "ip": ip, "action": action})
    
    rate_data["attempts"] = [
        ts for ts in rate_data["attempts"]
        if datetime.fromisoformat(ts) > window_start
    ]
    
    if len(rate_data["attempts"]) >= max_attempts:
        store[RATE_LIMITS][key] = rate_data
        return False
    
    rate_data["attempts"].append(now.isoformat())
    store[RATE_LIMITS][key] = rate_data
    return True


def _create_audit_log(
    store: dict[str, Any],
    user_id: Optional[str],
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    details: Optional[dict] = None
) -> dict:
    """Create an audit log entry."""
    now = datetime.utcnow()
    log = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "details": details,
        "created_at": now,
    }
    store[AUDIT_LOGS][log["id"]] = log
    return log


def _create_default_onboarding_tasks(store: dict[str, Any], user_id: str) -> None:
    """Create default onboarding tasks for a new user."""
    now = datetime.utcnow()
    
    for task in store[ONBOARDING_TASKS].values():
        user_task = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "task_id": task["id"],
            "is_completed": False,
            "completed_at": None,
            "created_at": now,
        }
        store[USER_ONBOARDING_TASKS][user_task["id"]] = user_task


def _create_notification(
    store: dict[str, Any],
    user_id: str,
    title: str,
    message: str,
    notification_type: str,
    action_url: Optional[str] = None
) -> dict:
    """Create a notification for a user."""
    now = datetime.utcnow()
    notification = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "title": title,
        "message": message,
        "type": notification_type,
        "is_read": False,
        "action_url": action_url,
        "created_at": now,
    }
    store[NOTIFICATIONS][notification["id"]] = notification
    return notification


def _calculate_onboarding_progress(store: dict[str, Any], user_id: str) -> tuple[int, int, int]:
    """Calculate onboarding progress for a user. Returns (percentage, completed, total)."""
    user_tasks = [
        ut for ut in store[USER_ONBOARDING_TASKS].values()
        if ut["user_id"] == user_id
    ]
    
    total = len(user_tasks)
    completed = sum(1 for ut in user_tasks if ut["is_completed"])
    percentage = int((completed / total) * 100) if total > 0 else 0
    
    return percentage, completed, total


def _get_user_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    """Find a user by email (case-insensitive)."""
    email_lower = email.lower()
    for user in store[USERS].values():
        if user["email"].lower() == email_lower:
            return user
    return None


def _get_user_by_student_id(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Find a user by student ID."""
    for user in store[USERS].values():
        if user["student_id"] == student_id:
            return user
    return None


def register_user(store: dict[str, Any], data: UserRegisterRequest, ip_address: str) -> dict:
    """Register a new user."""
    if not _check_rate_limit(store, ip_address, "registration", 5, 1):
        return {"error": "Too many registration attempts. Please try again later.", "status_code": 400}
    
    if _get_user_by_email(store, data.email):
        return {"error": "Email already registered", "status_code": 400}
    
    if _get_user_by_student_id(store, data.student_id):
        return {"error": "Student ID already registered", "status_code": 400}
    
    now = datetime.utcnow()
    user_id = str(uuid.uuid4())
    
    user = {
        "id": user_id,
        "email": data.email.lower(),
        "full_name": data.full_name,
        "phone": data.phone,
        "student_id": data.student_id,
        "password_hash": _hash_password(data.password),
        "email_verified": False,
        "onboarding_completed": False,
        "onboarding_progress": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS][user_id] = user
    
    token = _generate_token()
    email_token = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "token_hash": _hash_token(token),
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now,
    }
    store[EMAIL_TOKENS][email_token["id"]] = email_token
    
    _create_default_onboarding_tasks(store, user_id)
    
    complete_registration_task = None
    for ut in store[USER_ONBOARDING_TASKS].values():
        if ut["user_id"] == user_id:
            task = store[ONBOARDING_TASKS].get(ut["task_id"])
            if task and task["title"] == "Complete Registration":
                complete_registration_task = ut
                break
    
    if complete_registration_task:
        complete_registration_task["is_completed"] = True
        complete_registration_task["completed_at"] = now
    
    progress, _, _ = _calculate_onboarding_progress(store, user_id)
    user["onboarding_progress"] = progress
    
    _create_audit_log(store, user_id, "registration", "user", user_id, ip_address, None, None)
    
    _create_notification(
        store, user_id,
        "Welcome to Student Onboarding",
        "Please verify your email to continue with the onboarding process.",
        "action_required",
        "/verify-email"
    )
    
    return {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"],
        "phone": user["phone"],
        "student_id": user["student_id"],
        "email_verified": user["email_verified"],
        "created_at": user["created_at"],
        "updated_at": user["updated_at"],
    }


def verify_email(store: dict[str, Any], token: str) -> dict:
    """Verify a user's email address."""
    token_hash = _hash_token(token)
    now = datetime.utcnow()
    
    email_token = None
    for et in store[EMAIL_TOKENS].values():
        if et["token_hash"] == token_hash:
            email_token = et
            break
    
    if not email_token:
        return {"error": "Invalid verification token", "status_code": 404}
    
    if email_token["used_at"]:
        return {"error": "Token has already been used", "status_code": 400}
    
    if email_token["expires_at"] < now:
        return {"error": "Token has expired", "status_code": 400}
    
    user = store[USERS].get(email_token["user_id"])
    if not user:
        return {"error": "User not found", "status_code": 404}
    
    email_token["used_at"] = now
    user["email_verified"] = True
    user["updated_at"] = now
    
    for ut in store[USER_ONBOARDING_TASKS].values():
        if ut["user_id"] == user["id"]:
            task = store[ONBOARDING_TASKS].get(ut["task_id"])
            if task and task["title"] == "Verify Email":
                ut["is_completed"] = True
                ut["completed_at"] = now
                break
    
    progress, _, _ = _calculate_onboarding_progress(store, user["id"])
    user["onboarding_progress"] = progress
    user["onboarding_completed"] = progress == 100
    
    _create_notification(
        store, user["id"],
        "Email Verified",
        "Your email has been successfully verified. Continue with your onboarding tasks.",
        "success",
        "/onboarding"
    )
    
    return {"message": "Email verified successfully", "email_verified": True}


def resend_verification(store: dict[str, Any], email: str) -> dict:
    """Resend verification email."""
    user = _get_user_by_email(store, email)
    
    if not user:
        return {"error": "User not found", "status_code": 404}
    
    if user["email_verified"]:
        return {"error": "Email is already verified", "status_code": 400}
    
    now = datetime.utcnow()
    
    for et in list(store[EMAIL_TOKENS].values()):
        if et["user_id"] == user["id"] and not et["used_at"]:
            et["used_at"] = now
    
    token = _generate_token()
    email_token = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "token_hash": _hash_token(token),
        "expires_at": now + timedelta(hours=24),
        "used_at": None,
        "created_at": now,
    }
    store[EMAIL_TOKENS][email_token["id"]] = email_token
    
    return {"message": "Verification email sent"}


def login_user(
    store: dict[str, Any],
    email: str,
    password: str,
    ip_address: str,
    user_agent: str
) -> dict:
    """Authenticate a user and create a session."""
    user = _get_user_by_email(store, email)
    
    if not user:
        return {"error": "Invalid email or password", "status_code": 401}
    
    if not _verify_password(password, user["password_hash"]):
        return {"error": "Invalid email or password", "status_code": 401}
    
    if not user["email_verified"]:
        return {"error": "Please verify your email before logging in", "status_code": 400}
    
    now = datetime.utcnow()
    token = _generate_token()
    
    session = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "token_hash": _hash_token(token),
        "expires_at": now + timedelta(minutes=30),
        "ip_address": ip_address,
        "user_agent": user_agent,
        "created_at": now,
    }
    store[SESSIONS][session["id"]] = session
    
    _create_audit_log(store, user["id"], "login", "session", session["id"], ip_address, user_agent, None)
    
    return {
        "access_token": token,
        "token_type": "Bearer",
        "expires_in": 1800,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user["full_name"],
            "phone": user["phone"],
            "student_id": user["student_id"],
            "email_verified": user["email_verified"],
            "created_at": user["created_at"],
            "updated_at": user["updated_at"],
        }
    }


def logout_user(
    store: dict[str, Any],
    token: Optional[str],
    ip_address: str,
    user_agent: str
) -> dict:
    """Invalidate a user session."""
    if token:
        token_hash = _hash_token(token)
        session_to_delete = None
        user_id = None
        
        for session in store[SESSIONS].values():
            if session["token_hash"] == token_hash:
                session_to_delete = session["id"]
                user_id = session["user_id"]
                break
        
        if session_to_delete:
            del store[SESSIONS][session_to_delete]
            _create_audit_log(store, user_id, "logout", "session", session_to_delete, ip_address, user_agent, None)
    
    return {"message": "Logged out successfully"}


def forgot_password(store: dict[str, Any], email: str) -> dict:
    """Request a password reset."""
    user = _get_user_by_email(store, email)
    
    if user:
        now = datetime.utcnow()
        token = _generate_token()
        
        reset_token = {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "token_hash": _hash_token(token),
            "expires_at": now + timedelta(hours=1),
            "used_at": None,
            "created_at": now,
        }
        store[PASSWORD_TOKENS][reset_token["id"]] = reset_token
    
    return {"message": "If the email exists, a password reset link has been sent"}


def reset_password(store: dict[str, Any], token: str, new_password: str) -> dict:
    """Reset a user's password."""
    token_hash = _hash_token(token)
    now = datetime.utcnow()
    
    reset_token = None
    for rt in store[PASSWORD_TOKENS].values():
        if rt["token_hash"] == token_hash:
            reset_token = rt
            break
    
    if not reset_token:
        return {"error": "Invalid reset token", "status_code": 404}
    
    if reset_token["used_at"]:
        return {"error": "Token has already been used", "status_code": 400}
    
    if reset_token["expires_at"] < now:
        return {"error": "Token has expired", "status_code": 400}
    
    user = store[USERS].get(reset_token["user_id"])
    if not user:
        return {"error": "User not found", "status_code": 404}
    
    reset_token["used_at"] = now
    user["password_hash"] = _hash_password(new_password)
    user["updated_at"] = now
    
    for session in list(store[SESSIONS].values()):
        if session["user_id"] == user["id"]:
            del store[SESSIONS][session["id"]]
    
    _create_audit_log(store, user["id"], "password_reset", "user", user["id"], None, None, None)
    
    return {"message": "Password reset successfully"}


def get_user_from_token(store: dict[str, Any], token: str) -> Optional[dict]:
    """Get a user from a session token."""
    token_hash = _hash_token(token)
    now = datetime.utcnow()
    
    for session in store[SESSIONS].values():
        if session["token_hash"] == token_hash:
            if session["expires_at"] < now:
                return None
            
            session["expires_at"] = now + timedelta(minutes=30)
            
            return store[USERS].get(session["user_id"])
    
    return None


def get_current_profile(store: dict[str, Any], user_id: str) -> dict:
    """Get the current user's profile."""
    user = store[USERS].get(user_id)
    
    progress, _, _ = _calculate_onboarding_progress(store, user_id)
    
    return {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"],
        "phone": user["phone"],
        "student_id": user["student_id"],
        "email_verified": user["email_verified"],
        "onboarding_completed": progress == 100,
        "onboarding_progress": progress,
        "created_at": user["created_at"],
        "updated_at": user["updated_at"],
    }


def update_profile(store: dict[str, Any], user_id: str, data: UpdateProfileRequest) -> dict:
    """Update the current user's profile."""
    user = store[USERS].get(user_id)
    now = datetime.utcnow()
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "full_name" in update_data and update_data["full_name"]:
        user["full_name"] = update_data["full_name"]
    
    if "phone" in update_data:
        user["phone"] = update_data["phone"]
    
    user["updated_at"] = now
    
    for ut in store[USER_ONBOARDING_TASKS].values():
        if ut["user_id"] == user_id:
            task = store[ONBOARDING_TASKS].get(ut["task_id"])
            if task and task["title"] == "Complete Profile" and not ut["is_completed"]:
                if user["full_name"] and user["phone"]:
                    ut["is_completed"] = True
                    ut["completed_at"] = now
                break
    
    progress, _, _ = _calculate_onboarding_progress(store, user_id)
    user["onboarding_progress"] = progress
    user["onboarding_completed"] = progress == 100
    
    _create_audit_log(store, user_id, "profile_update", "user", user_id, None, None, update_data)
    
    return {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"],
        "phone": user["phone"],
        "student_id": user["student_id"],
        "email_verified": user["email_verified"],
        "onboarding_completed": user["onboarding_completed"],
        "onboarding_progress": user["onboarding_progress"],
        "created_at": user["created_at"],
        "updated_at": user["updated_at"],
    }


def get_onboarding_checklist(store: dict[str, Any], user_id: str) -> dict:
    """Get the user's onboarding checklist."""
    user_tasks = [
        ut for ut in store[USER_ONBOARDING_TASKS].values()
        if ut["user_id"] == user_id
    ]
    
    tasks = []
    for ut in user_tasks:
        task = store[ONBOARDING_TASKS].get(ut["task_id"])
        if task:
            tasks.append({
                "id": ut["task_id"],
                "title": task["title"],
                "description": task["description"],
                "category": task["category"],
                "is_completed": ut["is_completed"],
                "completed_at": ut["completed_at"],
                "order": task["order"],
            })
    
    tasks.sort(key=lambda t: t["order"])
    
    progress, completed, total = _calculate_onboarding_progress(store, user_id)
    
    return {
        "progress_percentage": progress,
        "completed_count": completed,
        "total_count": total,
        "tasks": tasks,
    }


def complete_onboarding_task(store: dict[str, Any], user_id: str, task_id: str) -> dict:
    """Mark an onboarding task as complete."""
    task = store[ONBOARDING_TASKS].get(task_id)
    if not task:
        return {"error": "Task not found", "status_code": 404}
    
    user_task = None
    for ut in store[USER_ONBOARDING_TASKS].values():
        if ut["user_id"] == user_id and ut["task_id"] == task_id:
            user_task = ut
            break
    
    if not user_task:
        return {"error": "Task not found for user", "status_code": 404}
    
    now = datetime.utcnow()
    user_task["is_completed"] = True
    user_task["completed_at"] = now
    
    progress, _, _ = _calculate_onboarding_progress(store, user_id)
    user = store[USERS].get(user_id)
    if user:
        user["onboarding_progress"] = progress
        user["onboarding_completed"] = progress == 100
        user["updated_at"] = now
        
        if progress == 100:
            _create_notification(
                store, user_id,
                "Onboarding Complete!",
                "Congratulations! You have completed all onboarding tasks.",
                "success",
                "/dashboard"
            )
    
    return {
        "id": task_id,
        "title": task["title"],
        "description": task["description"],
        "category": task["category"],
        "is_completed": True,
        "completed_at": now,
        "order": task["order"],
    }


def get_notifications(
    store: dict[str, Any],
    user_id: str,
    status: str,
    page: int,
    page_size: int
) -> dict:
    """Get user notifications with filtering and pagination."""
    notifications = [
        n for n in store[NOTIFICATIONS].values()
        if n["user_id"] == user_id
    ]
    
    if status == "unread":
        notifications = [n for n in notifications if not n["is_read"]]
    elif status == "read":
        notifications = [n for n in notifications if n["is_read"]]
    
    notifications.sort(key=lambda n: n["created_at"], reverse=True)
    
    unread_count = sum(
        1 for n in store[NOTIFICATIONS].values()
        if n["user_id"] == user_id and not n["is_read"]
    )
    
    total = len(notifications)
    start = (page - 1) * page_size
    paginated = notifications[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "unread_count": unread_count,
    }


def mark_notification_read(store: dict[str, Any], user_id: str, notification_id: str) -> dict:
    """Mark a notification as read."""
    notification = store[NOTIFICATIONS].get(notification_id)
    
    if not notification or notification["user_id"] != user_id:
        return {"error": "Notification not found", "status_code": 404}
    
    notification["is_read"] = True
    
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    """Mark all user notifications as read."""
    for notification in store[NOTIFICATIONS].values():
        if notification["user_id"] == user_id:
            notification["is_read"] = True
    
    return {"message": "All notifications marked as read"}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[ONBOARDING_TASKS]:
        return
    
    now = datetime.utcnow()
    
    default_tasks = [
        {
            "id": str(uuid.uuid4()),
            "title": "Complete Registration",
            "description": "Create your student account with your email and student ID.",
            "category": "account",
            "order": 1,
            "is_system": True,
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Verify Email",
            "description": "Confirm your email address by clicking the verification link sent to your inbox.",
            "category": "verification",
            "order": 2,
            "is_system": True,
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Complete Profile",
            "description": "Add your phone number and ensure your profile information is complete.",
            "category": "profile",
            "order": 3,
            "is_system": True,
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Review Orientation",
            "description": "Complete the online orientation materials and student handbook review.",
            "category": "orientation",
            "order": 4,
            "is_system": True,
        },
    ]
    
    for task in default_tasks:
        store[ONBOARDING_TASKS][task["id"]] = task
    
    sample_user_id = str(uuid.uuid4())
    sample_user = {
        "id": sample_user_id,
        "email": "john.smith@university.edu",
        "full_name": "John Smith",
        "phone": "+1-555-123-4567",
        "student_id": "STU001",
        "password_hash": _hash_password("password123"),
        "email_verified": True,
        "onboarding_completed": False,
        "onboarding_progress": 50,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    store[USERS][sample_user_id] = sample_user
    
    for i, task in enumerate(default_tasks):
        user_task = {
            "id": str(uuid.uuid4()),
            "user_id": sample_user_id,
            "task_id": task["id"],
            "is_completed": i < 2,
            "completed_at": (now - timedelta(days=4)) if i < 2 else None,
            "created_at": now - timedelta(days=5),
        }
        store[USER_ONBOARDING_TASKS][user_task["id"]] = user_task
    
    notifications = [
        {
            "id": str(uuid.uuid4()),
            "user_id": sample_user_id,
            "title": "Welcome to Student Onboarding",
            "message": "Welcome John! Complete your onboarding tasks to get started.",
            "type": "info",
            "is_read": True,
            "action_url": "/onboarding",
            "created_at": now - timedelta(days=5),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": sample_user_id,
            "title": "Email Verified",
            "message": "Your email has been successfully verified.",
            "type": "success",
            "is_read": True,
            "action_url": None,
            "created_at": now - timedelta(days=4),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": sample_user_id,
            "title": "Complete Your Profile",
            "message": "Please complete your profile to continue with onboarding.",
            "type": "action_required",
            "is_read": False,
            "action_url": "/profile",
            "created_at": now - timedelta(days=2),
        },
    ]
    
    for notification in notifications:
        store[NOTIFICATIONS][notification["id"]] = notification
    
    sample_user2_id = str(uuid.uuid4())
    sample_user2 = {
        "id": sample_user2_id,
        "email": "jane.doe@university.edu",
        "full_name": "Jane Doe",
        "phone": None,
        "student_id": "STU002",
        "password_hash": _hash_password("securepass456"),
        "email_verified": False,
        "onboarding_completed": False,
        "onboarding_progress": 25,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store[USERS][sample_user2_id] = sample_user2
    
    for i, task in enumerate(default_tasks):
        user_task = {
            "id": str(uuid.uuid4()),
            "user_id": sample_user2_id,
            "task_id": task["id"],
            "is_completed": i < 1,
            "completed_at": (now - timedelta(days=2)) if i < 1 else None,
            "created_at": now - timedelta(days=2),
        }
        store[USER_ONBOARDING_TASKS][user_task["id"]] = user_task
    
    notification2 = {
        "id": str(uuid.uuid4()),
        "user_id": sample_user2_id,
        "title": "Verify Your Email",
        "message": "Please check your inbox and verify your email address.",
        "type": "action_required",
        "is_read": False,
        "action_url": "/verify-email",
        "created_at": now - timedelta(days=2),
    }
    store[NOTIFICATIONS][notification2["id"]] = notification2
    
    sample_user3_id = str(uuid.uuid4())
    sample_user3 = {
        "id": sample_user3_id,
        "email": "mike.johnson@university.edu",
        "full_name": "Mike Johnson",
        "phone": "+1-555-987-6543",
        "student_id": "STU003",
        "password_hash": _hash_password("mypassword789"),
        "email_verified": True,
        "onboarding_completed": True,
        "onboarding_progress": 100,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    store[USERS][sample_user3_id] = sample_user3
    
    for task in default_tasks:
        user_task = {
            "id": str(uuid.uuid4()),
            "user_id": sample_user3_id,
            "task_id": task["id"],
            "is_completed": True,
            "completed_at": now - timedelta(days=3),
            "created_at": now - timedelta(days=10),
        }
        store[USER_ONBOARDING_TASKS][user_task["id"]] = user_task
    
    notification3 = {
        "id": str(uuid.uuid4()),
        "user_id": sample_user3_id,
        "title": "Onboarding Complete!",
        "message": "Congratulations! You have completed all onboarding tasks.",
        "type": "success",
        "is_read": True,
        "action_url": "/dashboard",
        "created_at": now - timedelta(days=3),
    }
    store[NOTIFICATIONS][notification3["id"]] = notification3