"""User management routes."""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    MessageResponse,
    PaginatedResponse,
    UserCreate,
    UserResponse,
    UserStatus,
    UserUpdate,
)
from src.routes.auth import get_current_user, require_roles, _hash_password
from src.services.core import _store

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_users(
    role: str | None = Query(None),
    status: str | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("admin")),
):
    """List all users with optional filters."""
    users = list(_store["users"].values())
    
    # Apply filters
    if role:
        users = [u for u in users if u["role"] == role]
    if status:
        users = [u for u in users if u["status"] == status]
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u["name"].lower() or search_lower in u["email"].lower()]
    
    # Sort by name
    users.sort(key=lambda x: x["name"])
    
    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = users[start:end]
    
    items = [
        UserResponse(
            id=u["id"],
            email=u["email"],
            name=u["name"],
            role=u["role"],
            status=u["status"],
            created_at=u["created_at"],
            updated_at=u["updated_at"],
        )
        for u in paginated
    ]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    data: UserCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new user."""
    # Check for duplicate email
    for u in _store["users"].values():
        if u["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists"
            )
    
    now = datetime.utcnow()
    user_id = f"usr_{uuid.uuid4().hex[:12]}"
    
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "name": data.name,
        "role": data.role.value,
        "status": data.status.value,
        "created_at": now,
        "updated_at": now,
    }
    
    _store["users"][user_id] = user
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        status=user["status"],
        created_at=user["created_at"],
        updated_at=user["updated_at"],
    )


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Get a specific user by ID."""
    user = _store["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        status=user["status"],
        created_at=user["created_at"],
        updated_at=user["updated_at"],
    )


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    data: UserUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a user."""
    user = _store["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check for duplicate email if changing
    if data.email and data.email != user["email"]:
        for u in _store["users"].values():
            if u["email"] == data.email:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already exists"
                )
    
    # Update fields
    if data.email:
        user["email"] = data.email
    if data.name:
        user["name"] = data.name
    if data.status:
        user["status"] = data.status.value
    
    user["updated_at"] = datetime.utcnow()
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        status=user["status"],
        created_at=user["created_at"],
        updated_at=user["updated_at"],
    )


@router.delete("/{user_id}", response_model=MessageResponse)
async def delete_user(
    user_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a user."""
    if user_id not in _store["users"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent self-deletion
    if user_id == current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account"
        )
    
    del _store["users"][user_id]
    
    return MessageResponse(message="User deleted successfully")


@router.put("/{user_id}/status", response_model=UserResponse)
async def update_user_status(
    user_id: str,
    status: UserStatus,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update user status (activate/deactivate)."""
    user = _store["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user["status"] = status.value
    user["updated_at"] = datetime.utcnow()
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        status=user["status"],
        created_at=user["created_at"],
        updated_at=user["updated_at"],
    )
