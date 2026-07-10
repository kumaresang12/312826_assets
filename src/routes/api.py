from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date
from src.database import get_store
from src.schemas import (
    UserRequest, UserResponse, UserUpdate,
    ProjectRequest, ProjectResponse, ProjectUpdate,
    TaskRequest, TaskResponse, TaskUpdate,
    LoginRequest, LoginResponse, PaginationMeta
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

# User endpoints
@router.get("/users")
def get_users(
    name: Optional[str] = Query(None),
    email: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, name, email, role, sort_by, order, page, page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")

# Project endpoints
@router.get("/projects")
def get_projects(
    name: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    owner_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store, name, status, owner_id, sort_by, order, page, page_size)

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_project(store, body)

@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{id}", status_code=204)
def delete_project(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")

# Task endpoints
@router.get("/tasks")
def get_tasks(
    title: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    assigned_to_id: Optional[str] = Query(None),
    due_date_from: Optional[date] = Query(None),
    due_date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(store, title, status, priority, project_id, assigned_to_id, 
                         due_date_from, due_date_to, sort_by, order, page, page_size)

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