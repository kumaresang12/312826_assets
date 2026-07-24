"""User schemas."""
from typing import Literal

from pydantic import BaseModel, EmailStr

from src.schemas.auth import UserPublic


class UserInvite(BaseModel):
    name: str
    email: EmailStr
    role: Literal["Employee", "Agent", "Admin"]


class UserPatch(BaseModel):
    role: Literal["Employee", "Agent", "Admin"] | None = None
    isActive: bool | None = None


class UserInviteResponse(BaseModel):
    user: UserPublic
    temporaryPassword: str
