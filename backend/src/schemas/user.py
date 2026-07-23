"""User schemas."""

from pydantic import BaseModel
from typing import Literal


class UserOut(BaseModel):
    """User output schema."""

    id: str
    email: str
    name: str
    role: Literal["admin", "teacher", "student", "parent"]
    status: Literal["active", "inactive"]


class UserUpdate(BaseModel):
    """User update schema."""

    name: str | None = None
    email: str | None = None
    phone: str | None = None
