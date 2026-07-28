"""In-memory storage and service functions."""

import hashlib
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from src.schemas import (
    ItemInDB,
    ItemStatus,
    UserInDB,
)

# ============== In-Memory Storage ==============

_store: dict = {
    "users": {},  # user_id -> UserInDB
    "items": {},  # item_id -> ItemInDB
    "refresh_tokens": {},  # token_hash -> {"user_id": str, "expires_at": datetime}
    "blacklisted_tokens": set(),  # set of invalidated access tokens
}


# ============== Password Helpers ==============

def hash_password(password: str) -> str:
    """Hash a password using SHA-256 (simplified for demo, use bcrypt in production)."""
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    """Verify a password against its hash."""
    return hash_password(password) == password_hash


def validate_password_strength(password: str) -> tuple[bool, str]:
    """Validate password meets requirements: 8+ chars, 1 upper, 1 lower, 1 number."""
    if len(password) < 8:
        return False, "Password must be at least 8 characters"
    if not re.search(r"[A-Z]", password):
        return False, "Password must contain at least one uppercase letter"
    if not re.search(r"[a-z]", password):
        return False, "Password must contain at least one lowercase letter"
    if not re.search(r"\d", password):
        return False, "Password must contain at least one number"
    return True, ""


# ============== Token Helpers ==============

def generate_access_token(user_id: str) -> str:
    """Generate a simple access token (in production, use proper JWT)."""
    token_data = f"{user_id}:{secrets.token_urlsafe(32)}:{datetime.now(timezone.utc).isoformat()}"
    return f"access_{hashlib.sha256(token_data.encode()).hexdigest()[:64]}_{user_id}"


def generate_refresh_token(user_id: str) -> str:
    """Generate a refresh token and store it."""
    token = f"refresh_{secrets.token_urlsafe(48)}"
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    _store["refresh_tokens"][token_hash] = {
        "user_id": user_id,
        "expires_at": expires_at,
    }
    return token


def validate_access_token(token: str) -> Optional[str]:
    """Validate access token and return user_id if valid."""
    if not token or not token.startswith("access_"):
        return None
    if token in _store["blacklisted_tokens"]:
        return None
    # Extract user_id from token (simple format: access_hash_userid)
    parts = token.split("_")
    if len(parts) >= 3:
        user_id = parts[-1]
        if user_id in _store["users"]:
            return user_id
    return None


def validate_refresh_token(token: str) -> Optional[str]:
    """Validate refresh token and return user_id if valid."""
    if not token or not token.startswith("refresh_"):
        return None
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    token_data = _store["refresh_tokens"].get(token_hash)
    if not token_data:
        return None
    if datetime.now(timezone.utc) > token_data["expires_at"]:
        del _store["refresh_tokens"][token_hash]
        return None
    return token_data["user_id"]


def invalidate_token(token: str) -> None:
    """Invalidate an access token."""
    _store["blacklisted_tokens"].add(token)


def invalidate_refresh_token(token: str) -> None:
    """Invalidate a refresh token."""
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    if token_hash in _store["refresh_tokens"]:
        del _store["refresh_tokens"][token_hash]


# ============== User CRUD ==============

def get_user_by_email(email: str) -> Optional[UserInDB]:
    """Get a user by email."""
    for user in _store["users"].values():
        if user.email.lower() == email.lower() and user.deleted_at is None:
            return user
    return None


def get_user_by_id(user_id: str) -> Optional[UserInDB]:
    """Get a user by ID."""
    user = _store["users"].get(user_id)
    if user and user.deleted_at is None:
        return user
    return None


def create_user(email: str, password_hash: str, name: Optional[str] = None) -> UserInDB:
    """Create a new user."""
    now = datetime.now(timezone.utc)
    user = UserInDB(
        id=str(uuid.uuid4()),
        email=email,
        password_hash=password_hash,
        name=name,
        email_verified=False,
        created_at=now,
        updated_at=now,
    )
    _store["users"][user.id] = user
    return user


def update_user(user_id: str, **kwargs) -> Optional[UserInDB]:
    """Update a user."""
    user = get_user_by_id(user_id)
    if not user:
        return None
    user_data = user.model_dump()
    for key, value in kwargs.items():
        if value is not None:
            user_data[key] = value
    user_data["updated_at"] = datetime.now(timezone.utc)
    updated_user = UserInDB(**user_data)
    _store["users"][user_id] = updated_user
    return updated_user


def delete_user(user_id: str) -> bool:
    """Soft delete a user."""
    user = get_user_by_id(user_id)
    if not user:
        return False
    user_data = user.model_dump()
    user_data["deleted_at"] = datetime.now(timezone.utc)
    _store["users"][user_id] = UserInDB(**user_data)
    # Also soft delete all user's items
    for item_id, item in _store["items"].items():
        if item.user_id == user_id and item.deleted_at is None:
            item_data = item.model_dump()
            item_data["deleted_at"] = datetime.now(timezone.utc)
            _store["items"][item_id] = ItemInDB(**item_data)
    return True


# ============== Item CRUD ==============

def get_item_by_id(item_id: str, user_id: Optional[str] = None) -> Optional[ItemInDB]:
    """Get an item by ID, optionally filtering by user."""
    item = _store["items"].get(item_id)
    if not item or item.deleted_at is not None:
        return None
    if user_id and item.user_id != user_id:
        return None
    return item


def get_items_by_user(
    user_id: str,
    page: int = 1,
    limit: int = 10,
    status: Optional[ItemStatus] = None,
    search: Optional[str] = None,
) -> tuple[list[ItemInDB], int]:
    """Get paginated items for a user with optional filters."""
    items = [
        item for item in _store["items"].values()
        if item.user_id == user_id and item.deleted_at is None
    ]
    
    # Apply status filter
    if status:
        items = [item for item in items if item.status == status]
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        items = [
            item for item in items
            if search_lower in item.title.lower()
            or (item.description and search_lower in item.description.lower())
        ]
    
    # Sort by created_at DESC
    items.sort(key=lambda x: x.created_at, reverse=True)
    
    total = len(items)
    
    # Paginate
    start = (page - 1) * limit
    end = start + limit
    paginated_items = items[start:end]
    
    return paginated_items, total


def create_item(user_id: str, title: str, description: Optional[str] = None, status: ItemStatus = ItemStatus.active) -> ItemInDB:
    """Create a new item."""
    now = datetime.now(timezone.utc)
    item = ItemInDB(
        id=str(uuid.uuid4()),
        user_id=user_id,
        title=title.strip(),
        description=description.strip() if description else None,
        status=status,
        created_at=now,
        updated_at=now,
    )
    _store["items"][item.id] = item
    return item


def update_item(item_id: str, user_id: str, **kwargs) -> Optional[ItemInDB]:
    """Update an item."""
    item = get_item_by_id(item_id, user_id)
    if not item:
        return None
    item_data = item.model_dump()
    for key, value in kwargs.items():
        if value is not None:
            if key == "title":
                value = value.strip()
            elif key == "description":
                value = value.strip() if value else None
            item_data[key] = value
    item_data["updated_at"] = datetime.now(timezone.utc)
    updated_item = ItemInDB(**item_data)
    _store["items"][item_id] = updated_item
    return updated_item


def delete_item(item_id: str, user_id: str) -> bool:
    """Soft delete an item."""
    item = get_item_by_id(item_id, user_id)
    if not item:
        return False
    item_data = item.model_dump()
    item_data["deleted_at"] = datetime.now(timezone.utc)
    _store["items"][item_id] = ItemInDB(**item_data)
    return True


# ============== Seed Data ==============

def _seed() -> None:
    """Seed initial data for development. Idempotent."""
    if _store["users"]:
        return  # Already seeded
    
    # Create a demo user
    demo_user = create_user(
        email="demo@example.com",
        password_hash=hash_password("Demo1234"),
        name="Demo User",
    )
    
    # Create some demo items
    demo_items = [
        ("Complete project documentation", "Write comprehensive docs for the API endpoints", ItemStatus.active),
        ("Review pull requests", "Go through pending PRs and provide feedback", ItemStatus.active),
        ("Update dependencies", "Check for security updates in packages", ItemStatus.completed),
        ("Design system audit", "Review color palette and typography consistency", ItemStatus.active),
        ("Write unit tests", "Increase test coverage to 80%", ItemStatus.active),
        ("Optimize database queries", "Add indexes and refactor slow queries", ItemStatus.archived),
        ("Setup CI/CD pipeline", "Configure automated testing and deployment", ItemStatus.completed),
        ("User feedback analysis", "Review and categorize user feedback from last month", ItemStatus.active),
    ]
    
    for title, description, status in demo_items:
        create_item(demo_user.id, title, description, status)


# Run seed on module import
_seed()
