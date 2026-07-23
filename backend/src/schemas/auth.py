from pydantic import BaseModel, EmailStr
from typing import Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from .user import UserResponse


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

    class Config:
        from_attributes = True


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str


# Update forward references
from .user import UserResponse
LoginResponse.model_rebuild()
