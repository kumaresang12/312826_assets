"""Search schemas for request/response models."""

from pydantic import BaseModel
from typing import List, Optional
from enum import Enum


class SearchType(str, Enum):
    ALL = "all"
    STUDENT = "student"
    TEACHER = "teacher"
    CLASS = "class"


class SearchResult(BaseModel):
    type: str
    id: str
    title: str
    subtitle: str
    url: str


class SearchResponse(BaseModel):
    query: str
    results: List[SearchResult]
    total: int
