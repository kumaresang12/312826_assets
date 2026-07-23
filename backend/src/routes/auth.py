from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException, status, Depends

from src.schemas.auth import LoginRequest, LoginResponse, PasswordResetRequest, PasswordChangeRequest
from src.schemas.user import UserResponse
from src.store import store
from src.auth import (
    authenticate_user, create_access_token, get_password_hash,
    get_current_user, verify_password, ACCESS_TOKEN_EXPIRE_MINUTES
)

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Authenticate user and return access token."""
    user = authenticate_user(request.email, request.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled",
        )
    
    # Update last login
    user["last_login"] = datetime.utcnow().isoformat()
    
    # Create access token
    access_token = create_access_token(
        data={"sub": user["id"], "email": user["email"], "role": user["role"]},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        role=user["role"],
        reference_id=user.get("reference_id"),
        is_active=user["is_active"],
        last_login=user.get("last_login"),
        created_at=user["created_at"],
        updated_at=user.get("updated_at")
    )
    
    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        user=user_response
    )


@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """Logout current user (client should discard token)."""
    return {"message": "Successfully logged out"}


@router.post("/refresh", response_model=LoginResponse)
async def refresh_token(current_user: dict = Depends(get_current_user)):
    """Refresh the access token."""
    access_token = create_access_token(
        data={"sub": current_user["id"], "email": current_user["email"], "role": current_user["role"]},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    user_response = UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        role=current_user["role"],
        reference_id=current_user.get("reference_id"),
        is_active=current_user["is_active"],
        last_login=current_user.get("last_login"),
        created_at=current_user["created_at"],
        updated_at=current_user.get("updated_at")
    )
    
    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        user=user_response
    )


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user information."""
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        role=current_user["role"],
        reference_id=current_user.get("reference_id"),
        is_active=current_user["is_active"],
        last_login=current_user.get("last_login"),
        created_at=current_user["created_at"],
        updated_at=current_user.get("updated_at")
    )


@router.post("/password/reset")
async def reset_password(request: PasswordResetRequest):
    """Request password reset (simulated - returns success message)."""
    # In a real app, this would send an email
    user_found = any(u["email"].lower() == request.email.lower() for u in store["users"].values())
    
    # Always return success to prevent email enumeration
    return {"message": "If the email exists, a password reset link has been sent."}


@router.post("/password/change")
async def change_password(
    request: PasswordChangeRequest,
    current_user: dict = Depends(get_current_user)
):
    """Change current user's password."""
    if not verify_password(request.current_password, current_user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    # Update password
    current_user["password_hash"] = get_password_hash(request.new_password)
    current_user["updated_at"] = datetime.utcnow().isoformat()
    
    return {"message": "Password changed successfully"}
