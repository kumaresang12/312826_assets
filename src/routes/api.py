from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    TaskResponse, TaskListResponse, TaskStatusUpdate, GroupedTasksResponse,
    FilterOptions, ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListResponse,
    DashboardStats, FavoriteResponse, FavoriteCreate, FavoriteListResponse
)
from src.services import core

router = APIRouter()

# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = None,
    client_name: Optional[List[str]] = Query(None),
    project_name: Optional[List[str]] = Query(None),
    task_type: Optional[List[str]] = Query(None),
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    view: str = "flat",
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "default-user"
    return core.get_tasks(
        store, user_id, search, client_name, project_name, task_type,
        status, sort_by, order, page, page_size, view
    )

@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = None,
    client_name: Optional[List[str]] = Query(None),
    project_name: Optional[List[str]] = Query(None),
    task_type: Optional[List[str]] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "default-user"
    return core.get_tasks_grouped(store, user_id, search, client_name, project_name, task_type)

@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    task = core.get_task(store, id, user_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.patch("/tasks/{id}", response_model=TaskResponse)
def update_task_status(
    id: str,
    body: TaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "default-user"
    task = core.update_task_status(store, id, user_id, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.get("/filter-options", response_model=FilterOptions)
def get_filter_options(store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    return core.get_filter_options(store, user_id)

# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = None,
    client_name: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "default-user"
    return core.get_projects(store, user_id, search, client_name, page, page_size)

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    return core.create_project(store, user_id, body)

@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(id: str, store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    project = core.get_project(store, id, user_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(
    id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "default-user"
    project = core.update_project(store, id, user_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{id}", status_code=204)
def delete_project(id: str, store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    success = core.delete_project(store, id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    return core.get_dashboard_stats(store, user_id)

# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = "default-user"
    return core.get_favorites(store, user_id, page, page_size)

@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    return core.add_favorite(store, user_id, body.item_type, body.item_id, body.item_name)

@router.delete("/favorites/{id}", status_code=204)
def remove_favorite(id: str, store: dict[str, Any] = Depends(get_store)):
    user_id = "default-user"
    success = core.remove_favorite(store, id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)