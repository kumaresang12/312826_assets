from pydantic import BaseModel
from typing import Literal


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    token: str
    user: "UserOut"
    role: Literal["admin", "teacher", "student", "parent"]


class PasswordResetRequest(BaseModel):
    email: str


class PasswordReset(BaseModel):
    token: str
    new_password: str


# Import at end to avoid circular imports
from .user import UserOut

LoginResponse.model_rebuild()
