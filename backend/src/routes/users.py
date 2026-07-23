"""User routes."""

from fastapi import APIRouter, Depends, HTTPException, status

from src.store import DB
from src.deps import get_current_user, require_admin
from src.schemas.user import UserOut, UserUpdate

router = APIRouter()


@router.get("/me", response_model=UserOut)
async def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    """Get current user's profile."""
    return UserOut(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        status=current_user["status"],
    )


@router.put("/me", response_model=UserOut)
async def update_current_user_profile(
    data: UserUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update current user's profile."""
    user = DB["users"].get(current_user["id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Update allowed fields
    if data.name is not None:
        user["name"] = data.name
    if data.email is not None:
        # Check for email uniqueness
        for u in DB["users"].values():
            if u["email"] == data.email and u["id"] != user["id"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already in use",
                )
        user["email"] = data.email

    return UserOut(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        status=user["status"],
    )


@router.get("", response_model=list[UserOut])
async def list_users(current_user: dict = Depends(require_admin)):
    """List all users (admin only)."""
    return [
        UserOut(
            id=u["id"],
            email=u["email"],
            name=u["name"],
            role=u["role"],
            status=u["status"],
        )
        for u in DB["users"].values()
    ]
