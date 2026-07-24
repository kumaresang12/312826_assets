"""Authentication dependencies."""
from datetime import datetime
from typing import Callable

from fastapi import Depends, Header, HTTPException

from src.store.store import InMemoryStore, get_store
from src.store.models import User


async def get_current_user(
    authorization: str = Header(...),
    store: InMemoryStore = Depends(get_store)
) -> User:
    """Get the current user from the authorization token."""
    token = authorization.removeprefix("Bearer ").strip()
    session = store.sessions.get(token)
    
    if not session or datetime.utcnow() > session.expires_at:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    
    session.last_activity_at = datetime.utcnow()
    user = store.users.get(session.user_id)
    
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    
    return user


def require_roles(*roles: str) -> Callable:
    """Create a dependency that checks if the user has one of the required roles."""
    async def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return checker
