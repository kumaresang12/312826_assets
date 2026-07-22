from pydantic import BaseModel
from typing import Literal


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: Literal["admin", "teacher", "student", "parent"]
    status: Literal["active", "inactive"]


class UserUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    password: str | None = None
