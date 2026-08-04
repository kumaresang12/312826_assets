from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    TaskRequest, TaskUpdate, TaskResponse,
    CategoryRequest, CategoryUpdate, CategoryResponse,
    SettingsRequest, SettingsResponse,
    PaginationResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Task endpoints
@router.get("/tasks")
def get_tasks(
    status: Optional[str] = Query(None, regex="^(pending|completed|archived)$"),
    category_id: Optional[str] = None,
    priority: Optional[str] = Query(None, regex="^(low|medium|high|urgent)$"),
    search: Optional[str] = Query(None, max_length=100),
    sort_by: str = Query("created_at", regex="^(created_at|due_date|priority|title)$"),
    order: str = Query("desc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_tasks(
        store,
        status=status,
        category_id=category_id,
        priority=priority,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["tasks"],
        "pagination": result["pagination"]
    }

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_task(store, body)

@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(id: str, body: TaskRequest, store: dict[str, Any] = Depends(get_store)):
    task = core.update_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.delete("/tasks/{id}", status_code=204)
def delete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task(store, id):
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)

@router.patch("/tasks/{id}/complete", response_model=TaskResponse)
def complete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.complete_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

# Category endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(
    search: Optional[str] = Query(None, max_length=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_categories(store, search=search)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.get("/categories/{id}", response_model=CategoryResponse)
def get_category(id: str, store: dict[str, Any] = Depends(get_store)):
    category = core.get_category(store, id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryRequest, store: dict[str, Any] = Depends(get_store)):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_category(store, id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    elif result == "has_tasks":
        raise HTTPException(status_code=422, detail="Cannot delete category with active tasks")
    return Response(status_code=204)

# Settings endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)

@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)