"""Authentication routes."""

from uuid import uuid4
from fastapi import APIRouter, HTTPException, status, Depends

from src.schemas.auth import LoginRequest, LoginResponse, PasswordResetRequest, PasswordReset, UserInResponse
from src.services.core import DB
from src.deps import get_current_user

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Authenticate user and return session token."""
    user = None
    for u in DB["users"].values():
        if u["email"] == request.email and u["password"] == request.password:
            user = u
            break
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    # Create session token
    token = str(uuid4())
    DB["sessions"][token] = user["id"]
    
    return LoginResponse(
        token=token,
        user=UserInResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            status=user["status"]
        ),
        role=user["role"]
    )


@router.post("/logout")
async def logout(user: dict = Depends(get_current_user)):
    """Logout current user by invalidating session."""
    # Find and remove the session token for this user
    tokens_to_remove = [
        token for token, user_id in DB["sessions"].items() 
        if user_id == user["id"]
    ]
    for token in tokens_to_remove:
        del DB["sessions"][token]
    
    return {"message": "Logged out successfully"}


@router.post("/password-reset-request")
async def request_password_reset(request: PasswordResetRequest):
    """Request password reset email."""
    user = None
    for u in DB["users"].values():
        if u["email"] == request.email:
            user = u
            break
    
    # Always return success to prevent email enumeration
    if user:
        reset_token = str(uuid4())
        DB["password_reset_tokens"][reset_token] = user["id"]
    
    return {"message": "If the email exists, a reset link has been sent"}


@router.post("/password-reset")
async def reset_password(request: PasswordReset):
    """Reset password using reset token."""
    user_id = DB["password_reset_tokens"].get(request.token)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    user = DB["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Update password
    user["password"] = request.new_password
    
    # Remove used token
    del DB["password_reset_tokens"][request.token]
    
    return {"message": "Password reset successfully"}
