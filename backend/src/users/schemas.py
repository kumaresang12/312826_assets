"""User schemas for request/response models."""

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


class UserListResponse(BaseModel):
    id: str
    email: str
    role: str
    first_name: str
    last_name: str
    is_active: bool
    created_at: datetime
