"""Users router for profile management endpoints."""

from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.users.schemas import UserListResponse
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=List[UserListResponse])
async def list_users(
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_user: dict = Depends(require_admin),
):
    """List all users (admin only)."""
    users = []

    for user in store.users.values():
        if role and user["role"] != role:
            continue

        if search:
            search_lower = search.lower()
            full_name = f"{user['first_name']} {user['last_name']}".lower()
            if search_lower not in full_name and search_lower not in user["email"].lower():
                continue

        users.append(UserListResponse(
            id=user["id"],
            email=user["email"],
            role=user["role"],
            first_name=user["first_name"],
            last_name=user["last_name"],
            is_active=user["is_active"],
            created_at=datetime.fromisoformat(user["created_at"]),
        ))

    users.sort(key=lambda u: u.created_at, reverse=True)
    return users


@router.put("/{user_id}/activate", status_code=status.HTTP_204_NO_CONTENT)
async def activate_user(
    user_id: str,
    current_user: dict = Depends(require_admin),
):
    """Activate a user."""
    user = store.users.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user["is_active"] = True
    user["updated_at"] = datetime.utcnow().isoformat()

    return None


@router.put("/{user_id}/deactivate", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_user(
    user_id: str,
    current_user: dict = Depends(require_admin),
):
    """Deactivate a user."""
    user = store.users.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user["id"] == current_user["id"]:
        raise HTTPException(status_code=400, detail="Cannot deactivate yourself")

    user["is_active"] = False
    user["updated_at"] = datetime.utcnow().isoformat()

    return None
