"""Auth router with login, register, logout, password management endpoints."""

from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends

from src.auth.schemas import (
    RegisterRequest,
    RegisterResponse,
    VerifyOTPRequest,
    LoginRequest,
    LoginResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    UserResponse,
    ProfileUpdateRequest,
    MessageResponse,
)
from src.auth.utils import (
    hash_password,
    verify_password,
    create_access_token,
    generate_otp,
    generate_session_id,
)
from src.store import store
from src.dependencies import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=RegisterResponse)
async def register(data: RegisterRequest):
    """Register a new user with role."""
    # Check if email already exists
    for user in store.users.values():
        if user["email"] == data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

    user_id = store.generate_id()
    now = datetime.utcnow().isoformat()

    # Create user
    store.users[user_id] = {
        "id": user_id,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "role": data.role.value,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "profile_photo_url": None,
        "is_verified": False,  # Requires OTP verification
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    # Generate OTP for verification
    otp = generate_otp()
    store.otp_verifications[data.email] = {
        "otp": otp,
        "user_id": user_id,
        "type": "email_verification",
        "expires_at": (datetime.utcnow() + timedelta(minutes=15)).isoformat(),
        "created_at": now,
    }

    # In production, send OTP via email
    # For demo, we'll just mark user as verified immediately
    store.users[user_id]["is_verified"] = True

    return RegisterResponse(
        id=user_id,
        email=data.email,
        message="Registration successful. Please verify your email.",
    )


@router.post("/verify-otp", response_model=MessageResponse)
async def verify_otp(data: VerifyOTPRequest):
    """Verify email with OTP."""
    verification = store.otp_verifications.get(data.email)

    if not verification:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No verification pending for this email",
        )

    if verification["otp"] != data.otp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP",
        )

    expires_at = datetime.fromisoformat(verification["expires_at"])
    if datetime.utcnow() > expires_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP expired",
        )

    # Mark user as verified
    user_id = verification["user_id"]
    if user_id in store.users:
        store.users[user_id]["is_verified"] = True
        store.users[user_id]["updated_at"] = datetime.utcnow().isoformat()

    # Remove OTP
    del store.otp_verifications[data.email]

    return MessageResponse(message="Email verified successfully")


@router.post("/login", response_model=LoginResponse)
async def login(data: LoginRequest):
    """Authenticate and return JWT."""
    # Find user by email
    user = None
    for u in store.users.values():
        if u["email"] == data.email:
            user = u
            break

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not verify_password(data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is deactivated",
        )

    # Update last login
    user["last_login"] = datetime.utcnow().isoformat()

    # Create session
    session_id = generate_session_id()
    store.sessions[session_id] = {
        "user_id": user["id"],
        "created_at": datetime.utcnow().isoformat(),
    }

    # Create access token
    access_token = create_access_token(
        data={"sub": user["id"], "email": user["email"], "role": user["role"]}
    )

    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            role=user["role"],
            first_name=user["first_name"],
            last_name=user["last_name"],
            phone=user.get("phone"),
            profile_photo_url=user.get("profile_photo_url"),
            is_verified=user["is_verified"],
            is_active=user["is_active"],
            created_at=datetime.fromisoformat(user["created_at"]),
        ),
    )


@router.post("/logout", response_model=MessageResponse)
async def logout(current_user: dict = Depends(get_current_user)):
    """Invalidate session."""
    # In a real app, we'd invalidate the token/session
    return MessageResponse(message="Logged out successfully")


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(data: ForgotPasswordRequest):
    """Request password reset OTP."""
    # Find user by email
    user = None
    for u in store.users.values():
        if u["email"] == data.email:
            user = u
            break

    if not user:
        # Don't reveal if email exists
        return MessageResponse(message="If the email exists, a reset OTP has been sent")

    # Generate OTP
    otp = generate_otp()
    store.otp_verifications[data.email] = {
        "otp": otp,
        "user_id": user["id"],
        "type": "password_reset",
        "expires_at": (datetime.utcnow() + timedelta(minutes=15)).isoformat(),
        "created_at": datetime.utcnow().isoformat(),
    }

    # In production, send OTP via email
    # For demo, the OTP is 123456
    store.otp_verifications[data.email]["otp"] = "123456"

    return MessageResponse(message="If the email exists, a reset OTP has been sent")


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(data: ResetPasswordRequest):
    """Reset password with OTP."""
    verification = store.otp_verifications.get(data.email)

    if not verification or verification["type"] != "password_reset":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No password reset pending for this email",
        )

    if verification["otp"] != data.otp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP",
        )

    expires_at = datetime.fromisoformat(verification["expires_at"])
    if datetime.utcnow() > expires_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP expired",
        )

    # Update password
    user_id = verification["user_id"]
    if user_id in store.users:
        store.users[user_id]["password_hash"] = hash_password(data.new_password)
        store.users[user_id]["updated_at"] = datetime.utcnow().isoformat()

    # Remove OTP
    del store.otp_verifications[data.email]

    return MessageResponse(message="Password reset successfully")


@router.post("/change-password", response_model=MessageResponse)
async def change_password(
    data: ChangePasswordRequest, current_user: dict = Depends(get_current_user)
):
    """Change password (authenticated)."""
    user = store.users.get(current_user["id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not verify_password(data.current_password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    user["password_hash"] = hash_password(data.new_password)
    user["updated_at"] = datetime.utcnow().isoformat()

    return MessageResponse(message="Password changed successfully")


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user profile."""
    user = store.users.get(current_user["id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return UserResponse(
        id=user["id"],
        email=user["email"],
        role=user["role"],
        first_name=user["first_name"],
        last_name=user["last_name"],
        phone=user.get("phone"),
        profile_photo_url=user.get("profile_photo_url"),
        is_verified=user["is_verified"],
        is_active=user["is_active"],
        created_at=datetime.fromisoformat(user["created_at"]),
    )


@router.put("/profile", response_model=UserResponse)
async def update_profile(
    data: ProfileUpdateRequest, current_user: dict = Depends(get_current_user)
):
    """Update current user profile."""
    user = store.users.get(current_user["id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if data.first_name is not None:
        user["first_name"] = data.first_name
    if data.last_name is not None:
        user["last_name"] = data.last_name
    if data.phone is not None:
        user["phone"] = data.phone
    if data.profile_photo_url is not None:
        user["profile_photo_url"] = data.profile_photo_url

    user["updated_at"] = datetime.utcnow().isoformat()

    return UserResponse(
        id=user["id"],
        email=user["email"],
        role=user["role"],
        first_name=user["first_name"],
        last_name=user["last_name"],
        phone=user.get("phone"),
        profile_photo_url=user.get("profile_photo_url"),
        is_verified=user["is_verified"],
        is_active=user["is_active"],
        created_at=datetime.fromisoformat(user["created_at"]),
    )
