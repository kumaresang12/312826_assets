"""Authentication routes."""

import hashlib
import os
import uuid
from datetime import datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, status

from src.schemas import (
    LoginRequest,
    LoginResponse,
    MessageResponse,
    PasswordResetConfirm,
    PasswordResetRequest,
    UserResponse,
)
from src.services.core import _store

router = APIRouter()


def _hash_password(password: str) -> str:
    """Simple password hashing for demo purposes."""
    return hashlib.sha256(password.encode()).hexdigest()


def get_current_user(authorization: Annotated[str | None, Header()] = None) -> dict:
    """Dependency to get current user from token."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    
    # Extract token from "Bearer <token>"
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header"
        )
    
    token = parts[1]
    session = _store["sessions"].get(token)
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    
    if datetime.utcnow() > session["expires_at"]:
        del _store["sessions"][token]
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired"
        )
    
    user = _store["users"].get(session["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    
    return user


def require_roles(*roles: str):
    """Dependency factory to require specific roles."""
    def dependency(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return current_user
    return dependency


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Authenticate user and return session token."""
    # Find user by email
    user = None
    for u in _store["users"].values():
        if u["email"] == request.email:
            user = u
            break
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if user["password_hash"] != _hash_password(request.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Check user status
    if user["status"] != "active":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is inactive"
        )
    
    # Create session
    token = str(uuid.uuid4())
    expiry_hours = int(os.getenv("SESSION_EXPIRY_HOURS", "24"))
    expires_at = datetime.utcnow() + timedelta(hours=expiry_hours)
    
    _store["sessions"][token] = {
        "user_id": user["id"],
        "expires_at": expires_at,
        "created_at": datetime.utcnow(),
    }
    
    return LoginResponse(
        user_id=user["id"],
        role=user["role"],
        token=token,
        expires_at=expires_at,
        name=user["name"],
    )


@router.post("/logout", response_model=MessageResponse)
async def logout(authorization: Annotated[str | None, Header()] = None):
    """Invalidate current session."""
    if authorization:
        parts = authorization.split()
        if len(parts) == 2:
            token = parts[1]
            if token in _store["sessions"]:
                del _store["sessions"][token]
    
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user info."""
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        status=current_user["status"],
        created_at=current_user["created_at"],
        updated_at=current_user["updated_at"],
    )


@router.post("/password-reset", response_model=MessageResponse)
async def request_password_reset(request: PasswordResetRequest):
    """Request a password reset token."""
    # Find user by email
    user = None
    for u in _store["users"].values():
        if u["email"] == request.email:
            user = u
            break
    
    # Always return success to prevent email enumeration
    if user:
        token = str(uuid.uuid4())
        _store["password_reset_tokens"][token] = {
            "user_id": user["id"],
            "expires_at": datetime.utcnow() + timedelta(hours=1),
            "created_at": datetime.utcnow(),
        }
        # In production, send email with token
    
    return MessageResponse(message="If the email exists, a reset link has been sent")


@router.post("/password-reset/confirm", response_model=MessageResponse)
async def confirm_password_reset(request: PasswordResetConfirm):
    """Confirm password reset with token."""
    reset_data = _store["password_reset_tokens"].get(request.token)
    
    if not reset_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    if datetime.utcnow() > reset_data["expires_at"]:
        del _store["password_reset_tokens"][request.token]
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset token has expired"
        )
    
    user = _store["users"].get(reset_data["user_id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User not found"
        )
    
    # Update password
    user["password_hash"] = _hash_password(request.new_password)
    user["updated_at"] = datetime.utcnow()
    
    # Remove used token
    del _store["password_reset_tokens"][request.token]
    
    return MessageResponse(message="Password has been reset successfully")
