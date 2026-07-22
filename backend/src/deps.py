"""Dependencies for authentication and role-based access control."""

from typing import Literal
from fastapi import Depends, HTTPException, Header, status

from src.services.core import DB


async def get_token(authorization: str | None = Header(None)) -> str:
    """Extract bearer token from Authorization header."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization header"
        )
    
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format"
        )
    
    return parts[1]


async def get_current_user(token: str = Depends(get_token)) -> dict:
    """Get current user from session token."""
    user_id = DB["sessions"].get(token)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    
    user = DB["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    
    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    return user


async def get_optional_user(authorization: str | None = Header(None)) -> dict | None:
    """Get current user if authenticated, otherwise return None."""
    if not authorization:
        return None
    
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    
    token = parts[1]
    user_id = DB["sessions"].get(token)
    if not user_id:
        return None
    
    return DB["users"].get(user_id)


def require_roles(*roles: Literal["admin", "teacher", "student", "parent"]):
    """Dependency factory to require specific roles."""
    async def check_role(user: dict = Depends(get_current_user)) -> dict:
        if user.get("role") not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {', '.join(roles)}"
            )
        return user
    return check_role


# Convenience dependencies for common role requirements
require_admin = require_roles("admin")
require_teacher = require_roles("teacher")
require_admin_or_teacher = require_roles("admin", "teacher")
require_student = require_roles("student")
require_parent = require_roles("parent")
require_student_or_parent = require_roles("student", "parent")
