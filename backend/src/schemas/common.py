from pydantic import BaseModel
from typing import List, TypeVar, Generic

T = TypeVar('T')


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    page_size: int
    total_pages: int


class SearchResult(BaseModel):
    type: str
    id: str
    name: str
    details: str
