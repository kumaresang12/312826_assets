"""Dependencies for FastAPI endpoints (auth, role checks)."""

from typing import Literal
from fastapi import Header, HTTPException, status

from src.store import DB


RoleType = Literal["admin", "teacher", "student", "parent"]


def get_current_user(authorization: str = Header(default="")):
    """Extract and validate the current user from the Authorization header."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )

    # Extract token from "Bearer <token>" format
    parts = authorization.split(" ")
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format",
        )

    token = parts[1]

    # Look up session
    user_id = DB["sessions"].get(token)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )

    # Get user
    user = DB["users"].get(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )

    return user


def get_optional_user(authorization: str = Header(default="")):
    """Get current user if authenticated, or None if not."""
    if not authorization:
        return None

    try:
        return get_current_user(authorization)
    except HTTPException:
        return None


def require_roles(*allowed_roles: RoleType):
    """Factory function to create a dependency that checks user role."""
    def checker(authorization: str = Header(default="")):
        user = get_current_user(authorization)
        if user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {', '.join(allowed_roles)}",
            )
        return user

    return checker


def require_admin(authorization: str = Header(default="")):
    """Require admin role."""
    return require_roles("admin")(authorization)


def require_teacher(authorization: str = Header(default="")):
    """Require teacher role."""
    return require_roles("teacher")(authorization)


def require_admin_or_teacher(authorization: str = Header(default="")):
    """Require admin or teacher role."""
    return require_roles("admin", "teacher")(authorization)


def require_student(authorization: str = Header(default="")):
    """Require student role."""
    return require_roles("student")(authorization)


def require_parent(authorization: str = Header(default="")):
    """Require parent role."""
    return require_roles("parent")(authorization)


def require_student_or_parent(authorization: str = Header(default="")):
    """Require student or parent role."""
    return require_roles("student", "parent")(authorization)
