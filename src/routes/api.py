from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PostCreate,
    PostUpdate,
    PostResponse,
    PaginatedPostsResponse,
    UserCreate,
    UserUpdate,
    UserResponse,
    PaginatedUsersResponse,
    TagCreate,
    TagUpdate,
    TagResponse,
    PaginatedTagsResponse,
    DashboardStats,
    ViewCountResponse,
)
from src.services import core

router = APIRouter()


# Posts endpoints
@router.get("/posts", response_model=PaginatedPostsResponse)
def list_posts(
    search: Optional[str] = Query(default=None, max_length=200),
    status: Optional[str] = Query(default=None),
    visibility: Optional[str] = Query(default=None),
    author_id: Optional[str] = Query(default=None),
    tag: Optional[str] = Query(default=None, max_length=50),
    sort_by: str = Query(default="published_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_posts(
        store,
        search=search,
        status=status,
        visibility=visibility,
        author_id=author_id,
        tag=tag,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/posts", response_model=PostResponse, status_code=201)
def create_post(
    body: PostCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_post(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/posts/{post_id}", response_model=PostResponse)
def get_post(
    post_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_post(store, post_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return result


@router.put("/posts/{post_id}", response_model=PostResponse)
def update_post(
    post_id: str,
    body: PostUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_post(store, post_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Post not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/posts/{post_id}", status_code=204)
def delete_post(
    post_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_post(store, post_id)
    if not success:
        raise HTTPException(status_code=404, detail="Post not found")
    return None


@router.post("/posts/{post_id}/increment-view", response_model=ViewCountResponse)
def increment_post_view(
    post_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.increment_post_view(store, post_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return result


@router.get("/posts/slug/{slug}", response_model=PostResponse)
def get_post_by_slug(
    slug: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_post_by_slug(store, slug)
    if result is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return result


# Users endpoints
@router.get("/users", response_model=PaginatedUsersResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=200),
    role: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store,
        search=search,
        role=role,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_user(store, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Tags endpoints
@router.get("/tags", response_model=PaginatedTagsResponse)
def list_tags(
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tags(
        store,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tags", response_model=TagResponse, status_code=201)
def create_tag(
    body: TagCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_tag(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/tags/{tag_id}", response_model=TagResponse)
def get_tag(
    tag_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_tag(store, tag_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Tag not found")
    return result


@router.put("/tags/{tag_id}", response_model=TagResponse)
def update_tag(
    tag_id: str,
    body: TagUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_tag(store, tag_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Tag not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/tags/{tag_id}", status_code=204)
def delete_tag(
    tag_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_tag(store, tag_id)
    if not success:
        raise HTTPException(status_code=404, detail="Tag not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    author_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, author_id)