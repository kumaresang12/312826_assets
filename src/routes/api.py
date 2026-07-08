from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    Project, CreateProjectRequest, UpdateProjectRequest,
    Component, CreateComponentRequest, UpdateComponentRequest,
    Task, CreateTaskRequest, UpdateTaskRequest
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
def health_check():
    return {"status": "healthy"}

# Project endpoints
@router.get("/projects", response_model=List[Project])
def get_projects(
    status: Optional[str] = Query(None),
    organization: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store, status=status, organization=organization, sort_by=sort_by, order=order)

@router.post("/projects", response_model=Project, status_code=201)
def create_project(body: CreateProjectRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_project(store, body)

@router.get("/projects/{id}", response_model=Project)
def get_project(id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{id}", response_model=Project)
def update_project(id: str, body: UpdateProjectRequest, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{id}", status_code=204)
def delete_project(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")

# Component endpoints
@router.get("/components", response_model=List[Component])
def get_components(
    project_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    component_type: Optional[str] = Query(None),
    complexity: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(store, project_id=project_id, status=status, component_type=component_type, complexity=complexity)

@router.post("/components", response_model=Component, status_code=201)
def create_component(body: CreateComponentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_component(store, body)

@router.get("/components/{id}", response_model=Component)
def get_component(id: str, store: dict[str, Any] = Depends(get_store)):
    component = core.get_component(store, id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.put("/components/{id}", response_model=Component)
def update_component(id: str, body: UpdateComponentRequest, store: dict[str, Any] = Depends(get_store)):
    component = core.update_component(store, id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.delete("/components/{id}", status_code=204)
def delete_component(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_component(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")

# Task endpoints
@router.get("/tasks", response_model=List[Task])
def get_tasks(
    project_id: Optional[str] = Query(None),
    component_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    assignee: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(store, project_id=project_id, component_id=component_id, status=status, assignee=assignee)

@router.post("/tasks", response_model=Task, status_code=201)
def create_task(body: CreateTaskRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_task(store, body)

@router.get("/tasks/{id}", response_model=Task)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/tasks/{id}", response_model=Task)
def update_task(id: str, body: UpdateTaskRequest, store: dict[str, Any] = Depends(get_store)):
    task = core.update_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.delete("/tasks/{id}", status_code=204)
def delete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")