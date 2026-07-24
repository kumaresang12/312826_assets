"""Auth schemas."""
from typing import Literal

from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: str
    password: str
    role: Literal["Employee", "Agent", "Admin"]


class UserPublic(BaseModel):
    id: str
    name: str
    email: str
    role: Literal["Employee", "Agent", "Admin"]
    avatarUrl: str | None = None
    isActive: bool = True


class LoginResponse(BaseModel):
    token: str
    user: UserPublic
