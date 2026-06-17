from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TaskCreate, TaskUpdate, TaskResponse, TaskStats,
    CategoryCreate, CategoryUpdate, CategoryResponse
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Task endpoints
@router.get("/tasks", response_model=list[TaskResponse])
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=200),
    completed: Optional[bool] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        search=search,
        completed=completed,
        category_id=category_id,
        priority=priority,
        sort_by=sort_by,
        order=order
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.get("/tasks/stats", response_model=TaskStats)
def get_task_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_stats(store)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "category_not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/{task_id}/toggle", response_model=TaskResponse)
def toggle_task_completion(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_task_completion(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Category endpoints
@router.get("/categories", response_model=list[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_category(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Category name already exists")
    return result


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_category(store, category_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(category_id: str, body: CategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_category(store, category_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if result == "duplicate_name":
        raise HTTPException(status_code=422, detail="Category name already exists")
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_category(store, category_id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")
    return None