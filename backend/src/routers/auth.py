"""Authentication routes."""

from uuid import uuid4
from fastapi import APIRouter, HTTPException, status, Depends

from src.schemas.auth import LoginRequest, LoginResponse, PasswordResetRequest, PasswordReset
from src.schemas.user import UserOut
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
def login(data: LoginRequest) -> LoginResponse:
    """Authenticate a user and return a session token."""
    # Find user by email
    user = None
    for u in DB["users"].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user or user["password"] != data.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    
    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive",
        )
    
    # Create session token
    token = str(uuid4())
    DB["sessions"][token] = user["id"]
    
    return LoginResponse(
        token=token,
        user=UserOut(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            role=user["role"],
            status=user["status"],
        ),
        role=user["role"],
    )


@router.post("/logout", response_model=MessageResponse)
def logout(current_user: dict = Depends(get_current_user)) -> MessageResponse:
    """Log out the current user by invalidating the session token."""
    # Find and remove the token
    token_to_remove = None
    for token, user_id in DB["sessions"].items():
        if user_id == current_user["id"]:
            token_to_remove = token
            break
    
    if token_to_remove:
        del DB["sessions"][token_to_remove]
    
    return MessageResponse(message="Logged out successfully")


@router.post("/password-reset-request", response_model=MessageResponse)
def password_reset_request(data: PasswordResetRequest) -> MessageResponse:
    """Request a password reset token."""
    # Find user by email
    user = None
    for u in DB["users"].values():
        if u["email"] == data.email:
            user = u
            break
    
    # Always return success to prevent email enumeration
    if user:
        reset_token = str(uuid4())
        DB["password_reset_tokens"][reset_token] = user["id"]
    
    return MessageResponse(message="If the email exists, a password reset link has been sent.")


@router.post("/password-reset", response_model=MessageResponse)
def password_reset(data: PasswordReset) -> MessageResponse:
    """Reset password using a reset token."""
    user_id = DB["password_reset_tokens"].get(data.token)
    
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )
    
    user = DB["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User not found",
        )
    
    # Update password
    user["password"] = data.new_password
    
    # Remove used token
    del DB["password_reset_tokens"][data.token]
    
    # Invalidate all sessions for this user
    tokens_to_remove = [t for t, uid in DB["sessions"].items() if uid == user_id]
    for token in tokens_to_remove:
        del DB["sessions"][token]
    
    return MessageResponse(message="Password reset successfully")
