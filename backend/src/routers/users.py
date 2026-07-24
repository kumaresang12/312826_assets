"""User routes."""
import uuid
import random
import string
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from src.schemas.auth import UserPublic
from src.schemas.users import UserInvite, UserPatch, UserInviteResponse
from src.store.store import InMemoryStore, get_store
from src.store.models import User, NotificationPrefs
from src.dependencies.auth import require_roles

router = APIRouter(prefix="/users", tags=["users"])


def user_to_public(user: User) -> UserPublic:
    """Convert a User model to UserPublic schema."""
    return UserPublic(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        avatarUrl=user.avatar_url,
        isActive=user.is_active
    )


@router.get("", response_model=list[UserPublic])
async def list_users(
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> list[UserPublic]:
    """List all users (Admin only)."""
    users = list(store.users.values())
    users.sort(key=lambda u: u.name)
    return [user_to_public(u) for u in users]


@router.post("", response_model=UserInviteResponse, status_code=201)
async def invite_user(
    body: UserInvite,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> UserInviteResponse:
    """Invite a new user (Admin only)."""
    # Check if email already exists
    for existing_user in store.users.values():
        if existing_user.email == body.email:
            raise HTTPException(status_code=400, detail="Email already in use")
    
    # Generate temporary password
    temp_password = ''.join(random.choices(string.ascii_letters + string.digits, k=12))
    
    user_id = str(uuid.uuid4())
    new_user = User(
        id=user_id,
        name=body.name,
        email=body.email,
        password=temp_password,
        role=body.role,
        created_at=datetime.utcnow()
    )
    store.users[user_id] = new_user
    
    # Create notification prefs
    store.notification_prefs[user_id] = NotificationPrefs(user_id=user_id)
    
    return UserInviteResponse(
        user=user_to_public(new_user),
        temporaryPassword=temp_password
    )


@router.patch("/{user_id}", response_model=UserPublic)
async def update_user(
    user_id: str,
    body: UserPatch,
    current_user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> UserPublic:
    """Update a user's role or status (Admin only)."""
    target_user = store.users.get(user_id)
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Guard: prevent deactivating the last admin
    if body.isActive is False and target_user.role == "Admin":
        active_admins = [
            u for u in store.users.values()
            if u.role == "Admin" and u.is_active and u.id != user_id
        ]
        if len(active_admins) == 0:
            raise HTTPException(status_code=400, detail="Cannot deactivate the last admin")
    
    # Guard: prevent changing role of the last admin
    if body.role is not None and body.role != "Admin" and target_user.role == "Admin":
        active_admins = [
            u for u in store.users.values()
            if u.role == "Admin" and u.is_active and u.id != user_id
        ]
        if len(active_admins) == 0:
            raise HTTPException(status_code=400, detail="Cannot change role of the last admin")
    
    if body.role is not None:
        target_user.role = body.role
    
    if body.isActive is not None:
        target_user.is_active = body.isActive
    
    return user_to_public(target_user)


@router.get("/agents", response_model=list[UserPublic])
async def list_agents(
    user: User = Depends(require_roles("Agent", "Admin")),
    store: InMemoryStore = Depends(get_store)
) -> list[UserPublic]:
    """List active agents for assignment dropdowns."""
    agents = [
        u for u in store.users.values()
        if u.role in ("Agent", "Admin") and u.is_active
    ]
    agents.sort(key=lambda u: u.name)
    return [user_to_public(a) for a in agents]
