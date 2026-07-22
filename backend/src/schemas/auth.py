from pydantic import BaseModel
from typing import Literal


class UserInResponse(BaseModel):
    id: str
    email: str
    name: str
    role: Literal["admin", "teacher", "student", "parent"]
    status: Literal["active", "inactive"]


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    token: str
    user: UserInResponse
    role: Literal["admin", "teacher", "student", "parent"]


class PasswordResetRequest(BaseModel):
    email: str


class PasswordReset(BaseModel):
    token: str
    new_password: str
