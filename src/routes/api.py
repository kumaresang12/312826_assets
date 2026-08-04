from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import TaskRequest, TaskResponse, TaskUpdate, CategoryRequest, CategoryResponse, CategoryUpdate
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/tasks", response_model=list[TaskResponse])
def get_tasks(
    status: Optional[str] = Query(None, regex="^(pending|completed|all)$"),
    priority: Optional[str] = Query(None, regex="^(low|medium|high)$"),
    category_id: Optional[str] = None,
    search: Optional[str] = Query(None, max_length=255),
    sort_by: str = Query("created_at", regex="^(title|priority|due_date|created_at)$"),
    order: str = Query("desc", regex="^(asc|desc)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(store, status, priority, category_id, search, sort_by, order)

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

@router.patch("/tasks/{id}/complete", response_model=TaskResponse)
def toggle_task_completion(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.toggle_task_completion(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.get("/categories", response_model=list[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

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
    if not core.delete_category(store, id):
        raise HTTPException(status_code=404, detail="Category not found")