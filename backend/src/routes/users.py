from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.user import UserCreate, UserUpdate, UserResponse, UserRole
from src.store import store, generate_id
from src.auth import get_current_user, require_roles, get_password_hash

router = APIRouter()


@router.get("/", response_model=List[UserResponse])
async def list_users(
    role: Optional[UserRole] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """List all users with optional filters."""
    users = list(store["users"].values())
    
    # Apply filters
    if role:
        users = [u for u in users if u["role"] == role.value]
    if is_active is not None:
        users = [u for u in users if u["is_active"] == is_active]
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u["email"].lower()]
    
    # Sort by created_at descending
    users.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated_users = users[start:end]
    
    return [
        UserResponse(
            id=u["id"],
            email=u["email"],
            role=u["role"],
            reference_id=u.get("reference_id"),
            is_active=u["is_active"],
            last_login=u.get("last_login"),
            created_at=u["created_at"],
            updated_at=u.get("updated_at")
        )
        for u in paginated_users
    ]


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new user."""
    # Check if email already exists
    for existing in store["users"].values():
        if existing["email"].lower() == user_data.email.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
    
    now = datetime.utcnow().isoformat()
    user_id = generate_id()
    
    user = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": get_password_hash(user_data.password),
        "role": user_data.role.value,
        "reference_id": user_data.reference_id,
        "is_active": True,
        "last_login": None,
        "failed_login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][user_id] = user
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        role=user["role"],
        reference_id=user.get("reference_id"),
        is_active=user["is_active"],
        last_login=user.get("last_login"),
        created_at=user["created_at"],
        updated_at=user.get("updated_at")
    )


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Get a specific user by ID."""
    user = store["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        role=user["role"],
        reference_id=user.get("reference_id"),
        is_active=user["is_active"],
        last_login=user.get("last_login"),
        created_at=user["created_at"],
        updated_at=user.get("updated_at")
    )


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a user."""
    user = store["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check email uniqueness if being updated
    if user_data.email:
        for existing in store["users"].values():
            if existing["id"] != user_id and existing["email"].lower() == user_data.email.lower():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already registered"
                )
        user["email"] = user_data.email
    
    if user_data.role is not None:
        user["role"] = user_data.role.value
    
    if user_data.is_active is not None:
        user["is_active"] = user_data.is_active
    
    user["updated_at"] = datetime.utcnow().isoformat()
    
    return UserResponse(
        id=user["id"],
        email=user["email"],
        role=user["role"],
        reference_id=user.get("reference_id"),
        is_active=user["is_active"],
        last_login=user.get("last_login"),
        created_at=user["created_at"],
        updated_at=user.get("updated_at")
    )


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete a user."""
    if user_id not in store["users"]:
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
    
    del store["users"][user_id]
    return None
