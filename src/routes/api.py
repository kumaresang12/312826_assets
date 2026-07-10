from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    UserCreate, UserUpdate, UserResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, 
    TaskCreate, TaskUpdate, TaskResponse
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# User routes
@router.get("/users")
def get_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store,
        search=search,
        role=role,
        page=page,
        page_size=page_size
    )

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")

# Project routes
@router.get("/projects")
def get_projects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    owner_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        search=search,
        status=status,
        owner_id=owner_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_project(store, body)

@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(
    id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.update_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{id}", status_code=204)
def delete_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_project(store, id):
        raise HTTPException(status_code=404, detail="Project not found")

# Task routes
@router.get("/tasks")
def get_tasks(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        search=search,
        project_id=project_id,
        assignee_id=assignee_id,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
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
    body: TaskUpdate,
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