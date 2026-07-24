"""Pagination dependencies."""
from typing import Optional

from fastapi import Query
from pydantic import BaseModel


class PaginationParams(BaseModel):
    page: int = 1
    page_size: int = 20
    sort_by: str | None = None
    sort_order: str = "desc"


def get_pagination(
    page: int = Query(1, ge=1),
    pageSize: int = Query(20, ge=1, le=100),
    sortBy: Optional[str] = Query(None),
    sortOrder: str = Query("desc", pattern="^(asc|desc)$")
) -> PaginationParams:
    """Get pagination parameters from query."""
    return PaginationParams(
        page=page,
        page_size=pageSize,
        sort_by=sortBy,
        sort_order=sortOrder
    )
