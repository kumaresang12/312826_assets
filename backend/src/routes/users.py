"""User routes."""

from fastapi import APIRouter, Depends, HTTPException, status

from src.schemas.user import UserOut, UserUpdate
from src.services.core import DB
from src.deps import get_current_user, require_admin

router = APIRouter()


@router.get("/me", response_model=UserOut)
async def get_current_user_profile(user: dict = Depends(get_current_user)):
    """Get current user profile."""
    return UserOut(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        status=user["status"]
    )


@router.put("/me", response_model=UserOut)
async def update_current_user_profile(
    update: UserUpdate,
    user: dict = Depends(get_current_user)
):
    """Update current user profile."""
    if update.name is not None:
        user["name"] = update.name
        # Update name in related profile if exists
        if user.get("student_profile_id"):
            student = DB["students"].get(user["student_profile_id"])
            if student:
                student["name"] = update.name
        if user.get("teacher_profile_id"):
            teacher = DB["teachers"].get(user["teacher_profile_id"])
            if teacher:
                teacher["name"] = update.name
    
    if update.email is not None:
        # Check if email is already taken
        for u in DB["users"].values():
            if u["email"] == update.email and u["id"] != user["id"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already in use"
                )
        user["email"] = update.email
    
    if update.password is not None:
        user["password"] = update.password
    
    return UserOut(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        status=user["status"]
    )


@router.get("", response_model=list[UserOut])
async def list_users(user: dict = Depends(require_admin)):
    """List all users (admin only)."""
    return [
        UserOut(
            id=u["id"],
            email=u["email"],
            name=u["name"],
            role=u["role"],
            status=u["status"]
        )
        for u in DB["users"].values()
    ]
