from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest, ClientResponse, ClientListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse, ProjectDetailResponse,
    StepCreateRequest, StepUpdateRequest, StepResponse, StepListResponse,
    TaskStatusUpdateRequest, TaskResponse, TaskListResponse,
    FilterOptionsResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_task_status(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Client Routes
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store, search=search)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result, error = core.update_client(store, client_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if error == "duplicate_name":
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.delete_client(store, client_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if error == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with associated projects")
    return None


# Project Routes
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_project(store, body)
    if error == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Step Routes
@router.get("/projects/{project_id}/steps", response_model=StepListResponse)
def get_project_steps(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.get_project_steps(store, project_id)
    if error == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.post("/projects/{project_id}/steps", response_model=StepResponse, status_code=201)
def create_step(
    project_id: str,
    body: StepCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result, error = core.create_step(store, project_id, body)
    if error == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/steps/{step_id}", response_model=StepResponse)
def update_step(
    step_id: str,
    body: StepUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_step(store, step_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.delete("/steps/{step_id}", status_code=204)
def delete_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_step(store, step_id)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return None


# Filter Options
@router.get("/filter-options", response_model=FilterOptionsResponse)
def get_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_filter_options(store)