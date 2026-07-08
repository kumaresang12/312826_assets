from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    ProjectRequest, ProjectResponse, ProjectUpdate,
    TaskRequest, TaskResponse, TaskUpdate,
    DeveloperRequest, DeveloperResponse, DeveloperUpdate
)
from src.services import core

router = APIRouter()

# Project routes
@router.get("/projects")
def get_projects(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store, 
        status=status, 
        priority=priority, 
        search=search, 
        page=page, 
        page_size=page_size
    )

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectRequest, 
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
    body: ProjectRequest, 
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
    success = core.delete_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")

# Task routes
@router.get("/tasks")
def get_tasks(
    project_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    task_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        project_id=project_id,
        status=status,
        assigned_to=assigned_to,
        task_type=task_type,
        page=page,
        page_size=page_size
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
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")

# Developer routes
@router.get("/developers")
def get_developers(
    skill: Optional[str] = Query(None),
    available: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_developers(
        store,
        skill=skill,
        available=available,
        search=search
    )

@router.post("/developers", response_model=DeveloperResponse, status_code=201)
def create_developer(
    body: DeveloperRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_developer(store, body)

@router.get("/developers/{id}", response_model=DeveloperResponse)
def get_developer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    developer = core.get_developer(store, id)
    if not developer:
        raise HTTPException(status_code=404, detail="Developer not found")
    return developer

@router.put("/developers/{id}", response_model=DeveloperResponse)
def update_developer(
    id: str,
    body: DeveloperRequest,
    store: dict[str, Any] = Depends(get_store)
):
    developer = core.update_developer(store, id, body)
    if not developer:
        raise HTTPException(status_code=404, detail="Developer not found")
    return developer

@router.delete("/developers/{id}", status_code=204)
def delete_developer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_developer(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Developer not found")