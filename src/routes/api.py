from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    TodoCreateRequest, TodoUpdateRequest, TodoResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse,
    StatsResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}

# Todo endpoints
@router.get("/todos", response_model=list[TodoResponse])
def get_todos(
    category_id: Optional[str] = Query(default=None),
    completed: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_todos(store, category_id=category_id, completed=completed, search=search)

@router.post("/todos", response_model=TodoResponse, status_code=201)
def create_todo(
    body: TodoCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_todo(store, body)

@router.get("/todos/{id}", response_model=TodoResponse)
def get_todo(id: str, store: dict[str, Any] = Depends(get_store)):
    todo = core.get_todo(store, id)
    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    return todo

@router.put("/todos/{id}", response_model=TodoResponse)
def update_todo(
    id: str,
    body: TodoUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    todo = core.update_todo(store, id, body)
    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    return todo

@router.delete("/todos/{id}", status_code=204)
def delete_todo(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_todo(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Todo not found")

# Category endpoints
@router.get("/categories", response_model=list[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_category(store, body)

@router.get("/categories/{id}", response_model=CategoryResponse)
def get_category(id: str, store: dict[str, Any] = Depends(get_store)):
    category = core.get_category(store, id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(
    id: str,
    body: CategoryUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_category(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")

# Stats endpoint
@router.get("/stats", response_model=StatsResponse)
def get_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_stats(store)