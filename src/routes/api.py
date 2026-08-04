from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List, Literal
from src.database import get_store
from src.schemas import TaskCreate, TaskUpdate, TaskResponse, CategoryCreate, CategoryUpdate, CategoryResponse
from src.services import core

router = APIRouter()

@router.get("/health")
async def get_health():
    return {"status": "healthy"}

# Task endpoints
@router.get("/tasks", response_model=List[TaskResponse])
def get_tasks(
    status: Optional[Literal["completed", "pending", "all"]] = None,
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH"]] = None,
    sort_by: Optional[Literal["created_at", "due_date", "priority", "title"]] = None,
    order: Optional[Literal["asc", "desc"]] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(store, status, priority, sort_by, order)

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_task(store, body)

@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    task = core.update_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.delete("/tasks/{id}", status_code=204)
def delete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")

@router.patch("/tasks/{id}/complete", response_model=TaskResponse)
def toggle_task_completion(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.toggle_task_completion(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

# Category endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.get("/categories/{id}", response_model=CategoryResponse)
def get_category(id: str, store: dict[str, Any] = Depends(get_store)):
    category = core.get_category(store, id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_category(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")