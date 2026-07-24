"""Comment schemas."""
from datetime import datetime

from pydantic import BaseModel, Field


class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=2000)
    isInternal: bool = False


class CommentPatch(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class CommentOut(BaseModel):
    id: str
    requestId: str
    authorId: str
    authorName: str
    authorRole: str
    body: str
    isInternal: bool
    createdAt: datetime
    updatedAt: datetime
    isDeleted: bool = False
