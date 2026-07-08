from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WorklistResponse,
    WorklistSummary,
    ClientResponse,
    ProjectResponse,
    TaskResponse,
    TaskStatusUpdateRequest,
    FilterOptionsResponse,
    UserResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health")
def health_check():
    return {"status": "healthy"}


@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: str = Query(default="hierarchical"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        search=search,
        client_ids=client_id if client_id else None,
        project_ids=project_id if project_id else None,
        statuses=status if status else None,
        page=page,
        page_size=page_size,
        view=view,
    )


@router.get("/worklist/summary", response_model=WorklistSummary)
def get_worklist_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_summary(store)


@router.get("/clients", response_model=List[ClientResponse])
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.get("/projects", response_model=List[ProjectResponse])
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, client_id=client_id, search=search)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}/complete", response_model=TaskResponse)
def mark_task_completed(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.get("status") == "completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    
    result = core.mark_task_completed(store, task_id)
    return result


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    result = core.update_task_status(store, task_id, body.status)
    return result


@router.get("/filters/options", response_model=FilterOptionsResponse)
def get_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_filter_options(store)


@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_current_user(store)