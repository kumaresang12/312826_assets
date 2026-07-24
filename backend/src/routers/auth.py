"""Authentication routes."""
import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException

from src.schemas.auth import LoginRequest, LoginResponse, UserPublic
from src.store.store import InMemoryStore, get_store
from src.store.models import Session, User
from src.dependencies.auth import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
async def login(
    body: LoginRequest,
    store: InMemoryStore = Depends(get_store)
) -> LoginResponse:
    """Authenticate user and return session token."""
    # Find user by email
    user = None
    for u in store.users.values():
        if u.email == body.email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user.password != body.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if user.role != body.role:
        raise HTTPException(status_code=401, detail="Role mismatch")
    
    if not user.is_active:
        raise HTTPException(status_code=401, detail="User is inactive")
    
    # Create session
    token = str(uuid.uuid4())
    session = Session(
        id=token,
        user_id=user.id,
        expires_at=datetime.utcnow() + timedelta(hours=24),
        last_activity_at=datetime.utcnow()
    )
    store.sessions[token] = session
    
    return LoginResponse(
        token=token,
        user=UserPublic(
            id=user.id,
            name=user.name,
            email=user.email,
            role=user.role,
            avatarUrl=user.avatar_url,
            isActive=user.is_active
        )
    )


@router.post("/logout")
async def logout(
    user: User = Depends(get_current_user),
    store: InMemoryStore = Depends(get_store)
) -> dict:
    """Log out the current user."""
    # Find and delete the user's session
    sessions_to_delete = [
        sid for sid, session in store.sessions.items()
        if session.user_id == user.id
    ]
    for sid in sessions_to_delete:
        del store.sessions[sid]
    
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserPublic)
async def get_me(user: User = Depends(get_current_user)) -> UserPublic:
    """Get current user profile."""
    return UserPublic(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        avatarUrl=user.avatar_url,
        isActive=user.is_active
    )
