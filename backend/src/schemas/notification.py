from pydantic import BaseModel
from typing import Literal
from datetime import datetime


class NotificationOut(BaseModel):
    id: str
    title: str
    message: str
    type: Literal["alert", "info", "warning"]
    is_read: bool
    created_at: datetime
