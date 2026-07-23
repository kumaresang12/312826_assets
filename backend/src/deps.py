"""Dependencies for authentication and authorization."""

from typing import Literal
from fastapi import Header, HTTPException, status

from src.store import DB


def get_current_user(authorization: str = Header(None)) -> dict:
    """Get the current authenticated user from the session token."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header required",
        )
    
    # Extract token from "Bearer <token>"
    if authorization.startswith("Bearer "):
        token = authorization[7:]
    else:
        token = authorization
    
    user_id = DB["sessions"].get(token)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    
    user = DB["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    
    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive",
        )
    
    return user


def require_role(*roles: Literal["admin", "teacher", "student", "parent"]):
    """Dependency factory that checks if user has one of the required roles."""
    def check_role(authorization: str = Header(None)) -> dict:
        user = get_current_user(authorization)
        if user["role"] not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {', '.join(roles)}",
            )
        return user
    return check_role


def require_admin(authorization: str = Header(None)) -> dict:
    """Require admin role."""
    return require_role("admin")(authorization)


def require_teacher(authorization: str = Header(None)) -> dict:
    """Require teacher role."""
    return require_role("teacher")(authorization)


def require_admin_or_teacher(authorization: str = Header(None)) -> dict:
    """Require admin or teacher role."""
    return require_role("admin", "teacher")(authorization)


def require_student_or_parent(authorization: str = Header(None)) -> dict:
    """Require student or parent role."""
    return require_role("student", "parent")(authorization)


def get_optional_user(authorization: str = Header(None)) -> dict | None:
    """Get the current user if authenticated, otherwise return None."""
    if not authorization:
        return None
    
    try:
        return get_current_user(authorization)
    except HTTPException:
        return None
