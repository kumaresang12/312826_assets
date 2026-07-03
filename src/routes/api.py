from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskListResponse, TaskStatsResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse,
    ToggleCompletionRequest, HealthResponse
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# User endpoints
@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    result = core.get_current_user(store)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/me", response_model=UserResponse)
def update_current_user(body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_current_user(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    status: Optional[str] = Query(default=None, description="Filter by completion status"),
    priority: Optional[str] = Query(default=None, description="Filter by priority level"),
    search: Optional[str] = Query(default=None, max_length=255, description="Search in task title and description"),
    due_date_from: Optional[str] = Query(default=None, description="Filter tasks due on or after this date"),
    due_date_to: Optional[str] = Query(default=None, description="Filter tasks due on or before this date"),
    sort_by: str = Query(default="created_at", description="Field to sort by"),
    order: str = Query(default="desc", description="Sort order"),
    page: int = Query(default=1, ge=1, description="Page number"),
    limit: int = Query(default=20, ge=1, le=100, description="Items per page"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        status=status,
        priority=priority,
        search=search,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        limit=limit
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result == "category_not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.get("/tasks/stats", response_model=TaskStatsResponse)
def get_task_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_stats(store)


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(id: str, body: TaskUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "category_not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.delete("/tasks/{id}", status_code=204)
def delete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/{id}/complete", response_model=TaskResponse)
def toggle_task_completion(id: str, body: ToggleCompletionRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_task_completion(store, id, body.completed)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Category endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_category(store, body)
    if result == "name_exists":
        raise HTTPException(status_code=400, detail="Category name already exists")
    return result


@router.get("/categories/{id}", response_model=CategoryResponse)
def get_category(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_category(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_category(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if result == "name_exists":
        raise HTTPException(status_code=400, detail="Category name already exists")
    return result


@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_category(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    return None