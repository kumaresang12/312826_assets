"""Authentication schemas."""

from pydantic import BaseModel
from typing import Literal


class LoginRequest(BaseModel):
    """Login request body."""

    email: str
    password: str


class UserOut(BaseModel):
    """User output in login response."""

    id: str
    email: str
    name: str
    role: Literal["admin", "teacher", "student", "parent"]
    status: Literal["active", "inactive"]


class LoginResponse(BaseModel):
    """Login response with token and user info."""

    token: str
    user: UserOut
    role: Literal["admin", "teacher", "student", "parent"]


class PasswordResetRequest(BaseModel):
    """Password reset request body."""

    email: str


class PasswordReset(BaseModel):
    """Password reset with token."""

    token: str
    new_password: str
