"""Authentication routes."""

from uuid import uuid4
from fastapi import APIRouter, HTTPException, status, Depends

from src.store import DB
from src.schemas.auth import (
    LoginRequest,
    LoginResponse,
    PasswordResetRequest,
    PasswordReset,
    UserOut,
)
from src.deps import get_current_user

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Authenticate user and return session token."""
    # Find user by email
    user = None
    for u in DB["users"].values():
        if u["email"] == request.email:
            user = u
            break

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    # Check password (plain text for demo)
    if user["password"] != request.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    # Check if account is active
    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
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


@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """Log out current user by invalidating session."""
    # Find and remove session token
    token_to_remove = None
    for token, user_id in DB["sessions"].items():
        if user_id == current_user["id"]:
            token_to_remove = token
            break

    if token_to_remove:
        del DB["sessions"][token_to_remove]

    return {"message": "Logged out successfully"}


@router.post("/password-reset-request")
async def request_password_reset(request: PasswordResetRequest):
    """Request a password reset link (simulated)."""
    # Find user by email
    user = None
    for u in DB["users"].values():
        if u["email"] == request.email:
            user = u
            break

    # Always return success to prevent email enumeration
    if user:
        # Generate reset token
        reset_token = str(uuid4())
        DB["password_reset_tokens"][reset_token] = {
            "user_id": user["id"],
            "email": request.email,
        }

    return {"message": "If the email exists, a password reset link has been sent"}


@router.post("/password-reset")
async def reset_password(request: PasswordReset):
    """Reset password using token."""
    # Validate token
    token_data = DB["password_reset_tokens"].get(request.token)
    if not token_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired token",
        )

    # Update password
    user_id = token_data["user_id"]
    if user_id in DB["users"]:
        DB["users"][user_id]["password"] = request.new_password

    # Remove used token
    del DB["password_reset_tokens"][request.token]

    return {"message": "Password reset successfully"}
