from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    TaskRequest, TaskResponse, TaskListResponse,
    CategoryRequest, CategoryResponse,
    ProfileRequest, ProfileResponse,
    StatsResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    status: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store, status=status, category_id=category_id, priority=priority,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_task(store, body)

@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str,
    body: TaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.delete("/tasks/{id}", status_code=204)
def delete_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_task(store, id):
        raise HTTPException(status_code=404, detail="Task not found")

@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_category(store, body)

@router.get("/categories/{id}", response_model=CategoryResponse)
def get_category(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    category = core.get_category(store, id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(
    id: str,
    body: CategoryRequest,
    store: dict[str, Any] = Depends(get_store)
):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_category(store, id):
        raise HTTPException(status_code=404, detail="Category not found")

@router.get("/profile", response_model=ProfileResponse)
def get_profile(store: dict[str, Any] = Depends(get_store)):
    return core.get_profile(store)

@router.put("/profile", response_model=ProfileResponse)
def update_profile(
    body: ProfileRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.update_profile(store, body)

@router.get("/stats", response_model=StatsResponse)
def get_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_stats(store)